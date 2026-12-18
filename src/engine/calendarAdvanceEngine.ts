import {
  CareerSave,
  Club,
  CoachProfile,
  JobOffer,
  MatchFixture,
  Player,
  SeasonState,
} from '../types/game';
import { addDaysISO, formatCurrency, formatDateBR } from '../utils/formatters';
import { generateJobOffersForCoach } from '../utils/jobOffers';
import { ensureCompleteStaff } from '../utils/staffGenerator';
import { buildDefaultTacticsForClub } from '../data/clubsAndPlayers';
import { getHumanCoaches } from '../utils/multiCoach';
import { advanceCalendarToDate } from './matchSimulator';

export type CalendarSimulationMode =
  | 'stop_on_club_match'
  | 'watch_important'
  | 'auto_all';

export type ImportantDecisionType =
  | 'club_job_offer'
  | 'national_team_offer'
  | 'contract_renewal'
  | 'board_ultimatum'
  | 'coach_fired'
  | 'transfer_bid';

export interface CalendarDecisionPrompt {
  id: string;
  type: ImportantDecisionType;
  date: string;
  title: string;
  summary: string;
  offer?: JobOffer;
  nationalOffer?: NonNullable<SeasonState['nationalTeamJobOffers']>[number];
  incomingBidId?: string;
}

export interface CalendarAdvanceOptions {
  pauseOnDecisions?: boolean;
  skipMatchIds?: string[];
  handledDecisionDates?: Set<string>;
}

export interface CalendarAdvanceStepResult {
  save: CareerSave;
  processedDate: string;
  done: boolean;
  pausedReason:
    | 'none'
    | 'human_match'
    | 'important_decision'
    | 'target_reached';
  pendingMatchFixture?: MatchFixture;
  pendingDecision?: CalendarDecisionPrompt;
}

export interface NationalTeamDefinition {
  id: string;
  name: string;
  countryNationality: string;
  confederation: 'CONMEBOL' | 'UEFA' | 'CONCACAF' | 'CAF' | 'AFC';
  reputation: number;
}

export const NATIONAL_TEAMS_CATALOG: NationalTeamDefinition[] = [
  { id: 'nt_bra', name: 'Seleção Brasileira', countryNationality: 'Brasil', confederation: 'CONMEBOL', reputation: 93 },
  { id: 'nt_arg', name: 'Seleção Argentina', countryNationality: 'Argentina', confederation: 'CONMEBOL', reputation: 94 },
  { id: 'nt_uru', name: 'Seleção Uruguaia', countryNationality: 'Uruguai', confederation: 'CONMEBOL', reputation: 86 },
  { id: 'nt_col', name: 'Seleção Colombiana', countryNationality: 'Colômbia', confederation: 'CONMEBOL', reputation: 84 },
  { id: 'nt_fra', name: 'Seleção Francesa', countryNationality: 'França', confederation: 'UEFA', reputation: 93 },
  { id: 'nt_esp', name: 'Seleção Espanhola', countryNationality: 'Espanha', confederation: 'UEFA', reputation: 92 },
  { id: 'nt_eng', name: 'Seleção Inglesa', countryNationality: 'Inglaterra', confederation: 'UEFA', reputation: 91 },
  { id: 'nt_ger', name: 'Seleção Alemã', countryNationality: 'Alemanha', confederation: 'UEFA', reputation: 89 },
  { id: 'nt_ita', name: 'Seleção Italiana', countryNationality: 'Itália', confederation: 'UEFA', reputation: 88 },
  { id: 'nt_por', name: 'Seleção Portuguesa', countryNationality: 'Portugal', confederation: 'UEFA', reputation: 90 },
  { id: 'nt_usa', name: 'Seleção dos EUA', countryNationality: 'Estados Unidos', confederation: 'CONCACAF', reputation: 79 },
];

export function isImportantFixtureForClub(
  fx: MatchFixture,
  club: Club | undefined
): boolean {
  if (!fx) return false;
  const label = `${fx.roundLabel || ''} ${fx.competitionName || ''}`.toLowerCase();
  const cid = fx.competitionId.toLowerCase();
  if (
    label.includes('final') ||
    label.includes('semi') ||
    label.includes('quarta') ||
    label.includes('oitava')
  ) {
    return true;
  }
  if (
    cid === 'libertadores' ||
    cid === 'libertadores_ko' ||
    cid === 'champions' ||
    cid === 'champions_ko' ||
    cid === 'mundial' ||
    cid === 'mundial_ko' ||
    cid === 'intercontinental' ||
    cid.includes('supercopa') ||
    cid.includes('recopa')
  ) {
    return true;
  }
  if (club) {
    const oppId = fx.homeClubId === club.id ? fx.awayClubId : fx.homeClubId;
    if (club.rivals?.includes(oppId)) return true;
  }
  return false;
}

export function generateNationalTeamOffers(
  coach: CoachProfile,
  currentDate: string
): NonNullable<SeasonState['nationalTeamJobOffers']> {
  const minRep = coach.reputationScore >= 78 ? 82 : coach.reputationScore >= 68 ? 75 : 999;
  if (minRep === 999 && coach.careerStats.titles === 0) return [];
  return NATIONAL_TEAMS_CATALOG.filter(
    (nt) => nt.id !== coach.nationalTeamId && nt.reputation <= Math.max(84, coach.reputationScore + 10)
  )
    .slice(0, 3)
    .map((nt, idx) => ({
      id: `nt_offer_${nt.id}_${currentDate}_${idx}`,
      countryId: nt.id,
      countryName: nt.name,
      confederation: nt.confederation,
      reputation: nt.reputation,
      monthlySalary: Math.round((nt.reputation * 3800) / 1000) * 1000,
      date: currentDate,
    }));
}

export function buildNationalTeamSquad(
  nationalTeamId: string,
  allPlayers: Player[]
): Player[] {
  const nt = NATIONAL_TEAMS_CATALOG.find((n) => n.id === nationalTeamId);
  if (!nt) return [];
  const pool = allPlayers
    .filter((p) => p.nationality.toLowerCase() === nt.countryNationality.toLowerCase())
    .sort((a, b) => b.overall - a.overall);
  const gks = pool.filter((p) => p.primaryPosition === 'GOL').slice(0, 3);
  const defs = pool
    .filter((p) => p.primaryPosition === 'ZAG' || p.primaryPosition === 'LD' || p.primaryPosition === 'LE')
    .slice(0, 8);
  const mids = pool
    .filter((p) => p.primaryPosition === 'VOL' || p.primaryPosition === 'MC' || p.primaryPosition === 'MEI')
    .slice(0, 7);
  const atts = pool
    .filter((p) => p.primaryPosition === 'PD' || p.primaryPosition === 'PE' || p.primaryPosition === 'ATA')
    .slice(0, 5);
  const chosen = [...gks, ...defs, ...mids, ...atts];
  const chosenSet = new Set(chosen.map((p) => p.id));
  for (const p of pool) {
    if (chosen.length >= 23) break;
    if (!chosenSet.has(p.id)) {
      chosen.push(p);
      chosenSet.add(p.id);
    }
  }
  return chosen;
}

export function acceptNationalTeamOfferInSave(
  save: CareerSave,
  offer: NonNullable<SeasonState['nationalTeamJobOffers']>[number]
): CareerSave {
  const closedNtHistory = save.coach.jobHistory.map((j) =>
    j.endDate === null && j.entityType === 'national_team'
      ? { ...j, endDate: save.currentDate, leaveReason: 'Mudança de seleção' }
      : j
  );
  const newNtJob = {
    id: `job_nt_${Date.now()}`,
    entityType: 'national_team' as const,
    entityId: offer.countryId,
    entityName: offer.countryName,
    countryName: offer.confederation,
    startDate: save.currentDate,
    endDate: null,
    leaveReason: null,
    matches: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    titlesWon: 0,
  };
  return {
    ...save,
    coach: {
      ...save.coach,
      nationalTeamId: offer.countryId,
      jobHistory: [newNtJob, ...closedNtHistory],
    },
    seasonState: save.seasonState
      ? {
          ...save.seasonState,
          nationalTeamJobOffers: (save.seasonState.nationalTeamJobOffers || []).filter(
            (o) => o.id !== offer.id
          ),
        }
      : save.seasonState,
    news: [
      {
        id: `news_nt_${Date.now()}`,
        date: save.currentDate,
        category: 'Carreira' as const,
        title: `${save.coach.name} assume a ${offer.countryName}!`,
        summary: `Novo ciclo na Data FIFA pela ${offer.confederation} com salário de ${formatCurrency(offer.monthlySalary)}/mês.`,
        read: false,
      },
      ...save.news,
    ].slice(0, 35),
  };
}

export function evaluateBoardStatusAfterHumanMatches(
  save: CareerSave,
  previousPlayedIds: Set<string>,
  targetDate: string
): { save: CareerSave; fired: boolean; ultimatum: boolean } {
  if (!save.currentClubId || !save.seasonState) {
    return { save, fired: false, ultimatum: false };
  }
  const club = save.clubs.find((c) => c.id === save.currentClubId);
  if (!club) return { save, fired: false, ultimatum: false };

  const newlyPlayedForUser = save.seasonState.fixtures.filter(
    (f) =>
      f.played &&
      !previousPlayedIds.has(f.id) &&
      (f.homeClubId === club.id || f.awayClubId === club.id)
  );
  if (newlyPlayedForUser.length === 0) {
    return { save, fired: false, ultimatum: false };
  }

  let conf = save.coach.boardConfidence ?? club.boardConfidence ?? 72;
  let poorStreak = save.coach.consecutivePoorResults ?? 0;
  let matchesAdd = 0;
  let winsAdd = 0;
  let drawsAdd = 0;
  let lossesAdd = 0;
  let gfAdd = 0;
  let gaAdd = 0;

  newlyPlayedForUser.forEach((fx) => {
    const isHome = fx.homeClubId === club.id;
    const ug = (isHome ? fx.homeGoals : fx.awayGoals) ?? 0;
    const og = (isHome ? fx.awayGoals : fx.homeGoals) ?? 0;
    matchesAdd += 1;
    gfAdd += ug;
    gaAdd += og;
    if (ug > og) {
      winsAdd += 1;
      poorStreak = 0;
      conf = Math.min(100, conf + 3);
    } else if (ug === og) {
      drawsAdd += 1;
      conf = Math.max(10, Math.min(100, conf - (isHome ? 1 : 0)));
    } else {
      lossesAdd += 1;
      poorStreak += 1;
      conf = Math.max(5, conf - (isHome ? 5 : 3));
    }
  });

  const nextClubs = save.clubs.map((c) =>
    c.id === club.id ? { ...c, boardConfidence: conf } : c
  );

  const updatedCoach: CoachProfile = {
    ...save.coach,
    boardConfidence: conf,
    consecutivePoorResults: poorStreak,
    careerStats: {
      ...save.coach.careerStats,
      matches: save.coach.careerStats.matches + matchesAdd,
      wins: save.coach.careerStats.wins + winsAdd,
      draws: save.coach.careerStats.draws + drawsAdd,
      losses: save.coach.careerStats.losses + lossesAdd,
      goalsFor: save.coach.careerStats.goalsFor + gfAdd,
      goalsAgainst: save.coach.careerStats.goalsAgainst + gaAdd,
    },
    jobHistory: save.coach.jobHistory.map((j) =>
      j.endDate === null && j.entityId === club.id
        ? {
            ...j,
            matches: j.matches + matchesAdd,
            wins: j.wins + winsAdd,
            draws: j.draws + drawsAdd,
            losses: j.losses + lossesAdd,
            goalsFor: j.goalsFor + gfAdd,
            goalsAgainst: j.goalsAgainst + gaAdd,
          }
        : j
    ),
  };

  // Trigger firing when board confidence collapses
  if (conf <= 14 || poorStreak >= 7) {
    const firedHistory = updatedCoach.jobHistory.map((j) =>
      j.endDate === null && j.entityId === club.id
        ? { ...j, endDate: targetDate, leaveReason: 'Demitido pela diretoria' }
        : j
    );
    const nextRep = Math.max(35, updatedCoach.reputationScore - 4);
    const firedCoach: CoachProfile = {
      ...updatedCoach,
      reputationScore: nextRep,
      boardConfidence: 65,
      consecutivePoorResults: 0,
      jobHistory: firedHistory,
    };
    const nextOffers = generateJobOffersForCoach(firedCoach, nextClubs, targetDate, club.id);
    const firedSave: CareerSave = {
      ...save,
      currentClubId: null,
      tactics: buildDefaultTacticsForClub(null, save.players),
      staff: ensureCompleteStaff(save.staff, firedCoach.nationality),
      clubs: nextClubs,
      coach: firedCoach,
      jobOffers: nextOffers,
      news: [
        {
          id: `news_fired_${club.id}_${targetDate}`,
          date: targetDate,
          category: 'Carreira' as const,
          title: `DEMISSÃO: ${club.name} encerra ciclo de ${firedCoach.name}`,
          summary: `Após sequência de resultados abaixo do esperado (confiança em ${conf}%), a diretoria optou pela troca no comando técnico.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    };
    return { save: firedSave, fired: true, ultimatum: false };
  }

  return {
    save: {
      ...save,
      clubs: nextClubs,
      coach: updatedCoach,
    },
    fired: false,
    ultimatum: conf <= 26,
  };
}

export function renewCoachContractInSave(
  save: CareerSave,
  yearsToAdd = 2
): CareerSave {
  if (!save.currentClubId) return save;
  const club = save.clubs.find((c) => c.id === save.currentClubId);
  const currentYear = Number(save.currentDate.slice(0, 4)) || 2027;
  const baseSalary = save.coach.contractSalaryMonthly || 35000;
  const newSalary = Math.round((baseSalary * 1.15) / 1000) * 1000;
  const newEndYear = Math.max(currentYear + yearsToAdd, (save.coach.contractEndYear || currentYear) + yearsToAdd);
  return {
    ...save,
    coach: {
      ...save.coach,
      contractSalaryMonthly: newSalary,
      contractEndYear: newEndYear,
      boardConfidence: Math.min(100, (save.coach.boardConfidence ?? 72) + 8),
    },
    clubs: save.clubs.map((c) =>
      c.id === save.currentClubId
        ? { ...c, boardConfidence: Math.min(100, c.boardConfidence + 8) }
        : c
    ),
    news: [
      {
        id: `news_coach_renew_${Date.now()}`,
        date: save.currentDate,
        category: 'Carreira' as const,
        title: `${save.coach.name} renova com ${club?.name || 'clube'} até ${newEndYear}`,
        summary: `Novo contrato assinado com salário de ${formatCurrency(newSalary)}/mês.`,
        read: false,
      },
      ...save.news,
    ].slice(0, 35),
  };
}

export function findNextEventDate(
  save: CareerSave,
  fromDate: string
): string {
  const ss = save.seasonState;
  if (!ss) return addDaysISO(fromDate, 7);
  const humanClubIds = new Set(
    getHumanCoaches(save)
      .map((h) => h.currentClubId)
      .filter((id): id is string => Boolean(id))
  );
  const futureMatch = ss.fixtures
    .filter(
      (f) =>
        !f.played &&
        f.date > fromDate &&
        (humanClubIds.size === 0 || humanClubIds.has(f.homeClubId) || humanClubIds.has(f.awayClubId))
    )
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  if (futureMatch) return futureMatch.date;

  const anyFuture = ss.fixtures
    .filter((f) => !f.played && f.date > fromDate)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  return anyFuture ? anyFuture.date : addDaysISO(fromDate, 7);
}

/**
 * Advances the career calendar by exactly 1 day towards `targetDate`.
 * Guarantees:
 * - Never overshoots `targetDate`
 * - Never duplicates fixtures or events
 * - Respects simulation modes (`stop_on_club_match`, `watch_important`, `auto_all`)
 * - Evaluates board confidence / firing, contract expiry, and job / national team offers.
 */
export function advanceCalendarStep(
  save: CareerSave,
  targetDate: string,
  mode: CalendarSimulationMode,
  options: CalendarAdvanceOptions = {}
): CalendarAdvanceStepResult {
  if (!save.seasonState || save.currentDate >= targetDate) {
    return {
      save,
      processedDate: save.currentDate,
      done: true,
      pausedReason: 'target_reached',
    };
  }

  const nextDate = addDaysISO(save.currentDate, 1);
  if (nextDate > targetDate) {
    return {
      save,
      processedDate: save.currentDate,
      done: true,
      pausedReason: 'target_reached',
    };
  }

  const ss = save.seasonState;
  const humanClubIds = new Set(
    getHumanCoaches(save)
      .map((h) => h.currentClubId)
      .filter((id): id is string => Boolean(id))
  );
  const clubsMap = new Map(save.clubs.map((c) => [c.id, c]));

  // Check if any human club has an unplayed match on nextDate (or today <= nextDate)
  const humanFixturesDue = ss.fixtures
    .filter(
      (f) =>
        !f.played &&
        f.date <= nextDate &&
        !(options.skipMatchIds || []).includes(f.id) &&
        (humanClubIds.has(f.homeClubId) || humanClubIds.has(f.awayClubId))
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const shouldStopForMatch = humanFixturesDue.find((fx) => {
    if (mode === 'auto_all') return false;
    if (mode === 'stop_on_club_match') return true;
    const hClub = clubsMap.get(fx.homeClubId);
    const aClub = clubsMap.get(fx.awayClubId);
    const userClub = humanClubIds.has(fx.homeClubId) ? hClub : aClub;
    return isImportantFixtureForClub(fx, userClub);
  });

  if (shouldStopForMatch) {
    // Advance up to match date WITHOUT playing the human match itself
    const matchDay = shouldStopForMatch.date < nextDate ? save.currentDate : nextDate;
    const skipIds = humanFixturesDue
      .filter((f) => f.date === matchDay)
      .map((f) => f.id);
    const preAdvanced =
      matchDay > save.currentDate
        ? advanceCalendarToDate(save, ss, matchDay, shouldStopForMatch.id, {
            skipSameDate: true,
            skipMatchIds: skipIds,
          })
        : save;
    return {
      save: preAdvanced,
      processedDate: preAdvanced.currentDate,
      done: true,
      pausedReason: 'human_match',
      pendingMatchFixture: shouldStopForMatch,
    };
  }

  const prevPlayedIds = new Set(
    ss.fixtures.filter((f) => f.played).map((f) => f.id)
  );
  const prevOfferCount = ss.incomingOffers?.length || 0;

  // Advance exactly 1 day (simulating all fixtures on nextDate, training, economy, rollovers)
  let stepped = advanceCalendarToDate(save, ss, nextDate, undefined, {
    skipMatchIds: options.skipMatchIds,
  });

  // Evaluate board confidence / firing for simulated human club matches in auto_all / watch_important
  const boardEval = evaluateBoardStatusAfterHumanMatches(stepped, prevPlayedIds, nextDate);
  stepped = boardEval.save;

  if (boardEval.fired && options.pauseOnDecisions !== false) {
    return {
      save: stepped,
      processedDate: nextDate,
      done: true,
      pausedReason: 'important_decision',
      pendingDecision: {
        id: `dec_fired_${nextDate}`,
        type: 'coach_fired',
        date: nextDate,
        title: 'Demitido pela Diretoria',
        summary: `A diretoria encerrou seu contrato após a sequência recente de resultados. Novas propostas estão disponíveis na Central de Empregos.`,
      },
    };
  }

  const dayNum = Number(nextDate.slice(8, 10)) || 1;
  const monthNum = Number(nextDate.slice(5, 7)) || 1;
  const yrNum = Number(nextDate.slice(0, 4)) || 2027;

  if (options.pauseOnDecisions !== false && !options.handledDecisionDates?.has(nextDate)) {
    // 1) Board ultimatum warning
    if (boardEval.ultimatum && dayNum % 7 === 0) {
      return {
        save: stepped,
        processedDate: nextDate,
        done: true,
        pausedReason: 'important_decision',
        pendingDecision: {
          id: `dec_ult_${nextDate}`,
          type: 'board_ultimatum',
          date: nextDate,
          title: 'Ultimato da Diretoria',
          summary: `A confiança da diretoria caiu para ${stepped.coach.boardConfidence ?? 25}%. Melhore os resultados imediatamente para evitar a demissão.`,
        },
      };
    }

    // 2) Coach contract renewal window (November/December of expiry year)
    const contractEnd = stepped.coach.contractEndYear || yrNum + 2;
    if (stepped.currentClubId && contractEnd <= yrNum && (monthNum === 11 || monthNum === 12) && dayNum === 10) {
      const club = stepped.clubs.find((c) => c.id === stepped.currentClubId);
      return {
        save: stepped,
        processedDate: nextDate,
        done: true,
        pausedReason: 'important_decision',
        pendingDecision: {
          id: `dec_renew_${nextDate}`,
          type: 'contract_renewal',
          date: nextDate,
          title: `Renovação de Contrato · ${club?.shortName || 'Clube'}`,
          summary: `Seu vínculo termina no fim de ${contractEnd}. A diretoria oferece extensão até ${contractEnd + 2} com reajuste salarial.`,
        },
      };
    }

    // 3) New incoming transfer bid on user squad (when user squad gets a bid while advancing)
    const curOffers = stepped.seasonState?.incomingOffers || [];
    if (curOffers.length > prevOfferCount && mode !== 'auto_all') {
      const latest = curOffers[0];
      return {
        save: stepped,
        processedDate: nextDate,
        done: true,
        pausedReason: 'important_decision',
        pendingDecision: {
          id: `dec_bid_${latest.id}`,
          type: 'transfer_bid',
          date: nextDate,
          title: `Proposta por ${latest.playerName}`,
          summary: `${latest.buyerClubName} formalizou proposta de ${formatCurrency(latest.offerAmount)} por ${latest.playerName}.`,
          incomingBidId: latest.id,
        },
      };
    }

    // 4) Monthly check for external club offers or National Team call-up for high-rep coach
    if (dayNum === 15 && (monthNum === 1 || monthNum === 6 || monthNum === 12)) {
      if (!stepped.coach.nationalTeamId && stepped.coach.reputationScore >= 72) {
        const ntOffers = generateNationalTeamOffers(stepped.coach, nextDate);
        if (ntOffers.length > 0 && Math.random() < 0.35) {
          stepped = {
            ...stepped,
            seasonState: stepped.seasonState
              ? {
                  ...stepped.seasonState,
                  nationalTeamJobOffers: ntOffers,
                }
              : stepped.seasonState,
          };
          return {
            save: stepped,
            processedDate: nextDate,
            done: true,
            pausedReason: 'important_decision',
            pendingDecision: {
              id: `dec_nt_${ntOffers[0].id}`,
              type: 'national_team_offer',
              date: nextDate,
              title: `Convite de Seleção: ${ntOffers[0].countryName}`,
              summary: `A federação (${ntOffers[0].confederation}) convidou ${stepped.coach.name} para comandar a ${ntOffers[0].countryName} paralelamente ou em dedicação exclusiva.`,
              nationalOffer: ntOffers[0],
            },
          };
        }
      }

      if (stepped.currentClubId && stepped.coach.reputationScore >= 74 && Math.random() < 0.25) {
        const clubOffers = generateJobOffersForCoach(
          stepped.coach,
          stepped.clubs,
          nextDate,
          stepped.currentClubId
        );
        if (clubOffers.length > 0) {
          return {
            save: { ...stepped, jobOffers: clubOffers },
            processedDate: nextDate,
            done: true,
            pausedReason: 'important_decision',
            pendingDecision: {
              id: `dec_job_${clubOffers[0].id}`,
              type: 'club_job_offer',
              date: nextDate,
              title: `Proposta de Clube: ${clubOffers[0].clubName}`,
              summary: `${clubOffers[0].clubName} (${clubOffers[0].divisionName}) convidou você para assumir o comando técnico.`,
              offer: clubOffers[0],
            },
          };
        }
      }
    }
  }

  const reachedTarget = nextDate >= targetDate;
  return {
    save: stepped,
    processedDate: nextDate,
    done: reachedTarget,
    pausedReason: reachedTarget ? 'target_reached' : 'none',
  };
}

/**
 * Synchronous multi-day runner (ideal for deterministic verification tests or fast simulation batches).
 * Hard-clamped: never exceeds `targetDate`.
 */
export function runCalendarAdvanceUntil(
  save: CareerSave,
  targetDate: string,
  mode: CalendarSimulationMode = 'auto_all',
  options: CalendarAdvanceOptions & { maxDaysSafety?: number } = {}
): CalendarAdvanceStepResult {
  const maxDays = options.maxDaysSafety ?? 400;
  let current = save;
  let lastResult: CalendarAdvanceStepResult = {
    save,
    processedDate: save.currentDate,
    done: true,
    pausedReason: 'target_reached',
  };

  for (let i = 0; i < maxDays; i++) {
    if (current.currentDate >= targetDate) break;
    lastResult = advanceCalendarStep(current, targetDate, mode, options);
    current = lastResult.save;
    if (lastResult.done) break;
  }

  return lastResult;
}

/**
 * Simulates a friendly / international match for the human-managed Seleção Nacional.
 */
export function simulateNationalTeamMatch(
  save: CareerSave
): { save: CareerSave; summary: string } | null {
  if (!save.coach.nationalTeamId) return null;
  const myNt = NATIONAL_TEAMS_CATALOG.find((n) => n.id === save.coach.nationalTeamId);
  if (!myNt) return null;
  const opponents = NATIONAL_TEAMS_CATALOG.filter((n) => n.id !== myNt.id);
  const opp = opponents[Math.floor(Math.random() * opponents.length)];
  const mySquad = buildNationalTeamSquad(myNt.id, save.players);
  const oppSquad = buildNationalTeamSquad(opp.id, save.players);

  const myStrength =
    mySquad.length > 0
      ? mySquad.slice(0, 11).reduce((s, p) => s + p.overall, 0) / Math.min(11, mySquad.length)
      : myNt.reputation;
  const oppStrength =
    oppSquad.length > 0
      ? oppSquad.slice(0, 11).reduce((s, p) => s + p.overall, 0) / Math.min(11, oppSquad.length)
      : opp.reputation;

  const diff = (myStrength - oppStrength) / 14;
  const myGoals = Math.max(0, Math.round(1.4 + diff + (Math.random() - 0.35) * 2.2));
  const oppGoals = Math.max(0, Math.round(1.2 - diff + (Math.random() - 0.4) * 2.1));

  const win = myGoals > oppGoals ? 1 : 0;
  const draw = myGoals === oppGoals ? 1 : 0;
  const loss = myGoals < oppGoals ? 1 : 0;

  const summary = `Data FIFA: ${myNt.name} ${myGoals} x ${oppGoals} ${opp.name}`;
  const updatedCoach: CoachProfile = {
    ...save.coach,
    reputationScore: Math.min(100, save.coach.reputationScore + (win ? 1 : 0)),
    careerStats: {
      ...save.coach.careerStats,
      matches: save.coach.careerStats.matches + 1,
      wins: save.coach.careerStats.wins + win,
      draws: save.coach.careerStats.draws + draw,
      losses: save.coach.careerStats.losses + loss,
      goalsFor: save.coach.careerStats.goalsFor + myGoals,
      goalsAgainst: save.coach.careerStats.goalsAgainst + oppGoals,
    },
    jobHistory: save.coach.jobHistory.map((j) =>
      j.endDate === null && j.entityType === 'national_team'
        ? {
            ...j,
            matches: j.matches + 1,
            wins: j.wins + win,
            draws: j.draws + draw,
            losses: j.losses + loss,
            goalsFor: j.goalsFor + myGoals,
            goalsAgainst: j.goalsAgainst + oppGoals,
          }
        : j
    ),
  };

  return {
    summary,
    save: {
      ...save,
      coach: updatedCoach,
      news: [
        {
          id: `news_nt_match_${Date.now()}`,
          date: save.currentDate,
          category: 'Mundo' as const,
          title: summary,
          summary: `${mySquad.slice(0, 3).map((p) => p.name).join(', ')} lideraram a seleção em campo.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    },
  };
}
