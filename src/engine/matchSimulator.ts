import {
  CareerSave,
  Club,
  LeagueStandingRow,
  MatchEvent,
  MatchFixture,
  MilestoneNotification,
  NewsItem,
  Player,
  PlayerCareerRecord,
  SeasonState,
  StaffMember,
  TacticsConfig,
} from '../types/game';
import { addDaysISO, formatCurrency } from '../utils/formatters';
import { DIVISIONS } from '../data/countriesAndLeagues';
const DIVISION_BY_ID = new Map(DIVISIONS.map((d) => [d.id, d]));
import { evaluatePositionAdaptation } from '../utils/tacticsHelpers';
import {
  ACTIVE_ESTADUAIS_CONFIG,
  buildLibertadoresGroupStage,
  buildSeededKnockoutDraw,
  buildSeededPairs,
  buildSeededPotCupPairs,
  buildSingleLegTieFixtures,
  buildSulAmericanaGroupStage,
  buildTwoLeggedTieFixtures,
  clampMinDate,
  CONMEBOL_COUNTRIES,
  hashStringSeed,
  isEuroSaudiCompetition,
  isEuroSaudiCountry,
  NATIONAL_CUPS_CONFIG,
  resolveFixtureScheduleConflicts,
  rolloverTrackSeason,
  sortStandingsRows,
} from './seasonEngine';
import { getHumanCoaches } from '../utils/multiCoach';
import { evolvePlayersAfterMatches } from '../utils/playerEvolution';
import { getCompetitionCardRule, getRefereeForFixture } from '../data/referees';
import { getEffectiveCompetitionRules } from '../data/competitionFormats';
import {
  applyFolgaRestDay,
  assessClubFinancialHealth,
  calculateClubWeeklyExpenses,
  computeClubMonthlyMediaAndCommercialRevenue,
  computeClubSustainableWageCap,
  executeWeeklyTrainingSession,
  getClubTrainingSchedule,
  getClubTrainingWeekState,
  isPlayerSuspendedForCompetition,
  resolveTrainingPlanForDate,
  TRAINING_DAY_PLAN_LABELS,
} from '../utils/financeAndTraining';
import { canonicalizeTrophyName, extractYearFromDateOrName } from '../utils/trophyHelpers';
import { runWeeklyMarketAndTransferRequests } from '../utils/transferEngine';
import { runPeriodicAIClubMaintenance } from './aiClubDirector';
import {
  applyCareerStatDeltaAndCheckMilestones,
  creditTitleToSquadPlayers,
} from './careerRecordsEngine';

export interface LiveMatchPlan {
  mentality: 'Defensivo' | 'Equilibrado' | 'Ofensivo' | 'Tudo ou Nada';
  activeStarters: { player: Player; effectiveness: number }[];
  activeBench: Player[];
  subsUsed: number;
}

function getClubBestStrengthFromList(
  clubSquad: Player[],
  competitionId?: string,
  isPreSorted = false
): {
  att: number;
  mid: number;
  def: number;
  gk: number;
  lineup: Player[];
} {
  const squad = clubSquad.filter(
    (p) =>
      p.injuryDaysLeft <= 0 &&
      !isPlayerSuspendedForCompetition(p, competitionId) &&
      (p.fatigueRestMatches ?? 0) <= 0
  );
  if (!isPreSorted) {
    squad.sort((a, b) => b.overall - a.overall);
  }

  const gk = squad.find((p) => p.primaryPosition === 'GOL') || squad[0];
  const outfield = squad.filter((p) => p.id !== gk?.id).slice(0, 10);
  const lineup = gk ? [gk, ...outfield] : outfield;

  const avg = (arr: Player[], fallback: number) =>
    arr.length > 0
      ? arr.reduce((s, p) => s + p.overall * (0.75 + (p.fitness / 100) * 0.25), 0) / arr.length
      : fallback;

  const defs = outfield.filter((p) => ['ZAG', 'LD', 'LE', 'VOL'].includes(p.primaryPosition));
  const mids = outfield.filter((p) => ['VOL', 'MC', 'MEI'].includes(p.primaryPosition));
  const atts = outfield.filter((p) => ['ATA', 'PD', 'PE', 'MEI'].includes(p.primaryPosition));

  const base = avg(lineup, 64);
  return {
    gk: gk ? gk.overall : base,
    def: avg(defs, base),
    mid: avg(mids, base),
    att: avg(atts, base),
    lineup,
  };
}

function getClubBestStrength(
  clubId: string,
  players: Player[],
  competitionId?: string
): {
  att: number;
  mid: number;
  def: number;
  gk: number;
  lineup: Player[];
} {
  return getClubBestStrengthFromList(
    players.filter((p) => p.clubId === clubId),
    competitionId
  );
}

export function getStrengthFromUserTactics(
  tactics: TacticsConfig,
  players: Player[],
  mentalityOverride?: LiveMatchPlan['mentality']
): { att: number; mid: number; def: number; gk: number; lineup: Player[] } {
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const lineup: Player[] = [];
  let gk = 68;
  const defs: number[] = [];
  const mids: number[] = [];
  const atts: number[] = [];
  const instructions = tactics.playerInstructions || {};

  for (const slot of tactics.starters) {
    const p = playerMap.get(slot.playerId);
    if (!p) continue;
    lineup.push(p);
    const { adaptationPercent } = evaluatePositionAdaptation(p, slot.assignedRole);
    const fatigueFactor = 0.72 + (p.fitness / 100) * 0.28;
    const moraleFactor = 0.94 + (p.morale / 100) * 0.1;
    let effOvr = p.overall * (adaptationPercent / 100) * fatigueFactor * moraleFactor;
    const instr = instructions[p.id];
    if (instr === 'Criar Jogo') effOvr *= 1.02;

    if (slot.assignedRole === 'GOL') {
      gk = effOvr;
    } else if (['ZAG', 'LD', 'LE'].includes(slot.assignedRole)) {
      const defMult = instr === 'Guardar Posição' || instr === 'Marcar Pressão' ? 1.04 : instr === 'Avançar Mais' ? 0.97 : 1;
      defs.push(effOvr * defMult);
      if (instr === 'Avançar Mais') atts.push(effOvr * 0.92);
    } else if (['VOL', 'MC', 'MEI'].includes(slot.assignedRole)) {
      const midMult = instr === 'Criar Jogo' ? 1.03 : instr === 'Marcar Pressão' ? 1.02 : 1;
      mids.push(effOvr * midMult);
      if (instr === 'Chegar na Área' || instr === 'Avançar Mais') atts.push(effOvr * 0.96);
      if (instr === 'Guardar Posição' || instr === 'Marcar Pressão') defs.push(effOvr * 0.95);
    } else {
      const attMult = instr === 'Avançar Mais' || instr === 'Chegar na Área' ? 1.04 : instr === 'Guardar Posição' ? 0.96 : 1;
      atts.push(effOvr * attMult);
    }
  }

  const avgNums = (arr: number[], fb: number) =>
    arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : fb;
  const base = avgNums([...defs, ...mids, ...atts], 66);

  const mentality = mentalityOverride || tactics.mentality;
  let attBonus = mentality === 'Tudo ou Nada' ? 6 : mentality === 'Ofensivo' ? 3 : mentality === 'Defensivo' ? -3 : 0;
  let defBonus = mentality === 'Defensivo' ? 4 : mentality === 'Tudo ou Nada' ? -5 : mentality === 'Ofensivo' ? -2 : 0;
  let midBonus = 0;

  if (tactics.attackingBehavior === 'Posse de Bola') {
    midBonus += 2.2;
    attBonus += 0.8;
  } else if (tactics.attackingBehavior === 'Contra-Ataque') {
    defBonus += 1.6;
    attBonus += 1.4;
  } else if (tactics.attackingBehavior === 'Ataque Pelas Pontas') {
    attBonus += tactics.width === 'Aberto' ? 2.4 : 1.5;
  } else if (tactics.attackingBehavior === 'Ataque Direto') {
    attBonus += 1.8;
    midBonus -= 0.8;
  }

  if (tactics.defensiveBehavior === 'Pressão Alta') {
    midBonus += 1.8;
    defBonus += 1.2;
  } else if (tactics.defensiveBehavior === 'Bloco Baixo') {
    defBonus += 2.6;
    attBonus -= 1.2;
  } else if (tactics.defensiveBehavior === 'Linha Alta') {
    midBonus += 1.2;
    defBonus += 0.8;
  } else if (tactics.defensiveBehavior === 'Compacto') {
    defBonus += 1.4;
    midBonus += 0.9;
  }

  if (tactics.width === 'Fechado') {
    midBonus += 1.2;
    defBonus += 0.8;
  } else if (tactics.width === 'Aberto') {
    attBonus += 1.0;
  }

  if (tactics.offsideTrap) {
    defBonus += 1.1;
  }

  if (tactics.formation === '3-4-3' || tactics.name.startsWith('3-4-3')) {
    attBonus += 1.5;
    midBonus += 0.8;
    defBonus -= 0.8;
  }

  return {
    gk,
    def: avgNums(defs, base) + defBonus,
    mid: avgNums(mids, base) + midBonus,
    att: avgNums(atts, base) + attBonus,
    lineup,
  };
}

function pickWeightedScorer(lineup: Player[]): { scorer: Player; assist?: Player } {
  const weighted = lineup.map((p) => {
    const weight =
      p.primaryPosition === 'ATA'
        ? 45
        : p.primaryPosition === 'PD' || p.primaryPosition === 'PE'
        ? 28
        : p.primaryPosition === 'MEI'
        ? 22
        : p.primaryPosition === 'MC' || p.primaryPosition === 'VOL'
        ? 10
        : p.primaryPosition === 'GOL'
        ? 0.2
        : 4;
    return { p, weight };
  });
  const total = weighted.reduce((s, item) => s + item.weight, 0) || 1;
  let roll = Math.random() * total;
  let scorer = lineup[0];
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      scorer = item.p;
      break;
    }
  }
  const assistPool = lineup.filter((p) => p.id !== scorer?.id && p.primaryPosition !== 'GOL');
  const assist =
    assistPool.length > 0 && Math.random() < 0.72
      ? assistPool[Math.floor(Math.random() * assistPool.length)]
      : undefined;
  return { scorer, assist };
}

export type StrengthSnapshot = { att: number; mid: number; def: number; gk: number; lineup: Player[] };

export function simulateMatchInstant(
  fixture: MatchFixture,
  clubs: Club[],
  players: Player[],
  userClubId?: string | null,
  userTactics?: TacticsConfig,
  clubsMapOpt?: Map<string, Club>,
  playersByClubOpt?: Map<string, Player[]>,
  userStrengthOpt?: StrengthSnapshot,
  humanTacticsByClub?: Map<string, { tactics: TacticsConfig; strength: StrengthSnapshot }>,
  skipTextDescriptions = false
): MatchFixture {
  const homeClub = clubsMapOpt
    ? clubsMapOpt.get(fixture.homeClubId)
    : clubs.find((c) => c.id === fixture.homeClubId);
  const awayClub = clubsMapOpt
    ? clubsMapOpt.get(fixture.awayClubId)
    : clubs.find((c) => c.id === fixture.awayClubId);
  if (!homeClub || !awayClub) return { ...fixture, played: true, homeGoals: 0, awayGoals: 0 };

  const homeHuman = humanTacticsByClub?.get(homeClub.id);
  const awayHuman = humanTacticsByClub?.get(awayClub.id);

  const referee = getRefereeForFixture(fixture);

  const homeStr = homeHuman
    ? homeHuman.strength
    : userClubId === homeClub.id && userTactics
      ? userStrengthOpt || getStrengthFromUserTactics(userTactics, players)
      : playersByClubOpt
      ? getClubBestStrengthFromList(playersByClubOpt.get(homeClub.id) || [], fixture.competitionId, true)
      : getClubBestStrength(homeClub.id, players, fixture.competitionId);

  const awayStr = awayHuman
    ? awayHuman.strength
    : userClubId === awayClub.id && userTactics
      ? userStrengthOpt || getStrengthFromUserTactics(userTactics, players)
      : playersByClubOpt
      ? getClubBestStrengthFromList(playersByClubOpt.get(awayClub.id) || [], fixture.competitionId, true)
      : getClubBestStrength(awayClub.id, players, fixture.competitionId);

  const homeAttack = homeStr.att * 0.55 + homeStr.mid * 0.45 + 3.5;
  const awayDefense = awayStr.def * 0.65 + awayStr.gk * 0.35;

  const awayAttack = awayStr.att * 0.55 + awayStr.mid * 0.45;
  const homeDefense = homeStr.def * 0.65 + homeStr.gk * 0.35 + 2.5;

  const expectedHome = Math.max(0.35, Math.min(3.8, 1.25 + (homeAttack - awayDefense) * 0.065));
  const expectedAway = Math.max(0.3, Math.min(3.5, 1.05 + (awayAttack - homeDefense) * 0.065));

  const sampleGoals = (lambda: number) => {
    let g = 0;
    const step = lambda / 6;
    for (let i = 0; i < 6; i++) {
      if (Math.random() < step) g++;
    }
    return Math.min(7, g);
  };

  let homeGoals = sampleGoals(expectedHome);
  let awayGoals = sampleGoals(expectedAway);

  const isSingleLegKnockout = fixture.competitionKind === 'cup' && fixture.allowDraw !== true;
  const isFinalLabel =
    /\bfinal\b/i.test(fixture.roundLabel) && !/oitavas|quartas|semi/i.test(fixture.roundLabel);
  let wentToExtraTime = false;
  let homePenalties: number | undefined;
  let awayPenalties: number | undefined;
  let penaltyWinnerClubId: string | undefined;

  const events: MatchEvent[] = [];
  for (let i = 0; i < homeGoals; i++) {
    const { scorer, assist } = pickWeightedScorer(homeStr.lineup);
    if (scorer) {
      events.push({
        minute: 4 + Math.floor(Math.random() * 86),
        type: 'goal',
        teamSide: 'home',
        clubId: homeClub.id,
        playerName: scorer.name,
        assistName: assist?.name,
        description: skipTextDescriptions ? '' : `GOL! ${scorer.name} marca para o ${homeClub.shortName}!`,
      });
    }
  }
  for (let i = 0; i < awayGoals; i++) {
    const { scorer, assist } = pickWeightedScorer(awayStr.lineup);
    if (scorer) {
      events.push({
        minute: 4 + Math.floor(Math.random() * 86),
        type: 'goal',
        teamSide: 'away',
        clubId: awayClub.id,
        playerName: scorer.name,
        assistName: assist?.name,
        description: skipTextDescriptions ? '' : `GOL! ${scorer.name} marca para o ${awayClub.shortName}!`,
      });
    }
  }

  // Single-leg cup knockout tiebreaker (ET if final, then penalties)
  if (isSingleLegKnockout && homeGoals === awayGoals) {
    if (isFinalLabel) {
      wentToExtraTime = true;
      if (Math.random() < 0.28) {
        homeGoals++;
        const { scorer, assist } = pickWeightedScorer(homeStr.lineup);
        if (scorer) {
          events.push({
            minute: 95 + Math.floor(Math.random() * 24),
            type: 'goal',
            teamSide: 'home',
            clubId: homeClub.id,
            playerName: scorer.name,
            assistName: assist?.name,
            description: skipTextDescriptions ? '' : `GOL na prorrogação! ${scorer.name} (${homeClub.shortName})!`,
          });
        }
      }
      if (Math.random() < 0.25) {
        awayGoals++;
        const { scorer, assist } = pickWeightedScorer(awayStr.lineup);
        if (scorer) {
          events.push({
            minute: 95 + Math.floor(Math.random() * 24),
            type: 'goal',
            teamSide: 'away',
            clubId: awayClub.id,
            playerName: scorer.name,
            assistName: assist?.name,
            description: skipTextDescriptions ? '' : `GOL na prorrogação! ${scorer.name} (${awayClub.shortName})!`,
          });
        }
      }
    }

    if (homeGoals === awayGoals) {
      const repHome = homeClub.reputation || 70;
      const repAway = awayClub.reputation || 70;
      const homeWins = Math.random() < Math.max(0.3, Math.min(0.7, 0.5 + (repHome - repAway) * 0.008));
      const baseWin = 4 + Math.floor(Math.random() * 2);
      const baseLose = baseWin - 1 - (Math.random() < 0.35 ? 1 : 0);
      homePenalties = homeWins ? baseWin : Math.max(2, baseLose);
      awayPenalties = homeWins ? Math.max(2, baseLose) : baseWin;
      penaltyWinnerClubId = homeWins ? homeClub.id : awayClub.id;
    }
  }

  const strictFactor = 0.65 + referee.strictness * 0.06;
  const cardRule = getCompetitionCardRule(fixture.competitionId);

  for (let side = 0; side < 2; side++) {
    const lineup = side === 0 ? homeStr.lineup : awayStr.lineup;
    const clubId = side === 0 ? homeClub.id : awayClub.id;
    const teamSide = side === 0 ? 'home' : 'away';
    for (let li = 0; li < lineup.length; li++) {
      const p = lineup[li];
      const posCardMult =
        p.primaryPosition === 'ZAG' || p.primaryPosition === 'VOL'
          ? 1.32
          : p.primaryPosition === 'LD' || p.primaryPosition === 'LE'
          ? 1.15
          : p.primaryPosition === 'GOL'
          ? 0.25
          : 0.92;
      const tempFactor = 0.8 + ((100 - (p.personality?.temperament ?? 70)) / 100) * 0.55;
      const yellowProb = Math.min(0.24, 0.075 * strictFactor * posCardMult * tempFactor);

      if (Math.random() < yellowProb) {
        const min1 = 6 + Math.floor(Math.random() * 68);
        events.push({
          minute: min1,
          type: 'yellow',
          teamSide,
          clubId: p.clubId || clubId,
          playerName: p.name,
          description: skipTextDescriptions ? '' : `Cartão amarelo para ${p.name} (Árbitro: ${referee.name})`,
        });

        const secondYellowProb = cardRule.twoYellowsIsRed ? 0.055 * strictFactor : 0;
        if (Math.random() < secondYellowProb) {
          const min2 = Math.min(90, min1 + 5 + Math.floor(Math.random() * (88 - min1)));
          events.push({
            minute: min2,
            type: 'red',
            isSecondYellow: true,
            suspensionMatches: 1,
            teamSide,
            clubId: p.clubId || clubId,
            playerName: p.name,
            description: skipTextDescriptions ? '' : `Segundo amarelo! Cartão vermelho para ${p.name}!`,
          });
        }
      } else if (Math.random() < 0.0045 * strictFactor * posCardMult * tempFactor) {
        const susp = Math.random() < 0.22 ? 2 : Math.max(1, cardRule.directRedBanMatches || 1);
        events.push({
          minute: 18 + Math.floor(Math.random() * 71),
          type: 'red',
          suspensionMatches: susp,
          teamSide,
          clubId: p.clubId || clubId,
          playerName: p.name,
          description: skipTextDescriptions ? '' : `Cartão vermelho direto! ${p.name} expulso por ${referee.name}!`,
        });
      }
    }
  }

  if (!skipTextDescriptions && events.length > 1) {
    events.sort((a, b) => a.minute - b.minute);
  }

  const financials = computeMatchdayFinancials({
    fixture,
    homeClub,
    awayClub,
    homeGoals,
    awayGoals,
    penaltyWinnerClubId,
  });

  return {
    ...fixture,
    played: true,
    homeGoals,
    awayGoals,
    homePenalties,
    awayPenalties,
    penaltyWinnerClubId,
    wentToExtraTime,
    attendance: financials.attendance,
    ticketRevenue: financials.ticketRevenue,
    homeMatchBonus: financials.homeMatchBonus,
    awayMatchBonus: financials.awayMatchBonus,
    refereeId: referee.id,
    refereeName: referee.name,
    refereeCountry: referee.nationality,
    refereeStrictness: referee.strictness,
    refereeStyle: referee.style,
    events,
  };
}

export function getCanonicalCompetitionId(competitionId: string): string {
  if (!competitionId) return 'other';
  if (competitionId.startsWith('bra_c_')) return 'bra_c';
  if (competitionId === 'bra_d_ko') return 'bra_d';
  if (competitionId.endsWith('_ko')) return competitionId.slice(0, -3);
  return competitionId;
}

function getPerMatchQuotaProfile(
  competitionId: string,
  round = 1,
  isKnockout = false
): {
  baseQuota: number;
  winBonus: number;
  drawBonus: number;
} {
  const canon = getCanonicalCompetitionId(competitionId);
  switch (canon) {
    case 'mundial':
      return isKnockout || round > 1
        ? { baseQuota: 0, winBonus: 0, drawBonus: 0 }
        : { baseQuota: 0, winBonus: 11_000_000, drawBonus: 5_500_000 };
    case 'champions':
      return isKnockout
        ? { baseQuota: 1_500_000, winBonus: 0, drawBonus: 0 }
        : { baseQuota: 0, winBonus: 5_200_000, drawBonus: 1_750_000 };
    case 'intercontinental':
    case 'uefa_supercup':
    case 'recopa_sulamericana':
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
      return { baseQuota: 850_000, winBonus: 450_000, drawBonus: 200_000 };
    case 'libertadores':
      return isKnockout
        ? { baseQuota: 520_000, winBonus: 450_000, drawBonus: 180_000 }
        : { baseQuota: 280_000, winBonus: 1_650_000, drawBonus: 120_000 };
    case 'europa_league':
      return isKnockout
        ? { baseQuota: 700_000, winBonus: 0, drawBonus: 0 }
        : { baseQuota: 0, winBonus: 1_800_000, drawBonus: 600_000 };
    case 'sul_americana':
      return isKnockout
        ? { baseQuota: 280_000, winBonus: 250_000, drawBonus: 100_000 }
        : { baseQuota: 150_000, winBonus: 600_000, drawBonus: 70_000 };
    case 'conference_league':
      return isKnockout
        ? { baseQuota: 450_000, winBonus: 0, drawBonus: 0 }
        : { baseQuota: 0, winBonus: 1_400_000, drawBonus: 480_000 };
    case 'pre_libertadores':
      return { baseQuota: 220_000, winBonus: 190_000, drawBonus: 80_000 };
    case 'copa_brasil': {
      const baseQuota = round >= 7 ? 600_000 : round >= 5 ? 360_000 : 180_000;
      const winBonus = round >= 7 ? 400_000 : 180_000;
      return { baseQuota, winBonus, drawBonus: 75_000 };
    }
    case 'eng_1':
      return { baseQuota: 720_000, winBonus: 260_000, drawBonus: 100_000 };
    case 'esp_1':
    case 'ger_1':
      return { baseQuota: 520_000, winBonus: 190_000, drawBonus: 75_000 };
    case 'ita_1':
      return { baseQuota: 440_000, winBonus: 160_000, drawBonus: 65_000 };
    case 'fra_1':
    case 'ksa_1':
      return { baseQuota: 350_000, winBonus: 130_000, drawBonus: 55_000 };
    case 'por_1':
    case 'eur_1':
      return { baseQuota: 260_000, winBonus: 105_000, drawBonus: 42_000 };
    case 'bra_a':
      return { baseQuota: 360_000, winBonus: 145_000, drawBonus: 60_000 };
    case 'arg_1':
    case 'usa_1':
    case 'wor_1':
      return { baseQuota: 210_000, winBonus: 85_000, drawBonus: 35_000 };
    case 'col_1':
    case 'ecu_1':
    case 'chi_1':
    case 'uru_1':
      return { baseQuota: 130_000, winBonus: 55_000, drawBonus: 24_000 };
    case 'par_1':
    case 'per_1':
    case 'bol_1':
    case 'ven_1':
      return { baseQuota: 85_000, winBonus: 40_000, drawBonus: 16_000 };
    case 'bra_b':
      return { baseQuota: 145_000, winBonus: 60_000, drawBonus: 25_000 };
    case 'eng_2':
    case 'esp_2':
    case 'ger_2':
    case 'ita_2':
    case 'fra_2':
    case 'eur_2':
    case 'ksa_2':
    case 'wor_2':
      return { baseQuota: 150_000, winBonus: 65_000, drawBonus: 28_000 };
    case 'bra_c':
      return { baseQuota: 75_000, winBonus: 34_000, drawBonus: 14_000 };
    case 'bra_d':
      return { baseQuota: 40_000, winBonus: 20_000, drawBonus: 8_000 };
    case 'cup_eng':
    case 'cup_esp':
    case 'cup_ita':
    case 'cup_ger':
    case 'cup_fra':
    case 'cup_ksa':
      return { baseQuota: 320_000, winBonus: 180_000, drawBonus: 70_000 };
    case 'cup_por':
    case 'cup_eur':
    case 'cup_wor':
    case 'cup_arg':
    case 'cup_usa':
      return { baseQuota: 190_000, winBonus: 105_000, drawBonus: 42_000 };
    case 'copa_nordeste':
      return { baseQuota: 130_000, winBonus: 60_000, drawBonus: 25_000 };
    case 'copa_verde':
    case 'copa_sul_sudeste':
      return { baseQuota: 95_000, winBonus: 45_000, drawBonus: 20_000 };
    case 'est_sp_a1':
    case 'est_rj':
      return { baseQuota: 120_000, winBonus: 50_000, drawBonus: 22_000 };
    case 'est_mg':
    case 'est_rs':
      return { baseQuota: 95_000, winBonus: 42_000, drawBonus: 18_000 };
    case 'friendly':
      return { baseQuota: 65_000, winBonus: 30_000, drawBonus: 12_000 };
    default:
      if (canon.endsWith('_2')) return { baseQuota: 80_000, winBonus: 38_000, drawBonus: 16_000 };
      if (canon.startsWith('cup_')) return { baseQuota: 140_000, winBonus: 75_000, drawBonus: 30_000 };
      if (canon.startsWith('est_')) return { baseQuota: 55_000, winBonus: 28_000, drawBonus: 12_000 };
      return { baseQuota: 125_000, winBonus: 58_000, drawBonus: 25_000 };
  }
}

const MATCHDAY_COUNTRY_TICKET_MULT: Record<string, number> = {
  eng: 1.85,
  esp: 1.65,
  ger: 1.60,
  ksa: 1.55,
  ita: 1.48,
  fra: 1.42,
  usa: 1.28,
  por: 0.98,
  eur: 0.98,
  wor: 1.05,
  bra: 0.58,
  arg: 0.54,
};

function getExpectedAvgTicket(countryId?: string, reputation = 70): number {
  const countryMult = countryId ? MATCHDAY_COUNTRY_TICKET_MULT[countryId] ?? 0.72 : 1.0;
  const base =
    reputation >= 88
      ? 149
      : reputation >= 82
      ? 118
      : reputation >= 75
      ? 86
      : reputation >= 68
      ? 60
      : 41;
  return Math.max(15, Math.round(base * countryMult));
}

export function computeMatchdayFinancials(params: {
  fixture: Pick<MatchFixture, 'competitionId' | 'competitionKind' | 'round' | 'roundLabel'>;
  homeClub: Pick<Club, 'id' | 'stadiumCapacity' | 'fanbaseSize' | 'reputation' | 'ticketPrice'> & {
    countryId?: string;
    divisionId?: string;
    rivals?: string[];
  };
  awayClub: Pick<Club, 'id' | 'reputation'> & {
    fanbaseSize?: number;
    rivals?: string[];
  };
  homeGoals?: number;
  awayGoals?: number;
  penaltyWinnerClubId?: string;
  fixedAttendance?: number;
}): {
  attendance: number;
  ticketRevenue: number;
  homeMatchBonus: number;
  awayMatchBonus: number;
} {
  const { fixture, homeClub, awayClub, homeGoals, awayGoals, penaltyWinnerClubId, fixedAttendance } = params;
  const canon = getCanonicalCompetitionId(fixture.competitionId);
  const isKnockout = fixture.competitionKind === 'cup' || fixture.competitionId.endsWith('_ko');
  const lbl = (fixture.roundLabel || '').toLowerCase();

  const isFinal =
    lbl.includes('final') &&
    !lbl.includes('semi') &&
    !lbl.includes('oitava') &&
    !lbl.includes('quarta') &&
    !lbl.includes('64-avos') &&
    !lbl.includes('32-avos') &&
    !lbl.includes('fase final');
  const isSemi = lbl.includes('semi');
  const isQuarter = lbl.includes('quarta');
  const isR16OrPlayoff =
    lbl.includes('oitava') || lbl.includes('playoff') || lbl.includes('16-avos') || lbl.includes('quadrangular');
  const isDerby = Boolean(
    homeClub.rivals?.includes(awayClub.id) || awayClub.rivals?.includes(homeClub.id)
  );

  const isMajorIntl =
    canon === 'mundial' ||
    canon === 'champions' ||
    canon === 'libertadores' ||
    canon === 'intercontinental';
  const isMajorCupOrTopLeague =
    canon === 'copa_brasil' ||
    canon === 'europa_league' ||
    canon === 'sul_americana' ||
    canon === 'conference_league' ||
    canon === 'eng_1' ||
    canon === 'esp_1' ||
    canon === 'ger_1' ||
    canon === 'ita_1' ||
    canon === 'bra_a' ||
    canon === 'fra_1' ||
    canon === 'ksa_1' ||
    canon === 'supercopa_brasil' ||
    canon === 'supercopa_arg' ||
    canon === 'trofeo_campeones_arg' ||
    canon === 'community_shield' ||
    canon === 'supercopa_esp' ||
    canon === 'supercoppa_ita' ||
    canon === 'dfl_supercup' ||
    canon === 'trophee_champions' ||
    canon === 'supertaca_por' ||
    canon === 'johan_cruyff_schaal' ||
    canon === 'uefa_supercup' ||
    canon === 'recopa_sulamericana';
  const isRegionalOrState =
    canon.startsWith('est_') ||
    canon === 'copa_nordeste' ||
    canon === 'copa_verde' ||
    canon === 'copa_sul_sudeste';

  const compAttendBoost = isMajorIntl
    ? 0.14
    : isMajorCupOrTopLeague
    ? 0.06
    : isRegionalOrState
    ? -0.05
    : canon === 'friendly'
    ? -0.18
    : 0.0;
  const stageAttendBoost = isFinal
    ? 0.26
    : isSemi
    ? 0.18
    : isQuarter
    ? 0.12
    : isR16OrPlayoff
    ? 0.07
    : isKnockout
    ? 0.03
    : 0;

  const homeAppeal = (homeClub.fanbaseSize || 50) * 0.58 + (homeClub.reputation || 65) * 0.42;
  const baseOcc = 0.23 + Math.max(0, homeAppeal - 40) * 0.0092;
  const awayAppeal =
    (awayClub.fanbaseSize ?? awayClub.reputation ?? 65) * 0.4 + (awayClub.reputation || 65) * 0.6;
  const oppBoost = Math.max(-0.06, Math.min(0.14, (awayAppeal - 68) * 0.0046));
  const derbyBoost = isDerby ? 0.16 : 0;

  const avgTicket = Math.max(15, homeClub.ticketPrice || getExpectedAvgTicket(homeClub.countryId, homeClub.reputation));
  const expectedTicket = getExpectedAvgTicket(homeClub.countryId, homeClub.reputation);
  const priceRatio = avgTicket / Math.max(15, expectedTicket);
  const priceElasticity =
    priceRatio > 1.15
      ? -Math.min(0.24, (priceRatio - 1.15) * 0.22)
      : priceRatio < 0.9
      ? Math.min(0.06, (0.9 - priceRatio) * 0.12)
      : 0;

  const occFactor = Math.min(
    0.99,
    Math.max(0.24, baseOcc + oppBoost + derbyBoost + compAttendBoost + stageAttendBoost + priceElasticity)
  );
  const attendance = fixedAttendance ?? Math.round(homeClub.stadiumCapacity * occFactor);

  // Fator líquido de bilheteria (descontando custos operacionais de estádio/aluguel/taxas) + peso da fase
  let stageValueMult: number;
  if (isFinal) {
    stageValueMult = isMajorIntl ? 0.72 : isMajorCupOrTopLeague ? 0.60 : 0.42;
  } else if (isSemi) {
    stageValueMult = isMajorIntl ? 0.60 : isMajorCupOrTopLeague ? 0.48 : 0.35;
  } else if (isQuarter) {
    stageValueMult = isMajorIntl ? 0.48 : isMajorCupOrTopLeague ? 0.40 : 0.30;
  } else if (isR16OrPlayoff) {
    stageValueMult = isMajorIntl ? 0.42 : 0.34;
  } else {
    stageValueMult = isMajorIntl
      ? 0.34
      : isMajorCupOrTopLeague
      ? 0.25
      : isRegionalOrState
      ? 0.18
      : canon === 'friendly'
      ? 0.15
      : 0.23;
  }

  const popLift = 0.92 + Math.min(1.0, (homeClub.fanbaseSize || 50) / 100) * 0.16;
  const derbyLift = isDerby ? 1.18 : 1.0;
  const ticketRevenue = Math.round(attendance * avgTicket * stageValueMult * popLift * derbyLift);

  const quota = getPerMatchQuotaProfile(fixture.competitionId, fixture.round, isKnockout);
  const hasScore = homeGoals !== undefined && awayGoals !== undefined;
  const homeWon = hasScore && (homeGoals > awayGoals || (homeGoals === awayGoals && penaltyWinnerClubId === homeClub.id));
  const isDraw = hasScore && homeGoals === awayGoals && !penaltyWinnerClubId;

  const homeMatchBonus = quota.baseQuota + (homeWon ? quota.winBonus : isDraw ? quota.drawBonus : 0);
  const awayMatchBonus = 0;

  return {
    attendance,
    ticketRevenue,
    homeMatchBonus,
    awayMatchBonus,
  };
}

function addPlayerStatDelta(
  map: Record<string, import('../types/game').PlayerSeasonStats>,
  player: Player,
  delta: { goals?: number; assists?: number; yellowCards?: number; redCards?: number; matches?: number }
) {
  const prev = map[player.id] || {
    playerId: player.id,
    clubId: player.clubId || '',
    goals: 0,
    assists: 0,
    yellowCards: 0,
    redCards: 0,
    matches: 0,
  };
  map[player.id] = {
    ...prev,
    clubId: player.clubId || prev.clubId,
    goals: prev.goals + (delta.goals || 0),
    assists: prev.assists + (delta.assists || 0),
    yellowCards: prev.yellowCards + (delta.yellowCards || 0),
    redCards: prev.redCards + (delta.redCards || 0),
    matches: prev.matches + (delta.matches || 0),
  };
}

interface CareerStatsContext {
  careerRecords: Record<string, PlayerCareerRecord>;
  clonedIds: Set<string>;
  clubsMap: Map<string, Club>;
  milestoneQueue: MilestoneNotification[];
  newsQueue: NewsItem[];
}

function getMutableCareerMapRecord(
  ctx: CareerStatsContext
): Record<string, PlayerCareerRecord> {
  return ctx.careerRecords;
}

function ensureClonedCareerEntry(ctx: CareerStatsContext, playerId: string) {
  const cur = ctx.careerRecords[playerId];
  if (cur && !ctx.clonedIds.has(playerId)) {
    ctx.clonedIds.add(playerId);
    ctx.careerRecords[playerId] = {
      ...cur,
      goalsByClub: { ...cur.goalsByClub },
      goalsByCompetition: { ...cur.goalsByCompetition },
      titleHistory: [...(cur.titleHistory || [])],
      milestonesReached: [...(cur.milestonesReached || [])],
    };
  }
}

function recordFixturePlayerStats(
  globalStats: Record<string, import('../types/game').PlayerSeasonStats>,
  compStatsAll: Record<string, Record<string, import('../types/game').PlayerSeasonStats>>,
  fixture: MatchFixture,
  playersByClub: Map<string, Player[]>,
  playerByNameAndClub: Map<string, Player>,
  careerCtx?: CareerStatsContext
) {
  const canonicalCompId = getCanonicalCompetitionId(fixture.competitionId);
  let compBucket = compStatsAll[canonicalCompId];
  if (!compBucket) {
    compBucket = {};
    compStatsAll[canonicalCompId] = compBucket;
  }

  const recordCareer = (
    pl: Player,
    clubId: string,
    delta: { goals?: number; assists?: number; matches?: number; yellowCards?: number; redCards?: number }
  ) => {
    if (!careerCtx) return;
    ensureClonedCareerEntry(careerCtx, pl.id);
    applyCareerStatDeltaAndCheckMilestones({
      records: getMutableCareerMapRecord(careerCtx),
      player: pl,
      clubId,
      competitionId: canonicalCompId,
      competitionName: fixture.competitionName,
      date: fixture.date,
      clubsMap: careerCtx.clubsMap,
      delta,
      milestoneQueue: careerCtx.milestoneQueue,
      newsQueue: careerCtx.newsQueue,
    });
  };

  const appearedIds = new Set<string>();
  const markAppeared = (pl: Player, clubId: string) => {
    if (appearedIds.has(pl.id)) return;
    appearedIds.add(pl.id);
    addPlayerStatDelta(globalStats, pl, { matches: 1 });
    addPlayerStatDelta(compBucket, pl, { matches: 1 });
    recordCareer(pl, clubId, { matches: 1 });
  };

  [fixture.homeClubId, fixture.awayClubId].forEach((cid) => {
    const squad = playersByClub.get(cid);
    if (!squad || squad.length === 0) return;
    let picked = 0;
    for (let i = 0; i < squad.length && picked < 14; i++) {
      const p = squad[i];
      if (
        p.injuryDaysLeft <= 0 &&
        !isPlayerSuspendedForCompetition(p, fixture.competitionId) &&
        (p.fatigueRestMatches ?? 0) <= 0
      ) {
        markAppeared(p, cid);
        picked++;
      }
    }
    if (picked === 0) {
      for (let i = 0; i < Math.min(11, squad.length); i++) {
        markAppeared(squad[i], cid);
      }
    }
  });

  if (fixture.events) {
    for (const ev of fixture.events) {
      const target = playerByNameAndClub.get(`${ev.clubId}::${ev.playerName}`);
      if (target) {
        markAppeared(target, ev.clubId);
        const delta = {
          goals: ev.type === 'goal' ? 1 : 0,
          yellowCards: ev.type === 'yellow' ? 1 : 0,
          redCards: ev.type === 'red' ? 1 : 0,
        };
        addPlayerStatDelta(globalStats, target, delta);
        addPlayerStatDelta(compBucket, target, delta);
        recordCareer(target, ev.clubId, delta);
      }
      if (ev.assistName) {
        const assister = playerByNameAndClub.get(`${ev.clubId}::${ev.assistName}`);
        if (assister) {
          markAppeared(assister, ev.clubId);
          addPlayerStatDelta(globalStats, assister, { assists: 1 });
          addPlayerStatDelta(compBucket, assister, { assists: 1 });
          recordCareer(assister, ev.clubId, { assists: 1 });
        }
      }
    }
  }
}

function applyPostMatchDisciplinaryAndFatigue(
  players: Player[],
  completedFixtures: MatchFixture[],
  humanTacticsByClub?: Map<string, TacticsConfig>,
  customRegulations?: SeasonState['customRegulations']
): Player[] {
  if (completedFixtures.length === 0) return players;

  const touchedClubIds = new Set<string>();
  completedFixtures.forEach((f) => {
    touchedClubIds.add(f.homeClubId);
    touchedClubIds.add(f.awayClubId);
  });

  const workingById = new Map<string, Player>();
  const squadIdsByClub = new Map<string, string[]>();
  const squadIdSetByClub = new Map<string, Set<string>>();
  const playerIdByNameAndClub = new Map<string, string>();

  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    if (p.clubId && touchedClubIds.has(p.clubId)) {
      workingById.set(p.id, p);
      let list = squadIdsByClub.get(p.clubId);
      let idSet = squadIdSetByClub.get(p.clubId);
      if (!list || !idSet) {
        list = [];
        idSet = new Set();
        squadIdsByClub.set(p.clubId, list);
        squadIdSetByClub.set(p.clubId, idSet);
      }
      list.push(p.id);
      idSet.add(p.id);
      playerIdByNameAndClub.set(`${p.clubId}::${p.name}`, p.id);
    }
  }

  // Sort each club's ID list ONCE descending by overall so per-fixture loops never re-sort
  squadIdsByClub.forEach((ids) => {
    ids.sort((a, b) => (workingById.get(b)?.overall ?? 0) - (workingById.get(a)?.overall ?? 0));
  });

  const orderedFixtures = [...completedFixtures].sort((a, b) => a.date.localeCompare(b.date));

  for (const fx of orderedFixtures) {
    const canon = getCanonicalCompetitionId(fx.competitionId);
    const rule = getCompetitionCardRule(fx.competitionId);
    const rawThresh =
      customRegulations?.[fx.competitionId]?.yellowAccumulationSuspend ??
      customRegulations?.[canon]?.yellowAccumulationSuspend;
    const effYellowThreshold =
      typeof rawThresh === 'number' && rawThresh > 0 ? rawThresh : rule.yellowThreshold;

    // Map card events in this fixture by player ID
    const eventsByPlayerId = new Map<
      string,
      { yellows: number; secondYellowRed: boolean; directRedBan: number }
    >();
    if (rule.competitionId !== 'friendly') {
      for (const ev of fx.events || []) {
        if (ev.type !== 'yellow' && ev.type !== 'red') continue;
        const pid = playerIdByNameAndClub.get(`${ev.clubId}::${ev.playerName}`);
        if (!pid) continue;
        const cur = eventsByPlayerId.get(pid) || {
          yellows: 0,
          secondYellowRed: false,
          directRedBan: 0,
        };
        if (ev.type === 'yellow') {
          cur.yellows += 1;
        } else if (ev.type === 'red') {
          if (ev.isSecondYellow) {
            cur.secondYellowRed = true;
          } else {
            cur.directRedBan += ev.suspensionMatches || rule.directRedBanMatches || 1;
          }
        }
        eventsByPlayerId.set(pid, cur);
      }
    }

    for (const cid of [fx.homeClubId, fx.awayClubId]) {
      const squadIds = squadIdsByClub.get(cid);
      const squadIdSet = squadIdSetByClub.get(cid);
      if (!squadIds || squadIds.length === 0 || !squadIdSet) continue;

      const squad = squadIds.map((id) => workingById.get(id)!).filter(Boolean);
      const available = squad.filter(
        (p) =>
          p.injuryDaysLeft <= 0 &&
          !isPlayerSuspendedForCompetition(p, fx.competitionId) &&
          (p.fatigueRestMatches ?? 0) <= 0
      );

      const starterSet = new Set<string>();
      const subSet = new Set<string>();

      const humanTactics = humanTacticsByClub?.get(cid);
      if (humanTactics && humanTactics.starters.length > 0) {
        const availableSet = new Set(available.map((a) => a.id));
        humanTactics.starters.forEach((s) => {
          if (availableSet.has(s.playerId)) starterSet.add(s.playerId);
        });
        humanTactics.benchIds
          .filter((id) => availableSet.has(id) && !starterSet.has(id))
          .slice(0, 3)
          .forEach((id) => subSet.add(id));
      }

      // Fallback / IA: top 11 disponíveis são titulares, próximos 3 entram no jogo
      if (starterSet.size < 11) {
        const gk = available.find((p) => p.primaryPosition === 'GOL' && !starterSet.has(p.id));
        if (gk && starterSet.size < 11) starterSet.add(gk.id);
        for (const p of available) {
          if (starterSet.size >= 11) break;
          if (!starterSet.has(p.id)) starterSet.add(p.id);
        }
      }
      if (subSet.size === 0) {
        for (const p of available) {
          if (subSet.size >= 3) break;
          if (!starterSet.has(p.id)) subSet.add(p.id);
        }
      }

      // Also mark anyone with an event in the match as a participant
      eventsByPlayerId.forEach((_, pid) => {
        if (squadIdSet.has(pid) && !starterSet.has(pid) && !subSet.has(pid)) {
          subSet.add(pid);
        }
      });

      for (const p of squad) {
        const isStarter = starterSet.has(p.id);
        const isSub = subSet.has(p.id);
        const played = isStarter || isSub;

        let nextFitness = p.fitness;
        let nextFatigue = p.accumulatedFatigue ?? 0;
        let nextRest = p.fatigueRestMatches ?? 0;

        const nextSuspendedByComp = { ...(p.suspendedByComp || {}) };
        const nextYellowsByComp = { ...(p.yellowCardsByComp || {}) };

        // 1. Cumpre suspensão se estava suspenso nesta competição (amistosos não cumprem)
        let servedLegacyBan = false;
        if (rule.competitionId !== 'friendly') {
          if ((nextSuspendedByComp[canon] ?? 0) > 0) {
            const rem = nextSuspendedByComp[canon] - 1;
            if (rem > 0) nextSuspendedByComp[canon] = rem;
            else delete nextSuspendedByComp[canon];
          } else if (!p.suspendedByComp && p.suspendedMatches > 0) {
            servedLegacyBan = true;
          }
        }

        // 2. Recuperação ou desgaste acumulado
        if (nextRest > 0 && !played) {
          nextRest = Math.max(0, nextRest - 1);
          nextFatigue = Math.max(0, nextFatigue - 42);
          nextFitness = Math.min(100, nextFitness + 24);
        } else if (p.injuryDaysLeft > 0) {
          // Lesionado não joga
        } else if (played) {
          const stamina = p.attributes?.physical?.stamina ?? 72;
          const staminaSavings = Math.round((stamina - 65) * 0.14);
          const baseFatigueGain =
            p.primaryPosition === 'GOL' ? 6 : isSub ? 10 : 18;
          const fatigueGain = Math.max(4, baseFatigueGain - staminaSavings);
          nextFatigue = Math.min(100, nextFatigue + fatigueGain);

          const fitnessDrop =
            p.primaryPosition === 'GOL' ? 3 : isSub ? 5 : 9 + Math.floor(Math.random() * 5);
          nextFitness = Math.max(42, nextFitness - fitnessDrop);

          if (nextFatigue >= 86 || (nextFitness <= 45 && nextFatigue >= 72)) {
            nextRest = nextFatigue >= 95 ? 2 : 1;
          }
        } else {
          // Reserva que ficou fora da partida descansa e reduz cansaço
          nextFatigue = Math.max(0, nextFatigue - 18);
          nextFitness = Math.min(100, nextFitness + 10);
        }

        // 3. Aplica cartões da partida de acordo com a regra da competição
        const evSummary = eventsByPlayerId.get(p.id);
        if (evSummary && rule.competitionId !== 'friendly') {
          if (evSummary.directRedBan > 0) {
            nextSuspendedByComp[canon] = (nextSuspendedByComp[canon] || 0) + evSummary.directRedBan;
          }
          if (evSummary.secondYellowRed || (evSummary.yellows >= 2 && rule.twoYellowsIsRed)) {
            // 2 amarelos no mesmo jogo viram vermelho (1 jogo de gancho), sem somar no acúmulo de amarelos
            nextSuspendedByComp[canon] = (nextSuspendedByComp[canon] || 0) + 1;
          } else if (evSummary.yellows === 1) {
            const totalY = (nextYellowsByComp[canon] || 0) + 1;
            if (totalY >= effYellowThreshold) {
              nextYellowsByComp[canon] = 0;
              nextSuspendedByComp[canon] = (nextSuspendedByComp[canon] || 0) + 1;
            } else {
              nextYellowsByComp[canon] = totalY;
            }
          }
        }

        const totalCompBans = Object.values(nextSuspendedByComp).reduce((s, v) => s + v, 0);
        const nextSuspendedMatches =
          Object.keys(nextSuspendedByComp).length > 0
            ? totalCompBans
            : servedLegacyBan
              ? Math.max(0, p.suspendedMatches - 1)
              : p.suspendedMatches;

        workingById.set(p.id, {
          ...p,
          fitness: nextFitness,
          accumulatedFatigue: nextFatigue,
          fatigueRestMatches: nextRest,
          yellowCardsByComp: nextYellowsByComp,
          suspendedByComp: nextSuspendedByComp,
          suspendedMatches: nextSuspendedMatches,
        });
      }
    }
  }

  return players.map((p) => workingById.get(p.id) || p);
}

export function applySimulatedFixtureToState(
  seasonState: SeasonState,
  completedFixture: MatchFixture,
  clubs: Club[],
  players: Player[],
  stripEventsAfterStats = false,
  humanTacticsByClub?: Map<string, TacticsConfig>
): {
  nextSeasonState: SeasonState;
  updatedClubs: Club[];
  updatedPlayers: Player[];
} {
  const hg = completedFixture.homeGoals ?? 0;
  const ag = completedFixture.awayGoals ?? 0;

  const storedFixture =
    stripEventsAfterStats && completedFixture.events
      ? { ...completedFixture, events: undefined }
      : completedFixture;

  const nextFixtures = seasonState.fixtures.map((f) =>
    f.id === completedFixture.id ? storedFixture : f
  );

  const nextStandings = { ...seasonState.standings };
  if (completedFixture.competitionKind === 'league' && nextStandings[completedFixture.competitionId]) {
    const compRules = getEffectiveCompetitionRules(
      completedFixture.competitionId,
      seasonState.customRegulations
    );
    const divRows = nextStandings[completedFixture.competitionId].map((row) => {
      if (row.clubId !== completedFixture.homeClubId && row.clubId !== completedFixture.awayClubId) {
        return row;
      }
      const isHome = row.clubId === completedFixture.homeClubId;
      const gf = isHome ? hg : ag;
      const ga = isHome ? ag : hg;
      const win = gf > ga ? 1 : 0;
      const draw = gf === ga ? 1 : 0;
      const loss = gf < ga ? 1 : 0;
      const pts = win * compRules.pointsWin + draw * compRules.pointsDraw + loss * compRules.pointsLoss;
      const formTag: 'V' | 'E' | 'D' = win ? 'V' : draw ? 'E' : 'D';
      return {
        ...row,
        played: row.played + 1,
        wins: row.wins + win,
        draws: row.draws + draw,
        losses: row.losses + loss,
        goalsFor: row.goalsFor + gf,
        goalsAgainst: row.goalsAgainst + ga,
        points: row.points + pts,
        form: [...row.form, formTag].slice(-5),
      };
    });
    const clubsMap = new Map(clubs.map((c) => [c.id, c]));
    nextStandings[completedFixture.competitionId] = sortStandingsRows(divRows, clubsMap);
  }

  const nextPlayerStats = { ...seasonState.playerStats };
  const nextCompPlayerStats: Record<string, Record<string, import('../types/game').PlayerSeasonStats>> = {
    ...(seasonState.competitionPlayerStats || {}),
  };
  const canonicalId = getCanonicalCompetitionId(completedFixture.competitionId);
  if (nextCompPlayerStats[canonicalId]) {
    nextCompPlayerStats[canonicalId] = { ...nextCompPlayerStats[canonicalId] };
  }
  const homeId = completedFixture.homeClubId;
  const awayId = completedFixture.awayClubId;
  const playerByNameAndClub = new Map<string, Player>();
  const playersByClubSingle = new Map<string, Player[]>();
  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    if (p.clubId === homeId || p.clubId === awayId) {
      playerByNameAndClub.set(`${p.clubId}::${p.name}`, p);
      const arr = playersByClubSingle.get(p.clubId) || [];
      arr.push(p);
      playersByClubSingle.set(p.clubId, arr);
    }
  }
  playersByClubSingle.forEach((arr) => arr.sort((a, b) => b.overall - a.overall));

  recordFixturePlayerStats(
    nextPlayerStats,
    nextCompPlayerStats,
    completedFixture,
    playersByClubSingle,
    playerByNameAndClub
  );

  const sponsorHomeBonus = seasonState.activeSponsors?.[homeId]?.perMatchIncome || 0;
  const revHome =
    (completedFixture.ticketRevenue || 0) +
    (completedFixture.homeMatchBonus || 0) +
    sponsorHomeBonus;
  const updatedClubs =
    revHome > 0
      ? clubs.map((c) => {
          if (c.id === homeId && revHome > 0) return { ...c, budget: c.budget + revHome };
          return c;
        })
      : clubs;

  const perfDelta = new Map<string, { goals: number; assists: number }>();
  (completedFixture.events || []).forEach((ev) => {
    if (ev.type === 'goal') {
      const scorer = playerByNameAndClub.get(`${ev.clubId}::${ev.playerName}`);
      if (scorer) {
        const cur = perfDelta.get(scorer.id) || { goals: 0, assists: 0 };
        perfDelta.set(scorer.id, { ...cur, goals: cur.goals + 1 });
      }
      if (ev.assistName) {
        const assister = playerByNameAndClub.get(`${ev.clubId}::${ev.assistName}`);
        if (assister) {
          const curA = perfDelta.get(assister.id) || { goals: 0, assists: 0 };
          perfDelta.set(assister.id, { ...curA, assists: curA.assists + 1 });
        }
      }
    }
  });

  const postMatchPlayers = applyPostMatchDisciplinaryAndFatigue(
    players,
    [completedFixture],
    humanTacticsByClub,
    seasonState.customRegulations
  );

  const singleClubMatchCount = new Map<string, number>([
    [homeId, 1],
    [awayId, 1],
  ]);
  const updatedPlayers = evolvePlayersAfterMatches(postMatchPlayers, singleClubMatchCount, perfDelta, 0);

  return {
    nextSeasonState: {
      ...seasonState,
      fixtures: nextFixtures,
      standings: nextStandings,
      playerStats: nextPlayerStats,
      competitionPlayerStats: nextCompPlayerStats,
    },
    updatedClubs,
    updatedPlayers,
  };
}

export function applyFixtureBatchToState(
  seasonState: SeasonState,
  completedFixtures: MatchFixture[],
  clubs: Club[],
  players: Player[],
  humanClubIds: Set<string> = new Set(),
  humanTacticsByClub?: Map<string, TacticsConfig>
): {
  nextSeasonState: SeasonState;
  updatedClubs: Club[];
  updatedPlayers: Player[];
  milestoneNews: NewsItem[];
} {
  if (completedFixtures.length === 0) {
    return {
      nextSeasonState: seasonState,
      updatedClubs: clubs,
      updatedPlayers: players,
      milestoneNews: [],
    };
  }

  const clubsMap = new Map<string, Club>();
  clubs.forEach((c) => clubsMap.set(c.id, c));

  const completedById = new Map<string, MatchFixture>();
  completedFixtures.forEach((f) => completedById.set(f.id, f));

  const nextFixtures = seasonState.fixtures.map((f) => {
    const done = completedById.get(f.id);
    if (!done) return f;
    const isHumanMatch = humanClubIds.has(done.homeClubId) || humanClubIds.has(done.awayClubId);
    return !isHumanMatch && done.events ? { ...done, events: undefined } : done;
  });

  const nextStandings: Record<string, LeagueStandingRow[]> = { ...seasonState.standings };
  const rowMapByComp = new Map<string, Map<string, LeagueStandingRow>>();
  const touchedDivs = new Set<string>();

  const getDivRowMap = (compId: string) => {
    let map = rowMapByComp.get(compId);
    if (!map && nextStandings[compId]) {
      map = new Map<string, LeagueStandingRow>();
      const cloned = nextStandings[compId].map((r) => {
        const copy = { ...r, form: [...r.form] };
        map!.set(copy.clubId, copy);
        return copy;
      });
      nextStandings[compId] = cloned;
      rowMapByComp.set(compId, map);
    }
    return map;
  };

  const playerByNameAndClub = new Map<string, Player>();
  const playersByClubBatch = new Map<string, Player[]>();
  players.forEach((p) => {
    if (p.clubId) {
      playerByNameAndClub.set(`${p.clubId}::${p.name}`, p);
      const arr = playersByClubBatch.get(p.clubId) || [];
      arr.push(p);
      playersByClubBatch.set(p.clubId, arr);
    }
  });
  playersByClubBatch.forEach((arr) => arr.sort((a, b) => b.overall - a.overall));

  const nextPlayerStats = { ...seasonState.playerStats };
  const nextCompPlayerStats: Record<string, Record<string, import('../types/game').PlayerSeasonStats>> = {};
  Object.entries(seasonState.competitionPlayerStats || {}).forEach(([k, v]) => {
    nextCompPlayerStats[k] = { ...v };
  });
  const careerCtx: CareerStatsContext = {
    careerRecords: { ...(seasonState.careerPlayerRecords || {}) },
    clonedIds: new Set<string>(),
    clubsMap,
    milestoneQueue: [],
    newsQueue: [],
  };
  const clubBudgetDelta = new Map<string, number>();
  const clubMatchCount = new Map<string, number>();

  for (const done of completedFixtures) {
    const hg = done.homeGoals ?? 0;
    const ag = done.awayGoals ?? 0;

    if (done.competitionKind === 'league' && nextStandings[done.competitionId]) {
      const rowMap = getDivRowMap(done.competitionId);
      if (rowMap) {
        const compRules = getEffectiveCompetitionRules(
          done.competitionId,
          seasonState.customRegulations
        );
        touchedDivs.add(done.competitionId);
        const homeRow = rowMap.get(done.homeClubId);
        const awayRow = rowMap.get(done.awayClubId);
        if (homeRow) {
          const win = hg > ag ? 1 : 0;
          const draw = hg === ag ? 1 : 0;
          const loss = hg < ag ? 1 : 0;
          const res: 'V' | 'E' | 'D' = win ? 'V' : draw ? 'E' : 'D';
          homeRow.played += 1;
          homeRow.wins += win;
          homeRow.draws += draw;
          homeRow.losses += loss;
          homeRow.goalsFor += hg;
          homeRow.goalsAgainst += ag;
          homeRow.points += win * compRules.pointsWin + draw * compRules.pointsDraw + loss * compRules.pointsLoss;
          homeRow.form = [...homeRow.form, res].slice(-5);
        }
        if (awayRow) {
          const win = ag > hg ? 1 : 0;
          const draw = ag === hg ? 1 : 0;
          const loss = ag < hg ? 1 : 0;
          const res: 'V' | 'E' | 'D' = win ? 'V' : draw ? 'E' : 'D';
          awayRow.played += 1;
          awayRow.wins += win;
          awayRow.draws += draw;
          awayRow.losses += loss;
          awayRow.goalsFor += ag;
          awayRow.goalsAgainst += hg;
          awayRow.points += win * compRules.pointsWin + draw * compRules.pointsDraw + loss * compRules.pointsLoss;
          awayRow.form = [...awayRow.form, res].slice(-5);
        }
      }
    }

    recordFixturePlayerStats(
      nextPlayerStats,
      nextCompPlayerStats,
      done,
      playersByClubBatch,
      playerByNameAndClub,
      careerCtx
    );

    const homeEarnings = (done.ticketRevenue || 0) + (done.homeMatchBonus || 0);
    if (homeEarnings > 0) {
      clubBudgetDelta.set(done.homeClubId, (clubBudgetDelta.get(done.homeClubId) || 0) + homeEarnings);
    }
    const homeSponsorMatch = seasonState.activeSponsors?.[done.homeClubId]?.perMatchIncome || 0;
    if (homeSponsorMatch > 0) {
      clubBudgetDelta.set(done.homeClubId, (clubBudgetDelta.get(done.homeClubId) || 0) + homeSponsorMatch);
    }

    clubMatchCount.set(done.homeClubId, (clubMatchCount.get(done.homeClubId) || 0) + 1);
    clubMatchCount.set(done.awayClubId, (clubMatchCount.get(done.awayClubId) || 0) + 1);
  }

  touchedDivs.forEach((compId) => {
    nextStandings[compId] = sortStandingsRows(nextStandings[compId], clubsMap);
  });

  const updatedClubs =
    clubBudgetDelta.size > 0
      ? clubs.map((c) => {
          const delta = clubBudgetDelta.get(c.id);
          return delta ? { ...c, budget: c.budget + delta } : c;
        })
      : clubs;

  const batchPerfDelta = new Map<string, { goals: number; assists: number }>();
  for (const done of completedFixtures) {
    for (const ev of done.events || []) {
      if (ev.type === 'goal') {
        const scorer = playerByNameAndClub.get(`${ev.clubId}::${ev.playerName}`);
        if (scorer) {
          const cur = batchPerfDelta.get(scorer.id) || { goals: 0, assists: 0 };
          batchPerfDelta.set(scorer.id, { ...cur, goals: cur.goals + 1 });
        }
        if (ev.assistName) {
          const assister = playerByNameAndClub.get(`${ev.clubId}::${ev.assistName}`);
          if (assister) {
            const curA = batchPerfDelta.get(assister.id) || { goals: 0, assists: 0 };
            batchPerfDelta.set(assister.id, { ...curA, assists: curA.assists + 1 });
          }
        }
      }
    }
  }

  const postMatchPlayers = applyPostMatchDisciplinaryAndFatigue(
    players,
    completedFixtures,
    humanTacticsByClub,
    seasonState.customRegulations
  );

  const updatedPlayers = evolvePlayersAfterMatches(postMatchPlayers, clubMatchCount, batchPerfDelta, 0);

  return {
    nextSeasonState: {
      ...seasonState,
      fixtures: nextFixtures,
      standings: nextStandings,
      playerStats: nextPlayerStats,
      competitionPlayerStats: nextCompPlayerStats,
      careerPlayerRecords: careerCtx.careerRecords,
      pendingMilestoneAlerts: [
        ...(seasonState.pendingMilestoneAlerts || []),
        ...careerCtx.milestoneQueue,
      ],
    },
    updatedClubs,
    updatedPlayers,
    milestoneNews: careerCtx.newsQueue,
  };
}

function resolveKnockoutTies(
  fixtures: MatchFixture[],
  clubsMap: Map<string, Club>
): { winners: string[]; losers: string[] } {
  const byTie = new Map<string, MatchFixture[]>();
  fixtures.forEach((f) => {
    const key = f.tieId || f.id;
    const arr = byTie.get(key) || [];
    arr.push(f);
    byTie.set(key, arr);
  });

  const winners: string[] = [];
  const losers: string[] = [];

  byTie.forEach((legs) => {
    legs.sort((a, b) => (a.leg || 1) - (b.leg || 1));
    if (legs.length === 1) {
      const f = legs[0];
      const hg = f.homeGoals ?? 0;
      const ag = f.awayGoals ?? 0;
      if (hg > ag) {
        winners.push(f.homeClubId);
        losers.push(f.awayClubId);
      } else if (ag > hg) {
        winners.push(f.awayClubId);
        losers.push(f.homeClubId);
      } else if (f.penaltyWinnerClubId) {
        const pw = f.penaltyWinnerClubId;
        winners.push(pw);
        losers.push(pw === f.homeClubId ? f.awayClubId : f.homeClubId);
      } else {
        winners.push(f.homeClubId);
        losers.push(f.awayClubId);
      }
      return;
    }

    const l1 = legs[0];
    const l2 = legs[1];
    const teamA = l1.homeClubId;
    const teamB = l1.awayClubId;
    const aggA = (l1.homeGoals ?? 0) + (l2.awayGoals ?? 0);
    const aggB = (l1.awayGoals ?? 0) + (l2.homeGoals ?? 0);

    if (aggA > aggB) {
      winners.push(teamA);
      losers.push(teamB);
    } else if (aggB > aggA) {
      winners.push(teamB);
      losers.push(teamA);
    } else if (l2.penaltyWinnerClubId) {
      const pw = l2.penaltyWinnerClubId;
      winners.push(pw);
      losers.push(pw === teamA ? teamB : teamA);
    } else {
      // Deterministic penalty simulation weighted slightly by club reputation
      const repA = clubsMap.get(teamA)?.reputation || 70;
      const repB = clubsMap.get(teamB)?.reputation || 70;
      const score = ((l2.id.charCodeAt(l2.id.length - 1) % 100) / 100);
      const pA = 0.5 + (repA - repB) * 0.01;
      if (score < pA) {
        winners.push(teamA);
        losers.push(teamB);
      } else {
        winners.push(teamB);
        losers.push(teamA);
      }
    }
  });

  return { winners, losers };
}

const NON_LEAGUE_PRIZES: Record<string, { championPrize: number; runnerUpPrize: number }> = {
  mundial: { championPrize: 170_000_000, runnerUpPrize: 115_000_000 },
  champions: { championPrize: 118_000_000, runnerUpPrize: 78_000_000 },
  libertadores: { championPrize: 132_000_000, runnerUpPrize: 39_000_000 },
  europa_league: { championPrize: 62_000_000, runnerUpPrize: 34_000_000 },
  copa_brasil: { championPrize: 77_175_000, runnerUpPrize: 33_075_000 },
  intercontinental: { championPrize: 38_000_000, runnerUpPrize: 18_000_000 },
  conference_league: { championPrize: 36_000_000, runnerUpPrize: 20_000_000 },
  sul_americana: { championPrize: 36_000_000, runnerUpPrize: 11_500_000 },
  uefa_supercup: { championPrize: 24_000_000, runnerUpPrize: 16_000_000 },
  recopa_sulamericana: { championPrize: 11_500_000, runnerUpPrize: 5_800_000 },
  supercopa_brasil: { championPrize: 11_000_000, runnerUpPrize: 5_500_000 },
  supercopa_arg: { championPrize: 4_800_000, runnerUpPrize: 2_400_000 },
  trofeo_campeones_arg: { championPrize: 4_500_000, runnerUpPrize: 2_250_000 },
  community_shield: { championPrize: 8_000_000, runnerUpPrize: 4_000_000 },
  supercopa_esp: { championPrize: 12_000_000, runnerUpPrize: 6_000_000 },
  supercoppa_ita: { championPrize: 10_000_000, runnerUpPrize: 5_000_000 },
  dfl_supercup: { championPrize: 9_000_000, runnerUpPrize: 4_500_000 },
  trophee_champions: { championPrize: 6_000_000, runnerUpPrize: 3_000_000 },
  supertaca_por: { championPrize: 4_500_000, runnerUpPrize: 2_250_000 },
  johan_cruyff_schaal: { championPrize: 4_500_000, runnerUpPrize: 2_250_000 },
  cup_eng: { championPrize: 24_000_000, runnerUpPrize: 12_000_000 },
  cup_ger: { championPrize: 22_000_000, runnerUpPrize: 11_000_000 },
  cup_esp: { championPrize: 19_000_000, runnerUpPrize: 9_500_000 },
  cup_ita: { championPrize: 17_000_000, runnerUpPrize: 8_500_000 },
  cup_ksa: { championPrize: 18_000_000, runnerUpPrize: 8_500_000 },
  cup_fra: { championPrize: 14_000_000, runnerUpPrize: 7_000_000 },
  cup_por: { championPrize: 10_000_000, runnerUpPrize: 5_000_000 },
  cup_eur: { championPrize: 11_000_000, runnerUpPrize: 5_500_000 },
  cup_wor: { championPrize: 11_000_000, runnerUpPrize: 5_500_000 },
  cup_arg: { championPrize: 9_500_000, runnerUpPrize: 4_750_000 },
  cup_usa: { championPrize: 9_500_000, runnerUpPrize: 4_750_000 },
  cup_col: { championPrize: 5_200_000, runnerUpPrize: 2_600_000 },
  cup_chi: { championPrize: 5_200_000, runnerUpPrize: 2_600_000 },
  cup_ecu: { championPrize: 5_200_000, runnerUpPrize: 2_600_000 },
  cup_uru: { championPrize: 5_200_000, runnerUpPrize: 2_600_000 },
  cup_par: { championPrize: 3_600_000, runnerUpPrize: 1_800_000 },
  cup_per: { championPrize: 3_600_000, runnerUpPrize: 1_800_000 },
  cup_bol: { championPrize: 3_200_000, runnerUpPrize: 1_600_000 },
  cup_ven: { championPrize: 3_000_000, runnerUpPrize: 1_500_000 },
  est_sp_a1: { championPrize: 5_000_000, runnerUpPrize: 1_800_000 },
  copa_nordeste: { championPrize: 3_500_000, runnerUpPrize: 1_500_000 },
  est_rj: { championPrize: 3_500_000, runnerUpPrize: 1_400_000 },
  est_mg: { championPrize: 2_800_000, runnerUpPrize: 1_200_000 },
  est_rs: { championPrize: 2_800_000, runnerUpPrize: 1_200_000 },
  copa_sul_sudeste: { championPrize: 2_600_000, runnerUpPrize: 1_200_000 },
  copa_verde: { championPrize: 2_000_000, runnerUpPrize: 900_000 },
  est_pr: { championPrize: 2_000_000, runnerUpPrize: 850_000 },
  est_ba: { championPrize: 2_000_000, runnerUpPrize: 850_000 },
  est_ce: { championPrize: 2_000_000, runnerUpPrize: 850_000 },
  est_pe: { championPrize: 2_000_000, runnerUpPrize: 850_000 },
  est_sc: { championPrize: 2_000_000, runnerUpPrize: 850_000 },
  est_go: { championPrize: 2_000_000, runnerUpPrize: 850_000 },
  est_sp_a2: { championPrize: 1_500_000, runnerUpPrize: 650_000 },
};

export function getCompetitionPrizePool(competitionId: string): {
  championPrize: number;
  runnerUpPrize: number;
} {
  const canon = getCanonicalCompetitionId(competitionId);
  const div = DIVISION_BY_ID.get(canon);
  if (div && div.prizeChampion > 0) {
    return {
      championPrize: div.prizeChampion,
      runnerUpPrize: Math.round(div.prizeChampion * 0.82),
    };
  }
  if (NON_LEAGUE_PRIZES[canon]) {
    return NON_LEAGUE_PRIZES[canon];
  }
  if (canon.startsWith('est_')) {
    return { championPrize: 1_800_000, runnerUpPrize: 800_000 };
  }
  if (canon.startsWith('cup_')) {
    return { championPrize: 4_500_000, runnerUpPrize: 2_250_000 };
  }
  return { championPrize: 3_000_000, runnerUpPrize: 1_500_000 };
}

function awardChampion(
  clubs: Club[],
  save: CareerSave,
  championClubId: string,
  competitionId: string,
  competitionName: string,
  date: string,
  activeSponsors?: SeasonState['activeSponsors'],
  runnerUpClubId?: string
): {
  clubs: Club[];
  coach: CareerSave['coach'];
  humanCoaches?: CareerSave['humanCoaches'];
  newsItem: NewsItem | null;
} {
  const champ = clubs.find((c) => c.id === championClubId);
  if (!champ) return { clubs, coach: save.coach, humanCoaches: save.humanCoaches, newsItem: null };

  const { championPrize, runnerUpPrize } = getCompetitionPrizePool(competitionId);
  const netChampionPrize = Math.round(championPrize * 0.62);
  const netRunnerUpPrize = Math.round(runnerUpPrize * 0.62);
  const rawSponsorBonus = activeSponsors?.[championClubId]?.titleBonus || 0;
  const bonusScale =
    competitionId === 'mundial' ||
    competitionId === 'champions' ||
    competitionId === 'libertadores' ||
    competitionId === 'bra_a' ||
    competitionId === 'eng_1' ||
    competitionId === 'esp_1' ||
    competitionId === 'ger_1' ||
    competitionId === 'ita_1' ||
    competitionId === 'fra_1' ||
    competitionId === 'ksa_1' ||
    competitionId === 'por_1' ||
    competitionId === 'eur_1' ||
    competitionId === 'arg_1' ||
    competitionId === 'usa_1'
      ? 1.0
      : competitionId === 'copa_brasil' ||
        competitionId === 'europa_league' ||
        competitionId === 'sul_americana' ||
        competitionId === 'conference_league' ||
        competitionId === 'intercontinental' ||
        competitionId.startsWith('cup_') ||
        competitionId.endsWith('_1')
      ? 0.65
      : 0.20;
  const titleSponsorBonus = Math.round(rawSponsorBonus * bonusScale);
  const year = extractYearFromDateOrName(date, competitionName, 2027);
  const canonicalComp = canonicalizeTrophyName(competitionName, competitionId);
  const isMajorIntl =
    competitionId === 'libertadores' ||
    competitionId === 'champions' ||
    competitionId === 'mundial' ||
    competitionId === 'intercontinental';
  const repBoost = isMajorIntl ? 2 : 1;

  const updatedClubs = clubs.map((c) => {
    if (runnerUpClubId && c.id === runnerUpClubId && c.id !== championClubId) {
      return {
        ...c,
        budget: c.budget + netRunnerUpPrize,
      };
    }
    if (c.id !== championClubId) return c;
    const existingIdx = c.simulatedTitles.findIndex(
      (t) => canonicalizeTrophyName(t.competition, competitionId) === canonicalComp
    );
    let simulatedTitles = c.simulatedTitles;
    if (existingIdx >= 0) {
      const existing = c.simulatedTitles[existingIdx];
      if (!existing.years.includes(year)) {
        simulatedTitles = c.simulatedTitles.map((t, idx) =>
          idx === existingIdx
            ? {
                ...t,
                competition: canonicalComp,
                count: t.count + 1,
                years: [...t.years, year].sort((a, b) => a - b),
              }
            : t
        );
      }
    } else {
      simulatedTitles = [
        ...c.simulatedTitles,
        { competition: canonicalComp, count: 1, years: [year], isSimulated: true },
      ];
    }
    return {
      ...c,
      reputation: Math.min(99, (c.reputation || 70) + repBoost),
      budget: c.budget + netChampionPrize + titleSponsorBonus,
      simulatedTitles,
    };
  });

  const applyTrophyToCoach = (cProfile: CareerSave['coach']): CareerSave['coach'] => ({
    ...cProfile,
    reputationScore: Math.min(100, (cProfile.reputationScore ?? 50) + 3),
    careerStats: {
      matches: cProfile.careerStats?.matches ?? 0,
      wins: cProfile.careerStats?.wins ?? 0,
      draws: cProfile.careerStats?.draws ?? 0,
      losses: cProfile.careerStats?.losses ?? 0,
      goalsFor: cProfile.careerStats?.goalsFor ?? 0,
      goalsAgainst: cProfile.careerStats?.goalsAgainst ?? 0,
      titles: (cProfile.careerStats?.titles ?? 0) + 1,
      signings: cProfile.careerStats?.signings ?? 0,
      sales: cProfile.careerStats?.sales ?? 0,
      youthPromoted: cProfile.careerStats?.youthPromoted ?? 0,
    },
    jobHistory: (cProfile.jobHistory || []).map((j) =>
      j.endDate === null ? { ...j, titlesWon: j.titlesWon + 1 } : j
    ),
    trophies: [
      {
        id: `trophy_${competitionId}_${Date.now()}`,
        season: save.season,
        competition: competitionName,
        clubName: champ.name,
        date,
      },
      ...(cProfile.trophies || []),
    ],
  });

  let updatedCoach = save.coach;
  if (save.currentClubId === championClubId) {
    updatedCoach = applyTrophyToCoach(save.coach);
  }

  let updatedHumanCoaches = save.humanCoaches;
  if (save.humanCoaches && save.humanCoaches.length > 0) {
    updatedHumanCoaches = save.humanCoaches.map((slot) =>
      slot.currentClubId === championClubId
        ? { ...slot, coach: applyTrophyToCoach(slot.coach) }
        : slot
    );
  }

  const prizeText = ` Premiação líquida pelo título: +${formatCurrency(netChampionPrize)}.`;
  const viceClub = runnerUpClubId ? clubs.find((c) => c.id === runnerUpClubId) : undefined;
  const viceText =
    viceClub && netRunnerUpPrize > 0
      ? ` Vice (${viceClub.name}): +${formatCurrency(netRunnerUpPrize)}.`
      : '';
  const sponsorText =
    titleSponsorBonus > 0
      ? ` Bônus de título do patrocinador: +${formatCurrency(titleSponsorBonus)}.`
      : '';

  return {
    clubs: updatedClubs,
    coach: updatedCoach,
    humanCoaches: updatedHumanCoaches,
    newsItem: {
      id: `news_champ_${competitionId}_${Date.now()}`,
      date,
      category: 'Competição',
      title: `${champ.name} conquista o título: ${competitionName}!`,
      summary: `Campanha encerrada com volta olímpica na temporada ${save.season}.${prizeText}${viceText}${sponsorText}`,
      read: false,
    },
  };
}

export function progressSeasonCompetitions(
  save: CareerSave,
  seasonState: SeasonState,
  clubs: Club[],
  refDate: string,
  floorDate?: string
): {
  seasonState: SeasonState;
  clubs: Club[];
  coach: CareerSave['coach'];
  humanCoaches?: CareerSave['humanCoaches'];
  addedNews: NewsItem[];
  generatedNewFixtures: boolean;
} {
  const nextSeason = { ...seasonState };
  const yr = nextSeason.seasonYear || Number(refDate.slice(0, 4)) || 2027;
  const americasYr = nextSeason.americasYear || yr;
  const euroStartYr = nextSeason.euroYear || americasYr - 1;
  const euroEndYr = nextSeason.euroEndYear || americasYr;
  const euroDisplayLabel = `${euroStartYr}/${String(euroEndYr).slice(-2)}`;
  const isSpringEuroSprint = euroEndYr === americasYr && refDate < `${americasYr}-06-25`;
  const generationFloor = floorDate && floorDate < refDate ? floorDate : refDate;
  const stageAnchorDate = (priorFixes?: MatchFixture[]) => {
    let d = generationFloor;
    if (priorFixes) {
      for (let i = 0; i < priorFixes.length; i++) {
        if (priorFixes[i].date > d) d = priorFixes[i].date;
      }
    }
    return d;
  };
  const minNextDate = (target: string, minDays = 4, priorFixes?: MatchFixture[]) =>
    clampMinDate(target, addDaysISO(stageAnchorDate(priorFixes), minDays));
  let nextClubs = clubs;
  let nextCoach = save.coach;
  let nextHumanCoaches = save.humanCoaches;
  const addedNews: NewsItem[] = [];
  const clubsMap = new Map(clubs.map((c) => [c.id, c]));
  const newFixtures: MatchFixture[] = [];
  const newStandings = { ...nextSeason.standings };
  const championRecords = [...(nextSeason.championRecords || [])];
  const championSet = new Set(championRecords.map((r) => r.competitionId));
  const careerChampionHistory = [...(nextSeason.careerChampionHistory || [])];
  const historyKeySet = new Set(
    careerChampionHistory.map((h) => `${h.competitionId}::${h.year}`)
  );
  let nextCareerRecords = nextSeason.careerPlayerRecords
    ? { ...nextSeason.careerPlayerRecords }
    : {};

  // Index fixtures by competitionId ONCE (turns ~35 full scans into 1 O(n) pass)
  const fixturesByComp = new Map<string, MatchFixture[]>();
  for (let i = 0; i < nextSeason.fixtures.length; i++) {
    const f = nextSeason.fixtures[i];
    let arr = fixturesByComp.get(f.competitionId);
    if (!arr) {
      arr = [];
      fixturesByComp.set(f.competitionId, arr);
    }
    arr.push(f);
  }
  const getCompFix = (compId: string) => fixturesByComp.get(compId) || [];

  const registerTitle = (
    competitionId: string,
    competitionName: string,
    clubId: string,
    customSummary?: string,
    runnerUpClubId?: string
  ) => {
    if (championSet.has(competitionId)) return;
    championSet.add(competitionId);
    let titleDate = '';
    const candidateFix = [...getCompFix(`${competitionId}_ko`), ...getCompFix(competitionId)];
    for (let i = 0; i < candidateFix.length; i++) {
      const fx = candidateFix[i];
      if (fx.played && fx.date <= refDate && fx.date > titleDate) {
        titleDate = fx.date;
      }
    }
    if (!titleDate) titleDate = refDate;

    championRecords.push({ competitionId, competitionName, clubId, runnerUpClubId, date: titleDate });
    const titleYear = extractYearFromDateOrName(titleDate, competitionName, yr);
    const histKey = `${competitionId}::${titleYear}`;
    if (!historyKeySet.has(histKey)) {
      historyKeySet.add(histKey);
      careerChampionHistory.push({
        competitionId,
        competitionName,
        clubId,
        runnerUpClubId,
        date: titleDate,
        year: titleYear,
      });
    }
    const res = awardChampion(
      nextClubs,
      { ...save, coach: nextCoach, humanCoaches: nextHumanCoaches },
      clubId,
      competitionId,
      competitionName,
      titleDate,
      nextSeason.activeSponsors,
      runnerUpClubId
    );
    nextClubs = res.clubs;
    nextCoach = res.coach;
    nextHumanCoaches = res.humanCoaches;
    const champClubObj = clubsMap.get(clubId);
    if (save.players && save.players.length > 0) {
      nextCareerRecords = creditTitleToSquadPlayers({
        records: nextCareerRecords,
        players: save.players,
        championClubId: clubId,
        championClubName: champClubObj?.name || clubId,
        competitionId,
        competitionName,
        year: titleYear,
        clubsMap,
      });
    }
    if (res.newsItem) {
      const prizeInfo = getCompetitionPrizePool(competitionId);
      const summaryWithPrize = customSummary
        ? `${customSummary} Premiação: +${formatCurrency(prizeInfo.championPrize)}.`
        : res.newsItem.summary;
      addedNews.push({ ...res.newsItem, summary: summaryWithPrize });
    }
  };

  const paidPrizeStages: Record<string, boolean> = { ...(nextSeason.paidPrizeStages || {}) };
  const awardStagePrize = (
    stageKey: string,
    clubIds: string[],
    amountOrResolver: number | ((club: Club) => number)
  ) => {
    if (paidPrizeStages[stageKey] || clubIds.length === 0) return;
    paidPrizeStages[stageKey] = true;
    const uniqueIds = Array.from(new Set(clubIds));
    const bonusById = new Map<string, number>();
    const clubMapNow = new Map(nextClubs.map((c) => [c.id, c]));
    uniqueIds.forEach((cid) => {
      const clubObj = clubMapNow.get(cid);
      if (!clubObj) return;
      const amt =
        typeof amountOrResolver === 'function' ? amountOrResolver(clubObj) : amountOrResolver;
      if (amt > 0) bonusById.set(cid, Math.round(amt));
    });
    if (bonusById.size > 0) {
      nextClubs = nextClubs.map((c) => {
        const b = bonusById.get(c.id);
        return b ? { ...c, budget: c.budget + b } : c;
      });
    }
  };

  // 0. LIGAS NACIONAIS (1ª e 2ª divisões de todos os países)
  const regularLeagues: { id: string; name: string }[] = [
    { id: 'bra_a', name: `Brasileirão Série A ${americasYr}` },
    { id: 'bra_b', name: `Brasileirão Série B ${americasYr}` },
    { id: 'arg_1', name: `Liga Profesional Argentina ${americasYr}` },
    { id: 'arg_2', name: `Primera Nacional ${americasYr}` },
    { id: 'uru_1', name: `Campeonato Uruguayo ${americasYr}` },
    { id: 'uru_2', name: `Segunda División Uruguai ${americasYr}` },
    { id: 'col_1', name: `Liga BetPlay Colômbia ${americasYr}` },
    { id: 'col_2', name: `Torneo BetPlay Colômbia ${americasYr}` },
    { id: 'chi_1', name: `Liga de Primera Chile ${americasYr}` },
    { id: 'chi_2', name: `Primera B Chile ${americasYr}` },
    { id: 'ecu_1', name: `LigaPro Equador ${americasYr}` },
    { id: 'ecu_2', name: `LigaPro Serie B Equador ${americasYr}` },
    { id: 'par_1', name: `División de Honor Paraguai ${americasYr}` },
    { id: 'par_2', name: `División Intermedia Paraguai ${americasYr}` },
    { id: 'per_1', name: `Liga 1 Peru ${americasYr}` },
    { id: 'per_2', name: `Liga 2 Peru ${americasYr}` },
    { id: 'bol_1', name: `División Profesional Bolívia ${americasYr}` },
    { id: 'bol_2', name: `Copa Simón Bolívar ${americasYr}` },
    { id: 'ven_1', name: `Liga FUTVE Venezuela ${americasYr}` },
    { id: 'ven_2', name: `Liga FUTVE 2 Venezuela ${americasYr}` },
    { id: 'eng_1', name: `Premier League ${euroDisplayLabel}` },
    { id: 'eng_2', name: `EFL Championship ${euroDisplayLabel}` },
    { id: 'esp_1', name: `La Liga ${euroDisplayLabel}` },
    { id: 'esp_2', name: `La Liga Hypermotion ${euroDisplayLabel}` },
    { id: 'ita_1', name: `Serie A Itália ${euroDisplayLabel}` },
    { id: 'ita_2', name: `Serie BKT Itália ${euroDisplayLabel}` },
    { id: 'ger_1', name: `Bundesliga ${euroDisplayLabel}` },
    { id: 'ger_2', name: `2. Bundesliga ${euroDisplayLabel}` },
    { id: 'fra_1', name: `Ligue 1 ${euroDisplayLabel}` },
    { id: 'fra_2', name: `Ligue 2 BKT ${euroDisplayLabel}` },
    { id: 'por_1', name: `Liga Portugal ${euroDisplayLabel}` },
    { id: 'por_2', name: `Liga Portugal 2 ${euroDisplayLabel}` },
    { id: 'eur_1', name: `Liga Outros Europa ${euroDisplayLabel}` },
    { id: 'eur_2', name: `Liga Europa Challenger ${euroDisplayLabel}` },
    { id: 'usa_1', name: `Major League Soccer ${americasYr}` },
    { id: 'usa_2', name: `USL Championship ${americasYr}` },
    { id: 'ksa_1', name: `Saudi Pro League ${euroDisplayLabel}` },
    { id: 'ksa_2', name: `Saudi First Division ${euroDisplayLabel}` },
    { id: 'wor_1', name: `Liga Outros do Mundo ${americasYr}` },
    { id: 'wor_2', name: `Liga Mundial B ${americasYr}` },
  ];
  regularLeagues.forEach((lg) => {
    if (championSet.has(lg.id)) return;
    const fix = getCompFix(lg.id);
    if (fix.length > 0 && fix.every((f) => f.played)) {
      const sorted = sortStandingsRows(nextSeason.standings[lg.id] || [], clubsMap);
      if (sorted[0]) {
        registerTitle(lg.id, lg.name, sorted[0].clubId, undefined, sorted[1]?.clubId);
        // Premiação e cota de colocação para toda a tabela (do 3º ao último colocado)
        const { championPrize } = getCompetitionPrizePool(lg.id);
        const totalRows = sorted.length;
        const placementBonusByClub = new Map<string, number>();
        for (let idx = 2; idx < totalRows; idx++) {
          const t = (idx - 2) / Math.max(1, totalRows - 3);
          const share = Math.max(0.05, 0.56 * Math.pow(1 - t, 1.50) + 0.05);
          placementBonusByClub.set(sorted[idx].clubId, Math.round(championPrize * share));
        }
        if (placementBonusByClub.size > 0) {
          nextClubs = nextClubs.map((c) => {
            const b = placementBonusByClub.get(c.id);
            return b ? { ...c, budget: c.budget + b } : c;
          });
        }
      }
    }
  });

  // 1. SÉRIE C: 1ª Fase (Abr-Ago) -> Quadrangulares (Set-Out) -> Final (Out-Nov)
  if (!nextSeason.serieCPhase2Generated) {
    const serieCFix = getCompFix('bra_c');
    if (serieCFix.length > 0 && serieCFix.every((f) => f.played)) {
      const rows = sortStandingsRows(nextSeason.standings['bra_c'] || [], clubsMap);
      if (rows.length >= 8) {
        const gB = [rows[0].clubId, rows[3].clubId, rows[4].clubId, rows[7].clubId];
        const gC = [rows[1].clubId, rows[2].clubId, rows[5].clubId, rows[6].clubId];

        const makeQuad = (ids: string[], compId: string, groupName: string) => {
          newStandings[compId] = ids.map((id) => ({
            clubId: id,
            divisionId: compId,
            groupName,
            played: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            goalsFor: 0,
            goalsAgainst: 0,
            points: 0,
            form: [],
          }));
          const out: MatchFixture[] = [];
          const base = minNextDate(`${americasYr}-09-12`, 5, serieCFix);
          let r = 1;
          for (let leg = 0; leg < 2; leg++) {
            const pairs = [
              [ids[0], ids[3]],
              [ids[1], ids[2]],
              [ids[0], ids[2]],
              [ids[3], ids[1]],
              [ids[0], ids[1]],
              [ids[2], ids[3]],
            ];
            for (let i = 0; i < pairs.length; i += 2) {
              const dt = addDaysISO(base, (r - 1) * 4);
              [pairs[i], pairs[i + 1]].forEach(([a, b], idx) => {
                out.push({
                  id: `fix_${compId}_r${r}_${idx}`,
                  competitionId: compId,
                  competitionName: `Série C · Quadrangular ${groupName}`,
                  competitionKind: 'league',
                  groupName,
                  round: r,
                  roundLabel: `Quadrangular ${groupName} · Rodada ${r}`,
                  date: dt,
                  homeClubId: leg === 0 ? a : b,
                  awayClubId: leg === 0 ? b : a,
                  played: false,
                });
              });
              r++;
            }
          }
          return out;
        };

        newFixtures.push(
          ...makeQuad(gB, 'bra_c_qB', 'Grupo B'),
          ...makeQuad(gC, 'bra_c_qC', 'Grupo C')
        );
        awardStagePrize(`${americasYr}::bra_c_quad`, [...gB, ...gC], 600_000);
        nextSeason.serieCPhase2Generated = true;
      }
    }
  } else if (!nextSeason.serieCFinalGenerated) {
    const qBFix = getCompFix('bra_c_qB');
    const qCFix = getCompFix('bra_c_qC');
    if (
      qBFix.length > 0 &&
      qCFix.length > 0 &&
      qBFix.every((f) => f.played) &&
      qCFix.every((f) => f.played)
    ) {
      const topB = sortStandingsRows(nextSeason.standings['bra_c_qB'] || [], clubsMap)[0];
      const topC = sortStandingsRows(nextSeason.standings['bra_c_qC'] || [], clubsMap)[0];
      if (topB && topC) {
        const cFinLeg1 = minNextDate(`${americasYr}-10-31`, 5, [...qBFix, ...qCFix]);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures([[topB.clubId, topC.clubId]], {
            idPrefix: 'fix_bra_c_final',
            competitionId: 'bra_c_final',
            competitionName: `Série C ${americasYr} · Final`,
            round: 1,
            stageLabel: 'Final Série C',
            leg1Date: cFinLeg1,
            leg2Date: addDaysISO(cFinLeg1, 8),
          })
        );
        awardStagePrize(`${americasYr}::bra_c_final`, [topB.clubId, topC.clubId], 1_500_000);
        nextSeason.serieCFinalGenerated = true;
      }
    }
  } else {
    const cFinal = getCompFix('bra_c_final');
    if (cFinal.length > 0 && cFinal.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(cFinal, clubsMap);
      if (winners[0]) registerTitle('bra_c', `Brasileirão Série C ${americasYr}`, winners[0], undefined, losers[0]);
    }
  }

  // 2. SÉRIE D: 16 Grupos -> 64-avos -> 32-avos -> Oitavas -> Quartas -> Semis + Playoffs (6 acessos) -> Final
  const dStage = nextSeason.serieDKnockoutRound || 0;
  const dGroupParticipants = (nextSeason.standings['bra_d'] || []).map((r) => r.clubId);
  if (dGroupParticipants.length > 0) {
    awardStagePrize(`${americasYr}::bra_d_groups`, dGroupParticipants, 150_000);
  }
  if (dStage === 0) {
    const dGroupFix = getCompFix('bra_d');
    if (dGroupFix.length > 0 && dGroupFix.every((f) => f.played)) {
      const allDRows = nextSeason.standings['bra_d'] || [];
      const byGroup = new Map<string, LeagueStandingRow[]>();
      allDRows.forEach((r) => {
        const g = r.groupName || 'Grupo A1';
        const list = byGroup.get(g) || [];
        list.push(r);
        byGroup.set(g, list);
      });
      const pairs: [string, string][] = [];
      for (let i = 1; i <= 15; i += 2) {
        const g1 = sortStandingsRows(byGroup.get(`Grupo A${i}`) || [], clubsMap);
        const g2 = sortStandingsRows(byGroup.get(`Grupo A${i + 1}`) || [], clubsMap);
        if (g1.length >= 4 && g2.length >= 4) {
          pairs.push([g2[3].clubId, g1[0].clubId]);
          pairs.push([g1[3].clubId, g2[0].clubId]);
          pairs.push([g2[2].clubId, g1[1].clubId]);
          pairs.push([g1[2].clubId, g2[1].clubId]);
        }
      }
      if (pairs.length > 0) {
        const d1Leg1 = minNextDate(`${americasYr}-07-18`, 5, dGroupFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(pairs, {
            idPrefix: 'fix_bra_d_r1',
            competitionId: 'bra_d_ko',
            competitionName: `Série D ${americasYr} · Mata-Mata`,
            round: 1,
            stageLabel: '64-avos de Final',
            leg1Date: d1Leg1,
            leg2Date: addDaysISO(d1Leg1, 7),
          })
        );
        awardStagePrize(`${americasYr}::bra_d_r1`, pairs.flat(), 150_000);
        nextSeason.serieDKnockoutRound = 1;
      }
    }
  } else if (dStage >= 1 && dStage <= 5) {
    const stageFix = getCompFix('bra_d_ko').filter((f) => f.round === dStage);
    if (stageFix.length > 0 && stageFix.every((f) => f.played)) {
      if (dStage < 4) {
        const { winners } = resolveKnockoutTies(stageFix, clubsMap);
        const nextRound = dStage + 1;
        const labels: Record<number, string> = {
          2: '32-avos de Final',
          3: 'Oitavas de Final',
          4: 'Quartas de Final (Vale Acesso)',
        };
        const dTarget: Record<number, string> = {
          2: `${americasYr}-08-01`,
          3: `${americasYr}-08-15`,
          4: `${americasYr}-08-30`,
        };
        const dStageBonus: Record<number, number> = {
          2: 220_000,
          3: 320_000,
          4: 550_000,
        };
        const dLeg1 = minNextDate(dTarget[nextRound], 4, stageFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(
            buildSeededPairs(winners, americasYr * 59 + nextRound),
            {
              idPrefix: `fix_bra_d_r${nextRound}`,
              competitionId: 'bra_d_ko',
              competitionName: `Série D ${americasYr} · Mata-Mata`,
              round: nextRound,
              stageLabel: labels[nextRound],
              leg1Date: dLeg1,
              leg2Date: addDaysISO(dLeg1, 7),
            }
          )
        );
        awardStagePrize(`${americasYr}::bra_d_r${nextRound}`, winners, dStageBonus[nextRound] || 200_000);
        nextSeason.serieDKnockoutRound = nextRound;
      } else if (dStage === 4) {
        const { winners, losers } = resolveKnockoutTies(stageFix, clubsMap);
        const sfLeg1 = minNextDate(`${americasYr}-09-19`, 4, stageFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(
            buildSeededPairs(winners, americasYr * 61 + 5),
            {
              idPrefix: 'fix_bra_d_sf',
              competitionId: 'bra_d_ko',
              competitionName: `Série D ${americasYr} · Semifinais`,
              round: 5,
              stageLabel: 'Semifinais',
              leg1Date: sfLeg1,
              leg2Date: addDaysISO(sfLeg1, 7),
            }
          ),
          ...buildTwoLeggedTieFixtures(
            buildSeededPairs(losers, americasYr * 67 + 5),
            {
              idPrefix: 'fix_bra_d_po',
              competitionId: 'bra_d_ko',
              competitionName: `Série D ${americasYr} · Playoffs do Acesso`,
              round: 5,
              stageLabel: 'Playoff de Acesso (5ª/6ª vaga)',
              leg1Date: sfLeg1,
              leg2Date: addDaysISO(sfLeg1, 7),
            }
          )
        );
        awardStagePrize(`${americasYr}::bra_d_r5`, winners, 850_000);
        awardStagePrize(`${americasYr}::bra_d_po`, losers, 350_000);
        nextSeason.serieDKnockoutRound = 5;
      } else if (dStage === 5) {
        const sfOnly = stageFix.filter((f) => f.id.startsWith('fix_bra_d_sf'));
        const { winners } = resolveKnockoutTies(sfOnly, clubsMap);
        if (winners.length >= 2) {
          const finLeg1 = minNextDate(`${americasYr}-10-18`, 5, stageFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures([[winners[0], winners[1]]], {
              idPrefix: 'fix_bra_d_final',
              competitionId: 'bra_d_ko',
              competitionName: `Série D ${americasYr} · Final`,
              round: 6,
              stageLabel: 'Final Série D',
              leg1Date: finLeg1,
              leg2Date: addDaysISO(finLeg1, 7),
            })
          );
          nextSeason.serieDKnockoutRound = 6;
        }
      }
    }
  } else if (dStage === 6) {
    const dFinal = getCompFix('bra_d_ko').filter((f) => f.round === 6);
    if (dFinal.length > 0 && dFinal.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(dFinal, clubsMap);
      if (winners[0]) registerTitle('bra_d', `Brasileirão Série D ${americasYr}`, winners[0], undefined, losers[0]);
    }
  }

  // 3. COPA DO BRASIL (Formato Real 126 clubes · 9 Fases · 2 Vagas Libertadores · Final em Jogo Único)
  const cdbStage = nextSeason.copaBrasilStage || 1;
  const cdbAllFix = getCompFix('copa_brasil');
  const cdbR1Clubs = cdbAllFix.filter((f) => f.round === 1).flatMap((f) => [f.homeClubId, f.awayClubId]);
  if (cdbR1Clubs.length > 0) {
    awardStagePrize(`${americasYr}::cdb_f1`, cdbR1Clubs, 830_000);
  }
  const cdbFix = cdbAllFix.filter((f) => f.round === cdbStage);
  if (cdbFix.length > 0 && cdbFix.every((f) => f.played)) {
    const { winners, losers } = resolveKnockoutTies(cdbFix, clubsMap);
    const entrants = nextSeason.copaBrasilEntrants;

    if (cdbStage === 1) {
      const f2Add = entrants?.f2 || nextClubs
        .filter((c) => c.countryId === 'bra' && (c.divisionId === 'bra_c' || c.divisionId === 'bra_b') && !winners.includes(c.id))
        .slice(0, 34)
        .map((c) => c.id);
      const pool = [...winners, ...f2Add];
      newFixtures.push(
        ...buildSingleLegTieFixtures(
          buildSeededPairs(pool, americasYr * 89 + 2),
          {
            idPrefix: 'fix_cdb_s2',
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${americasYr}`,
            round: 2,
            roundLabel: `2ª Fase · Jogo Único (${pool.length} clubes)`,
            date: minNextDate(`${americasYr}-03-04`, 6, cdbFix),
          }
        )
      );
      awardStagePrize(`${americasYr}::cdb_f2`, pool, 1_000_000);
      nextSeason.copaBrasilStage = 2;
    } else if (cdbStage === 2) {
      const f3Add = entrants?.f3 || nextClubs
        .filter((c) => c.countryId === 'bra' && c.divisionId === 'bra_b' && !winners.includes(c.id))
        .slice(0, 4)
        .map((c) => c.id);
      const pool = [...winners, ...f3Add];
      newFixtures.push(
        ...buildSingleLegTieFixtures(
          buildSeededPairs(pool, americasYr * 89 + 3),
          {
            idPrefix: 'fix_cdb_s3',
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${americasYr}`,
            round: 3,
            roundLabel: `3ª Fase · Jogo Único (${pool.length} clubes)`,
            date: minNextDate(`${americasYr}-03-25`, 6, cdbFix),
          }
        )
      );
      awardStagePrize(`${americasYr}::cdb_f3`, pool, 1_500_000);
      nextSeason.copaBrasilStage = 3;
    } else if (cdbStage === 3) {
      newFixtures.push(
        ...buildSingleLegTieFixtures(
          buildSeededPairs(winners, americasYr * 89 + 4),
          {
            idPrefix: 'fix_cdb_s4',
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${americasYr}`,
            round: 4,
            roundLabel: `4ª Fase · Jogo Único (${winners.length} clubes)`,
            date: minNextDate(`${americasYr}-04-15`, 6, cdbFix),
          }
        )
      );
      awardStagePrize(`${americasYr}::cdb_f4`, winners, 2_200_000);
      nextSeason.copaBrasilStage = 4;
    } else if (cdbStage === 4) {
      const f5Add = entrants?.f5 || nextClubs
        .filter((c) => c.divisionId === 'bra_a' && !winners.includes(c.id))
        .map((c) => c.id);
      const pool = [...winners, ...f5Add];
      const f5Pairs =
        f5Add.length > 0 && winners.length >= f5Add.length
          ? buildSeededPotCupPairs(f5Add, winners, americasYr * 89 + 5)
          : buildSeededPairs(pool, americasYr * 89 + 5);
      const f5Leg1 = minNextDate(`${americasYr}-05-06`, 6, cdbFix);
      newFixtures.push(
        ...buildTwoLeggedTieFixtures(f5Pairs, {
          idPrefix: 'fix_cdb_s5',
          competitionId: 'copa_brasil',
          competitionName: `Copa do Brasil ${americasYr}`,
          round: 5,
          stageLabel: '5ª Fase (16-avos)',
          leg1Date: f5Leg1,
          leg2Date: minNextDate(`${americasYr}-05-20`, 13, cdbFix),
        })
      );
      awardStagePrize(`${americasYr}::cdb_f5`, pool, 2_315_000);
      nextSeason.copaBrasilStage = 5;
    } else if (cdbStage >= 5 && cdbStage <= 7) {
      const nextRound = cdbStage + 1;
      const stageNames: Record<number, string> = {
        6: 'Oitavas de Final',
        7: 'Quartas de Final',
        8: 'Semifinais',
      };
      const stageDates: Record<number, [string, string]> = {
        6: [`${americasYr}-07-29`, `${americasYr}-08-12`],
        7: [`${americasYr}-09-02`, `${americasYr}-09-16`],
        8: [`${americasYr}-10-21`, `${americasYr}-11-04`],
      };
      const stagePrizes: Record<number, number> = {
        6: 3_630_000,
        7: 4_740_000,
        8: 9_920_000,
      };
      newFixtures.push(
        ...buildTwoLeggedTieFixtures(
          buildSeededPairs(winners, americasYr * 89 + nextRound),
          {
            idPrefix: `fix_cdb_s${nextRound}`,
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${americasYr}`,
            round: nextRound,
            stageLabel: stageNames[nextRound],
            leg1Date: minNextDate(stageDates[nextRound][0], 6, cdbFix),
            leg2Date: minNextDate(stageDates[nextRound][1], 13, cdbFix),
          }
        )
      );
      awardStagePrize(`${americasYr}::cdb_f${nextRound}`, winners, stagePrizes[nextRound] || 3_500_000);
      nextSeason.copaBrasilStage = nextRound;
    } else if (cdbStage === 8) {
      if (winners.length >= 2) {
        newFixtures.push(
          ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
            idPrefix: 'fix_cdb_s9',
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${americasYr}`,
            round: 9,
            roundLabel: 'Final · Jogo Único',
            date: minNextDate(`${americasYr}-12-06`, 7, cdbFix),
          })
        );
        nextSeason.copaBrasilStage = 9;
      }
    } else if (cdbStage === 9) {
      if (winners[0]) {
        const viceId = losers[0] || null;
        if (viceId) nextSeason.copaBrasilViceClubId = viceId;
        const champName = clubsMap.get(winners[0])?.name || winners[0];
        const viceName = viceId ? clubsMap.get(viceId)?.name || viceId : '';
        const summary = viceName
          ? `${champName} conquista a Copa do Brasil (vaga direta nos grupos da Libertadores) e o vice ${viceName} garante a 2ª vaga da competição na Pré-Libertadores ${americasYr + 1}.`
          : undefined;
        registerTitle('copa_brasil', `Copa do Brasil ${americasYr}`, winners[0], summary, viceId || undefined);
      }
    }
  }

  // 4. REGIONAIS DO BRASIL
  // 4A. COPA DO NORDESTE (Grupos -> Quartas jogo único -> Semis ida/volta -> Final ida/volta)
  const cneStage = nextSeason.copaNordesteStage || 0;
  if (cneStage === 1) {
    const cneFix = getCompFix('copa_nordeste');
    if (cneFix.length > 0 && cneFix.every((f) => f.played)) {
      const rows = nextSeason.standings['copa_nordeste'] || [];
      const top = (g: string) =>
        sortStandingsRows(rows.filter((r) => r.groupName === g), clubsMap);
      const gA = top('Grupo A');
      const gB = top('Grupo B');
      const gC = top('Grupo C');
      const gD = top('Grupo D');
      if (gA.length >= 2 && gB.length >= 2 && gC.length >= 2 && gD.length >= 2) {
        const qfPairs: [string, string][] = [
          [gA[0].clubId, gB[1].clubId],
          [gB[0].clubId, gA[1].clubId],
          [gC[0].clubId, gD[1].clubId],
          [gD[0].clubId, gC[1].clubId],
        ];
        newFixtures.push(
          ...buildSingleLegTieFixtures(qfPairs, {
            idPrefix: 'fix_cne_qf',
            competitionId: 'copa_nordeste_ko',
            competitionName: `Copa do Nordeste ${americasYr} · Quartas`,
            round: 2,
            roundLabel: 'Quartas · Jogo Único',
            date: minNextDate(`${americasYr}-04-08`, 5, cneFix),
          })
        );
        awardStagePrize(`${americasYr}::cne_qf`, qfPairs.flat(), 500_000);
        nextSeason.copaNordesteStage = 2;
      }
    }
  } else if (cneStage === 2) {
    const qfFix = getCompFix('copa_nordeste_ko').filter((f) => f.round === 2);
    if (qfFix.length > 0 && qfFix.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(qfFix, clubsMap);
      if (winners.length >= 4) {
        const sfLeg1 = minNextDate(`${americasYr}-04-22`, 5, qfFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(
            buildSeededPairs(winners, americasYr * 71 + 3),
            {
              idPrefix: 'fix_cne_sf',
              competitionId: 'copa_nordeste_ko',
              competitionName: `Copa do Nordeste ${americasYr} · Semifinais`,
              round: 3,
              stageLabel: 'Semifinais',
              leg1Date: sfLeg1,
              leg2Date: addDaysISO(sfLeg1, 7),
            }
          )
        );
        awardStagePrize(`${americasYr}::cne_sf`, winners, 800_000);
        nextSeason.copaNordesteStage = 3;
      }
    }
  } else if (cneStage === 3) {
    const sfFix = getCompFix('copa_nordeste_ko').filter((f) => f.round === 3);
    if (sfFix.length > 0 && sfFix.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(sfFix, clubsMap);
      if (winners.length >= 2) {
        const finLeg1 = minNextDate(`${americasYr}-05-20`, 6, sfFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures([[winners[0], winners[1]]], {
            idPrefix: 'fix_cne_final',
            competitionId: 'copa_nordeste_ko',
            competitionName: `Copa do Nordeste ${americasYr} · Final`,
            round: 4,
            stageLabel: 'Final Copa do Nordeste',
            leg1Date: finLeg1,
            leg2Date: addDaysISO(finLeg1, 7),
          })
        );
        nextSeason.copaNordesteStage = 4;
      }
    }
  } else if (cneStage === 4) {
    const fin = getCompFix('copa_nordeste_ko').filter((f) => f.round === 4);
    if (fin.length > 0 && fin.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
      if (winners[0]) registerTitle('copa_nordeste', `Copa do Nordeste ${americasYr}`, winners[0], undefined, losers[0]);
    }
  }

  // 4B. COPA VERDE (Grupos Norte+CO -> Semis Regionais -> Finais Regionais -> Final Nacional)
  const cvStage = nextSeason.copaVerdeStage || 0;
  if (cvStage === 1) {
    const cvFix = getCompFix('copa_verde');
    if (cvFix.length > 0 && cvFix.every((f) => f.played)) {
      const rows = nextSeason.standings['copa_verde'] || [];
      const top = (g: string) =>
        sortStandingsRows(rows.filter((r) => r.groupName === g), clubsMap);
      const nA = top('Norte A');
      const nB = top('Norte B');
      const cA = top('Centro-Oeste A');
      const cB = top('Centro-Oeste B');
      if (nA.length >= 2 && nB.length >= 2 && cA.length >= 2 && cB.length >= 2) {
        const cvSfDate = minNextDate(`${americasYr}-04-09`, 5, cvFix);
        newFixtures.push(
          ...buildSingleLegTieFixtures(
            [
              [nA[0].clubId, nB[1].clubId],
              [nB[0].clubId, nA[1].clubId],
            ],
            {
              idPrefix: 'fix_cv_norte_sf',
              competitionId: 'copa_verde_ko',
              competitionName: `Copa Verde ${americasYr} · Semis Copa Norte`,
              round: 2,
              roundLabel: 'Semi Copa Norte · Único',
              date: cvSfDate,
            }
          ),
          ...buildSingleLegTieFixtures(
            [
              [cA[0].clubId, cB[1].clubId],
              [cB[0].clubId, cA[1].clubId],
            ],
            {
              idPrefix: 'fix_cv_co_sf',
              competitionId: 'copa_verde_ko',
              competitionName: `Copa Verde ${americasYr} · Semis Centro-Oeste`,
              round: 2,
              roundLabel: 'Semi Centro-Oeste · Único',
              date: cvSfDate,
            }
          )
        );
        awardStagePrize(
          `${americasYr}::cv_sf`,
          [nA[0].clubId, nB[1].clubId, nB[0].clubId, nA[1].clubId, cA[0].clubId, cB[1].clubId, cB[0].clubId, cA[1].clubId],
          200_000
        );
        nextSeason.copaVerdeStage = 2;
      }
    }
  } else if (cvStage === 2) {
    const sfFix = getCompFix('copa_verde_ko').filter((f) => f.round === 2);
    if (sfFix.length > 0 && sfFix.every((f) => f.played)) {
      const norteWinners = resolveKnockoutTies(sfFix.filter((f) => f.id.startsWith('fix_cv_norte_sf')), clubsMap).winners;
      const coWinners = resolveKnockoutTies(sfFix.filter((f) => f.id.startsWith('fix_cv_co_sf')), clubsMap).winners;
      if (norteWinners.length >= 2 && coWinners.length >= 2) {
        const cvRegDate = minNextDate(`${americasYr}-04-29`, 6, sfFix);
        newFixtures.push(
          ...buildSingleLegTieFixtures([[norteWinners[0], norteWinners[1]]], {
            idPrefix: 'fix_cv_norte_fin',
            competitionId: 'copa_verde_ko',
            competitionName: `Copa Verde ${americasYr} · Final Copa Norte`,
            round: 3,
            roundLabel: 'Final Copa Norte · Único',
            date: cvRegDate,
          }),
          ...buildSingleLegTieFixtures([[coWinners[0], coWinners[1]]], {
            idPrefix: 'fix_cv_co_fin',
            competitionId: 'copa_verde_ko',
            competitionName: `Copa Verde ${americasYr} · Final Centro-Oeste`,
            round: 3,
            roundLabel: 'Final Centro-Oeste · Único',
            date: cvRegDate,
          })
        );
        awardStagePrize(`${americasYr}::cv_regfin`, [...norteWinners, ...coWinners], 350_000);
        nextSeason.copaVerdeStage = 3;
      }
    }
  } else if (cvStage === 3) {
    const regFin = getCompFix('copa_verde_ko').filter((f) => f.round === 3);
    if (regFin.length > 0 && regFin.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(regFin, clubsMap);
      if (winners.length >= 2) {
        newFixtures.push(
          ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
            idPrefix: 'fix_cv_final',
            competitionId: 'copa_verde_ko',
            competitionName: `Copa Verde ${americasYr} · Final Nacional`,
            round: 4,
            roundLabel: 'Final Copa Verde · Jogo Único',
            date: minNextDate(`${americasYr}-05-14`, 6, regFin),
          })
        );
        nextSeason.copaVerdeStage = 4;
      }
    }
  } else if (cvStage === 4) {
    const fin = getCompFix('copa_verde_ko').filter((f) => f.round === 4);
    if (fin.length > 0 && fin.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
      if (winners[0]) registerTitle('copa_verde', `Copa Verde ${americasYr}`, winners[0], undefined, losers[0]);
    }
  }

  // 4C. COPA SUL-SUDESTE (Grupos A x B -> Semis ida/volta -> Final ida/volta)
  const cssStage = nextSeason.copaSulSudesteStage || 0;
  if (cssStage === 1) {
    const cssFix = getCompFix('copa_sul_sudeste');
    if (cssFix.length > 0 && cssFix.every((f) => f.played)) {
      const rows = nextSeason.standings['copa_sul_sudeste'] || [];
      const gA = sortStandingsRows(rows.filter((r) => r.groupName === 'Grupo A'), clubsMap);
      const gB = sortStandingsRows(rows.filter((r) => r.groupName === 'Grupo B'), clubsMap);
      if (gA.length >= 2 && gB.length >= 2) {
        const cssSfLeg1 = minNextDate(`${americasYr}-04-23`, 5, cssFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(
            [
              [gB[1].clubId, gA[0].clubId],
              [gA[1].clubId, gB[0].clubId],
            ],
            {
              idPrefix: 'fix_css_sf',
              competitionId: 'copa_sul_sudeste_ko',
              competitionName: `Copa Sul-Sudeste ${americasYr} · Semifinais`,
              round: 2,
              stageLabel: 'Semifinais',
              leg1Date: cssSfLeg1,
              leg2Date: addDaysISO(cssSfLeg1, 7),
            }
          )
        );
        awardStagePrize(`${americasYr}::css_sf`, [gB[1].clubId, gA[0].clubId, gA[1].clubId, gB[0].clubId], 450_000);
        nextSeason.copaSulSudesteStage = 2;
      }
    }
  } else if (cssStage === 2) {
    const sfFix = getCompFix('copa_sul_sudeste_ko').filter((f) => f.round === 2);
    if (sfFix.length > 0 && sfFix.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(sfFix, clubsMap);
      if (winners.length >= 2) {
        const cssFinLeg1 = minNextDate(`${americasYr}-05-27`, 6, sfFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures([[winners[0], winners[1]]], {
            idPrefix: 'fix_css_final',
            competitionId: 'copa_sul_sudeste_ko',
            competitionName: `Copa Sul-Sudeste ${americasYr} · Final`,
            round: 3,
            stageLabel: 'Final Sul-Sudeste',
            leg1Date: cssFinLeg1,
            leg2Date: addDaysISO(cssFinLeg1, 7),
          })
        );
        nextSeason.copaSulSudesteStage = 3;
      }
    }
  } else if (cssStage === 3) {
    const fin = getCompFix('copa_sul_sudeste_ko').filter((f) => f.round === 3);
    if (fin.length > 0 && fin.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
      if (winners[0]) registerTitle('copa_sul_sudeste', `Copa Sul-Sudeste ${americasYr}`, winners[0], undefined, losers[0]);
    }
  }

  // 4D. PRÉ-LIBERTADORES OFICIAL EM 3 FASES (F1: 6->3, F2: 3+13=16->8, F3: 8->4 Lib + 4 Sul)
  const preLibStage = nextSeason.preLibertadoresStage || 0;
  const preLibR1Clubs = getCompFix('pre_libertadores')
    .filter((f) => f.round === 1)
    .flatMap((f) => [f.homeClubId, f.awayClubId]);
  if (preLibR1Clubs.length > 0) {
    awardStagePrize(`${americasYr}::prelib_f1`, preLibR1Clubs, 2_200_000);
  }
  const promotePreLibToGroups = (winners: string[], losers: string[], priorPreFix?: MatchFixture[]) => {
    const libGroupDate = minNextDate(`${americasYr}-04-07`, 5, priorPreFix);
    const sulGroupDate = minNextDate(`${americasYr}-04-08`, 6, priorPreFix);

    const directLibIds = (newStandings['libertadores'] || []).map((r) => r.clubId);
    const libAll32 = Array.from(new Set([...directLibIds, ...winners])).slice(0, 32);
    if (libAll32.length === 32 && getCompFix('libertadores').length === 0) {
      const builtLib = buildLibertadoresGroupStage(
        libAll32,
        clubsMap,
        libGroupDate,
        clampMinDate(`${americasYr}-05-26`, addDaysISO(libGroupDate, 35)),
        americasYr * 37
      );
      newStandings['libertadores'] = builtLib.standings;
      newFixtures.push(...builtLib.fixtures);
      nextSeason.libertadoresStage = 1;
    }

    const directSulIds = (newStandings['sul_americana'] || []).map((r) => r.clubId);
    const sulAll32 = Array.from(new Set([...directSulIds, ...losers])).slice(0, 32);
    if (sulAll32.length === 32 && getCompFix('sul_americana').length === 0) {
      const builtSul = buildSulAmericanaGroupStage(
        sulAll32,
        clubsMap,
        sulGroupDate,
        clampMinDate(`${americasYr}-05-27`, addDaysISO(sulGroupDate, 35)),
        americasYr * 41
      );
      newStandings['sul_americana'] = builtSul.standings;
      newFixtures.push(...builtSul.fixtures);
      nextSeason.sulAmericanaStage = 1;
    }

    nextSeason.preLibertadoresStage = 4;
    const qualifiedNames = winners.map((id) => clubsMap.get(id)?.shortName || id).join(', ');
    addedNews.push({
      id: `news_prelib_done_${Date.now()}`,
      date: refDate,
      category: 'Competição',
      title: 'Pré-Libertadores define os 4 últimos classificados aos grupos!',
      summary: `${qualifiedNames} avançam para a Fase de Grupos da Libertadores ${americasYr}; os eliminados da 3ª Fase seguem para a Copa Sul-Americana.`,
      read: false,
    });
  };

  if (preLibStage === 1) {
    const p1Fix = getCompFix('pre_libertadores').filter((f) => f.round === 1);
    if (p1Fix.length > 0 && p1Fix.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(p1Fix, clubsMap);
      const seeds2 = nextSeason.preLibertadoresF2Seeds || [];
      if (seeds2.length > 0 && winners.length >= 2) {
        const f2Pool = Array.from(new Set([...seeds2, ...winners]));
        const halfF2 = Math.floor(f2Pool.length / 2);
        const f2Pairs = buildSeededKnockoutDraw(
          f2Pool.slice(0, halfF2),
          f2Pool.slice(halfF2, halfF2 * 2),
          clubsMap,
          false,
          americasYr * 19
        );
        const f2Leg1 = minNextDate(`${americasYr}-02-18`, 5, p1Fix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(f2Pairs, {
            idPrefix: 'fix_prelib_f2',
            competitionId: 'pre_libertadores',
            competitionName: `Pré-Libertadores ${americasYr} · 2ª Fase`,
            round: 2,
            stageLabel: '2ª Fase Preliminar',
            leg1Date: f2Leg1,
            leg2Date: addDaysISO(f2Leg1, 7),
          })
        );
        awardStagePrize(`${americasYr}::prelib_f2`, f2Pool, 2_800_000);
        nextSeason.preLibertadoresStage = 2;
      } else if (winners.length >= 8) {
        // Legacy save fallback (old 16-team 2-round Pre-Libertadores)
        const preLeg1 = minNextDate(`${americasYr}-02-25`, 5, p1Fix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(buildSeededPairs(winners, americasYr * 23), {
            idPrefix: 'fix_prelib_f2',
            competitionId: 'pre_libertadores',
            competitionName: `Pré-Libertadores ${americasYr} · Fase Final`,
            round: 2,
            stageLabel: 'Fase Final Preliminar',
            leg1Date: preLeg1,
            leg2Date: minNextDate(`${americasYr}-03-04`, 12, p1Fix),
          })
        );
        awardStagePrize(`${americasYr}::prelib_f2`, winners, 3_300_000);
        nextSeason.preLibertadoresStage = 2;
      }
    }
  } else if (preLibStage === 2) {
    const p2Fix = getCompFix('pre_libertadores').filter((f) => f.round === 2);
    if (p2Fix.length > 0 && p2Fix.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(p2Fix, clubsMap);
      if (winners.length >= 8) {
        const sortedW = [...winners].sort(
          (a, b) => (clubsMap.get(b)?.reputation || 70) - (clubsMap.get(a)?.reputation || 70)
        );
        const f3Pairs = buildSeededKnockoutDraw(
          sortedW.slice(0, 4),
          sortedW.slice(4, 8),
          clubsMap,
          false,
          americasYr * 29
        );
        const f3Leg1 = minNextDate(`${americasYr}-03-04`, 5, p2Fix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(f3Pairs, {
            idPrefix: 'fix_prelib_f3',
            competitionId: 'pre_libertadores',
            competitionName: `Pré-Libertadores ${americasYr} · 3ª Fase`,
            round: 3,
            stageLabel: '3ª Fase Preliminar',
            leg1Date: f3Leg1,
            leg2Date: minNextDate(`${americasYr}-03-11`, 12, p2Fix),
          })
        );
        awardStagePrize(`${americasYr}::prelib_f3`, winners, 3_300_000);
        nextSeason.preLibertadoresStage = 3;
      } else {
        promotePreLibToGroups(winners, losers, p2Fix);
      }
    }
  } else if (preLibStage === 3) {
    const p3Fix = getCompFix('pre_libertadores').filter((f) => f.round === 3);
    if (p3Fix.length > 0 && p3Fix.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(p3Fix, clubsMap);
      promotePreLibToGroups(winners, losers, p3Fix);
    }
  }

  // 5. COPA LIBERTADORES (Grupos Abr-Mai -> Oitavas Ago -> Quartas Set -> Semis Out -> Final Nov)
  const libStage = nextSeason.libertadoresStage || 0;
  const libGroupTeams = (newStandings['libertadores'] || []).map((r) => r.clubId);
  if (libGroupTeams.length >= 16 && getCompFix('libertadores').length > 0) {
    awardStagePrize(`${americasYr}::lib_groups`, libGroupTeams, 16_500_000);
  }
  if (libStage === 1) {
    const groupFix = getCompFix('libertadores');
    if (groupFix.length > 0 && groupFix.every((f) => f.played)) {
      const rows = nextSeason.standings['libertadores'] || [];
      const groups = [
        'Grupo A', 'Grupo B', 'Grupo C', 'Grupo D',
        'Grupo E', 'Grupo F', 'Grupo G', 'Grupo H',
      ];
      const top1: string[] = [];
      const top2: string[] = [];
      groups.forEach((g) => {
        const sorted = sortStandingsRows(rows.filter((r) => r.groupName === g), clubsMap);
        if (sorted[0]) top1.push(sorted[0].clubId);
        if (sorted[1]) top2.push(sorted[1].clubId);
      });

      if (top1.length === 8 && top2.length === 8) {
        const r16Pairs = buildSeededKnockoutDraw(top1, top2, clubsMap, true, americasYr * 103);
        const r16Leg1 = minNextDate(`${americasYr}-08-11`, 6, groupFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(r16Pairs, {
            idPrefix: 'fix_lib_r16',
            competitionId: 'libertadores_ko',
            competitionName: `Libertadores ${americasYr} · Oitavas`,
            round: 2,
            stageLabel: 'Oitavas de Final',
            leg1Date: r16Leg1,
            leg2Date: addDaysISO(r16Leg1, 7),
          })
        );
        awardStagePrize(`${americasYr}::lib_r16`, [...top1, ...top2], 7_000_000);
        nextSeason.libertadoresStage = 2;
      } else if (top1.length === 4 && top2.length === 4) {
        const qfPairs = buildSeededKnockoutDraw(top1, top2, clubsMap, true, americasYr * 103);
        const qfLeg1 = minNextDate(`${americasYr}-09-15`, 6, groupFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(qfPairs, {
            idPrefix: 'fix_lib_qf',
            competitionId: 'libertadores_ko',
            competitionName: `Libertadores ${americasYr} · Quartas`,
            round: 3,
            stageLabel: 'Quartas de Final',
            leg1Date: qfLeg1,
            leg2Date: addDaysISO(qfLeg1, 7),
          })
        );
        awardStagePrize(`${americasYr}::lib_qf`, [...top1, ...top2], 9_500_000);
        nextSeason.libertadoresStage = 3;
      }
    }
  } else if (libStage >= 2 && libStage <= 4) {
    const stageFix = getCompFix('libertadores_ko').filter((f) => f.round === libStage);
    if (stageFix.length > 0 && stageFix.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(stageFix, clubsMap);
      const nextR = libStage + 1;
      if (nextR === 3 && winners.length >= 8) {
        const qfLeg1 = minNextDate(`${americasYr}-09-15`, 6, stageFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(
            buildSeededPairs(winners, americasYr * 107 + nextR),
            {
              idPrefix: 'fix_lib_qf',
              competitionId: 'libertadores_ko',
              competitionName: `Libertadores ${americasYr} · Quartas`,
              round: 3,
              stageLabel: 'Quartas de Final',
              leg1Date: qfLeg1,
              leg2Date: addDaysISO(qfLeg1, 7),
            }
          )
        );
        awardStagePrize(`${americasYr}::lib_qf`, winners, 9_500_000);
        nextSeason.libertadoresStage = 3;
      } else if (nextR === 4 && winners.length >= 4) {
        const sfLeg1 = minNextDate(`${americasYr}-10-20`, 6, stageFix);
        newFixtures.push(
          ...buildTwoLeggedTieFixtures(
            buildSeededPairs(winners, americasYr * 107 + nextR),
            {
              idPrefix: 'fix_lib_sf',
              competitionId: 'libertadores_ko',
              competitionName: `Libertadores ${americasYr} · Semifinais`,
              round: 4,
              stageLabel: 'Semifinais',
              leg1Date: sfLeg1,
              leg2Date: addDaysISO(sfLeg1, 7),
            }
          )
        );
        awardStagePrize(`${americasYr}::lib_sf`, winners, 12_800_000);
        nextSeason.libertadoresStage = 4;
      } else if (nextR === 5 && winners.length >= 2) {
        newFixtures.push(
          ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
            idPrefix: 'fix_lib_final',
            competitionId: 'libertadores_ko',
            competitionName: `Libertadores ${americasYr} · Final Única`,
            round: 5,
            roundLabel: 'Final Única · Campo Neutro',
            date: minNextDate(`${americasYr}-11-27`, 7, stageFix),
          })
        );
        nextSeason.libertadoresStage = 5;
      }
    }
  } else if (libStage === 5) {
    const fin = getCompFix('libertadores_ko').filter((f) => f.round === 5);
    if (fin.length > 0 && fin.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
      if (winners[0]) registerTitle('libertadores', `Copa Libertadores ${americasYr}`, winners[0], undefined, losers[0]);
    }
  }

  // 6. CHAMPIONS LEAGUE, EUROPA LEAGUE & CONFERENCE LEAGUE (Set->Mai · Temporada Europeia)
  const UEFA_STAGE_PRIZES: Record<
    string,
    {
      entryBase: number;
      entryRepBonus: number;
      entryRepFloor: number;
      top8: number;
      po: number;
      r16: number;
      qf: number;
      sf: number;
    }
  > = {
    champions: {
      entryBase: 46_000_000,
      entryRepBonus: 850_000,
      entryRepFloor: 70,
      top8: 12_000_000,
      po: 4_500_000,
      r16: 26_000_000,
      qf: 35_000_000,
      sf: 46_000_000,
    },
    europa_league: {
      entryBase: 18_000_000,
      entryRepBonus: 320_000,
      entryRepFloor: 68,
      top8: 4_200_000,
      po: 1_800_000,
      r16: 8_500_000,
      qf: 13_000_000,
      sf: 20_000_000,
    },
    conference_league: {
      entryBase: 12_500_000,
      entryRepBonus: 180_000,
      entryRepFloor: 65,
      top8: 2_400_000,
      po: 1_000_000,
      r16: 4_000_000,
      qf: 6_800_000,
      sf: 12_000_000,
    },
  };

  const advanceUefaLeagueCup = (
    compId: string,
    koId: string,
    compName: string,
    stageField: 'championsStage' | 'europaLeagueStage' | 'conferenceLeagueStage',
    finalTargetDate: string
  ) => {
    const stage = nextSeason[stageField] || 0;
    const rows = nextSeason.standings[compId] || [];
    const cfg = UEFA_STAGE_PRIZES[compId] || UEFA_STAGE_PRIZES.conference_league;
    const leagueFix = getCompFix(compId);
    if (rows.length > 0 && leagueFix.length > 0) {
      awardStagePrize(
        `${euroEndYr}::${compId}_entry`,
        rows.map((r) => r.clubId),
        (club) => cfg.entryBase + Math.max(0, (club.reputation || 70) - cfg.entryRepFloor) * cfg.entryRepBonus
      );
    }
    const poTarget = `${euroEndYr}-${isSpringEuroSprint ? '03-16' : '02-16'}`;
    const r16Target = `${euroEndYr}-${isSpringEuroSprint ? '04-01' : '03-09'}`;
    const qfTarget = `${euroEndYr}-${isSpringEuroSprint ? '04-20' : '04-06'}`;
    const sfTarget = `${euroEndYr}-${isSpringEuroSprint ? '05-06' : '04-27'}`;

    if (stage === 1) {
      if (leagueFix.length > 0 && leagueFix.every((f) => f.played)) {
        const sorted = sortStandingsRows(rows, clubsMap).map((r) => r.clubId);
        if (sorted.length >= 24) {
          const playoffPairs = buildSeededKnockoutDraw(
            sorted.slice(8, 16),
            sorted.slice(16, 24),
            clubsMap,
            true,
            euroEndYr * 111 + hashStringSeed(compId)
          );
          const poLeg1 = minNextDate(poTarget, 5, leagueFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(playoffPairs, {
              idPrefix: `fix_${koId}_po`,
              competitionId: koId,
              competitionName: `${compName} · Playoffs`,
              round: 2,
              stageLabel: 'Playoffs 16-avos',
              leg1Date: poLeg1,
              leg2Date: addDaysISO(poLeg1, 7),
            })
          );
          awardStagePrize(`${euroEndYr}::${compId}_top8`, sorted.slice(0, 8), cfg.top8);
          awardStagePrize(`${euroEndYr}::${compId}_po`, sorted.slice(8, 24), cfg.po);
          nextSeason[stageField] = 2;
        } else if (sorted.length >= 8) {
          const qualified = [
            sorted[0], sorted[7],
            sorted[3], sorted[4],
            sorted[1], sorted[6],
            sorted[2], sorted[5],
          ];
          const qfLeg1 = minNextDate(qfTarget, 5, leagueFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(
              buildSeededPairs(qualified, euroEndYr * 115 + hashStringSeed(compId)),
              {
                idPrefix: `fix_${koId}_qf`,
                competitionId: koId,
                competitionName: `${compName} · Quartas`,
                round: 4,
                stageLabel: 'Quartas de Final',
                leg1Date: qfLeg1,
                leg2Date: addDaysISO(qfLeg1, 7),
              }
            )
          );
          awardStagePrize(`${euroEndYr}::${compId}_qf`, qualified, cfg.qf);
          nextSeason[stageField] = 4;
        }
      }
    } else if (stage === 2) {
      const stageFix = getCompFix(koId).filter((f) => f.round === 2);
      if (stageFix.length > 0 && stageFix.every((f) => f.played)) {
        const { winners } = resolveKnockoutTies(stageFix, clubsMap);
        const hasPlayoffPrefix = stageFix.some((f) => f.id.includes('_po_'));
        if (hasPlayoffPrefix) {
          const top8 = sortStandingsRows(rows, clubsMap)
            .slice(0, 8)
            .map((r) => r.clubId);
          if (top8.length === 8 && winners.length >= 8) {
            const r16Pairs = buildSeededKnockoutDraw(
              top8,
              winners,
              clubsMap,
              false,
              euroEndYr * 113 + hashStringSeed(compId)
            );
            const r16Leg1 = minNextDate(r16Target, 5, stageFix);
            newFixtures.push(
              ...buildTwoLeggedTieFixtures(r16Pairs, {
                idPrefix: `fix_${koId}_r16`,
                competitionId: koId,
                competitionName: `${compName} · Oitavas`,
                round: 3,
                stageLabel: 'Oitavas de Final',
                leg1Date: r16Leg1,
                leg2Date: addDaysISO(r16Leg1, 7),
              })
            );
            awardStagePrize(`${euroEndYr}::${compId}_r16`, [...top8, ...winners], cfg.r16);
            nextSeason[stageField] = 3;
          }
        } else if (winners.length >= 4) {
          const sfLeg1 = minNextDate(sfTarget, 5, stageFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(
              buildSeededPairs(winners, euroEndYr * 117 + 5 + hashStringSeed(compId)),
              {
                idPrefix: `fix_${koId}_sf`,
                competitionId: koId,
                competitionName: `${compName} · Semifinais`,
                round: 5,
                stageLabel: 'Semifinais',
                leg1Date: sfLeg1,
                leg2Date: addDaysISO(sfLeg1, 7),
              }
            )
          );
          awardStagePrize(`${euroEndYr}::${compId}_sf`, winners, cfg.sf);
          nextSeason[stageField] = 5;
        }
      }
    } else if (stage >= 3 && stage <= 5) {
      const stageFix = getCompFix(koId).filter((f) => f.round === stage);
      if (stageFix.length > 0 && stageFix.every((f) => f.played)) {
        const { winners } = resolveKnockoutTies(stageFix, clubsMap);
        const nextR = stage + 1;
        if (nextR === 4 && winners.length >= 8) {
          const qfLeg1 = minNextDate(qfTarget, 5, stageFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(
              buildSeededPairs(winners, euroEndYr * 117 + nextR + hashStringSeed(compId)),
              {
                idPrefix: `fix_${koId}_qf`,
                competitionId: koId,
                competitionName: `${compName} · Quartas`,
                round: 4,
                stageLabel: 'Quartas de Final',
                leg1Date: qfLeg1,
                leg2Date: addDaysISO(qfLeg1, 7),
              }
            )
          );
          awardStagePrize(`${euroEndYr}::${compId}_qf`, winners, cfg.qf);
          nextSeason[stageField] = 4;
        } else if (nextR === 5 && winners.length >= 4) {
          const sfLeg1 = minNextDate(sfTarget, 5, stageFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(
              buildSeededPairs(winners, euroEndYr * 117 + nextR + hashStringSeed(compId)),
              {
                idPrefix: `fix_${koId}_sf`,
                competitionId: koId,
                competitionName: `${compName} · Semifinais`,
                round: 5,
                stageLabel: 'Semifinais',
                leg1Date: sfLeg1,
                leg2Date: addDaysISO(sfLeg1, 7),
              }
            )
          );
          awardStagePrize(`${euroEndYr}::${compId}_sf`, winners, cfg.sf);
          nextSeason[stageField] = 5;
        } else if (nextR === 6 && winners.length >= 2) {
          newFixtures.push(
            ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
              idPrefix: `fix_${koId}_final`,
              competitionId: koId,
              competitionName: `${compName} · Final Única`,
              round: 6,
              roundLabel: 'Final Única · Campo Neutro',
              date: minNextDate(finalTargetDate, 5, stageFix),
            })
          );
          nextSeason[stageField] = 6;
        } else if (nextR === 4 && winners.length === 2) {
          newFixtures.push(
            ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
              idPrefix: `fix_${koId}_final`,
              competitionId: koId,
              competitionName: `${compName} · Final Única`,
              round: 6,
              roundLabel: 'Final Única · Campo Neutro',
              date: minNextDate(finalTargetDate, 5, stageFix),
            })
          );
          nextSeason[stageField] = 6;
        }
      }
    } else if (stage === 6) {
      const fin = getCompFix(koId).filter((f) => f.round === 6 || f.id.includes('_final_'));
      if (fin.length > 0 && fin.every((f) => f.played)) {
        const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
        if (winners[0]) registerTitle(compId, compName, winners[0], undefined, losers[0]);
      }
    }
  };

  advanceUefaLeagueCup(
    'champions',
    'champions_ko',
    `UEFA Champions League ${euroDisplayLabel}`,
    'championsStage',
    `${euroEndYr}-05-29`
  );

  // 6A. MUNDIAL DE CLUBES FIFA (32 clubes em 8 grupos · Jun-Jul · 4 em 4 anos)
  const munStage = nextSeason.mundialStage || 0;
  const munTeams = (nextSeason.standings['mundial'] || []).map((r) => r.clubId);
  if (munTeams.length > 0 && getCompFix('mundial').length > 0) {
    awardStagePrize(`${americasYr}::mundial_entry`, munTeams, (club) => {
      if (isEuroSaudiCountry(club.countryId) && club.countryId !== 'ksa') {
        return 68_000_000 + Math.max(0, (club.reputation || 84) - 84) * 3_000_000;
      }
      if (CONMEBOL_COUNTRIES.has(club.countryId)) {
        return 58_000_000;
      }
      return 38_000_000;
    });
  }
  if (munStage === 1) {
    const munGroupFix = getCompFix('mundial');
    if (munGroupFix.length > 0 && munGroupFix.every((f) => f.played)) {
      const rows = nextSeason.standings['mundial'] || [];
      const groups = ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D', 'Grupo E', 'Grupo F', 'Grupo G', 'Grupo H'];
      const top1: string[] = [];
      const top2: string[] = [];
      groups.forEach((g) => {
        const sorted = sortStandingsRows(rows.filter((r) => r.groupName === g), clubsMap);
        if (sorted[0]) top1.push(sorted[0].clubId);
        if (sorted[1]) top2.push(sorted[1].clubId);
      });
      if (top1.length === 8 && top2.length === 8) {
        const r16Pairs = buildSeededKnockoutDraw(top1, top2, clubsMap, false, americasYr * 149);
        newFixtures.push(
          ...buildSingleLegTieFixtures(r16Pairs, {
            idPrefix: 'fix_mundial_r16',
            competitionId: 'mundial_ko',
            competitionName: `Mundial de Clubes ${americasYr} · Oitavas`,
            round: 2,
            roundLabel: 'Oitavas de Final · Jogo Único',
            date: minNextDate(`${americasYr}-06-27`, 3, munGroupFix),
          })
        );
        awardStagePrize(`${americasYr}::mundial_r16`, [...top1, ...top2], 26_000_000);
        nextSeason.mundialStage = 2;
      }
    }
  } else if (munStage >= 2 && munStage <= 4) {
    const stageFix = getCompFix('mundial_ko').filter((f) => f.round === munStage);
    if (stageFix.length > 0 && stageFix.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(stageFix, clubsMap);
      const nextR = munStage + 1;
      if (nextR === 3 && winners.length >= 8) {
        newFixtures.push(
          ...buildSingleLegTieFixtures(
            buildSeededPairs(winners, americasYr * 151 + nextR),
            {
              idPrefix: 'fix_mundial_qf',
              competitionId: 'mundial_ko',
              competitionName: `Mundial de Clubes ${americasYr} · Quartas`,
              round: 3,
              roundLabel: 'Quartas de Final · Jogo Único',
              date: minNextDate(`${americasYr}-07-03`, 4, stageFix),
            }
          )
        );
        awardStagePrize(`${americasYr}::mundial_qf`, winners, 48_000_000);
        nextSeason.mundialStage = 3;
      } else if (nextR === 4 && winners.length >= 4) {
        newFixtures.push(
          ...buildSingleLegTieFixtures(
            buildSeededPairs(winners, americasYr * 151 + nextR),
            {
              idPrefix: 'fix_mundial_sf',
              competitionId: 'mundial_ko',
              competitionName: `Mundial de Clubes ${americasYr} · Semifinais`,
              round: 4,
              roundLabel: 'Semifinais · Jogo Único',
              date: minNextDate(`${americasYr}-07-08`, 4, stageFix),
            }
          )
        );
        awardStagePrize(`${americasYr}::mundial_sf`, winners, 78_000_000);
        nextSeason.mundialStage = 4;
      } else if (nextR === 5 && winners.length >= 2) {
        newFixtures.push(
          ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
            idPrefix: 'fix_mundial_final',
            competitionId: 'mundial_ko',
            competitionName: `Mundial de Clubes ${americasYr} · Final`,
            round: 5,
            roundLabel: 'Final · Jogo Único',
            date: minNextDate(`${americasYr}-07-13`, 5, stageFix),
          })
        );
        nextSeason.mundialStage = 5;
      }
    }
  } else if (munStage === 5) {
    const fin = getCompFix('mundial_ko').filter((f) => f.round === 5);
    if (fin.length > 0 && fin.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
      if (winners[0]) registerTitle('mundial', `Mundial de Clubes FIFA ${americasYr}`, winners[0], undefined, losers[0]);
    }
  }

  // 6B. COPA SUL-AMERICANA (Grupos Abr-Mai -> Playoffs 2º Sul x 3º Lib Jul -> Oitavas Ago -> Quartas Set -> Semis Out -> Final Nov)
  const GROUP8_STAGE_PRIZES: Record<
    string,
    { entry: number; po?: number; r16: number; qf: number; sf: number }
  > = {
    sul_americana: { entry: 5_000_000, po: 2_600_000, r16: 3_300_000, qf: 3_900_000, sf: 4_500_000 },
    europa_league: { entry: 26_000_000, r16: 10_500_000, qf: 15_000_000, sf: 25_000_000 },
    conference_league: { entry: 19_000_000, r16: 4_800_000, qf: 7_800_000, sf: 15_000_000 },
  };
  const advance8GroupCup = (
    compId: string,
    koId: string,
    compName: string,
    stageField: 'sulAmericanaStage' | 'europaLeagueStage' | 'conferenceLeagueStage'
  ) => {
    const stage = nextSeason[stageField] || 0;
    const grpCfg = GROUP8_STAGE_PRIZES[compId] || GROUP8_STAGE_PRIZES.sul_americana;
    const seasonTag = isEuroSaudiCompetition(compId) ? euroEndYr : americasYr;
    const groupRows = nextSeason.standings[compId] || [];
    const groupFixAll = getCompFix(compId);
    if (groupRows.length > 0 && groupFixAll.length > 0) {
      awardStagePrize(
        `${seasonTag}::${compId}_groups`,
        groupRows.map((r) => r.clubId),
        grpCfg.entry
      );
    }

    const koFixAll = getCompFix(koId);
    const hasSulPlayoffsFormat = compId === 'sul_americana' && (stage === 1 || koFixAll.some((f) => f.id.includes('_po_')));

    if (compId === 'sul_americana' && hasSulPlayoffsFormat) {
      const groups = ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D', 'Grupo E', 'Grupo F', 'Grupo G', 'Grupo H'];
      if (stage === 1) {
        const libGroupFix = getCompFix('libertadores');
        const libGroupDone = libGroupFix.length === 0 || libGroupFix.every((f) => f.played);
        if (groupFixAll.length > 0 && groupFixAll.every((f) => f.played) && libGroupDone) {
          const sulTop1: string[] = [];
          const sulTop2: string[] = [];
          groups.forEach((g) => {
            const sorted = sortStandingsRows(groupRows.filter((r) => r.groupName === g), clubsMap);
            if (sorted[0]) sulTop1.push(sorted[0].clubId);
            if (sorted[1]) sulTop2.push(sorted[1].clubId);
          });
          const libRows = nextSeason.standings['libertadores'] || [];
          const libThird: string[] = [];
          groups.forEach((g) => {
            const sortedLib = sortStandingsRows(libRows.filter((r) => r.groupName === g), clubsMap);
            if (sortedLib[2]) libThird.push(sortedLib[2].clubId);
          });
          if (sulTop2.length === 8 && libThird.length === 8) {
            const poPairs = buildSeededKnockoutDraw(sulTop2, libThird, clubsMap, true, americasYr * 71);
            const poLeg1 = minNextDate(`${americasYr}-07-15`, 5, groupFixAll);
            newFixtures.push(
              ...buildTwoLeggedTieFixtures(poPairs, {
                idPrefix: `fix_${koId}_po`,
                competitionId: koId,
                competitionName: `${compName} · Playoffs`,
                round: 2,
                stageLabel: 'Playoffs Oitavas (2º Sul x 3º Lib)',
                leg1Date: poLeg1,
                leg2Date: addDaysISO(poLeg1, 7),
              })
            );
            awardStagePrize(`${seasonTag}::${compId}_po`, [...sulTop2, ...libThird], grpCfg.po || 2_600_000);
            nextSeason[stageField] = 2;
          } else if (sulTop1.length === 8 && sulTop2.length === 8) {
            const r16Pairs = buildSeededKnockoutDraw(sulTop1, sulTop2, clubsMap, true, americasYr * 73);
            const r16Leg1 = minNextDate(`${americasYr}-08-12`, 6, groupFixAll);
            newFixtures.push(
              ...buildTwoLeggedTieFixtures(r16Pairs, {
                idPrefix: `fix_${koId}_r16`,
                competitionId: koId,
                competitionName: `${compName} · Oitavas`,
                round: 3,
                stageLabel: 'Oitavas de Final',
                leg1Date: r16Leg1,
                leg2Date: addDaysISO(r16Leg1, 7),
              })
            );
            awardStagePrize(`${seasonTag}::${compId}_r16`, [...sulTop1, ...sulTop2], grpCfg.r16);
            nextSeason[stageField] = 3;
          }
        }
      } else if (stage === 2) {
        const poFix = koFixAll.filter((f) => f.round === 2);
        if (poFix.length > 0 && poFix.every((f) => f.played)) {
          const { winners: poWinners } = resolveKnockoutTies(poFix, clubsMap);
          const sulTop1: string[] = [];
          groups.forEach((g) => {
            const sorted = sortStandingsRows(groupRows.filter((r) => r.groupName === g), clubsMap);
            if (sorted[0]) sulTop1.push(sorted[0].clubId);
          });
          if (sulTop1.length === 8 && poWinners.length === 8) {
            const r16Pairs = buildSeededKnockoutDraw(sulTop1, poWinners, clubsMap, true, americasYr * 83);
            const r16Leg1 = minNextDate(`${americasYr}-08-12`, 6, poFix);
            newFixtures.push(
              ...buildTwoLeggedTieFixtures(r16Pairs, {
                idPrefix: `fix_${koId}_r16`,
                competitionId: koId,
                competitionName: `${compName} · Oitavas`,
                round: 3,
                stageLabel: 'Oitavas de Final',
                leg1Date: r16Leg1,
                leg2Date: addDaysISO(r16Leg1, 7),
              })
            );
            awardStagePrize(`${seasonTag}::${compId}_r16`, [...sulTop1, ...poWinners], grpCfg.r16);
            nextSeason[stageField] = 3;
          }
        }
      } else if (stage >= 3 && stage <= 5) {
        const stageFix = koFixAll.filter((f) => f.round === stage);
        if (stageFix.length > 0 && stageFix.every((f) => f.played)) {
          const { winners } = resolveKnockoutTies(stageFix, clubsMap);
          const nextR = stage + 1;
          if (nextR === 4 && winners.length >= 8) {
            const qfLeg1 = minNextDate(`${americasYr}-09-16`, 6, stageFix);
            newFixtures.push(
              ...buildTwoLeggedTieFixtures(
                buildSeededPairs(winners, seasonTag * 131 + nextR + hashStringSeed(compId)),
                {
                  idPrefix: `fix_${koId}_qf`,
                  competitionId: koId,
                  competitionName: `${compName} · Quartas`,
                  round: 4,
                  stageLabel: 'Quartas de Final',
                  leg1Date: qfLeg1,
                  leg2Date: addDaysISO(qfLeg1, 7),
                }
              )
            );
            awardStagePrize(`${seasonTag}::${compId}_qf`, winners, grpCfg.qf);
            nextSeason[stageField] = 4;
          } else if (nextR === 5 && winners.length >= 4) {
            const sfLeg1 = minNextDate(`${americasYr}-10-21`, 6, stageFix);
            newFixtures.push(
              ...buildTwoLeggedTieFixtures(
                buildSeededPairs(winners, seasonTag * 131 + nextR + hashStringSeed(compId)),
                {
                  idPrefix: `fix_${koId}_sf`,
                  competitionId: koId,
                  competitionName: `${compName} · Semifinais`,
                  round: 5,
                  stageLabel: 'Semifinais',
                  leg1Date: sfLeg1,
                  leg2Date: addDaysISO(sfLeg1, 7),
                }
              )
            );
            awardStagePrize(`${seasonTag}::${compId}_sf`, winners, grpCfg.sf);
            nextSeason[stageField] = 5;
          } else if (nextR === 6 && winners.length >= 2) {
            newFixtures.push(
              ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
                idPrefix: `fix_${koId}_final`,
                competitionId: koId,
                competitionName: `${compName} · Final Única`,
                round: 6,
                roundLabel: 'Final Única · Campo Neutro',
                date: minNextDate(`${americasYr}-11-20`, 7, stageFix),
              })
            );
            nextSeason[stageField] = 6;
          }
        }
      } else if (stage === 6) {
        const fin = koFixAll.filter((f) => f.round === 6);
        if (fin.length > 0 && fin.every((f) => f.played)) {
          const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
          if (winners[0]) registerTitle(compId, compName, winners[0], undefined, losers[0]);
        }
      }
      return;
    }

    if (stage === 1) {
      if (groupFixAll.length > 0 && groupFixAll.every((f) => f.played)) {
        const groups = ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D', 'Grupo E', 'Grupo F', 'Grupo G', 'Grupo H'];
        const top1: string[] = [];
        const top2: string[] = [];
        groups.forEach((g) => {
          const sorted = sortStandingsRows(groupRows.filter((r) => r.groupName === g), clubsMap);
          if (sorted[0]) top1.push(sorted[0].clubId);
          if (sorted[1]) top2.push(sorted[1].clubId);
        });
        if (top1.length === 8 && top2.length === 8) {
          const r16Pairs = buildSeededKnockoutDraw(
            top1,
            top2,
            clubsMap,
            compId === 'sul_americana',
            seasonTag * 127 + hashStringSeed(compId)
          );
          const r16Leg1 = minNextDate(`${americasYr}-08-12`, 6, groupFixAll);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(r16Pairs, {
              idPrefix: `fix_${koId}_r16`,
              competitionId: koId,
              competitionName: `${compName} · Oitavas`,
              round: 2,
              stageLabel: 'Oitavas de Final',
              leg1Date: r16Leg1,
              leg2Date: addDaysISO(r16Leg1, 7),
            })
          );
          awardStagePrize(`${seasonTag}::${compId}_r16`, [...top1, ...top2], grpCfg.r16);
          nextSeason[stageField] = 2;
        }
      }
    } else if (stage >= 2 && stage <= 4) {
      const stageFix = koFixAll.filter((f) => f.round === stage);
      if (stageFix.length > 0 && stageFix.every((f) => f.played)) {
        const { winners } = resolveKnockoutTies(stageFix, clubsMap);
        const nextR = stage + 1;
        if (nextR === 3 && winners.length >= 8) {
          const qfLeg1 = minNextDate(`${americasYr}-09-16`, 6, stageFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(
              buildSeededPairs(winners, seasonTag * 131 + nextR + hashStringSeed(compId)),
              {
                idPrefix: `fix_${koId}_qf`,
                competitionId: koId,
                competitionName: `${compName} · Quartas`,
                round: 3,
                stageLabel: 'Quartas de Final',
                leg1Date: qfLeg1,
                leg2Date: addDaysISO(qfLeg1, 7),
              }
            )
          );
          awardStagePrize(`${seasonTag}::${compId}_qf`, winners, grpCfg.qf);
          nextSeason[stageField] = 3;
        } else if (nextR === 4 && winners.length >= 4) {
          const sfLeg1 = minNextDate(`${americasYr}-10-21`, 6, stageFix);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures(
              buildSeededPairs(winners, seasonTag * 131 + nextR + hashStringSeed(compId)),
              {
                idPrefix: `fix_${koId}_sf`,
                competitionId: koId,
                competitionName: `${compName} · Semifinais`,
                round: 4,
                stageLabel: 'Semifinais',
                leg1Date: sfLeg1,
                leg2Date: addDaysISO(sfLeg1, 7),
              }
            )
          );
          awardStagePrize(`${seasonTag}::${compId}_sf`, winners, grpCfg.sf);
          nextSeason[stageField] = 4;
        } else if (nextR === 5 && winners.length >= 2) {
          newFixtures.push(
            ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
              idPrefix: `fix_${koId}_final`,
              competitionId: koId,
              competitionName: `${compName} · Final Única`,
              round: 5,
              roundLabel: 'Final Única · Campo Neutro',
              date: minNextDate(`${americasYr}-11-20`, 7, stageFix),
            })
          );
          nextSeason[stageField] = 5;
        }
      }
    } else if (stage === 5) {
      const fin = koFixAll.filter((f) => f.round === 5);
      if (fin.length > 0 && fin.every((f) => f.played)) {
        const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
        if (winners[0]) registerTitle(compId, compName, winners[0], undefined, losers[0]);
      }
    }
  };

  advance8GroupCup('sul_americana', 'sul_americana_ko', `Copa Sul-Americana ${americasYr}`, 'sulAmericanaStage');
  const isGroupedUel = (nextSeason.standings['europa_league'] || []).some((r) => Boolean(r.groupName));
  if (isGroupedUel) {
    advance8GroupCup('europa_league', 'europa_league_ko', `UEFA Europa League ${euroDisplayLabel}`, 'europaLeagueStage');
  } else {
    advanceUefaLeagueCup(
      'europa_league',
      'europa_league_ko',
      `UEFA Europa League ${euroDisplayLabel}`,
      'europaLeagueStage',
      `${euroEndYr}-05-20`
    );
  }
  const isGroupedUecl = (nextSeason.standings['conference_league'] || []).some((r) => Boolean(r.groupName));
  if (isGroupedUecl) {
    advance8GroupCup('conference_league', 'conference_league_ko', `UEFA Conference League ${euroDisplayLabel}`, 'conferenceLeagueStage');
  } else {
    advanceUefaLeagueCup(
      'conference_league',
      'conference_league_ko',
      `UEFA Conference League ${euroDisplayLabel}`,
      'conferenceLeagueStage',
      `${euroEndYr}-05-26`
    );
  }

  // 7. RECOPAS & SUPERCOPAS NACIONAIS E CONTINENTAIS
  const nextSupercopasStage = { ...(nextSeason.supercopasStage || {}) };
  const singleLegSupercopas: {
    id: string;
    name: string;
    stageField?: 'supercopaBrasilStage' | 'recopaStage' | 'uefaSuperCupStage';
  }[] = [
    { id: 'supercopa_brasil', name: `Supercopa Rei ${americasYr}`, stageField: 'supercopaBrasilStage' },
    { id: 'recopa_sulamericana', name: `Recopa Sul-Americana ${americasYr}`, stageField: 'recopaStage' },
    { id: 'supercopa_arg', name: `Supercopa Argentina ${americasYr}` },
    { id: 'trofeo_campeones_arg', name: `Trofeo de Campeones ${americasYr}` },
    { id: 'uefa_supercup', name: `Supercopa da UEFA ${euroDisplayLabel}`, stageField: 'uefaSuperCupStage' },
    { id: 'community_shield', name: `Community Shield ${euroDisplayLabel}` },
    { id: 'dfl_supercup', name: `DFL-Supercup ${euroDisplayLabel}` },
    { id: 'trophee_champions', name: `Trophée des Champions ${euroDisplayLabel}` },
    { id: 'supertaca_por', name: `Supertaça Cândido de Oliveira ${euroDisplayLabel}` },
    { id: 'johan_cruyff_schaal', name: `Johan Cruyff Schaal ${euroDisplayLabel}` },
  ];
  singleLegSupercopas.forEach((rc) => {
    if (championSet.has(rc.id)) return;
    const fin = getCompFix(rc.id);
    if (fin.length > 0 && fin.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
      if (winners[0]) {
        registerTitle(rc.id, rc.name, winners[0], undefined, losers[0]);
        if (rc.stageField) nextSeason[rc.stageField] = 2;
        nextSupercopasStage[rc.id] = 2;
      }
    }
  });

  // Supercopas de 4 clubes (Espanha & Itália: Semifinais -> Final)
  [
    { id: 'supercopa_esp', name: `Supercopa da Espanha ${euroDisplayLabel}` },
    { id: 'supercoppa_ita', name: `Supercoppa Italiana ${euroDisplayLabel}` },
  ].forEach((sc4) => {
    if (championSet.has(sc4.id)) return;
    const allFix = getCompFix(sc4.id);
    if (allFix.length === 0) return;
    const stageVal = nextSupercopasStage[sc4.id] || 1;
    if (stageVal === 1) {
      const sfFix = allFix.filter((f) => f.round === 1);
      if (sfFix.length > 0 && sfFix.every((f) => f.played)) {
        const { winners } = resolveKnockoutTies(sfFix, clubsMap);
        if (winners.length >= 2) {
          newFixtures.push(
            ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
              idPrefix: `fix_${sc4.id}_final`,
              competitionId: sc4.id,
              competitionName: sc4.name,
              round: 2,
              roundLabel: `Final Única · ${sc4.name}`,
              date: minNextDate(addDaysISO(stageAnchorDate(sfFix), 4), 3, sfFix),
            })
          );
          nextSupercopasStage[sc4.id] = 2;
        }
      }
    } else if (stageVal === 2) {
      const finFix = allFix.filter((f) => f.round === 2);
      if (finFix.length > 0 && finFix.every((f) => f.played)) {
        const { winners, losers } = resolveKnockoutTies(finFix, clubsMap);
        if (winners[0]) {
          registerTitle(sc4.id, sc4.name, winners[0], undefined, losers[0]);
          nextSupercopasStage[sc4.id] = 3;
        }
      }
    }
  });
  nextSeason.supercopasStage = nextSupercopasStage;

  // 8. PAULISTÃO SÉRIE A1 & SÉRIE A2 (Jan -> Mar)
  const advancePaulista = (
    compId: 'est_sp_a1' | 'est_sp_a2',
    koId: string,
    compName: string,
    stageField: 'paulistaA1Stage' | 'paulistaA2Stage'
  ) => {
    const stage = nextSeason[stageField] || 0;
    if (stage === 1) {
      const fix = getCompFix(compId);
      if (fix.length > 0 && fix.every((f) => f.played)) {
        const sorted = sortStandingsRows(nextSeason.standings[compId] || [], clubsMap);
        if (sorted.length >= 8) {
          const qfPairs: [string, string][] = [
            [sorted[0].clubId, sorted[7].clubId],
            [sorted[3].clubId, sorted[4].clubId],
            [sorted[1].clubId, sorted[6].clubId],
            [sorted[2].clubId, sorted[5].clubId],
          ];
          newFixtures.push(
            ...buildSingleLegTieFixtures(qfPairs, {
              idPrefix: `fix_${koId}_qf`,
              competitionId: koId,
              competitionName: `${compName} · Quartas`,
              round: 2,
              roundLabel: 'Quartas de Final · Jogo Único',
              date: minNextDate(`${americasYr}-02-28`, 4, fix),
            })
          );
          awardStagePrize(
            `${americasYr}::${compId}_qf`,
            qfPairs.flat(),
            compId === 'est_sp_a1' ? 450_000 : 150_000
          );
          nextSeason[stageField] = 2;
        }
      }
    } else if (stage === 2) {
      const qf = getCompFix(koId).filter((f) => f.round === 2);
      if (qf.length > 0 && qf.every((f) => f.played)) {
        const { winners } = resolveKnockoutTies(qf, clubsMap);
        if (winners.length >= 4) {
          newFixtures.push(
            ...buildSingleLegTieFixtures(
              buildSeededPairs(winners, americasYr * 163 + hashStringSeed(compId)),
              {
                idPrefix: `fix_${koId}_sf`,
                competitionId: koId,
                competitionName: `${compName} · Semifinais`,
                round: 3,
                roundLabel: 'Semifinais · Jogo Único',
                date: minNextDate(`${americasYr}-03-07`, 4, qf),
              }
            )
          );
          awardStagePrize(
            `${americasYr}::${compId}_sf`,
            winners,
            compId === 'est_sp_a1' ? 750_000 : 250_000
          );
          nextSeason[stageField] = 3;
        }
      }
    } else if (stage === 3) {
      const sf = getCompFix(koId).filter((f) => f.round === 3);
      if (sf.length > 0 && sf.every((f) => f.played)) {
        const { winners } = resolveKnockoutTies(sf, clubsMap);
        if (winners.length >= 2) {
          const finLeg1 = minNextDate(`${americasYr}-03-14`, 4, sf);
          newFixtures.push(
            ...buildTwoLeggedTieFixtures([[winners[0], winners[1]]], {
              idPrefix: `fix_${koId}_fin`,
              competitionId: koId,
              competitionName: `${compName} · Final`,
              round: 4,
              stageLabel: 'Final',
              leg1Date: finLeg1,
              leg2Date: addDaysISO(finLeg1, 4),
            })
          );
          nextSeason[stageField] = 4;
        }
      }
    } else if (stage === 4) {
      const fin = getCompFix(koId).filter((f) => f.round === 4);
      if (fin.length > 0 && fin.every((f) => f.played)) {
        const { winners, losers } = resolveKnockoutTies(fin, clubsMap);
        if (winners[0]) registerTitle(compId, compName, winners[0], undefined, losers[0]);
      }
    }
  };

  advancePaulista('est_sp_a1', 'est_sp_a1_ko', `Paulistão Série A1 ${americasYr}`, 'paulistaA1Stage');
  advancePaulista('est_sp_a2', 'est_sp_a2_ko', `Paulistão Série A2 ${americasYr}`, 'paulistaA2Stage');

  // 9. ESTADUAIS ATIVOS (Jan -> Mar)
  ACTIVE_ESTADUAIS_CONFIG.forEach((est) => {
    if (championSet.has(est.id)) return;
    const estFullName = `${est.name} ${americasYr}`;
    const koId = `${est.id}_ko`;
    const koFixtures = getCompFix(koId);
    if (koFixtures.length === 0) {
      const phase1 = getCompFix(est.id);
      if (phase1.length > 0 && phase1.every((f) => f.played)) {
        const sorted = sortStandingsRows(nextSeason.standings[est.id] || [], clubsMap);
        if (sorted.length >= 4) {
          newFixtures.push(
            ...buildSingleLegTieFixtures(
              [
                [sorted[0].clubId, sorted[3].clubId],
                [sorted[1].clubId, sorted[2].clubId],
              ],
              {
                idPrefix: `fix_${koId}_sf`,
                competitionId: koId,
                competitionName: `${estFullName} · Semifinais`,
                round: 2,
                roundLabel: 'Semifinais · Jogo Único',
                date: minNextDate(`${americasYr}-03-01`, 4, phase1),
              }
            )
          );
          const estSfBonus =
            est.id === 'est_rj' ? 350_000 : est.id === 'est_mg' || est.id === 'est_rs' ? 280_000 : 200_000;
          awardStagePrize(
            `${americasYr}::${est.id}_sf`,
            [sorted[0].clubId, sorted[3].clubId, sorted[1].clubId, sorted[2].clubId],
            estSfBonus
          );
        }
      }
    } else {
      const finalFix = koFixtures.filter((f) => f.round === 3);
      if (finalFix.length === 0) {
        const sfFix = koFixtures.filter((f) => f.round === 2);
        if (sfFix.length > 0 && sfFix.every((f) => f.played)) {
          const { winners } = resolveKnockoutTies(sfFix, clubsMap);
          if (winners.length >= 2) {
            const estFinLeg1 = minNextDate(`${americasYr}-03-11`, 4, sfFix);
            newFixtures.push(
              ...buildTwoLeggedTieFixtures([[winners[0], winners[1]]], {
                idPrefix: `fix_${koId}_fin`,
                competitionId: koId,
                competitionName: `${estFullName} · Final`,
                round: 3,
                stageLabel: 'Final Estadual',
                leg1Date: estFinLeg1,
                leg2Date: addDaysISO(estFinLeg1, 4),
              })
            );
          }
        }
      } else if (finalFix.every((f) => f.played)) {
        const { winners, losers } = resolveKnockoutTies(finalFix, clubsMap);
        if (winners[0]) registerTitle(est.id, estFullName, winners[0], undefined, losers[0]);
      }
    }
  });

  // 10. COPAS NACIONAIS DE TODAS AS LIGAS (Alinhadas por Hemisfério)
  const nextNationalCupsStage = { ...(nextSeason.nationalCupsStage || {}) };
  NATIONAL_CUPS_CONFIG.forEach((cup) => {
    if (championSet.has(cup.id)) return;
    const cupFix = getCompFix(cup.id);
    if (cupFix.length === 0) return;
    const currentRound =
      nextNationalCupsStage[cup.id] || Math.max(...cupFix.map((f) => f.round));
    const roundFix = cupFix.filter((f) => f.round === currentRound);
    if (roundFix.length > 0 && roundFix.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(roundFix, clubsMap);
      const isEuroCup = isEuroSaudiCompetition(cup.id);
      const cupTitleYr = isEuroCup ? euroDisplayLabel : String(americasYr);
      if (winners.length === 1) {
        registerTitle(cup.id, `${cup.name} ${cupTitleYr}`, winners[0], undefined, losers[0]);
      } else if (winners.length >= 2) {
        const nextRound = currentRound + 1;
        const label =
          winners.length === 2
            ? 'Final · Jogo Único'
            : winners.length <= 4
              ? 'Semifinais · Jogo Único'
              : 'Quartas de Final · Jogo Único';
        const cupStageAnchor = stageAnchorDate(roundFix);
        let nextCupDate = addDaysISO(cupStageAnchor, 18);
        if (isEuroCup) {
          if (winners.length === 2) {
            nextCupDate = minNextDate(`${euroEndYr}-05-15`, 6, roundFix);
          } else if (isSpringEuroSprint) {
            nextCupDate = addDaysISO(cupStageAnchor, 10);
          } else {
            const candidate = addDaysISO(cupStageAnchor, 28);
            const cap = `${euroEndYr}-05-01`;
            nextCupDate = candidate > cap ? minNextDate(cap, 7, roundFix) : candidate;
          }
        } else if (cup.countryId === 'usa') {
          nextCupDate = winners.length === 2 ? minNextDate(`${americasYr}-09-16`, 7, roundFix) : addDaysISO(cupStageAnchor, 21);
        } else if (cup.countryId === 'wor') {
          nextCupDate = winners.length === 2 ? minNextDate(`${americasYr}-10-14`, 7, roundFix) : addDaysISO(cupStageAnchor, 21);
        } else {
          nextCupDate = winners.length === 2 ? minNextDate(`${americasYr}-11-15`, 7, roundFix) : addDaysISO(cupStageAnchor, 24);
        }
        newFixtures.push(
          ...buildSingleLegTieFixtures(
            buildSeededPairs(winners, (isEuroCup ? euroEndYr : americasYr) * 173 + nextRound + hashStringSeed(cup.id)),
            {
              idPrefix: `fix_${cup.id}_r${nextRound}`,
              competitionId: cup.id,
              competitionName: cup.name,
              round: nextRound,
              roundLabel: label,
              date: nextCupDate,
            }
          )
        );
        const { championPrize: cupChampPrize } = getCompetitionPrizePool(cup.id);
        const roundShare = winners.length <= 4 ? 0.15 : 0.08;
        awardStagePrize(
          `${cupTitleYr}::${cup.id}_r${nextRound}`,
          winners,
          Math.round(cupChampPrize * roundShare)
        );
        nextNationalCupsStage[cup.id] = nextRound;
      }
    }
  });
  nextSeason.nationalCupsStage = nextNationalCupsStage;

  // 11. COPA INTERCONTINENTAL DA FIFA (Dezembro · Semifinais -> Final)
  const icStage = nextSeason.intercontinentalStage || 0;
  if (icStage === 0) {
    const usaChampRec = championRecords.find((r) => r.competitionId === 'usa_1')?.clubId;
    const libChampRec = championRecords.find((r) => r.competitionId === 'libertadores')?.clubId;
    const ksaChampRec =
      championRecords.find((r) => r.competitionId === 'ksa_1')?.clubId ||
      nextSeason.lastSeasonChampions?.ksa_1;
    const uclChampRec =
      championRecords.find((r) => r.competitionId === 'champions')?.clubId ||
      nextSeason.lastSeasonChampions?.ucl;
    const all4Ready = Boolean(usaChampRec && libChampRec && ksaChampRec && uclChampRec && refDate >= `${americasYr}-11-20`);
    const lateDateTrigger = refDate >= `${americasYr}-12-02`;

    if ((all4Ready || lateDateTrigger) && getCompFix('intercontinental').length === 0) {
      const usaChamp =
        usaChampRec ||
        sortStandingsRows(newStandings['usa_1'] || [], clubsMap)[0]?.clubId ||
        (clubsMap.has('mia') ? 'mia' : 'lafc');
      const libChamp =
        libChampRec ||
        (clubsMap.has('fla') ? 'fla' : clubsMap.has('pal') ? 'pal' : 'bot');
      const ksaChamp =
        ksaChampRec ||
        sortStandingsRows(newStandings['ksa_1'] || [], clubsMap)[0]?.clubId ||
        (clubsMap.has('aln') ? 'aln' : 'alh');
      const uclChamp =
        uclChampRec ||
        (clubsMap.has('rma') ? 'rma' : clubsMap.has('psg') ? 'psg' : 'mci');

      const icDate = minNextDate(`${americasYr}-12-09`, 2);
      newFixtures.push(
        ...buildSingleLegTieFixtures(
          [
            [usaChamp, libChamp],
            [ksaChamp, uclChamp],
          ],
          {
            idPrefix: 'fix_intercontinental_sf',
            competitionId: 'intercontinental',
            competitionName: `Copa Intercontinental FIFA ${americasYr}`,
            round: 1,
            roundLabel: 'Semifinal Única (MLS x Liberta · SPL x Champions)',
            date: icDate,
          }
        )
      );
      nextSeason.intercontinentalStage = 1;
      awardStagePrize(
        `${americasYr}::ic_sf`,
        [usaChamp, libChamp, ksaChamp, uclChamp],
        8_000_000
      );
      addedNews.push({
        id: `news_ic_open_${Date.now()}`,
        date: refDate,
        category: 'Competição',
        title: `Chaveamento definido na Copa Intercontinental FIFA ${americasYr}!`,
        summary: `Semifinais em jogo único: ${clubsMap.get(usaChamp)?.shortName || usaChamp} (MLS) x ${clubsMap.get(libChamp)?.shortName || libChamp} (Liberta) e ${clubsMap.get(ksaChamp)?.shortName || ksaChamp} (SPL) x ${clubsMap.get(uclChamp)?.shortName || uclChamp} (Champions).`,
        read: false,
      });
    }
  } else if (icStage === 1) {
    const r1 = getCompFix('intercontinental').filter((f) => f.round === 1);
    if (r1.length > 0 && r1.every((f) => f.played)) {
      const { winners } = resolveKnockoutTies(r1, clubsMap);
      if (winners.length >= 2) {
        newFixtures.push(
          ...buildSingleLegTieFixtures([[winners[0], winners[1]]], {
            idPrefix: 'fix_intercontinental_final',
            competitionId: 'intercontinental',
            competitionName: `Copa Intercontinental FIFA ${americasYr}`,
            round: 2,
            roundLabel: 'Final · Jogo Único',
            date: minNextDate(`${americasYr}-12-13`, 4, r1),
          })
        );
        awardStagePrize(`${americasYr}::ic_final`, [winners[0], winners[1]], 8_000_000);
        nextSeason.intercontinentalStage = 2;
      }
    }
  } else if (icStage === 2) {
    const r2 = getCompFix('intercontinental').filter((f) => f.round === 2);
    if (r2.length > 0 && r2.every((f) => f.played)) {
      const { winners, losers } = resolveKnockoutTies(r2, clubsMap);
      if (winners[0]) {
        registerTitle('intercontinental', `Copa Intercontinental FIFA ${americasYr}`, winners[0], undefined, losers[0]);
        nextSeason.intercontinentalStage = 3;
      }
    }
  }

  if (newFixtures.length > 0) {
    const safeNewFixtures = resolveFixtureScheduleConflicts(
      newFixtures,
      nextSeason.fixtures,
      {
        minDate: addDaysISO(generationFloor, 1),
        americasMaxDate: `${americasYr}-12-30`,
        euroMaxDate: `${euroEndYr}-06-24`,
      }
    );
    nextSeason.fixtures = [...nextSeason.fixtures, ...safeNewFixtures].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
  }
  nextSeason.standings = newStandings;
  nextSeason.championRecords = championRecords;
  nextSeason.careerChampionHistory = careerChampionHistory;
  nextSeason.careerPlayerRecords = nextCareerRecords;
  nextSeason.paidPrizeStages = paidPrizeStages;

  return {
    seasonState: nextSeason,
    clubs: nextClubs,
    coach: nextCoach,
    humanCoaches: nextHumanCoaches,
    addedNews,
    generatedNewFixtures: newFixtures.length > 0,
  };
}

export function advanceCalendarToDate(
  save: CareerSave,
  seasonState: SeasonState,
  targetDate: string,
  skipMatchId?: string,
  options?: { skipSameDate?: boolean; skipMatchIds?: Iterable<string>; _rolloverDepth?: number }
): CareerSave {
  const prevDate = save.currentDate;
  const rollDepth = options?._rolloverDepth || 0;
  if (rollDepth < 80 && targetDate > prevDate) {
    const initAmYr = seasonState.americasYear || seasonState.seasonYear || Number(prevDate.slice(0, 4)) || 2027;
    const initEuEndYr = seasonState.euroEndYear || initAmYr;
    const euBoundary = `${initEuEndYr}-06-25`;
    const amBoundary = `${initAmYr + 1}-01-06`;

    const needsEuRollover = prevDate < euBoundary && targetDate > euBoundary;
    const needsAmRollover = prevDate < amBoundary && targetDate > amBoundary;

    if (needsEuRollover || needsAmRollover) {
      const firstBoundary =
        needsEuRollover && needsAmRollover
          ? euBoundary < amBoundary
            ? euBoundary
            : amBoundary
          : needsEuRollover
            ? euBoundary
            : amBoundary;
      const stepSave = advanceCalendarToDate(
        save,
        seasonState,
        firstBoundary,
        skipMatchId,
        { ...options, skipSameDate: false, _rolloverDepth: rollDepth + 1 }
      );
      return advanceCalendarToDate(
        stepSave,
        stepSave.seasonState!,
        targetDate,
        skipMatchId,
        { ...options, _rolloverDepth: rollDepth + 1 }
      );
    }
  }

  const skipMatchIdSet = new Set<string>(
    options?.skipMatchIds ? Array.from(options.skipMatchIds) : []
  );
  if (skipMatchId) skipMatchIdSet.add(skipMatchId);
  const toEpochDays = (iso: string) => Math.floor(new Date(`${iso}T12:00:00Z`).getTime() / 86400000);
  const rawDayDiff = Math.max(0, toEpochDays(targetDate) - toEpochDays(prevDate));
  const daysElapsed = Math.max(1, rawDayDiff);
  const toMonthIndex = (iso: string): number => {
    const [y, m] = iso.split('-').map(Number);
    if (!y || !m) return 0;
    return y * 12 + (m - 1);
  };
  const weeksCrossed = Math.max(0, Math.floor(toEpochDays(targetDate) / 7) - Math.floor(toEpochDays(prevDate) / 7));
  const monthsCrossed = Math.max(0, toMonthIndex(targetDate) - toMonthIndex(prevDate));

  let currentSeason = seasonState;
  let currentClubs = save.clubs;
  // Sparse player update: recover fitness, injury days, and accumulated fatigue with calendar days
  let currentPlayers = save.players.map((p) => {
    const curFatigue = p.accumulatedFatigue ?? 0;
    if (p.fitness >= 100 && p.injuryDaysLeft <= 0 && curFatigue <= 0) return p;
    const fatigueDrop = rawDayDiff > 0 ? Math.round(rawDayDiff * 3.5) : 2;
    const nextFatigue = Math.max(0, curFatigue - fatigueDrop);
    return {
      ...p,
      fitness: Math.min(100, p.fitness + daysElapsed * 5),
      injuryDaysLeft: Math.max(0, p.injuryDaysLeft - daysElapsed),
      accumulatedFatigue: nextFatigue,
      fatigueRestMatches: nextFatigue < 25 ? 0 : p.fatigueRestMatches,
    };
  });
  let currentCoach = save.coach;
  let currentHumanCoaches = save.humanCoaches;
  let extraNews: NewsItem[] = [];

  const humanClubIdsSet = new Set(
    getHumanCoaches(save)
      .map((h) => h.currentClubId)
      .filter((id): id is string => Boolean(id))
  );

  // Process monthly sponsor income, club operating expenses (wages + staff + stadium/CT), and bank loan installments
  if (monthsCrossed > 0) {
    const monthlyDelta = new Map<string, number>();

    // Sum squad wages in a single O(N) pass, honoring loan wageSplitPct
    const activeLoanMap = new Map((currentSeason.loans || []).map((l) => [l.playerId, l]));
    const squadWagesByClub = new Map<string, number>();
    for (let i = 0; i < currentPlayers.length; i++) {
      const p = currentPlayers[i];
      if (!p.clubId) continue;
      const sal = p.weeklySalary || 0;
      const loan = activeLoanMap.get(p.id);
      if (loan && loan.toClubId === p.clubId && typeof loan.wageSplitPct === 'number' && loan.wageSplitPct < 100) {
        const borrowerShare = Math.round(sal * (loan.wageSplitPct / 100));
        const lenderShare = sal - borrowerShare;
        squadWagesByClub.set(p.clubId, (squadWagesByClub.get(p.clubId) || 0) + borrowerShare);
        if (lenderShare > 0) {
          squadWagesByClub.set(loan.fromClubId, (squadWagesByClub.get(loan.fromClubId) || 0) + lenderShare);
        }
      } else {
        squadWagesByClub.set(p.clubId, (squadWagesByClub.get(p.clubId) || 0) + sal);
      }
    }

    const humanStaffByClub = new Map<string, StaffMember[]>();
    getHumanCoaches(save).forEach((slot) => {
      if (!slot.currentClubId) return;
      humanStaffByClub.set(
        slot.currentClubId,
        slot.currentClubId === save.currentClubId ? save.staff : slot.staff
      );
    });

    if (currentSeason.activeSponsors) {
      Object.values(currentSeason.activeSponsors).forEach((spon) => {
        if (spon.weeklyIncome > 0) {
          monthlyDelta.set(
            spon.clubId,
            (monthlyDelta.get(spon.clubId) || 0) + spon.weeklyIncome * monthsCrossed
          );
        }
      });
    }

    // Credit proportional monthly TV/commercial revenue and deduct monthly operating expenses symmetrically
    const monthlyExpensesByClub = new Map<string, number>();
    for (let i = 0; i < currentClubs.length; i++) {
      const c = currentClubs[i];
      if (c.divisionId === 'reserve_pool' && !humanClubIdsSet.has(c.id)) continue;
      const squadWages = squadWagesByClub.get(c.id) || 0;
      const exp = calculateClubWeeklyExpenses({
        club: c,
        squadWages,
        staff: humanStaffByClub.get(c.id),
      });
      monthlyExpensesByClub.set(c.id, exp.totalExpenses);
      const mediaCommercialRev =
        c.divisionId === 'reserve_pool' ? 0 : computeClubMonthlyMediaAndCommercialRevenue(c);
      const estAnnualCap = Math.max(4_000_000, Math.round((computeClubSustainableWageCap(c) / 0.52) * 12));
      const excessCashThreshold = estAnnualCap * 3.0;
      const luxuryReinvestment =
        c.budget > excessCashThreshold
          ? Math.round((c.budget - excessCashThreshold) * 0.016)
          : 0;
      monthlyDelta.set(
        c.id,
        (monthlyDelta.get(c.id) || 0) + (mediaCommercialRev - exp.totalExpenses - luxuryReinvestment) * monthsCrossed
      );
    }

    if (currentSeason.bankLoans && currentSeason.bankLoans.length > 0) {
      const updatedLoans = currentSeason.bankLoans.map((loan) => {
        if (loan.status !== 'active' || loan.remainingAmount <= 0) return loan;
        const monthsRemaining = Math.max(1, loan.weeksTotal - loan.weeksPaid);
        const monthsCharged = Math.min(monthsCrossed, monthsRemaining);
        const payment = Math.min(loan.remainingAmount, loan.weeklyInstallment * monthsCharged);
        monthlyDelta.set(loan.clubId, (monthlyDelta.get(loan.clubId) || 0) - payment);
        const nextRemaining = Math.max(0, loan.remainingAmount - payment);
        const nextPaid = loan.weeksPaid + monthsCharged;
        const isDone = nextRemaining <= 0 || nextPaid >= loan.weeksTotal;
        if (isDone && humanClubIdsSet.has(loan.clubId)) {
          extraNews.push({
            id: `news_loan_paid_${loan.id}_${Date.now()}`,
            date: targetDate,
            category: 'Clube',
            title: `Empréstimo quitado: ${loan.planName}!`,
            summary: `Todas as parcelas junto ao ${loan.lenderName} foram pagas integralmente.`,
            read: false,
          });
        }
        return {
          ...loan,
          remainingAmount: isDone ? 0 : nextRemaining,
          weeksPaid: nextPaid,
          status: isDone ? ('paid' as const) : ('active' as const),
        };
      });
      currentSeason = { ...currentSeason, bankLoans: updatedLoans };
    }

    const bankruptClubs: Array<{ clubId: string; clubName: string; divisionId: string; isHuman: boolean }> = [];
    if (monthlyDelta.size > 0) {
      currentClubs = currentClubs.map((c) => {
        const d = monthlyDelta.get(c.id);
        if (d === undefined) return c;
        const nextBudget = Math.round(c.budget + d);
        let nextConfidence = c.boardConfidence;
        let nextReputation = c.reputation;
        const prevDebtMonths = c.debtMonths || 0;
        let nextDebtMonths = nextBudget >= 0 ? 0 : prevDebtMonths + monthsCrossed;

        const monthlyExp = monthlyExpensesByClub.get(c.id) || 500_000;
        const health = assessClubFinancialHealth(
          { ...c, budget: nextBudget, debtMonths: nextDebtMonths },
          monthlyExp
        );
        const nextWageBudget = computeClubSustainableWageCap(c);

        if (humanClubIdsSet.has(c.id)) {
          if (c.budget >= 0 && nextBudget < 0) {
            extraNews.push({
              id: `news_debt_${c.id}_${Date.now()}`,
              date: targetDate,
              category: 'Clube',
              title: `Alerta Financeiro: ${c.shortName} entrou no vermelho!`,
              summary: `As despesas mensais deixaram o caixa negativo em ${formatCurrency(nextBudget)}. Considere vender atletas, assinar patrocínio, ajustar ingressos ou recorrer ao Banco.`,
              read: false,
            });
          } else if (prevDebtMonths < 3 && nextDebtMonths >= 3) {
            extraNews.push({
              id: `news_recovery_3m_${c.id}_${Date.now()}`,
              date: targetDate,
              category: 'Clube',
              title: `Plano de Recuperação exigido no ${c.shortName}`,
              summary: `O clube acumula ${nextDebtMonths} meses seguidos no vermelho (${formatCurrency(nextBudget)}). Reduza a folha salarial e negocie excedentes para evitar punições esportivas.`,
              read: false,
            });
          } else if (prevDebtMonths < 6 && nextDebtMonths >= 6) {
            extraNews.push({
              id: `news_recovery_6m_${c.id}_${Date.now()}`,
              date: targetDate,
              category: 'Clube',
              title: `URGENTE: Risco de intervenção financeira no ${c.shortName}!`,
              summary: `São ${nextDebtMonths} meses consecutivos de déficit (${formatCurrency(nextBudget)}). Se a dívida extrema persistir, o clube poderá sofrer perda de pontos e embargo judicial.`,
              read: false,
            });
          }
          if (nextBudget < -Math.max(3_000_000, monthlyExp * 1.5)) {
            nextConfidence = Math.max(12, nextConfidence - monthsCrossed);
          }
        }

        // Falência / intervenção judicial excepcional: exige 8+ meses de insolvência profunda ou 12+ meses de dívida estrutural grave
        const extremeInsolvencyLimit = -Math.max(12_000_000, health.annualCapacityEstimate * 0.75);
        const prolongedDebtLimit = -Math.max(3_500_000, health.annualCapacityEstimate * 0.18);
        if (
          c.divisionId !== 'reserve_pool' &&
          ((nextDebtMonths >= 8 && nextBudget < extremeInsolvencyLimit) ||
            (nextDebtMonths >= 12 && nextBudget < prolongedDebtLimit))
        ) {
          bankruptClubs.push({
            clubId: c.id,
            clubName: c.name,
            divisionId: c.divisionId,
            isHuman: humanClubIdsSet.has(c.id),
          });
          nextReputation = Math.max(45, (c.reputation || 65) - 3);
          nextConfidence = Math.max(10, nextConfidence - 25);
          nextDebtMonths = 3; // Reestruturação judicial: reduz contador após sanção para permitir recuperação real
        }

        return {
          ...c,
          budget: nextBudget,
          debtMonths: nextDebtMonths,
          wageBudgetWeekly: nextWageBudget,
          boardConfidence: nextConfidence,
          reputation: nextReputation,
        };
      });
    }

    // Aplicar sanções esportivas e liquidação real de ativos para clubes em falência excepcional
    if (bankruptClubs.length > 0) {
      const clubsLookup = new Map(currentClubs.map((c) => [c.id, c]));
      const nextStandingsCopy = { ...currentSeason.standings };
      const releasePlayerIds = new Set<string>();
      const liquidationCashByClub = new Map<string, number>();

      for (const b of bankruptClubs) {
        if (nextStandingsCopy[b.divisionId]) {
          const penalized = nextStandingsCopy[b.divisionId].map((row) =>
            row.clubId === b.clubId ? { ...row, points: Math.max(0, row.points - 6) } : row
          );
          nextStandingsCopy[b.divisionId] = sortStandingsRows(penalized, clubsLookup);
        }

        if (!b.isHuman) {
          const clubSquad = currentPlayers.filter((p) => p.clubId === b.clubId);
          if (clubSquad.length > 18) {
            const gkCount = clubSquad.filter((p) => p.primaryPosition === 'GOL').length;
            const maxToLiquidate = Math.min(3, clubSquad.length - 18);
            const candidates = [...clubSquad]
              .filter((p) => p.primaryPosition !== 'GOL' || gkCount >= 3)
              .sort((a, b2) => b2.weeklySalary - a.weeklySalary)
              .slice(0, maxToLiquidate);
            let cashRecovered = 0;
            candidates.forEach((p) => {
              releasePlayerIds.add(p.id);
              cashRecovered += Math.round((p.marketValue || 200_000) * 0.55);
            });
            if (cashRecovered > 0) {
              liquidationCashByClub.set(b.clubId, cashRecovered);
            }
          }
        }

        if (b.isHuman || b.divisionId === 'bra_a' || b.divisionId === 'bra_b' || b.divisionId.endsWith('_1')) {
          extraNews.push({
            id: `news_bankrupt_${b.clubId}_${targetDate}`,
            date: targetDate,
            category: 'Clube',
            title: `Intervenção Financeira: ${b.clubName} perde 6 pontos!`,
            summary: `Após meses de endividamento extremo, o ${b.clubName} sofreu punição desportiva (-6 pontos) e medidas de reestruturação de elenco para sanear as contas.`,
            read: false,
          });
        }
      }

      if (releasePlayerIds.size > 0) {
        currentPlayers = currentPlayers.map((p) =>
          releasePlayerIds.has(p.id)
            ? { ...p, clubId: null, shirtNumber: undefined, squadRole: 'Reserva', transferRequest: undefined }
            : p
        );
      }
      if (liquidationCashByClub.size > 0) {
        currentClubs = currentClubs.map((c) => {
          const rec = liquidationCashByClub.get(c.id);
          return rec ? { ...c, budget: Math.round(c.budget + rec) } : c;
        });
      }
      currentSeason = { ...currentSeason, standings: nextStandingsCopy };
    }
  }

  // Progress Youth Academy development on calendar advance (baseline passive growth)
  if (currentSeason.youthAcademy && save.currentClubId && currentSeason.youthAcademy[save.currentClubId]) {
    const devBoost = Math.max(1, Math.round(daysElapsed * 0.35));
    currentSeason = {
      ...currentSeason,
      youthAcademy: {
        ...currentSeason.youthAcademy,
        [save.currentClubId]: currentSeason.youthAcademy[save.currentClubId].map((yp) => ({
          ...yp,
          development: Math.min(100, yp.development + devBoost),
        })),
      },
    };
  }

  // Execute scheduled daily trainings & Folga (rest days) automatically across traversed dates
  if (rawDayDiff > 0 && humanClubIdsSet.size > 0) {
    const matchDatesByClub = new Map<string, Set<string>>();
    for (let i = 0; i < currentSeason.fixtures.length; i++) {
      const fx = currentSeason.fixtures[i];
      if (humanClubIdsSet.has(fx.homeClubId)) {
        let s = matchDatesByClub.get(fx.homeClubId);
        if (!s) {
          s = new Set<string>();
          matchDatesByClub.set(fx.homeClubId, s);
        }
        s.add(fx.date);
      }
      if (humanClubIdsSet.has(fx.awayClubId)) {
        let s = matchDatesByClub.get(fx.awayClubId);
        if (!s) {
          s = new Set<string>();
          matchDatesByClub.set(fx.awayClubId, s);
        }
        s.add(fx.date);
      }
    }

    const humanStaffByClub = new Map<string, StaffMember[]>();
    getHumanCoaches(save).forEach((slot) => {
      if (!slot.currentClubId) return;
      humanStaffByClub.set(
        slot.currentClubId,
        slot.currentClubId === save.currentClubId ? save.staff : slot.staff
      );
    });

    const nextSchedules = { ...(currentSeason.trainingSchedules || {}) };
    const nextYouthAcademy = { ...(currentSeason.youthAcademy || {}) };
    const nextTrainingByClub = { ...(currentSeason.trainingByClub || {}) };

    const maxAutoDays = rawDayDiff;
    const playersByHumanClub = new Map<string, Player[]>();
    for (let i = 0; i < currentPlayers.length; i++) {
      const p = currentPlayers[i];
      if (p.clubId && humanClubIdsSet.has(p.clubId)) {
        let list = playersByHumanClub.get(p.clubId);
        if (!list) {
          list = [];
          playersByHumanClub.set(p.clubId, list);
        }
        list.push(p);
      }
    }
    const updatedHumanPlayersById = new Map<string, Player>();

    humanClubIdsSet.forEach((clubId) => {
      const schedule = getClubTrainingSchedule(currentSeason, clubId);
      const executedDates = { ...(schedule.executedDates || {}) };
      const clubMatchDates = matchDatesByClub.get(clubId);
      const staffList = humanStaffByClub.get(clubId) || save.staff;
      let clubYouth = nextYouthAcademy[clubId] || [];
      let clubSquadPlayers = playersByHumanClub.get(clubId) || [];

      let trainDays = 0;
      let folgaDays = 0;
      const leveledUpSet = new Set<string>();
      const convertedList: string[] = [];
      let lastAutoFocus: import('../types/game').TrainingFocus | undefined;
      let lastAutoReport: string | undefined;
      let squadTouched = false;

      for (let step = 1; step <= maxAutoDays; step++) {
        const dIso = addDaysISO(prevDate, step);
        if (executedDates[dIso]) continue;

        const hasMatchOnDate = Boolean(clubMatchDates?.has(dIso));
        const hadMatchYesterday = Boolean(clubMatchDates?.has(addDaysISO(dIso, -1)));
        const plan = resolveTrainingPlanForDate(schedule, dIso, hasMatchOnDate, hadMatchYesterday);

        if (plan === 'jogo') continue;

        if (plan === 'folga') {
          const restRes = applyFolgaRestDay({
            players: clubSquadPlayers,
            youthPlayers: clubYouth,
            clubId,
          });
          clubSquadPlayers = restRes.updatedPlayers;
          clubYouth = restRes.updatedYouthPlayers;
          executedDates[dIso] = 'folga';
          folgaDays += 1;
          squadTouched = true;
          lastAutoReport = restRes.report;
        } else {
          const trRes = executeWeeklyTrainingSession({
            players: clubSquadPlayers,
            youthPlayers: clubYouth,
            clubId,
            focus: plan,
            focusPlayerIds: schedule.focusPlayerIds || [],
            staff: staffList,
            intensityMultiplier: 0.55,
          });
          clubSquadPlayers = trRes.updatedPlayers;
          clubYouth = trRes.updatedYouthPlayers;
          executedDates[dIso] = plan;
          trainDays += 1;
          squadTouched = true;
          lastAutoFocus = plan;
          lastAutoReport = trRes.report;
          trRes.leveledUpNames.forEach((n) => leveledUpSet.add(n));
          trRes.convertedPositions.forEach((c) =>
            convertedList.push(`${c.playerName} (${c.from} → ${c.to})`)
          );
        }
      }

      if (squadTouched) {
        for (let i = 0; i < clubSquadPlayers.length; i++) {
          const up = clubSquadPlayers[i];
          updatedHumanPlayersById.set(up.id, up);
        }
      }

      // Prune executedDates to newest 60 entries to keep save compact
      const execKeys = Object.keys(executedDates).sort();
      if (execKeys.length > 60) {
        for (let k = 0; k < execKeys.length - 60; k++) {
          delete executedDates[execKeys[k]];
        }
      }

      nextSchedules[clubId] = {
        ...schedule,
        executedDates,
      };
      if (nextYouthAcademy[clubId]) {
        nextYouthAcademy[clubId] = clubYouth;
      }

      const curWeekState = getClubTrainingWeekState(currentSeason, clubId, targetDate, staffList);
      const summaryParts: string[] = [];
      if (trainDays > 0 || folgaDays > 0) {
        summaryParts.push(
          `Rotina automática concluída (${trainDays} treino(s) e ${folgaDays} folga(s)) para elenco + base.`
        );
      }
      if (leveledUpSet.size > 0) {
        summaryParts.push(`Evolução de OVR (+1): ${Array.from(leveledUpSet).join(', ')}.`);
      }
      if (convertedList.length > 0) {
        summaryParts.push(`Mudança de posição: ${convertedList.join(', ')}.`);
      }

      nextTrainingByClub[clubId] = {
        ...curWeekState,
        lastFocus: lastAutoFocus ?? curWeekState.lastFocus,
        lastReport: summaryParts.length > 0 ? summaryParts.join(' ') : lastAutoReport ?? curWeekState.lastReport,
      };

      if (
        clubId === save.currentClubId &&
        (leveledUpSet.size > 0 || convertedList.length > 0 || (daysElapsed >= 3 && trainDays > 0))
      ) {
        const clubShort =
          currentClubs.find((c) => c.id === clubId)?.shortName || 'Clube';
        const lastPlanLabel = lastAutoFocus ? TRAINING_DAY_PLAN_LABELS[lastAutoFocus] : 'Rotina';
        extraNews.push({
          id: `news_autotr_${clubId}_${Date.now()}`,
          date: targetDate,
          category: 'Clube',
          title: `CT ${clubShort}: ${trainDays} treino(s) (${lastPlanLabel}) e ${folgaDays} folga(s)`,
          summary: summaryParts.join(' '),
          read: false,
        });
      }
    });

    if (updatedHumanPlayersById.size > 0) {
      currentPlayers = currentPlayers.map((p) => updatedHumanPlayersById.get(p.id) ?? p);
    }

    currentSeason = {
      ...currentSeason,
      trainingSchedules: nextSchedules,
      youthAcademy: nextYouthAcademy,
      trainingByClub: nextTrainingByClub,
    };
  }

  // Continuous AI control: maintain non-human clubs' sponsors, conditioning, young player XP, contract renewals, and emergency squad depth
  if (rawDayDiff > 0) {
    const aiMaint = runPeriodicAIClubMaintenance({
      clubs: currentClubs,
      players: currentPlayers,
      seasonState: currentSeason,
      targetDate,
      humanClubIds: humanClubIdsSet,
      daysElapsed,
      weeksCrossed,
    });
    currentClubs = aiMaint.clubs;
    currentPlayers = aiMaint.players;
    currentSeason = aiMaint.seasonState;
  }

  // Simulate in chronological passes so next-phase fixtures generated <= targetDate also run cleanly
  for (let pass = 0; pass < 12; pass++) {
    const pendingFixtures = currentSeason.fixtures
      .filter((f) => {
        if (f.played || skipMatchIdSet.has(f.id)) return false;
        return options?.skipSameDate ? f.date < targetDate : f.date <= targetDate;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    if (pendingFixtures.length === 0 && pass > 0) break;

    if (pendingFixtures.length > 0) {
      const clubsMap = new Map<string, Club>();
      currentClubs.forEach((c) => clubsMap.set(c.id, c));

      const playersByClub = new Map<string, Player[]>();
      const playerByNameAndClub = new Map<string, Player>();
      for (let i = 0; i < currentPlayers.length; i++) {
        const p = currentPlayers[i];
        if (p.clubId) {
          let list = playersByClub.get(p.clubId);
          if (!list) {
            list = [];
            playersByClub.set(p.clubId, list);
          }
          list.push(p);
          playerByNameAndClub.set(`${p.clubId}::${p.name}`, p);
        }
      }
      playersByClub.forEach((list) => list.sort((a, b) => b.overall - a.overall));

      const humanTacticsByClub = new Map<string, { tactics: TacticsConfig; strength: StrengthSnapshot }>();
      getHumanCoaches(save).forEach((slot) => {
        if (!slot.currentClubId) return;
        const tacticsToUse =
          slot.currentClubId === save.currentClubId ? save.tactics : slot.tactics;
        humanTacticsByClub.set(slot.currentClubId, {
          tactics: tacticsToUse,
          strength: getStrengthFromUserTactics(tacticsToUse, currentPlayers),
        });
      });

      const userStrength =
        save.currentClubId && save.tactics
          ? humanTacticsByClub.get(save.currentClubId)?.strength ||
            getStrengthFromUserTactics(save.tactics, currentPlayers)
          : undefined;

      const nextFixtures = [...currentSeason.fixtures];
      const fixtureIdxById = new Map<string, number>();
      for (let i = 0; i < nextFixtures.length; i++) {
        fixtureIdxById.set(nextFixtures[i].id, i);
      }

      const nextStandings: Record<string, LeagueStandingRow[]> = { ...currentSeason.standings };
      const standingRowByDivAndClub = new Map<string, Map<string, LeagueStandingRow>>();
      const touchedDivisions = new Set<string>();

      const getDivRowMap = (compId: string) => {
        let map = standingRowByDivAndClub.get(compId);
        if (!map && nextStandings[compId]) {
          map = new Map<string, LeagueStandingRow>();
          const clonedRows = nextStandings[compId].map((r) => {
            const copy = { ...r, form: [...r.form] };
            map!.set(copy.clubId, copy);
            return copy;
          });
          nextStandings[compId] = clonedRows;
          standingRowByDivAndClub.set(compId, map);
        }
        return map;
      };

      const nextPlayerStats = { ...currentSeason.playerStats };
      const nextCompPlayerStats: Record<string, Record<string, import('../types/game').PlayerSeasonStats>> = {};
      Object.entries(currentSeason.competitionPlayerStats || {}).forEach(([k, v]) => {
        nextCompPlayerStats[k] = { ...v };
      });
      const careerCtx: CareerStatsContext = {
        careerRecords: { ...(currentSeason.careerPlayerRecords || {}) },
        clonedIds: new Set<string>(),
        clubsMap,
        milestoneQueue: [],
        newsQueue: [],
      };
      const clubBudgetDelta = new Map<string, number>();
      const clubMatchPlayedCount = new Map<string, number>();
      const playedFixturesInPass: MatchFixture[] = [];
      const passPerfDelta = new Map<string, { goals: number; assists: number }>();

      for (const fx of pendingFixtures) {
        const isHumanMatch =
          humanClubIdsSet.has(fx.homeClubId) || humanClubIdsSet.has(fx.awayClubId);

        const done = simulateMatchInstant(
          fx,
          currentClubs,
          currentPlayers,
          save.currentClubId,
          save.tactics,
          clubsMap,
          playersByClub,
          userStrength,
          humanTacticsByClub,
          !isHumanMatch
        );

        playedFixturesInPass.push(done);
        const fIdx = fixtureIdxById.get(fx.id);
        if (fIdx !== undefined) {
          nextFixtures[fIdx] = !isHumanMatch && done.events ? { ...done, events: undefined } : done;
        }

        const hg = done.homeGoals ?? 0;
        const ag = done.awayGoals ?? 0;

        if (done.competitionKind === 'league' && nextStandings[done.competitionId]) {
          const rowMap = getDivRowMap(done.competitionId);
          if (rowMap) {
            touchedDivisions.add(done.competitionId);
            const compRules = getEffectiveCompetitionRules(
              done.competitionId,
              currentSeason.customRegulations
            );
            const homeRow = rowMap.get(done.homeClubId);
            const awayRow = rowMap.get(done.awayClubId);
            if (homeRow) {
              const win = hg > ag ? 1 : 0;
              const draw = hg === ag ? 1 : 0;
              const loss = hg < ag ? 1 : 0;
              const res: 'V' | 'E' | 'D' = win ? 'V' : draw ? 'E' : 'D';
              homeRow.played += 1;
              homeRow.wins += win;
              homeRow.draws += draw;
              homeRow.losses += loss;
              homeRow.goalsFor += hg;
              homeRow.goalsAgainst += ag;
              homeRow.points +=
                win * compRules.pointsWin +
                draw * compRules.pointsDraw +
                loss * compRules.pointsLoss;
              homeRow.form.push(res);
              if (homeRow.form.length > 5) homeRow.form.shift();
            }
            if (awayRow) {
              const win = ag > hg ? 1 : 0;
              const draw = ag === hg ? 1 : 0;
              const loss = ag < hg ? 1 : 0;
              const res: 'V' | 'E' | 'D' = win ? 'V' : draw ? 'E' : 'D';
              awayRow.played += 1;
              awayRow.wins += win;
              awayRow.draws += draw;
              awayRow.losses += loss;
              awayRow.goalsFor += ag;
              awayRow.goalsAgainst += hg;
              awayRow.points +=
                win * compRules.pointsWin +
                draw * compRules.pointsDraw +
                loss * compRules.pointsLoss;
              awayRow.form.push(res);
              if (awayRow.form.length > 5) awayRow.form.shift();
            }
          }
        }

        recordFixturePlayerStats(
          nextPlayerStats,
          nextCompPlayerStats,
          done,
          playersByClub,
          playerByNameAndClub,
          careerCtx
        );

        const doneEvents = done.events;
        if (doneEvents && doneEvents.length > 0) {
          for (let ei = 0; ei < doneEvents.length; ei++) {
            const ev = doneEvents[ei];
            if (ev.type === 'goal') {
              const scorer = playerByNameAndClub.get(`${ev.clubId}::${ev.playerName}`);
              if (scorer) {
                const cur = passPerfDelta.get(scorer.id);
                if (cur) cur.goals += 1;
                else passPerfDelta.set(scorer.id, { goals: 1, assists: 0 });
              }
              if (ev.assistName) {
                const assister = playerByNameAndClub.get(`${ev.clubId}::${ev.assistName}`);
                if (assister) {
                  const curA = passPerfDelta.get(assister.id);
                  if (curA) curA.assists += 1;
                  else passPerfDelta.set(assister.id, { goals: 0, assists: 1 });
                }
              }
            }
          }
        }

        const homeEarnings = (done.ticketRevenue || 0) + (done.homeMatchBonus || 0);
        if (homeEarnings > 0) {
          clubBudgetDelta.set(
            done.homeClubId,
            (clubBudgetDelta.get(done.homeClubId) || 0) + homeEarnings
          );
        }
        const homeSponsorMatch = currentSeason.activeSponsors?.[done.homeClubId]?.perMatchIncome || 0;
        if (homeSponsorMatch > 0) {
          clubBudgetDelta.set(
            done.homeClubId,
            (clubBudgetDelta.get(done.homeClubId) || 0) + homeSponsorMatch
          );
        }
        clubMatchPlayedCount.set(done.homeClubId, (clubMatchPlayedCount.get(done.homeClubId) || 0) + 1);
        clubMatchPlayedCount.set(done.awayClubId, (clubMatchPlayedCount.get(done.awayClubId) || 0) + 1);
      }

      touchedDivisions.forEach((compId) => {
        nextStandings[compId] = sortStandingsRows(nextStandings[compId], clubsMap);
      });

      if (clubBudgetDelta.size > 0) {
        currentClubs = currentClubs.map((c) => {
          const delta = clubBudgetDelta.get(c.id);
          return delta ? { ...c, budget: c.budget + delta } : c;
        });
      }

      if (clubMatchPlayedCount.size > 0) {
        const humanTacticsPlainMap = new Map<string, TacticsConfig>();
        humanTacticsByClub.forEach((val, key) => humanTacticsPlainMap.set(key, val.tactics));
        const postMatchPlayers = applyPostMatchDisciplinaryAndFatigue(
          currentPlayers,
          playedFixturesInPass,
          humanTacticsPlainMap
        );
        currentPlayers = evolvePlayersAfterMatches(
          postMatchPlayers,
          clubMatchPlayedCount,
          passPerfDelta,
          pass === 0 ? daysElapsed : 0
        );
      } else if (pass === 0 && daysElapsed > 0) {
        currentPlayers = evolvePlayersAfterMatches(
          currentPlayers,
          new Map<string, number>(),
          undefined,
          daysElapsed
        );
      }

      if (careerCtx.newsQueue.length > 0) {
        extraNews = [...careerCtx.newsQueue, ...extraNews];
      }

      currentSeason = {
        ...currentSeason,
        fixtures: nextFixtures,
        standings: nextStandings,
        playerStats: nextPlayerStats,
        competitionPlayerStats: nextCompPlayerStats,
        careerPlayerRecords: careerCtx.careerRecords,
        pendingMilestoneAlerts: [
          ...(currentSeason.pendingMilestoneAlerts || []),
          ...careerCtx.milestoneQueue,
        ],
      };
    } else if (pass === 0 && daysElapsed > 0) {
      currentPlayers = evolvePlayersAfterMatches(
        currentPlayers,
        new Map<string, number>(),
        undefined,
        daysElapsed
      );
    }

    const progressed = progressSeasonCompetitions(
      { ...save, players: currentPlayers, coach: currentCoach, humanCoaches: currentHumanCoaches },
      currentSeason,
      currentClubs,
      targetDate,
      prevDate
    );
    currentSeason = progressed.seasonState;
    currentClubs = progressed.clubs;
    currentCoach = progressed.coach;
    currentHumanCoaches = progressed.humanCoaches;
    if (progressed.addedNews.length > 0) {
      extraNews = [...progressed.addedNews, ...extraNews];
    }

    if (!progressed.generatedNewFixtures) break;
  }

  // Weekly AI market rotation + players requesting to leave
  const marketHumanClubIds = new Set<string>();
  const marketHumanStarterIds = new Set<string>();
  if (save.currentClubId) marketHumanClubIds.add(save.currentClubId);
  (save.tactics?.starters || []).forEach((s) => marketHumanStarterIds.add(s.playerId));
  (currentHumanCoaches || []).forEach((hc) => {
    if (hc.currentClubId) marketHumanClubIds.add(hc.currentClubId);
    (hc.tactics?.starters || []).forEach((s) => marketHumanStarterIds.add(s.playerId));
  });

  const marketResult = runWeeklyMarketAndTransferRequests({
    clubs: currentClubs,
    players: currentPlayers,
    seasonState: currentSeason,
    targetDate,
    humanClubIds: marketHumanClubIds,
    userClubId: save.currentClubId,
    humanStarterIds: marketHumanStarterIds,
  });
  currentClubs = marketResult.clubs;
  currentPlayers = marketResult.players;
  currentSeason = marketResult.seasonState;
  if (marketResult.addedNews.length > 0) {
    extraNews = [...marketResult.addedNews, ...extraNews];
  }

  let incomingOffers = currentSeason.incomingOffers;
  if (save.currentClubId && incomingOffers.length < 3) {
    const userClubObj = currentClubs.find((c) => c.id === save.currentClubId);
    const userSquad = currentPlayers.filter((p) => p.clubId === save.currentClubId);
    const hotTargets = userSquad.filter(
      (p) => Boolean(p.transferRequest) || currentSeason.transferListedIds.includes(p.id)
    );
    const offerChance = hotTargets.length > 0 ? 0.78 : 0.42;
    if (userSquad.length > 16 && Math.random() < offerChance) {
      const targetPlayer =
        hotTargets[Math.floor(Math.random() * hotTargets.length)] ||
        [...userSquad].sort((a, b) => b.overall - a.overall)[
          Math.floor(Math.random() * Math.min(8, userSquad.length))
        ];
      const buyerPool = currentClubs.filter(
        (c) =>
          c.id !== save.currentClubId &&
          c.divisionId !== 'reserve_pool' &&
          !userClubObj?.rivals.includes(c.id) &&
          c.budget > (targetPlayer?.marketValue || 0) * 0.9
      );
      if (
        targetPlayer &&
        buyerPool.length > 0 &&
        !incomingOffers.some((o) => o.playerId === targetPlayer.id)
      ) {
        const buyer = buyerPool[Math.floor(Math.random() * Math.min(14, buyerPool.length))];
        const multiplier = targetPlayer.transferRequest
          ? 0.92
          : currentSeason.transferListedIds.includes(targetPlayer.id)
            ? 0.95
            : 1.12;
        incomingOffers = [
          {
            id: `offer_${Date.now()}_${targetPlayer.id}`,
            date: targetDate,
            playerId: targetPlayer.id,
            playerName: targetPlayer.name,
            buyerClubId: buyer.id,
            buyerClubName: buyer.name,
            offerAmount: Math.max(
              50_000,
              Math.round((targetPlayer.marketValue * multiplier) / 50000) * 50000
            ),
          },
          ...incomingOffers,
        ];
      }
    }
  }

  currentSeason = {
    ...currentSeason,
    incomingOffers,
  };

  let resultSave: CareerSave = {
    ...save,
    currentDate: targetDate,
    clubs: currentClubs,
    players: currentPlayers,
    coach: currentCoach,
    humanCoaches: currentHumanCoaches,
    news: [...extraNews, ...save.news].slice(0, 35),
    seasonState: currentSeason,
  };

  // Auto-rollover independent hemisphere tracks on real-world calendar boundaries
  const targetYr = Number(targetDate.slice(0, 4)) || 2027;
  const curAmYr = resultSave.seasonState?.americasYear || resultSave.seasonState?.seasonYear || 2027;
  const curEuEndYr = resultSave.seasonState?.euroEndYear || curAmYr;

  if (curEuEndYr <= targetYr && targetDate >= `${curEuEndYr}-06-25`) {
    resultSave = rolloverTrackSeason(resultSave, 'euro_saudi', { advanceDateToStart: false });
  }
  if (curAmYr < targetYr && targetDate >= `${targetYr}-01-06`) {
    resultSave = rolloverTrackSeason(resultSave, 'americas_world', { advanceDateToStart: false });
  }

  return resultSave;
}

export function buildMatchNewsSummary(fixture: MatchFixture, home: Club, away: Club): string {
  const penTxt =
    fixture.penaltyWinnerClubId &&
    fixture.homePenalties !== undefined &&
    fixture.awayPenalties !== undefined
      ? ` (${fixture.homePenalties}x${fixture.awayPenalties} pên.)`
      : fixture.wentToExtraTime
        ? ' (após prorrogação)'
        : '';
  const totalHomeRev = (fixture.ticketRevenue || 0) + (fixture.homeMatchBonus || 0);
  const revTxt = totalHomeRev > 0 ? ` · Renda (${home.shortName}): ${formatCurrency(totalHomeRev)}` : '';
  return `Placar final no ${home.stadiumName}: ${home.name} ${fixture.homeGoals} x ${fixture.awayGoals} ${away.name}${penTxt}${revTxt}`;
}
