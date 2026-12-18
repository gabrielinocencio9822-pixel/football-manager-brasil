import {
  CareerSave,
  Club,
  LeagueStandingRow,
  MatchFixture,
  Player,
  SeasonState,
  TacticsConfig,
} from '../types/game';
import { ensureCompleteStaff } from '../utils/staffGenerator';

export const CURRENT_SAVE_SCHEMA_VERSION = 3;

export interface UniverseValidationReport {
  save: CareerSave;
  issuesFixed: string[];
  warnings: string[];
}

/**
 * Validates and repairs universe integrity across fixtures, standings, players,
 * tactics, and coach/staff structures without altering real player data.
 */
export function validateAndRepairUniverse(save: CareerSave): UniverseValidationReport {
  const issuesFixed: string[] = [];
  const warnings: string[] = [];

  // 1. Deduplicate players by ID and ensure clean numerical bounds
  const seenPlayerIds = new Set<string>();
  const cleanPlayers: Player[] = [];
  for (let i = 0; i < save.players.length; i++) {
    const p = save.players[i];
    if (!p?.id || seenPlayerIds.has(p.id)) {
      issuesFixed.push(`Jogador duplicado removido: ${p?.name || p?.id}`);
      continue;
    }
    seenPlayerIds.add(p.id);
    const fixedFitness = Number.isFinite(p.fitness) ? Math.max(0, Math.min(100, p.fitness)) : 90;
    const fixedMorale = Number.isFinite(p.morale) ? Math.max(0, Math.min(100, p.morale)) : 75;
    if (fixedFitness !== p.fitness || fixedMorale !== p.morale) {
      cleanPlayers.push({ ...p, fitness: fixedFitness, morale: fixedMorale });
    } else {
      cleanPlayers.push(p);
    }
  }

  // 2. Deduplicate clubs by ID and build quick lookup map
  const seenClubIds = new Set<string>();
  const cleanClubs: Club[] = [];
  const clubsMap = new Map<string, Club>();
  for (let i = 0; i < save.clubs.length; i++) {
    const c = save.clubs[i];
    if (!c?.id || seenClubIds.has(c.id)) {
      issuesFixed.push(`Clube duplicado removido: ${c?.name || c?.id}`);
      continue;
    }
    seenClubIds.add(c.id);
    cleanClubs.push(c);
    clubsMap.set(c.id, c);
  }

  // 3. Validate SeasonState fixtures & standings if present
  let nextSeasonState: SeasonState | undefined = save.seasonState;
  if (nextSeasonState) {
    const seenFixtureKeys = new Set<string>();
    const cleanFixtures: MatchFixture[] = [];

    for (let i = 0; i < nextSeasonState.fixtures.length; i++) {
      const fx = nextSeasonState.fixtures[i];
      if (!fx || !fx.id) continue;
      if (fx.homeClubId === fx.awayClubId) {
        issuesFixed.push(`Partida inválida consigo mesmo removida (${fx.competitionId} R${fx.round})`);
        continue;
      }
      if (!clubsMap.has(fx.homeClubId) || !clubsMap.has(fx.awayClubId)) {
        // Keep friendly/legacy safely only if clubs exist
        issuesFixed.push(`Partida com clube inexistente removida (${fx.homeClubId} x ${fx.awayClubId})`);
        continue;
      }
      const dedupKey = `${fx.competitionId}|${fx.round}|${fx.leg || 1}|${fx.date}|${fx.homeClubId}|${fx.awayClubId}`;
      if (seenFixtureKeys.has(dedupKey)) {
        issuesFixed.push(`Partida duplicada removida (${fx.competitionId} R${fx.round})`);
        continue;
      }
      seenFixtureKeys.add(dedupKey);
      cleanFixtures.push(fx);
    }

    // Deduplicate club entries in each standings competition/group
    const cleanStandings: Record<string, LeagueStandingRow[]> = {};
    Object.entries(nextSeasonState.standings || {}).forEach(([compId, rows]) => {
      const seenStandingsKey = new Set<string>();
      const validRows: LeagueStandingRow[] = [];
      rows.forEach((r) => {
        if (!r?.clubId || !clubsMap.has(r.clubId)) return;
        const rowKey = `${r.clubId}|${r.groupName || ''}`;
        if (seenStandingsKey.has(rowKey)) {
          issuesFixed.push(`Clube duplicado na tabela ${compId}: ${r.clubId}`);
          return;
        }
        seenStandingsKey.add(rowKey);
        validRows.push(r);
      });
      cleanStandings[compId] = validRows;
    });

    nextSeasonState = {
      ...nextSeasonState,
      saveSchemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      fixtures: cleanFixtures,
      standings: cleanStandings,
    };
  }

  // 4. Repair active Tactics (deduplicate bench vs starters, ensure valid club player IDs)
  let nextTactics: TacticsConfig = save.tactics;
  if (save.currentClubId && nextTactics) {
    const clubPlayersById = new Map<string, Player>();
    cleanPlayers.forEach((p) => {
      if (p.clubId === save.currentClubId) clubPlayersById.set(p.id, p);
    });

    const usedStarterIds = new Set<string>();
    const validStarters = (nextTactics.starters || []).filter((s) => {
      if (!s?.playerId || !clubPlayersById.has(s.playerId) || usedStarterIds.has(s.playerId)) {
        return false;
      }
      usedStarterIds.add(s.playerId);
      return true;
    });

    const usedBenchIds = new Set<string>();
    const validBench = (nextTactics.benchIds || []).filter((id) => {
      if (!id || !clubPlayersById.has(id) || usedStarterIds.has(id) || usedBenchIds.has(id)) {
        return false;
      }
      usedBenchIds.add(id);
      return true;
    });

    if (
      validStarters.length !== (nextTactics.starters || []).length ||
      validBench.length !== (nextTactics.benchIds || []).length
    ) {
      issuesFixed.push('Escalação sincronizada (removidos atletas duplicados ou transferidos)');
      nextTactics = {
        ...nextTactics,
        starters: validStarters,
        benchIds: validBench,
      };
    }
  }

  // 5. Ensure Diretor de Futebol and full coaching staff exist without overwriting existing staff
  const completeStaff = ensureCompleteStaff(save.staff || [], save.coach.nationality || 'Brasil');
  if (completeStaff.length !== (save.staff || []).length) {
    issuesFixed.push('Comissão técnica completada (incluído Diretor de Futebol)');
  }

  // 6. Ensure Coach contract & confidence metadata exist
  const seasonYr = Number(save.season?.slice(0, 4)) || save.seasonState?.seasonYear || 2027;
  const activeClub = save.currentClubId ? clubsMap.get(save.currentClubId) || null : null;
  const nextCoach = {
    ...save.coach,
    contractSalaryMonthly:
      save.coach.contractSalaryMonthly ??
      (activeClub ? Math.max(45_000, Math.round(activeClub.reputation * 4500)) : 0),
    contractEndYear: save.coach.contractEndYear ?? (activeClub ? seasonYr + 2 : undefined),
    boardConfidence: save.coach.boardConfidence ?? activeClub?.boardConfidence ?? 72,
    consecutivePoorResults: save.coach.consecutivePoorResults ?? 0,
  };

  return {
    save: {
      ...save,
      coach: nextCoach,
      staff: completeStaff,
      clubs: cleanClubs,
      players: cleanPlayers,
      tactics: nextTactics,
      seasonState: nextSeasonState,
    },
    issuesFixed,
    warnings,
  };
}
