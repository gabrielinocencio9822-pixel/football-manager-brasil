import {
  AnnualAwardsRecord,
  AwardWinnerEntry,
  CareerSave,
  Club,
  ClubHistoryRecord,
  ClubPromoRelegationEntry,
  ClubSeasonHistoryEntry,
  CoachAwardEntry,
  LeagueStandingRow,
  MilestoneNotification,
  NewsItem,
  Player,
  PlayerCareerRecord,
  PlayerSeasonStats,
  PositionCode,
  SeasonState,
} from '../types/game';
import { ALL_TIME_WORLD_SCORERS } from '../data/historicalRecords';
import { DIVISIONS } from '../data/countriesAndLeagues';
import { resolveClubManager } from '../data/realYouthAndManagers2026';
import { canonicalizeTrophyName } from '../utils/trophyHelpers';

export const GOAL_MILESTONES: readonly number[] = [50, 100, 200, 300, 500, 700, 1000];

const normalizeName = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const PRE_SAVE_SCORER_MAP = new Map<string, { goals: number; matches: number }>(
  ALL_TIME_WORLD_SCORERS.filter((e) => e.active).map((e) => [
    normalizeName(e.player),
    { goals: e.goals, matches: e.matches },
  ])
);

const DIVISION_NAME_MAP = new Map(DIVISIONS.map((d) => [d.id, d.shortName || d.name]));

export function getDivisionDisplayName(divisionId: string): string {
  if (divisionId === 'reserve_pool') return 'Regionais / Acesso';
  return DIVISION_NAME_MAP.get(divisionId) || divisionId.toUpperCase();
}

export function getCompetitionDisplayName(compId: string, fallback?: string): string {
  const canonical = canonicalizeTrophyName(fallback || '', compId);
  if (canonical && canonical !== compId) return canonical;
  return getDivisionDisplayName(compId);
}

export function getPlayerCareerTotalGoals(rec?: PlayerCareerRecord | null): number {
  if (!rec) return 0;
  return (rec.preSaveGoals || 0) + (rec.goals || 0);
}

export function getPlayerCareerTotalMatches(rec?: PlayerCareerRecord | null): number {
  if (!rec) return 0;
  return (rec.preSaveMatches || 0) + (rec.matches || 0);
}

export function createInitialPlayerCareerRecord(
  player: Player,
  clubsMap: Map<string, Club>
): PlayerCareerRecord {
  const club = player.clubId ? clubsMap.get(player.clubId) : undefined;
  const baseline = PRE_SAVE_SCORER_MAP.get(normalizeName(player.name));
  const preSaveGoals = baseline?.goals || 0;
  const preSaveMatches = baseline?.matches || 0;
  const initialMilestones = GOAL_MILESTONES.filter((m) => preSaveGoals >= m);

  return {
    playerId: player.id,
    name: player.name,
    nationality: player.nationality,
    primaryPosition: player.primaryPosition,
    birthDate: player.birthDate,
    lastClubId: player.clubId,
    lastClubName: club?.name || 'Sem Clube',
    overall: player.overall,
    starTier: player.starTier,
    retired: false,
    preSaveGoals: preSaveGoals > 0 ? preSaveGoals : undefined,
    preSaveMatches: preSaveMatches > 0 ? preSaveMatches : undefined,
    goals: 0,
    assists: 0,
    matches: 0,
    yellowCards: 0,
    redCards: 0,
    titlesWon: 0,
    goalsByClub: {},
    goalsByCompetition: {},
    titleHistory: [],
    milestonesReached: initialMilestones,
  };
}

export function ensureMutableCareerRecord(
  records: Record<string, PlayerCareerRecord>,
  player: Player,
  clubsMap: Map<string, Club>
): PlayerCareerRecord {
  const existing = records[player.id];
  const club = player.clubId ? clubsMap.get(player.clubId) : undefined;
  if (!existing) {
    const created = createInitialPlayerCareerRecord(player, clubsMap);
    records[player.id] = created;
    return created;
  }

  // Update mutable identity metadata cleanly (preserves accumulated stats across transfers)
  existing.name = player.name;
  existing.primaryPosition = player.primaryPosition;
  existing.overall = player.overall;
  existing.starTier = player.starTier;
  if (player.clubId) {
    existing.lastClubId = player.clubId;
    if (club) existing.lastClubName = club.name;
  }
  return existing;
}

/**
 * Safely hydrates missing permanent career structures on older saves without wiping existing progress.
 */
export function hydrateCareerRecordsOnState(
  state: SeasonState,
  players: Player[],
  clubs: Club[]
): SeasonState {
  if (state.careerPlayerRecords && state.clubHistories && state.annualAwards) {
    return state;
  }

  const clubsMap = new Map(clubs.map((c) => [c.id, c]));
  const playersMap = new Map(players.map((p) => [p.id, p]));
  const records: Record<string, PlayerCareerRecord> = state.careerPlayerRecords
    ? { ...state.careerPlayerRecords }
    : {};

  // Backfill from current season stats if careerPlayerRecords didn't exist yet
  if (!state.careerPlayerRecords) {
    Object.values(state.playerStats || {}).forEach((st) => {
      const pl = playersMap.get(st.playerId);
      if (!pl) return;
      const rec = ensureMutableCareerRecord(records, pl, clubsMap);
      const clubObj = st.clubId ? clubsMap.get(st.clubId) : undefined;
      rec.goals += st.goals || 0;
      rec.assists += st.assists || 0;
      rec.matches += st.matches || 0;
      rec.yellowCards += st.yellowCards || 0;
      rec.redCards += st.redCards || 0;

      if (st.clubId && (st.goals > 0 || st.matches > 0 || st.assists > 0)) {
        rec.goalsByClub[st.clubId] = {
          clubId: st.clubId,
          clubName: clubObj?.name || rec.lastClubName || st.clubId,
          goals: st.goals || 0,
          assists: st.assists || 0,
          matches: st.matches || 0,
        };
      }
      const totalNow = getPlayerCareerTotalGoals(rec);
      rec.milestonesReached = GOAL_MILESTONES.filter((m) => totalNow >= m);
    });

    Object.entries(state.competitionPlayerStats || {}).forEach(([compId, bucket]) => {
      Object.values(bucket || {}).forEach((st) => {
        const pl = playersMap.get(st.playerId);
        if (!pl) return;
        const rec = ensureMutableCareerRecord(records, pl, clubsMap);
        if (st.goals > 0 || st.matches > 0 || st.assists > 0) {
          rec.goalsByCompetition[compId] = {
            competitionId: compId,
            competitionName: getCompetitionDisplayName(compId),
            goals: st.goals || 0,
            assists: st.assists || 0,
            matches: st.matches || 0,
          };
        }
      });
    });

    (state.retiredPlayers || []).forEach((rp) => {
      if (!records[rp.id]) {
        records[rp.id] = {
          playerId: rp.id,
          name: rp.name,
          nationality: rp.nationality,
          primaryPosition: rp.primaryPosition,
          birthDate: '',
          lastClubId: rp.lastClubId,
          lastClubName: rp.lastClubName,
          overall: rp.overall,
          retired: true,
          retiredYear: rp.year,
          goals: 0,
          assists: 0,
          matches: 0,
          yellowCards: 0,
          redCards: 0,
          titlesWon: 0,
          goalsByClub: {},
          goalsByCompetition: {},
          titleHistory: [],
          milestonesReached: [],
        };
      }
    });
  }

  return {
    ...state,
    careerPlayerRecords: records,
    clubHistories: state.clubHistories || {},
    annualAwards: state.annualAwards || [],
    awardsProcessedYears: state.awardsProcessedYears || [],
    pendingMilestoneAlerts: state.pendingMilestoneAlerts || [],
  };
}

export function applyCareerStatDeltaAndCheckMilestones(params: {
  records: Record<string, PlayerCareerRecord>;
  player: Player;
  clubId: string;
  competitionId: string;
  competitionName: string;
  date: string;
  clubsMap: Map<string, Club>;
  delta: {
    goals?: number;
    assists?: number;
    matches?: number;
    yellowCards?: number;
    redCards?: number;
  };
  milestoneQueue: MilestoneNotification[];
  newsQueue: NewsItem[];
}) {
  const {
    records,
    player,
    clubId,
    competitionId,
    competitionName,
    date,
    clubsMap,
    delta,
    milestoneQueue,
    newsQueue,
  } = params;

  const existing = records[player.id];
  const club = clubsMap.get(clubId) || (player.clubId ? clubsMap.get(player.clubId) : undefined);

  let rec: PlayerCareerRecord;
  if (!existing) {
    rec = createInitialPlayerCareerRecord(player, clubsMap);
    records[player.id] = rec;
  } else {
    // Shallow-clone nested maps once per batch only if not already cloned in this object
    rec = existing;
  }

  const prevTotalGoals = getPlayerCareerTotalGoals(rec);

  const gDelta = delta.goals || 0;
  const aDelta = delta.assists || 0;
  const mDelta = delta.matches || 0;
  const yDelta = delta.yellowCards || 0;
  const rDelta = delta.redCards || 0;

  rec.goals += gDelta;
  rec.assists += aDelta;
  rec.matches += mDelta;
  rec.yellowCards += yDelta;
  rec.redCards += rDelta;
  rec.overall = player.overall;
  rec.starTier = player.starTier;
  if (club) {
    rec.lastClubId = club.id;
    rec.lastClubName = club.name;
  }

  if (clubId && (gDelta > 0 || aDelta > 0 || mDelta > 0)) {
    const prevClub = rec.goalsByClub[clubId];
    rec.goalsByClub[clubId] = {
      clubId,
      clubName: club?.name || prevClub?.clubName || clubId,
      goals: (prevClub?.goals || 0) + gDelta,
      assists: (prevClub?.assists || 0) + aDelta,
      matches: (prevClub?.matches || 0) + mDelta,
    };
  }

  if (competitionId && (gDelta > 0 || aDelta > 0 || mDelta > 0)) {
    const prevComp = rec.goalsByCompetition[competitionId];
    const cleanCompName = getCompetitionDisplayName(competitionId, competitionName);
    rec.goalsByCompetition[competitionId] = {
      competitionId,
      competitionName: cleanCompName,
      goals: (prevComp?.goals || 0) + gDelta,
      assists: (prevComp?.assists || 0) + aDelta,
      matches: (prevComp?.matches || 0) + mDelta,
    };
  }

  if (gDelta > 0) {
    const newTotalGoals = getPlayerCareerTotalGoals(rec);
    for (const m of GOAL_MILESTONES) {
      if (prevTotalGoals < m && newTotalGoals >= m && !rec.milestonesReached.includes(m)) {
        rec.milestonesReached = [...rec.milestonesReached, m];
        const formattedMilestone = m.toLocaleString('pt-BR');
        const message = `MARCA HISTÓRICA! ${player.name} acaba de alcançar ${formattedMilestone} gols na carreira!`;
        const notifId = `milestone_${player.id}_${m}_${date}`;
        milestoneQueue.push({
          id: notifId,
          date,
          playerId: player.id,
          playerName: player.name,
          clubId: club?.id || player.clubId,
          clubName: club?.name || 'Clube Atual',
          milestone: m,
          totalGoals: newTotalGoals,
          message,
        });
        newsQueue.push({
          id: `news_${notifId}`,
          date,
          category: 'Carreira',
          title: message,
          summary: `Com o gol marcado pelo ${club?.name || 'seu clube'} em ${getCompetitionDisplayName(competitionId, competitionName)}, ${player.name} atingiu a marca oficial de ${formattedMilestone} gols na carreira profissional.`,
          read: false,
        });
      }
    }
  }
}

export function creditTitleToSquadPlayers(params: {
  records: Record<string, PlayerCareerRecord>;
  players: Player[];
  championClubId: string;
  championClubName: string;
  competitionId: string;
  competitionName: string;
  year: number;
  clubsMap: Map<string, Club>;
}): Record<string, PlayerCareerRecord> {
  const {
    records,
    players,
    championClubId,
    championClubName,
    competitionId,
    competitionName,
    year,
    clubsMap,
  } = params;

  const nextRecords: Record<string, PlayerCareerRecord> = { ...records };
  const cleanTitle = getCompetitionDisplayName(competitionId, competitionName);

  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    if (p.clubId !== championClubId) continue;

    const base = nextRecords[p.id]
      ? {
          ...nextRecords[p.id],
          titleHistory: [...(nextRecords[p.id].titleHistory || [])],
        }
      : createInitialPlayerCareerRecord(p, clubsMap);

    const alreadyCredited = base.titleHistory.some(
      (t) => t.competitionId === competitionId && t.year === year
    );
    if (!alreadyCredited) {
      base.titleHistory.push({
        competitionId,
        competitionName: cleanTitle,
        year,
        clubId: championClubId,
        clubName: championClubName,
      });
      base.titlesWon = base.titleHistory.length;
    }
    nextRecords[p.id] = base;
  }

  return nextRecords;
}

export function archiveOutgoingTrackClubHistories(params: {
  prevHistories: Record<string, ClubHistoryRecord>;
  prevState: SeasonState;
  clubs: Club[];
  swaps: Map<string, string>;
  track: 'americas_world' | 'euro_saudi';
  outgoingYear: number;
  seasonLabel: string;
  isTrackClub: (club: Club) => boolean;
  isTrackComp: (compId: string) => boolean;
  sortRows: (rows: LeagueStandingRow[], clubsMap: Map<string, Club>) => LeagueStandingRow[];
}): Record<string, ClubHistoryRecord> {
  const {
    prevHistories,
    prevState,
    clubs,
    swaps,
    outgoingYear,
    seasonLabel,
    isTrackClub,
    isTrackComp,
    sortRows,
  } = params;

  const clubsMap = new Map(clubs.map((c) => [c.id, c]));
  const nextHistories: Record<string, ClubHistoryRecord> = { ...prevHistories };

  const getOrCreateClubHistory = (clubId: string): ClubHistoryRecord => {
    const cur = nextHistories[clubId];
    if (cur) {
      return {
        seasons: [...cur.seasons],
        promoRelegations: [...cur.promoRelegations],
        participations: { ...cur.participations },
      };
    }
    return { seasons: [], promoRelegations: [], participations: {} };
  };

  // Map each club -> competitions participated this season in outgoing track
  const clubCompsMap = new Map<string, Map<string, string>>();
  const addClubComp = (clubId: string, compId: string, compName: string) => {
    const cleanId = compId.replace(/_ko$|_q[A-Z]$/i, '');
    if (!isTrackComp(cleanId)) return;
    let map = clubCompsMap.get(clubId);
    if (!map) {
      map = new Map<string, string>();
      clubCompsMap.set(clubId, map);
    }
    if (!map.has(cleanId)) {
      map.set(cleanId, getCompetitionDisplayName(cleanId, compName));
    }
  };

  Object.entries(prevState.standings || {}).forEach(([compId, rows]) => {
    if (!isTrackComp(compId)) return;
    const compName = getCompetitionDisplayName(compId);
    rows.forEach((r) => addClubComp(r.clubId, compId, compName));
  });

  (prevState.fixtures || []).forEach((fx) => {
    if (fx.competitionKind === 'friendly') return;
    if (!isTrackComp(fx.competitionId)) return;
    addClubComp(fx.homeClubId, fx.competitionId, fx.competitionName);
    addClubComp(fx.awayClubId, fx.competitionId, fx.competitionName);
  });

  // Lookup league champions from championRecords
  const champByComp = new Map<string, string>();
  (prevState.championRecords || []).forEach((cr) => {
    champByComp.set(cr.competitionId, cr.clubId);
  });

  // Precompute standing positions per league division
  const standingLookup = new Map<
    string,
    { divisionId: string; position: number; totalTeams: number; row: LeagueStandingRow }
  >();
  Object.entries(prevState.standings || {}).forEach(([divId, rows]) => {
    if (!isTrackComp(divId)) return;
    const isDomesticLeague = DIVISIONS.some((d) => d.id === divId);
    if (!isDomesticLeague) return;
    const sorted = sortRows(rows, clubsMap);
    sorted.forEach((row, idx) => {
      standingLookup.set(`${divId}::${row.clubId}`, {
        divisionId: divId,
        position: idx + 1,
        totalTeams: sorted.length,
        row,
      });
    });
  });

  const divTierMap = new Map(DIVISIONS.map((d) => [d.id, d.tier]));

  clubs.forEach((c) => {
    if (!isTrackClub(c)) return;
    const compMap = clubCompsMap.get(c.id);
    const standing = standingLookup.get(`${c.divisionId}::${c.id}`);
    const newDivId = swaps.get(c.id);

    // Skip idle reserve_pool clubs with no recorded season matches/competitions
    if (c.divisionId === 'reserve_pool' && !compMap?.size && !newDivId) return;

    const hist = getOrCreateClubHistory(c.id);

    // 1. Update participations
    if (compMap) {
      compMap.forEach((compName, compId) => {
        const prevP = hist.participations[compId];
        if (prevP) {
          if (!prevP.years.includes(outgoingYear)) {
            hist.participations[compId] = {
              ...prevP,
              count: prevP.count + 1,
              years: [...prevP.years, outgoingYear],
            };
          }
        } else {
          hist.participations[compId] = {
            competitionId: compId,
            competitionName: compName,
            count: 1,
            years: [outgoingYear],
          };
        }
      });
    }

    // 2. Record season summary (idempotent by year + divisionId)
    const alreadyHasSeason = hist.seasons.some(
      (s) => s.year === outgoingYear && s.divisionId === c.divisionId
    );
    if (!alreadyHasSeason && (standing || (compMap && compMap.size > 0))) {
      let outcome: ClubSeasonHistoryEntry['outcome'] = 'Mantido';
      const oldTier = divTierMap.get(c.divisionId) ?? 9;
      const newTier = newDivId ? (divTierMap.get(newDivId) ?? 9) : oldTier;

      if (champByComp.get(c.divisionId) === c.id || (standing && standing.position === 1 && c.divisionId !== 'reserve_pool')) {
        outcome = 'Campeão';
      } else if (newDivId && newTier < oldTier) {
        outcome = 'Acesso';
      } else if (newDivId && newTier > oldTier) {
        outcome = 'Rebaixado';
      }

      hist.seasons.push({
        year: outgoingYear,
        seasonLabel,
        divisionId: c.divisionId,
        divisionName: getDivisionDisplayName(c.divisionId),
        position: standing?.position || 0,
        totalTeams: standing?.totalTeams || 0,
        played: standing?.row.played || 0,
        wins: standing?.row.wins || 0,
        draws: standing?.row.draws || 0,
        losses: standing?.row.losses || 0,
        goalsFor: standing?.row.goalsFor || 0,
        goalsAgainst: standing?.row.goalsAgainst || 0,
        points: standing?.row.points || 0,
        outcome,
        competitions: compMap ? Array.from(compMap.values()) : [],
      });
    }

    // 3. Record promotion / relegation transition
    if (newDivId && newDivId !== c.divisionId) {
      const oldTier = divTierMap.get(c.divisionId) ?? 9;
      const newTier = divTierMap.get(newDivId) ?? 9;
      const type: ClubPromoRelegationEntry['type'] = newTier < oldTier ? 'Acesso' : 'Rebaixamento';
      const alreadyLogged = hist.promoRelegations.some(
        (pr) => pr.year === outgoingYear && pr.fromDivisionId === c.divisionId && pr.toDivisionId === newDivId
      );
      if (!alreadyLogged) {
        hist.promoRelegations.push({
          year: outgoingYear,
          type,
          fromDivisionId: c.divisionId,
          fromDivisionName: getDivisionDisplayName(c.divisionId),
          toDivisionId: newDivId,
          toDivisionName: getDivisionDisplayName(newDivId),
          position: standing?.position || 0,
        });
      }
    }

    nextHistories[c.id] = hist;
  });

  return nextHistories;
}

function getCompetitionWeightForAwards(compId: string): number {
  switch (compId) {
    case 'mundial':
      return 3.4;
    case 'champions':
      return 3.1;
    case 'libertadores':
      return 2.6;
    case 'bra_a':
    case 'eng_1':
    case 'esp_1':
    case 'ger_1':
    case 'ita_1':
    case 'fra_1':
      return 2.0;
    case 'copa_brasil':
    case 'europa_league':
    case 'sul_americana':
    case 'arg_1':
    case 'por_1':
      return 1.65;
    case 'bra_b':
    case 'ksa_1':
    case 'usa_1':
    case 'eur_1':
      return 1.3;
    default:
      return 1.0;
  }
}

function getTitleWeightForAwards(compId: string): number {
  switch (compId) {
    case 'mundial':
      return 280;
    case 'champions':
      return 260;
    case 'libertadores':
      return 220;
    case 'bra_a':
    case 'eng_1':
    case 'esp_1':
    case 'ger_1':
    case 'ita_1':
    case 'fra_1':
      return 175;
    case 'copa_brasil':
    case 'europa_league':
    case 'sul_americana':
      return 125;
    case 'intercontinental':
    case 'recopa_sulamericana':
    case 'uefa_supercup':
    case 'supercopa_brasil':
    case 'supercopa_arg':
    case 'trofeo_campeones_arg':
    case 'community_shield':
    case 'supercopa_esp':
    case 'supercoppa_ita':
    case 'dfl_supercup':
    case 'trophee_champions':
    case 'supertaca_por':
    case 'johan_cruyff_schaal':
      return 90;
    default:
      return compId.startsWith('est_') ? 40 : 75;
  }
}

export function computeAndRecordAnnualAwards(params: {
  save: CareerSave;
  state: SeasonState;
  clubs: Club[];
  players: Player[];
  year: number;
  date: string;
  silent?: boolean;
}): {
  state: SeasonState;
  awardNews: NewsItem | null;
} {
  const { save, state, clubs, players, year, date, silent } = params;
  const processed = state.awardsProcessedYears || [];
  if (processed.includes(year)) {
    return { state, awardNews: null };
  }

  const clubsMap = new Map(clubs.map((c) => [c.id, c]));
  const careerRecords = state.careerPlayerRecords || {};
  const seasonStats = state.playerStats || {};
  const compStats = state.competitionPlayerStats || {};
  const championRecords = state.championRecords || [];

  // Map clubId -> titles won around this year (or in current championRecords)
  const clubTitleBonusMap = new Map<string, { count: number; score: number }>();
  const seenCompChamp = new Set<string>();
  const registerClubTitle = (clubId: string, compId: string) => {
    const k = `${clubId}::${compId}`;
    if (seenCompChamp.has(k)) return;
    seenCompChamp.add(k);
    const prev = clubTitleBonusMap.get(clubId) || { count: 0, score: 0 };
    clubTitleBonusMap.set(clubId, {
      count: prev.count + 1,
      score: prev.score + getTitleWeightForAwards(compId),
    });
  };

  championRecords.forEach((cr) => registerClubTitle(cr.clubId, cr.competitionId));
  (state.careerChampionHistory || []).forEach((ch) => {
    if (ch.year === year) registerClubTitle(ch.clubId, ch.competitionId);
  });

  // Pre-compute weighted competition contribution per player
  const compBonusByPlayer = new Map<string, number>();
  Object.entries(compStats).forEach(([compId, bucket]) => {
    const w = getCompetitionWeightForAwards(compId);
    Object.values(bucket || {}).forEach((st) => {
      const add = (st.goals * 10 + st.assists * 7 + st.matches * 0.6) * (w - 1);
      if (add > 0) {
        compBonusByPlayer.set(st.playerId, (compBonusByPlayer.get(st.playerId) || 0) + add);
      }
    });
  });

  // Build candidate pool from active players with clubs (plus any season stat holders)
  const candidatesMap = new Map<string, AwardWinnerEntry & { age: number; divisionId: string }>();

  for (const p of players) {
    if (!p.clubId) continue;
    const club = clubsMap.get(p.clubId);
    if (!club || club.divisionId === 'reserve_pool') continue;
    const st: PlayerSeasonStats | undefined = seasonStats[p.id];
    const goals = st?.goals || 0;
    const assists = st?.assists || 0;
    const matches = st?.matches || 0;

    // Require either matches played or notable club status when season hasn't simulated many games
    const clubTitle = clubTitleBonusMap.get(club.id) || { count: 0, score: 0 };
    const recTitles = (careerRecords[p.id]?.titleHistory || []).filter((t) => t.year === year).length;
    const titlesWon = Math.max(clubTitle.count, recTitles);

    const isGK = p.primaryPosition === 'GOL';
    const isDef = p.primaryPosition === 'ZAG' || p.primaryPosition === 'LD' || p.primaryPosition === 'LE';
    const posAdj = isGK ? 85 : isDef ? 55 : 0;
    const compImportance = compBonusByPlayer.get(p.id) || 0;
    const matchActivityBonus = Math.min(95, matches * 2.1);
    const inactivePenalty = matches === 0 ? -120 : matches < 5 ? -40 : 0;

    const score = Math.round(
      p.overall * 13.5 +
        goals * 17.5 +
        assists * 12.5 +
        matchActivityBonus +
        compImportance +
        clubTitle.score +
        posAdj +
        inactivePenalty
    );

    candidatesMap.set(p.id, {
      playerId: p.id,
      playerName: p.name,
      clubId: club.id,
      clubName: club.name,
      nationality: p.nationality,
      position: p.primaryPosition,
      overall: p.overall,
      goals,
      assists,
      matches,
      titlesWon,
      score,
      age: p.age,
      divisionId: club.divisionId,
    });
  }

  const allCandidates = Array.from(candidatesMap.values()).sort(
    (a, b) => b.score - a.score || b.goals - a.goals || b.overall - a.overall
  );

  const fallbackCandidate: AwardWinnerEntry = {
    playerId: 'none',
    playerName: 'Sem registro',
    clubId: null,
    clubName: '-',
    nationality: 'Brasil',
    position: 'ATA',
    overall: 70,
    goals: 0,
    assists: 0,
    matches: 0,
    titlesWon: 0,
    score: 0,
  };

  const toPublicEntry = (
    c: (AwardWinnerEntry & { age?: number; divisionId?: string }) | undefined
  ): AwardWinnerEntry => {
    if (!c) return fallbackCandidate;
    return {
      playerId: c.playerId,
      playerName: c.playerName,
      clubId: c.clubId,
      clubName: c.clubName,
      nationality: c.nationality,
      position: c.position,
      overall: c.overall,
      goals: c.goals,
      assists: c.assists,
      matches: c.matches,
      titlesWon: c.titlesWon,
      score: c.score,
    };
  };

  const pickBest = (
    filterFn: (c: AwardWinnerEntry & { age: number; divisionId: string }) => boolean,
    sortOverride?: (
      a: AwardWinnerEntry & { age: number; divisionId: string },
      b: AwardWinnerEntry & { age: number; divisionId: string }
    ) => number
  ): AwardWinnerEntry | null => {
    const filtered = allCandidates.filter(filterFn);
    if (filtered.length === 0) return null;
    if (sortOverride) filtered.sort(sortOverride);
    return toPublicEntry(filtered[0]);
  };

  const ballonDor = toPublicEntry(allCandidates[0]);
  const ballonDorPodium = allCandidates.slice(0, 3).map(toPublicEntry);

  const serieABucket = compStats['bra_a'] || {};
  const bestSerieA = pickBest(
    (c) => c.divisionId === 'bra_a' || Boolean(serieABucket[c.playerId]),
    (a, b) => {
      const sa = serieABucket[a.playerId];
      const sb = serieABucket[b.playerId];
      const scA = a.score + (sa ? sa.goals * 12 + sa.assists * 8 : 0);
      const scB = b.score + (sb ? sb.goals * 12 + sb.assists * 8 : 0);
      return scB - scA;
    }
  );

  const serieBBucket = compStats['bra_b'] || {};
  const bestSerieB = pickBest(
    (c) => c.divisionId === 'bra_b' || Boolean(serieBBucket[c.playerId]),
    (a, b) => {
      const sa = serieBBucket[a.playerId];
      const sb = serieBBucket[b.playerId];
      const scA = a.score + (sa ? sa.goals * 12 + sa.assists * 8 : 0);
      const scB = b.score + (sb ? sb.goals * 12 + sb.assists * 8 : 0);
      return scB - scA;
    }
  );

  const bestGoalkeeper = toPublicEntry(
    allCandidates.find((c) => c.position === 'GOL') || allCandidates[0]
  );
  const bestDefender = toPublicEntry(
    allCandidates.find((c) => c.position === 'ZAG' || c.position === 'LD' || c.position === 'LE') ||
      allCandidates[0]
  );
  const bestMidfielder = toPublicEntry(
    allCandidates.find((c) => c.position === 'VOL' || c.position === 'MC' || c.position === 'MEI') ||
      allCandidates[0]
  );
  const bestAttacker = toPublicEntry(
    allCandidates.find((c) => c.position === 'ATA' || c.position === 'PD' || c.position === 'PE') ||
      allCandidates[0]
  );
  const bestYoungPlayer = toPublicEntry(
    allCandidates.find((c) => c.age <= 23) || allCandidates[0]
  );

  const topScorerSorted = [...allCandidates].sort(
    (a, b) => b.goals - a.goals || b.assists - a.assists || b.overall - a.overall
  );
  const topScorer = toPublicEntry(topScorerSorted[0]);

  // Team of the Year (1 GOL, 4 DEF, 3 MEI, 3 ATA)
  const gkPick = allCandidates.filter((c) => c.position === 'GOL').slice(0, 1);
  const defPick = allCandidates
    .filter((c) => c.position === 'ZAG' || c.position === 'LD' || c.position === 'LE')
    .slice(0, 4);
  const midPick = allCandidates
    .filter((c) => c.position === 'VOL' || c.position === 'MC' || c.position === 'MEI')
    .slice(0, 3);
  const attPick = allCandidates
    .filter((c) => c.position === 'ATA' || c.position === 'PD' || c.position === 'PE')
    .slice(0, 3);
  const teamOfTheYear = [...gkPick, ...defPick, ...midPick, ...attPick].map(toPublicEntry);

  // Best Coach (evaluates human coaches & top AI managers by club titles + league win rate + reputation)
  const coachEntries: CoachAwardEntry[] = [];
  const standingByClub = new Map<string, LeagueStandingRow>();
  Object.entries(state.standings || {}).forEach(([divId, rows]) => {
    if (!DIVISIONS.some((d) => d.id === divId)) return;
    rows.forEach((r) => standingByClub.set(r.clubId, r));
  });

  const humanClubIds = new Set<string>();
  const humanList =
    save.humanCoaches && save.humanCoaches.length > 0
      ? save.humanCoaches
      : [{ coach: save.coach, currentClubId: save.currentClubId }];

  humanList.forEach((hc) => {
    if (!hc.currentClubId) return;
    humanClubIds.add(hc.currentClubId);
    const club = clubsMap.get(hc.currentClubId);
    const row = standingByClub.get(hc.currentClubId);
    const titlesWon = clubTitleBonusMap.get(hc.currentClubId)?.count || 0;
    const titleScore = clubTitleBonusMap.get(hc.currentClubId)?.score || 0;
    const matches = row?.played || hc.coach.careerStats.matches || 0;
    const wins = row?.wins || hc.coach.careerStats.wins || 0;
    const winRate = matches > 0 ? Math.round((wins / matches) * 100) : 50;
    coachEntries.push({
      coachName: hc.coach.name,
      clubId: club?.id || null,
      clubName: club?.name || 'Sem Clube',
      nationality: hc.coach.nationality,
      titlesWon,
      winRate,
      matches,
      score: Math.round(
        hc.coach.reputationScore * 5 + winRate * 4 + titleScore * 1.4 + titlesWon * 110
      ),
    });
  });

  clubs
    .filter((c) => c.divisionId !== 'reserve_pool' && !humanClubIds.has(c.id))
    .slice(0, 120)
    .forEach((c) => {
      const mgr = resolveClubManager(c, null, state);
      const row = standingByClub.get(c.id);
      const titlesWon = clubTitleBonusMap.get(c.id)?.count || 0;
      const titleScore = clubTitleBonusMap.get(c.id)?.score || 0;
      const matches = row?.played || 0;
      const winRate = matches > 0 ? Math.round(((row?.wins || 0) / matches) * 100) : 45;
      coachEntries.push({
        coachName: mgr.name,
        clubId: c.id,
        clubName: c.name,
        nationality: mgr.nationality,
        titlesWon,
        winRate,
        matches,
        score: Math.round(
          (mgr.rep || c.reputation) * 5 +
            winRate * 4 +
            titleScore * 1.4 +
            titlesWon * 110
        ),
      });
    });

  coachEntries.sort((a, b) => b.score - a.score || b.titlesWon - a.titlesWon || b.winRate - a.winRate);
  const bestCoach: CoachAwardEntry = coachEntries[0] || {
    coachName: save.coach.name,
    clubId: save.currentClubId,
    clubName: save.currentClubId ? clubsMap.get(save.currentClubId)?.name || '-' : 'Sem Clube',
    nationality: save.coach.nationality,
    titlesWon: 0,
    winRate: 50,
    matches: 0,
    score: 100,
  };

  const annualRecord: AnnualAwardsRecord = {
    year,
    seasonLabel: String(year),
    date,
    ballonDor,
    ballonDorPodium,
    bestSerieA,
    bestSerieB,
    bestGoalkeeper,
    bestAttacker,
    bestMidfielder,
    bestDefender,
    bestYoungPlayer,
    topScorer,
    bestCoach,
    teamOfTheYear,
  };

  const nextAnnualAwards = [
    annualRecord,
    ...(state.annualAwards || []).filter((a) => a.year !== year),
  ].sort((a, b) => b.year - a.year);

  const awardNews: NewsItem | null = silent
    ? null
    : {
        id: `news_awards_${year}`,
        date,
        category: 'Mundo',
        title: `Cerimônia ${year}: ${ballonDor.playerName} conquista a Bola de Ouro!`,
        summary: `Em premiação oficial de fim de temporada (${ballonDor.clubName}, ${ballonDor.goals}G/${ballonDor.assists}A), ${ballonDor.playerName} venceu a Bola de Ouro. Artilheiro: ${topScorer.playerName} (${topScorer.goals} gols). Melhor Técnico: ${bestCoach.coachName}.`,
        read: false,
      };

  return {
    state: {
      ...state,
      annualAwards: nextAnnualAwards,
      awardsProcessedYears: [...processed, year],
      pendingAnnualAwardYear: silent ? state.pendingAnnualAwardYear : year,
    },
    awardNews,
  };
}
