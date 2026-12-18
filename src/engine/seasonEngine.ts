import {
  CareerSave,
  Club,
  LeagueStandingRow,
  MatchFixture,
  Player,
  RetiredPlayerRecord,
  SeasonState,
  SponsorshipContract,
} from '../types/game';
import {
  DIVISIONS,
  getDivisionsByCountry,
  getPlayableCountries,
} from '../data/countriesAndLeagues';
import { addDaysISO } from '../utils/formatters';
import {
  createRetirementReplacementPlayer,
  evaluateRetirementDecisionForAge,
} from '../utils/financeAndTraining';
import {
  computeRealisticMarketValueBRL,
  computeWeeklySalaryBRL,
} from '../utils/playerEvolution';
import { sanitizeTacticsForMatch } from '../utils/tacticsHelpers';
import { bootstrapSeasonAIControl } from './aiClubDirector';
import {
  archiveOutgoingTrackClubHistories,
  computeAndRecordAnnualAwards,
  createInitialPlayerCareerRecord,
  hydrateCareerRecordsOnState,
} from './careerRecordsEngine';

export function hashStringSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

export function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffleWithSeed<T>(items: readonly T[], seed: number): T[] {
  const out = [...items];
  const nextRand = createSeededRng(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildSeededPairs(ids: string[], seed: number): [string, string][] {
  const shuffled = shuffleWithSeed(ids, seed);
  const rng = createSeededRng(seed ^ 0x9e3779b9);
  const pairs: [string, string][] = [];
  for (let i = 0; i + 1 < shuffled.length; i += 2) {
    if (rng() < 0.5) {
      pairs.push([shuffled[i], shuffled[i + 1]]);
    } else {
      pairs.push([shuffled[i + 1], shuffled[i]]);
    }
  }
  return pairs;
}

export function buildSeededPotCupPairs(
  potA: string[],
  potB: string[],
  seed: number
): [string, string][] {
  const n = Math.min(potA.length, potB.length);
  if (n === 0) return [];
  const a = shuffleWithSeed(potA.slice(0, n), seed);
  const b = shuffleWithSeed(potB.slice(0, n), seed + 7919);
  const rng = createSeededRng(seed + 3571);
  const pairs: [string, string][] = [];
  for (let i = 0; i < n; i++) {
    // Usually lower/potB team hosts single-leg upset chance, varied slightly by season seed
    if (rng() < 0.7) {
      pairs.push([b[i], a[i]]);
    } else {
      pairs.push([a[i], b[i]]);
    }
  }
  return pairs;
}

export function buildRoundRobinPairings(
  teamIds: string[],
  doubleLeg: boolean,
  seed?: number
): { round: number; homeId: string; awayId: string }[] {
  const baseList = seed !== undefined ? shuffleWithSeed(teamIds, seed) : [...teamIds];
  if (baseList.length < 2) return [];
  if (baseList.length % 2 !== 0) {
    baseList.push('BYE');
  }
  const n = baseList.length;
  const totalSingleRounds = n - 1;
  const half = n / 2;
  const rawRounds: { homeId: string; awayId: string }[][] = [];

  const rotating = baseList.slice(1);
  const fixed = baseList[0];
  const lastWasHome = new Map<string, boolean>();
  const homeCount = new Map<string, number>();
  const flipGlobalHome = seed !== undefined && (seed & 1) === 1;

  for (let r = 0; r < totalSingleRounds; r++) {
    const roundOrder = [fixed, ...rotating];
    const rMatches: { homeId: string; awayId: string }[] = [];
    for (let i = 0; i < half; i++) {
      const t1 = roundOrder[i];
      const t2 = roundOrder[n - 1 - i];
      if (t1 === 'BYE' || t2 === 'BYE') continue;

      let t1Home: boolean;
      if (i === 0) {
        // Fixed team strictly alternates home and away every round
        t1Home = flipGlobalHome ? r % 2 !== 0 : r % 2 === 0;
      } else {
        const h1 = lastWasHome.get(t1);
        const h2 = lastWasHome.get(t2);
        if (h1 === true && h2 !== true) {
          t1Home = false;
        } else if (h2 === true && h1 !== true) {
          t1Home = true;
        } else if (h1 === false && h2 !== false) {
          t1Home = true;
        } else if (h2 === false && h1 !== false) {
          t1Home = false;
        } else {
          const c1 = homeCount.get(t1) || 0;
          const c2 = homeCount.get(t2) || 0;
          if (c1 !== c2) {
            t1Home = c1 < c2;
          } else {
            t1Home = ((r + i + (flipGlobalHome ? 1 : 0)) % 2) === 0;
          }
        }
      }

      const homeId = t1Home ? t1 : t2;
      const awayId = t1Home ? t2 : t1;
      lastWasHome.set(homeId, true);
      lastWasHome.set(awayId, false);
      homeCount.set(homeId, (homeCount.get(homeId) || 0) + 1);

      rMatches.push({
        homeId,
        awayId,
      });
    }
    rawRounds.push(rMatches);
    const last = rotating.pop()!;
    rotating.unshift(last);
  }

  // Also permute round order if seeded so even relative round timings shift every season
  const roundOrderIndices =
    seed !== undefined
      ? shuffleWithSeed(
          rawRounds.map((_, idx) => idx),
          seed + 4999
        )
      : rawRounds.map((_, idx) => idx);

  const firstHalf: { round: number; homeId: string; awayId: string }[] = [];
  roundOrderIndices.forEach((origIdx, newRoundIdx) => {
    rawRounds[origIdx].forEach((m) => {
      firstHalf.push({
        round: newRoundIdx + 1,
        homeId: m.homeId,
        awayId: m.awayId,
      });
    });
  });

  if (!doubleLeg) return firstHalf;

  const secondHalf = firstHalf.map((m) => ({
    round: m.round + totalSingleRounds,
    homeId: m.awayId,
    awayId: m.homeId,
  }));

  return [...firstHalf, ...secondHalf];
}

// Cross-group single round-robin (every club in group1 plays every club in group2 once)
function buildCrossGroupPairings(
  group1Ids: string[],
  group2Ids: string[],
  seed?: number
): { round: number; homeId: string; awayId: string }[] {
  const g1 = seed !== undefined ? shuffleWithSeed(group1Ids, seed) : group1Ids;
  const g2 = seed !== undefined ? shuffleWithSeed(group2Ids, seed + 131) : group2Ids;
  const n = Math.min(g1.length, g2.length);
  if (n === 0) return [];
  const roundIndices =
    seed !== undefined
      ? shuffleWithSeed(
          Array.from({ length: n }, (_, i) => i),
          seed + 911
        )
      : Array.from({ length: n }, (_, i) => i);
  const flipHome = seed !== undefined && (seed & 1) === 1;
  const out: { round: number; homeId: string; awayId: string }[] = [];
  roundIndices.forEach((r, roundOrderIdx) => {
    for (let i = 0; i < n; i++) {
      const c1 = g1[i];
      const c2 = g2[(i + r) % n];
      const g1Home = ((i + r + (flipHome ? 1 : 0)) % 2) === 0;
      out.push({
        round: roundOrderIdx + 1,
        homeId: g1Home ? c1 : c2,
        awayId: g1Home ? c2 : c1,
      });
    }
  });
  return out;
}

export const EURO_SAUDI_COUNTRY_IDS = new Set([
  'eng', 'esp', 'ita', 'ger', 'fra', 'por', 'eur', 'ksa',
]);

export function isEuroSaudiCountry(countryId?: string | null): boolean {
  return Boolean(countryId && EURO_SAUDI_COUNTRY_IDS.has(countryId));
}

const EURO_SAUDI_COMP_PREFIXES = [
  'eng_', 'esp_', 'ita_', 'ger_', 'fra_', 'por_', 'eur_', 'ksa_',
  'cup_eng', 'cup_esp', 'cup_ita', 'cup_ger', 'cup_fra', 'cup_por', 'cup_eur', 'cup_ksa',
  'champions', 'europa_league', 'conference_league', 'uefa_supercup',
  'community_shield', 'supercopa_esp', 'supercoppa_ita', 'dfl_supercup',
  'trophee_champions', 'supertaca_por', 'johan_cruyff_schaal',
];

export function isEuroSaudiCompetition(compId: string): boolean {
  return EURO_SAUDI_COMP_PREFIXES.some((p) => compId.startsWith(p));
}

export function getSpreadDate(
  startDate: string,
  endDate: string,
  round: number,
  totalRounds: number
): string {
  if (totalRounds <= 1) return startDate;
  const effectiveEnd =
    endDate > startDate ? endDate : addDaysISO(startDate, Math.max(totalRounds * 3, 14));
  const t0 = new Date(`${startDate}T12:00:00Z`).getTime();
  const t1 = new Date(`${effectiveEnd}T12:00:00Z`).getTime();
  const totalDays = Math.max(1, Math.round((t1 - t0) / 86400000));
  const clampedR = Math.max(1, Math.min(totalRounds, round));
  const offset = Math.round(((clampedR - 1) / (totalRounds - 1)) * totalDays);
  return addDaysISO(startDate, offset);
}

function getUefaLeaguePhaseDate(
  compId: 'champions' | 'europa_league' | 'conference_league',
  round: number,
  euroStartYr: number,
  euroEndYr: number,
  isSpringSprint: boolean,
  minD: string
): string {
  if (isSpringSprint) {
    const totalR = compId === 'conference_league' ? 6 : 8;
    const sDate = clampMinDate(`${euroEndYr}-01-20`, minD);
    const eDate = compId === 'conference_league' ? `${euroEndYr}-03-04` : `${euroEndYr}-03-10`;
    const offsetDay = compId === 'champions' ? 0 : compId === 'europa_league' ? 1 : 2;
    return clampMinDate(addDaysISO(getSpreadDate(sDate, eDate, round, totalR), offsetDay), minD);
  }
  const offsetDay = compId === 'champions' ? 0 : compId === 'europa_league' ? 2 : 3;
  if (compId === 'conference_league') {
    return clampMinDate(
      addDaysISO(getSpreadDate(`${euroStartYr}-09-17`, `${euroStartYr}-12-17`, round, 6), 0),
      minD
    );
  }
  if (round <= 6) {
    return clampMinDate(
      addDaysISO(getSpreadDate(`${euroStartYr}-09-15`, `${euroStartYr}-12-09`, round, 6), offsetDay),
      minD
    );
  }
  const janDate = round === 7 ? `${euroEndYr}-01-19` : `${euroEndYr}-01-26`;
  return clampMinDate(addDaysISO(janDate, offsetDay), minD);
}

export function buildSingleLegTieFixtures(
  pairs: [string, string][],
  opts: {
    idPrefix: string;
    competitionId: string;
    competitionName: string;
    round: number;
    roundLabel: string;
    date: string;
  }
): MatchFixture[] {
  return pairs.map(([homeId, awayId], idx) => ({
    id: `${opts.idPrefix}_${idx}`,
    competitionId: opts.competitionId,
    competitionName: opts.competitionName,
    competitionKind: 'cup',
    tieId: `${opts.idPrefix}_tie_${idx}`,
    allowDraw: false,
    round: opts.round,
    roundLabel: opts.roundLabel,
    date: opts.date,
    homeClubId: homeId,
    awayClubId: awayId,
    played: false,
  }));
}

export function buildTwoLeggedTieFixtures(
  pairs: [string, string][],
  opts: {
    idPrefix: string;
    competitionId: string;
    competitionName: string;
    round: number;
    stageLabel: string;
    leg1Date: string;
    leg2Date: string;
  }
): MatchFixture[] {
  const out: MatchFixture[] = [];
  pairs.forEach(([clubA, clubB], idx) => {
    const tieId = `${opts.idPrefix}_tie_${idx}`;
    out.push({
      id: `${opts.idPrefix}_l1_${idx}`,
      competitionId: opts.competitionId,
      competitionName: opts.competitionName,
      competitionKind: 'cup',
      tieId,
      leg: 1,
      allowDraw: true,
      round: opts.round,
      roundLabel: `${opts.stageLabel} · Ida`,
      date: opts.leg1Date,
      homeClubId: clubA,
      awayClubId: clubB,
      played: false,
    });
    out.push({
      id: `${opts.idPrefix}_l2_${idx}`,
      competitionId: opts.competitionId,
      competitionName: opts.competitionName,
      competitionKind: 'cup',
      tieId,
      leg: 2,
      allowDraw: true,
      round: opts.round,
      roundLabel: `${opts.stageLabel} · Volta`,
      date: opts.leg2Date,
      homeClubId: clubB,
      awayClubId: clubA,
      played: false,
    });
  });
  return out;
}

function makeEmptyStandingRow(
  clubId: string,
  divisionId: string,
  groupName?: string
): LeagueStandingRow {
  return {
    clubId,
    divisionId,
    groupName,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    form: [],
  };
}

function getCompSchedulePriority(compId: string): number {
  if (compId === 'mundial' || compId === 'mundial_ko' || compId === 'intercontinental') return 0;
  if (
    compId === 'uefa_supercup' ||
    compId === 'recopa_sulamericana' ||
    compId.startsWith('supercop') ||
    compId === 'trofeo_campeones_arg' ||
    compId === 'community_shield' ||
    compId === 'dfl_supercup' ||
    compId === 'trophee_champions' ||
    compId === 'supertaca_por' ||
    compId === 'johan_cruyff_schaal'
  ) {
    return 1;
  }
  if (
    compId === 'champions' ||
    compId === 'champions_ko' ||
    compId === 'europa_league' ||
    compId === 'europa_league_ko' ||
    compId === 'conference_league' ||
    compId === 'conference_league_ko' ||
    compId === 'libertadores' ||
    compId === 'libertadores_ko' ||
    compId === 'pre_libertadores' ||
    compId === 'sul_americana' ||
    compId === 'sul_americana_ko'
  ) {
    return 2;
  }
  if (
    compId === 'copa_brasil' ||
    compId === 'bra_c_qB' ||
    compId === 'bra_c_qC' ||
    compId === 'bra_c_final' ||
    compId === 'bra_d_ko' ||
    compId.startsWith('cup_') ||
    compId.endsWith('_ko')
  ) {
    return 3;
  }
  if (
    compId === 'copa_nordeste' ||
    compId === 'copa_verde' ||
    compId === 'copa_sul_sudeste' ||
    compId.startsWith('est_')
  ) {
    return 5;
  }
  return 4;
}

export function resolveFixtureScheduleConflicts(
  candidateFixtures: MatchFixture[],
  fixedFixtures: MatchFixture[] = [],
  options?: {
    minDate?: string;
    americasMaxDate?: string;
    euroMaxDate?: string;
  }
): MatchFixture[] {
  if (candidateFixtures.length === 0) return candidateFixtures;

  const busyByClub = new Map<string, Set<string>>();
  const markBusy = (clubId: string, date: string) => {
    let set = busyByClub.get(clubId);
    if (!set) {
      set = new Set<string>();
      busyByClub.set(clubId, set);
    }
    set.add(date);
  };
  const isBusyOn = (clubId: string, date: string): boolean => {
    return busyByClub.get(clubId)?.has(date) ?? false;
  };
  const hasAdjacentMatch = (clubId: string, date: string): boolean => {
    const set = busyByClub.get(clubId);
    if (!set) return false;
    return set.has(addDaysISO(date, -1)) || set.has(addDaysISO(date, 1));
  };

  const tieLeg1Date = new Map<string, string>();
  const lastRoundByCompClub = new Map<string, { round: number; date: string }>();

  for (let i = 0; i < fixedFixtures.length; i++) {
    const fx = fixedFixtures[i];
    markBusy(fx.homeClubId, fx.date);
    markBusy(fx.awayClubId, fx.date);
    if (fx.tieId && fx.leg === 1) {
      tieLeg1Date.set(fx.tieId, fx.date);
    }
    const hk = `${fx.competitionId}::${fx.homeClubId}`;
    const ak = `${fx.competitionId}::${fx.awayClubId}`;
    const prevH = lastRoundByCompClub.get(hk);
    if (!prevH || fx.round > prevH.round || (fx.round === prevH.round && fx.date > prevH.date)) {
      lastRoundByCompClub.set(hk, { round: fx.round, date: fx.date });
    }
    const prevA = lastRoundByCompClub.get(ak);
    if (!prevA || fx.round > prevA.round || (fx.round === prevA.round && fx.date > prevA.date)) {
      lastRoundByCompClub.set(ak, { round: fx.round, date: fx.date });
    }
  }

  const orderedIndices = candidateFixtures.map((_, i) => i);
  orderedIndices.sort((ia, ib) => {
    const a = candidateFixtures[ia];
    const b = candidateFixtures[ib];
    if (a.played !== b.played) return a.played ? -1 : 1;
    const pa = getCompSchedulePriority(a.competitionId);
    const pb = getCompSchedulePriority(b.competitionId);
    if (pa !== pb) return pa - pb;
    if (a.round !== b.round) return a.round - b.round;
    const la = a.leg || 1;
    const lb = b.leg || 1;
    if (la !== lb) return la - lb;
    return a.date.localeCompare(b.date);
  });

  const resolved: MatchFixture[] = [...candidateFixtures];
  const minGlobal = options?.minDate || '1900-01-01';

  const getCompMaxDate = (fx: MatchFixture): string => {
    const fxYr = Number(fx.date.slice(0, 4)) || 2027;
    if (isEuroSaudiCompetition(fx.competitionId)) {
      const cap = options?.euroMaxDate || `${fx.date >= `${fxYr}-07-01` ? fxYr + 1 : fxYr}-06-23`;
      return fx.date > cap ? fx.date : cap;
    }
    if (fx.competitionId.startsWith('est_') && !fx.competitionId.endsWith('_ko')) {
      const estCap = `${fxYr}-03-03`;
      return fx.date > estCap ? fx.date : estCap;
    }
    if (
      fx.competitionId === 'copa_nordeste' ||
      fx.competitionId === 'copa_verde' ||
      fx.competitionId === 'copa_sul_sudeste'
    ) {
      const regCap = `${fxYr}-04-04`;
      return fx.date > regCap ? fx.date : regCap;
    }
    if (fx.competitionId === 'bra_c') {
      const cCap = `${fxYr}-09-05`;
      return fx.date > cCap ? fx.date : cCap;
    }
    if (fx.competitionId === 'bra_d') {
      const dCap = `${fxYr}-07-12`;
      return fx.date > dCap ? fx.date : dCap;
    }
    const amCap = options?.americasMaxDate || `${fxYr}-12-28`;
    return fx.date > amCap ? fx.date : amCap;
  };

  for (const idx of orderedIndices) {
    const fx = candidateFixtures[idx];
    if (fx.played) {
      markBusy(fx.homeClubId, fx.date);
      markBusy(fx.awayClubId, fx.date);
      if (fx.tieId && fx.leg === 1) tieLeg1Date.set(fx.tieId, fx.date);
      continue;
    }

    let minBound = fx.date < minGlobal ? fx.date : minGlobal;
    const hk = `${fx.competitionId}::${fx.homeClubId}`;
    const ak = `${fx.competitionId}::${fx.awayClubId}`;
    const prevH = lastRoundByCompClub.get(hk);
    if (prevH && fx.round > prevH.round) {
      const d = addDaysISO(prevH.date, 2);
      if (d > minBound) minBound = d;
    }
    const prevA = lastRoundByCompClub.get(ak);
    if (prevA && fx.round > prevA.round) {
      const d = addDaysISO(prevA.date, 2);
      if (d > minBound) minBound = d;
    }
    if (fx.tieId && fx.leg === 2) {
      const l1 = tieLeg1Date.get(fx.tieId);
      if (l1) {
        const d = addDaysISO(l1, 3);
        if (d > minBound) minBound = d;
      }
    }

    const maxBound = getCompMaxDate(fx);
    const effectiveMax = maxBound >= minBound ? maxBound : addDaysISO(minBound, 14);
    const baseDate = fx.date < minBound ? minBound : fx.date > effectiveMax ? effectiveMax : fx.date;

    let chosenDate: string | null = null;

    // Pass 1: try nearby offsets with no same-day and no adjacent-day conflict (rest >= 2 days)
    for (let dist = 0; dist <= 24; dist++) {
      const deltas = dist === 0 ? [0] : [dist, -dist];
      for (const delta of deltas) {
        const cand = addDaysISO(baseDate, delta);
        if (cand < minBound || cand > effectiveMax) continue;
        if (
          !isBusyOn(fx.homeClubId, cand) &&
          !isBusyOn(fx.awayClubId, cand) &&
          !hasAdjacentMatch(fx.homeClubId, cand) &&
          !hasAdjacentMatch(fx.awayClubId, cand)
        ) {
          chosenDate = cand;
          break;
        }
      }
      if (chosenDate) break;
    }

    // Pass 2: fallback allowing adjacent day (1-day gap) while strictly avoiding same-day collision
    if (!chosenDate) {
      for (let dist = 0; dist <= 60; dist++) {
        const deltas = dist === 0 ? [0] : [dist, -dist];
        for (const delta of deltas) {
          const cand = addDaysISO(baseDate, delta);
          if (cand < minBound || cand > effectiveMax) continue;
          if (!isBusyOn(fx.homeClubId, cand) && !isBusyOn(fx.awayClubId, cand)) {
            chosenDate = cand;
            break;
          }
        }
        if (chosenDate) break;
      }
    }

    // Pass 3: wide search after baseDate if local window was completely packed
    if (!chosenDate) {
      for (let dist = 1; dist <= 180; dist++) {
        const cand = addDaysISO(minBound, dist);
        if (!isBusyOn(fx.homeClubId, cand) && !isBusyOn(fx.awayClubId, cand)) {
          chosenDate = cand;
          break;
        }
      }
    }

    const finalDate = chosenDate || baseDate;
    markBusy(fx.homeClubId, finalDate);
    markBusy(fx.awayClubId, finalDate);
    if (fx.tieId && fx.leg === 1) {
      tieLeg1Date.set(fx.tieId, finalDate);
    }
    if (!prevH || fx.round > prevH.round || (fx.round === prevH.round && finalDate > prevH.date)) {
      lastRoundByCompClub.set(hk, { round: fx.round, date: finalDate });
    }
    if (!prevA || fx.round > prevA.round || (fx.round === prevA.round && finalDate > prevA.date)) {
      lastRoundByCompClub.set(ak, { round: fx.round, date: finalDate });
    }

    resolved[idx] = finalDate === fx.date ? fx : { ...fx, date: finalDate };
  }

  return resolved;
}

const CITY_STATE_REGEX = /\(([A-Z]{2})\)/;
function getClubState(c: Club): string {
  if (c.stateCode) return c.stateCode;
  const m = c.city.match(CITY_STATE_REGEX);
  if (m) return m[1];
  const mapById: Record<string, string> = {
    fla: 'RJ', bot: 'RJ', flu: 'RJ', vas: 'RJ', vol: 'RJ',
    pal: 'SP', sao: 'SP', cor: 'SP', san: 'SP', rbb: 'SP', mir: 'SP',
    nov: 'SP', bsp: 'SP', pon: 'SP', sbe: 'SP', gua: 'SP', fer: 'SP', itu: 'SP', int_lim: 'SP',
    cam: 'MG', cru: 'MG', ame: 'MG', ath: 'MG',
    gre: 'RS', int: 'RS', juv: 'RS', cax: 'RS', ypi: 'RS',
    cap: 'PR', cfc: 'PR', ope: 'PR', lon: 'PR', mar: 'PR',
    cha: 'SC', cri: 'SC', ava: 'SC', fig: 'SC', bru: 'SC', bar_sc: 'SC',
    bah: 'BA', vit: 'BA',
    for: 'CE', cea: 'CE', flo: 'CE',
    spo: 'PE', nau: 'PE', sta: 'PE',
    crb: 'AL', bpb: 'PB', con: 'SE', ita_se: 'SE', mac_ma: 'MA',
    rem: 'PA', pay: 'PA', ama: 'AM',
    cui: 'MT', goi: 'GO', acg: 'GO', vil: 'GO', ana: 'GO',
  };
  return mapById[c.id] || '';
}

const NORDESTE_STATES = new Set(['BA', 'PE', 'CE', 'RN', 'PB', 'AL', 'SE', 'MA', 'PI']);
const NORTE_STATES = new Set(['PA', 'AM', 'RR', 'RO', 'AC', 'AP', 'TO']);
const CENTRO_OESTE_ES_STATES = new Set(['GO', 'DF', 'MT', 'MS', 'ES']);
const SUL_SUDESTE_STATES = ['PR', 'SC', 'RS', 'SP', 'RJ', 'MG'];

export const CONMEBOL_COUNTRIES = new Set([
  'bra', 'arg', 'col', 'uru', 'ecu', 'chi', 'par', 'per', 'bol', 'ven',
]);

export function clampMinDate(dateStr: string, minDate: string): string {
  return dateStr >= minDate ? dateStr : minDate;
}

export function isClubWorldCupYear(year: number): boolean {
  return year >= 2029 && (year - 2025) % 4 === 0;
}

function getSeasonAnchorDates(startDate: string) {
  const yr = Number(startDate.slice(0, 4)) || 2027;
  const minD = addDaysISO(startDate, 2);
  const isSpringSprintForEuro = startDate < `${yr}-06-01`;
  const euroStartYr = isSpringSprintForEuro ? yr - 1 : yr;
  const euroEndYr = euroStartYr + 1;
  const regionaisStart = clampMinDate(`${yr}-01-10`, startDate);
  const estaduaisStart = clampMinDate(`${yr}-01-16`, addDaysISO(regionaisStart, 4));
  const minPostEstaduais = addDaysISO(estaduaisStart, 4);
  return {
    yr,
    minD,
    isLateAmericasStart: startDate > `${yr}-06-01`,
    isSpringSprintForEuro,
    euroStartYr,
    euroEndYr,
    regionaisStart,
    regionaisEnd: `${yr}-03-22`,
    estaduaisStart,
    estaduaisEnd: estaduaisStart >= `${yr}-02-22` ? addDaysISO(estaduaisStart, 21) : `${yr}-02-22`,
    supercopas: clampMinDate(`${yr}-02-01`, minPostEstaduais),
    preLibertadores: clampMinDate(`${yr}-02-04`, minPostEstaduais),
    recopa: clampMinDate(`${yr}-02-19`, minPostEstaduais),
    copaBrasil: clampMinDate(`${yr}-02-18`, minPostEstaduais),
    copaBrasilLate: clampMinDate(`${yr}-07-22`, minPostEstaduais),
    conmebolCups: clampMinDate(`${yr}-03-18`, minPostEstaduais),
    usaCups: clampMinDate(`${yr}-04-14`, minPostEstaduais),
    worCups: clampMinDate(`${yr}-04-07`, minPostEstaduais),
    euroCups: isSpringSprintForEuro
      ? clampMinDate(`${euroEndYr}-02-03`, minD)
      : clampMinDate(`${euroStartYr}-10-21`, minD),
    brasileiraoStart: clampMinDate(`${yr}-03-28`, minPostEstaduais),
    brasileiraoEnd: `${yr}-12-05`,
    serieCStart: clampMinDate(`${yr}-04-11`, minPostEstaduais),
    serieCEnd: `${yr}-08-30`,
    serieDStart: clampMinDate(`${yr}-04-12`, minPostEstaduais),
    serieDEnd: `${yr}-07-05`,
    conmebolLeaguesStart: clampMinDate(`${yr}-02-01`, minPostEstaduais),
    conmebolLeaguesEnd: `${yr}-11-28`,
    usaLeagueStart: clampMinDate(`${yr}-02-21`, minPostEstaduais),
    usaLeagueEnd: `${yr}-12-05`,
    worLeagueStart: clampMinDate(`${yr}-02-28`, minPostEstaduais),
    worLeagueEnd: `${yr}-11-28`,
    euroLeaguesStart: isSpringSprintForEuro
      ? clampMinDate(`${euroEndYr}-01-16`, minD)
      : clampMinDate(`${euroStartYr}-08-14`, minD),
    euroLeaguesEnd: `${euroEndYr}-05-22`,
    uefaSupercup: clampMinDate(`${euroStartYr}-08-12`, minD),
    libertadoresGruposStart: clampMinDate(`${yr}-04-07`, minPostEstaduais),
    libertadoresGruposEnd: `${yr}-05-26`,
    sulAmericanaGruposStart: clampMinDate(`${yr}-04-08`, minPostEstaduais),
    sulAmericanaGruposEnd: `${yr}-05-27`,
    intercontinental: clampMinDate(`${yr}-12-09`, minPostEstaduais),
    mundial: clampMinDate(`${yr}-06-15`, minPostEstaduais),
  };
}

const SERIE_D_STATE_REGION_ORDER: Record<string, number> = {
  RR: 1, RO: 1, AC: 1, AP: 1, AM: 1, PA: 1, TO: 1,
  MA: 2, PI: 2, CE: 2, RN: 2, PB: 2, PE: 2, AL: 2, SE: 2, BA: 2,
  MT: 3, MS: 3, GO: 3, DF: 3, ES: 3, MG: 3,
  RJ: 4, SP: 5, PR: 6, SC: 7, RS: 7,
};

function assignSerieDGroupsForSeason(
  dClubs: Club[],
  seed: number
): Map<string, string> {
  const out = new Map<string, string>();
  if (dClubs.length === 0) return out;
  const rng = createSeededRng(seed);
  // Sort by regional band with seasonal jitter so clubs remain in coherent regional pods while changing groupmates each season
  const ordered = [...dClubs]
    .map((c) => {
      const st = getClubState(c);
      const baseRegion = SERIE_D_STATE_REGION_ORDER[st] ?? 4;
      const jitter = rng() * 1.4;
      return { club: c, score: baseRegion + jitter };
    })
    .sort((a, b) => a.score - b.score)
    .map((x) => x.club);

  const numGroups = Math.max(1, Math.min(16, Math.round(ordered.length / 6)));
  for (let gIdx = 0; gIdx < numGroups; gIdx++) {
    const start = gIdx * 6;
    const end = gIdx === numGroups - 1 ? ordered.length : Math.min(ordered.length, start + 6);
    const groupName = `Grupo A${gIdx + 1}`;
    for (let i = start; i < end; i++) {
      out.set(ordered[i].id, groupName);
    }
  }
  return out;
}

export interface QualificationSnapshot {
  tables?: Record<string, string[]>;
  cupWinners?: Record<string, { championId: string; runnerUpId?: string }>;
  lastChampions?: SeasonState['lastSeasonChampions'];
  paulistaA1ClubIds?: string[];
  mundialRecentChampionIds?: string[];
  seedYear?: number;
}

function getOrderedDivisionClubs(
  clubs: Club[],
  countryId: string,
  topDivId: string,
  snapshot?: QualificationSnapshot
): Club[] {
  const topClubs = clubs.filter((c) => c.countryId === countryId && c.divisionId === topDivId);
  const rankList = snapshot?.tables?.[topDivId];
  if (!rankList || rankList.length === 0) {
    return topClubs.sort((a, b) => b.reputation - a.reputation);
  }
  const rankMap = new Map<string, number>();
  rankList.forEach((cid, idx) => rankMap.set(cid, idx));
  return [...topClubs].sort((a, b) => {
    const ra = rankMap.get(a.id);
    const rb = rankMap.get(b.id);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return b.reputation - a.reputation;
  });
}

export function resolveSupercopaPair(
  leagueChampId: string | undefined,
  leagueRunnerUpId: string | undefined,
  cupChampId: string | undefined,
  cupRunnerUpId: string | undefined,
  fallbackOrderedIds: string[] = []
): [string, string] | null {
  const first = leagueChampId || cupChampId || fallbackOrderedIds[0];
  if (!first) return null;
  const candidates = [
    cupChampId,
    leagueRunnerUpId,
    cupRunnerUpId,
    ...fallbackOrderedIds,
  ].filter((id): id is string => Boolean(id));
  const second = candidates.find((id) => id !== first);
  if (!second || second === first) return null;
  return [first, second];
}

export function resolve4TeamSupercopa(
  leagueTop4Ids: string[],
  cupChampId: string | undefined,
  cupRunnerUpId: string | undefined
): [string, string, string, string] | null {
  const picked: string[] = [];
  const addUnique = (id?: string) => {
    if (id && !picked.includes(id) && picked.length < 4) picked.push(id);
  };
  addUnique(leagueTop4Ids[0]);
  addUnique(cupChampId);
  addUnique(leagueTop4Ids[1]);
  addUnique(cupRunnerUpId);
  for (const id of leagueTop4Ids) {
    if (picked.length >= 4) break;
    addUnique(id);
  }
  if (picked.length < 4) return null;
  return [picked[0], picked[1], picked[2], picked[3]];
}

export function runPotDrawWithCountryProtection(
  clubsOrderedByStrength: Club[],
  groupsCount = 8,
  seed = 2027,
  options?: { maxPerCountry?: number }
): Club[][] {
  const targetGroups = Math.max(2, groupsCount);
  const perGroup = Math.floor(clubsOrderedByStrength.length / targetGroups);
  if (perGroup <= 0) return [];
  const pool = clubsOrderedByStrength.slice(0, targetGroups * perGroup);
  const maxSameCountry = options?.maxPerCountry ?? 1;

  // Seeded PRNG
  let s = (seed >>> 0) || 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const shuffle = <T,>(arr: T[]): T[] => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  let bestGroups: Club[][] = [];
  let bestConflicts = Infinity;

  for (let attempt = 0; attempt < 24; attempt++) {
    const groups: Club[][] = Array.from({ length: targetGroups }, () => []);
    for (let potIdx = 0; potIdx < perGroup; potIdx++) {
      const potClubs = shuffle(pool.slice(potIdx * targetGroups, (potIdx + 1) * targetGroups));
      potClubs.forEach((club) => {
        let chosenGroup = -1;
        let bestScore = Infinity;
        for (let g = 0; g < targetGroups; g++) {
          if (groups[g].length > potIdx) continue;
          const sameCountryCount = groups[g].filter((x) => x.countryId === club.countryId).length;
          const penalty = sameCountryCount >= maxSameCountry ? (sameCountryCount - maxSameCountry + 1) * 100 : 0;
          const tieNoise = nextRand() * 0.5;
          if (penalty + tieNoise < bestScore) {
            bestScore = penalty + tieNoise;
            chosenGroup = g;
          }
        }
        if (chosenGroup === -1) {
          chosenGroup = groups.findIndex((g) => g.length <= potIdx);
        }
        if (chosenGroup >= 0) groups[chosenGroup].push(club);
      });
    }

    let conflicts = 0;
    groups.forEach((g) => {
      const byC = new Map<string, number>();
      g.forEach((c) => byC.set(c.countryId, (byC.get(c.countryId) || 0) + 1));
      byC.forEach((cnt) => {
        if (cnt > maxSameCountry) conflicts += cnt - maxSameCountry;
      });
    });

    if (conflicts < bestConflicts) {
      bestConflicts = conflicts;
      bestGroups = groups;
      if (conflicts === 0) break;
    }
  }

  return bestGroups;
}

export function buildSeededKnockoutDraw(
  potSeeded: string[],
  potUnseeded: string[],
  clubsById: Map<string, Club>,
  allowSameCountry = true,
  seed = 2027
): [string, string][] {
  const n = Math.min(potSeeded.length, potUnseeded.length);
  if (n === 0) return [];
  const seeded = potSeeded.slice(0, n);
  const unseeded = [...potUnseeded.slice(0, n)];

  let s = (seed >>> 0) || 1;
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = unseeded.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [unseeded[i], unseeded[j]] = [unseeded[j], unseeded[i]];
  }

  if (!allowSameCountry) {
    for (let i = 0; i < n; i++) {
      const cA = clubsById.get(unseeded[i])?.countryId;
      const cB = clubsById.get(seeded[i])?.countryId;
      if (cA && cA === cB) {
        const swapIdx = unseeded.findIndex((cand, j) => {
          if (j === i) return false;
          const candCountry = clubsById.get(cand)?.countryId;
          const oppAtJ = clubsById.get(seeded[j])?.countryId;
          return candCountry !== cB && cA !== oppAtJ;
        });
        if (swapIdx >= 0) {
          [unseeded[i], unseeded[swapIdx]] = [unseeded[swapIdx], unseeded[i]];
        }
      }
    }
  }

  return seeded.map((homeSecondLeg, i) => [unseeded[i], homeSecondLeg]);
}

function selectLibertadoresDirect28(
  clubs: Club[],
  focusClubs: Club[],
  snapshot?: QualificationSnapshot
): Club[] {
  const quotas: [string, number][] = [
    ['bra', 6],
    ['arg', 5],
    ['col', 2],
    ['uru', 2],
    ['ecu', 2],
    ['chi', 2],
    ['par', 2],
    ['per', 2],
    ['bol', 2],
    ['ven', 3],
  ];

  const byCountry = new Map<string, Club[]>();
  const pickedIds = new Set<string>();
  const clubsById = new Map(clubs.map((c) => [c.id, c]));

  const tryPrependTitleholder = (cid: string | undefined) => {
    if (!cid || pickedIds.has(cid)) return;
    const club = clubsById.get(cid);
    if (!club || !CONMEBOL_COUNTRIES.has(club.countryId)) return;
    const arr = byCountry.get(club.countryId) || [];
    arr.unshift(club);
    pickedIds.add(club.id);
    byCountry.set(club.countryId, arr);
  };

  quotas.forEach(([cid]) => byCountry.set(cid, []));

  // Titleholders (Libertadores, Sul-Americana, Copa do Brasil) get automatic direct spots
  tryPrependTitleholder(snapshot?.lastChampions?.libertadores || snapshot?.cupWinners?.libertadores?.championId);
  tryPrependTitleholder(snapshot?.lastChampions?.sul_americana || snapshot?.cupWinners?.sul_americana?.championId);
  tryPrependTitleholder(snapshot?.lastChampions?.copa_brasil || snapshot?.cupWinners?.copa_brasil?.championId);

  quotas.forEach(([cid, count]) => {
    const topDiv = cid === 'bra' ? 'bra_a' : `${cid}_1`;
    const list = byCountry.get(cid) || [];
    const ordered = getOrderedDivisionClubs(clubs, cid, topDiv, snapshot);
    for (const c of ordered) {
      if (list.length >= count) break;
      if (!pickedIds.has(c.id)) {
        list.push(c);
        pickedIds.add(c.id);
      }
    }
    byCountry.set(cid, list);
  });

  // Only inject focus club automatically on Year 1 (no prior season standings yet)
  if (!snapshot?.tables || Object.keys(snapshot.tables).length === 0) {
    focusClubs.forEach((fc) => {
      if (
        CONMEBOL_COUNTRIES.has(fc.countryId) &&
        (fc.divisionId === 'bra_a' || fc.divisionId.endsWith('_1'))
      ) {
        const list = byCountry.get(fc.countryId);
        if (list && list.length > 0 && !pickedIds.has(fc.id)) {
          pickedIds.delete(list[list.length - 1].id);
          list[list.length - 1] = fc;
          pickedIds.add(fc.id);
        }
      }
    });
  }

  const out: Club[] = [];
  byCountry.forEach((arr) => out.push(...arr));
  return out.slice(0, 28);
}

function selectPreLibertadores19(
  clubs: Club[],
  directLibIds: Set<string>,
  focusClubs: Club[],
  snapshot?: QualificationSnapshot
): { phase1Six: Club[]; phase2Seeds: Club[]; all19: Club[] } {
  // Official 3-phase CONMEBOL Pre-Libertadores format:
  // Fase 1 (6 clubs -> 3 ties -> 3 winners)
  // Fase 2 (3 winners + 13 seeds = 16 clubs -> 8 ties -> 8 winners)
  // Fase 3 (8 clubs -> 4 ties -> 4 Libertadores Groups + 4 Sul-Americana Groups)
  const f1Quotas: [string, number][] = [
    ['bol', 1], ['ecu', 1], ['par', 1], ['per', 1], ['uru', 1], ['ven', 1],
  ];
  const f2Quotas: [string, number][] = [
    ['bra', 2], ['arg', 1], ['col', 2], ['chi', 2],
    ['ecu', 1], ['par', 1], ['per', 1], ['uru', 1], ['bol', 1], ['ven', 1],
  ];

  const pickedIds = new Set<string>(directLibIds);
  const byCountryAll = new Map<string, Club[]>();
  CONMEBOL_COUNTRIES.forEach((cid) => {
    const topDiv = cid === 'bra' ? 'bra_a' : `${cid}_1`;
    byCountryAll.set(cid, getOrderedDivisionClubs(clubs, cid, topDiv, snapshot));
  });

  const popNextForCountry = (cid: string): Club | null => {
    const list = byCountryAll.get(cid) || [];
    for (const c of list) {
      if (!pickedIds.has(c.id)) {
        pickedIds.add(c.id);
        return c;
      }
    }
    return null;
  };

  const phase2Seeds: Club[] = [];
  // Copa do Brasil runner-up earns Pre-Libertadores F2 spot if not already qualified
  const cdbViceId = snapshot?.cupWinners?.copa_brasil?.runnerUpId;
  if (cdbViceId && !pickedIds.has(cdbViceId)) {
    const viceClub = clubs.find((c) => c.id === cdbViceId);
    if (viceClub && viceClub.countryId === 'bra') {
      phase2Seeds.push(viceClub);
      pickedIds.add(viceClub.id);
    }
  }

  f2Quotas.forEach(([cid, count]) => {
    const alreadyBra = cid === 'bra' ? phase2Seeds.filter((c) => c.countryId === 'bra').length : 0;
    for (let i = alreadyBra; i < count; i++) {
      const c = popNextForCountry(cid);
      if (c && phase2Seeds.length < 13) phase2Seeds.push(c);
    }
  });

  const phase1Six: Club[] = [];
  f1Quotas.forEach(([cid, count]) => {
    for (let i = 0; i < count; i++) {
      const c = popNextForCountry(cid);
      if (c && phase1Six.length < 6) phase1Six.push(c);
    }
  });

  const fillFromRemaining = (target: Club[], targetSize: number) => {
    if (target.length >= targetSize) return;
    const rem = clubs
      .filter(
        (c) =>
          CONMEBOL_COUNTRIES.has(c.countryId) &&
          !pickedIds.has(c.id) &&
          (c.divisionId === 'bra_a' || c.divisionId.endsWith('_1'))
      )
      .sort((a, b) => b.reputation - a.reputation);
    for (const c of rem) {
      if (target.length >= targetSize) break;
      target.push(c);
      pickedIds.add(c.id);
    }
  };
  fillFromRemaining(phase2Seeds, 13);
  fillFromRemaining(phase1Six, 6);

  if (!snapshot?.tables || Object.keys(snapshot.tables).length === 0) {
    focusClubs.forEach((fc) => {
      const isTopDiv = fc.divisionId === 'bra_a' || fc.divisionId.endsWith('_1');
      if (
        CONMEBOL_COUNTRIES.has(fc.countryId) &&
        isTopDiv &&
        !pickedIds.has(fc.id) &&
        phase2Seeds.length > 0
      ) {
        const idx = phase2Seeds.findIndex((x) => x.countryId === fc.countryId);
        const targetIdx = idx >= 0 ? idx : phase2Seeds.length - 1;
        pickedIds.delete(phase2Seeds[targetIdx].id);
        phase2Seeds[targetIdx] = fc;
        pickedIds.add(fc.id);
      }
    });
  }

  return {
    phase1Six: phase1Six.slice(0, 6),
    phase2Seeds: phase2Seeds.slice(0, 13),
    all19: [...phase2Seeds.slice(0, 13), ...phase1Six.slice(0, 6)],
  };
}

export const NATIONAL_CUPS_CONFIG: {
  id: string;
  countryId: string;
  name: string;
  size: 8 | 16;
}[] = [
  { id: 'cup_eng', countryId: 'eng', name: 'FA Cup (Inglaterra)', size: 16 },
  { id: 'cup_esp', countryId: 'esp', name: 'Copa del Rey (Espanha)', size: 16 },
  { id: 'cup_ita', countryId: 'ita', name: 'Coppa Italia (Itália)', size: 16 },
  { id: 'cup_ger', countryId: 'ger', name: 'DFB-Pokal (Alemanha)', size: 16 },
  { id: 'cup_fra', countryId: 'fra', name: 'Coupe de France (França)', size: 16 },
  { id: 'cup_por', countryId: 'por', name: 'Taça de Portugal (Portugal)', size: 16 },
  { id: 'cup_eur', countryId: 'eur', name: 'Copa Europa (Outros Europa)', size: 16 },
  { id: 'cup_arg', countryId: 'arg', name: 'Copa Argentina', size: 16 },
  { id: 'cup_col', countryId: 'col', name: 'Copa Colômbia', size: 8 },
  { id: 'cup_uru', countryId: 'uru', name: 'Copa AUF Uruguai', size: 8 },
  { id: 'cup_chi', countryId: 'chi', name: 'Copa Chile', size: 8 },
  { id: 'cup_ecu', countryId: 'ecu', name: 'Copa Equador', size: 8 },
  { id: 'cup_par', countryId: 'par', name: 'Copa Paraguai', size: 8 },
  { id: 'cup_per', countryId: 'per', name: 'Copa Peru', size: 8 },
  { id: 'cup_bol', countryId: 'bol', name: 'Copa Bolívia', size: 8 },
  { id: 'cup_ven', countryId: 'ven', name: 'Copa Venezuela', size: 8 },
  { id: 'cup_usa', countryId: 'usa', name: 'US Open Cup (EUA)', size: 16 },
  { id: 'cup_ksa', countryId: 'ksa', name: 'King Cup (Arábia Saudita)', size: 16 },
  { id: 'cup_wor', countryId: 'wor', name: 'Copa Intercontinental de Clubes (Outros)', size: 16 },
];

export const ACTIVE_ESTADUAIS_CONFIG: {
  id: string;
  stateCode: string;
  name: string;
  maxTeams: number;
}[] = [
  { id: 'est_rj', stateCode: 'RJ', name: 'Campeonato Carioca', maxTeams: 10 },
  { id: 'est_mg', stateCode: 'MG', name: 'Campeonato Mineiro', maxTeams: 10 },
  { id: 'est_rs', stateCode: 'RS', name: 'Campeonato Gaúcho', maxTeams: 10 },
  { id: 'est_ba', stateCode: 'BA', name: 'Campeonato Baiano', maxTeams: 8 },
  { id: 'est_ce', stateCode: 'CE', name: 'Campeonato Cearense', maxTeams: 8 },
  { id: 'est_pr', stateCode: 'PR', name: 'Campeonato Paranaense', maxTeams: 10 },
  { id: 'est_pe', stateCode: 'PE', name: 'Campeonato Pernambucano', maxTeams: 8 },
  { id: 'est_sc', stateCode: 'SC', name: 'Campeonato Catarinense', maxTeams: 8 },
  { id: 'est_go', stateCode: 'GO', name: 'Campeonato Goiano', maxTeams: 8 },
];

const PAULISTA_A1_IDS_BASE = [
  'pal', 'sao', 'cor', 'san', 'rbb', 'mir', 'nov', 'bsp',
  'pon', 'sbe', 'gua', 'sp_capivariano', 'sp_primavera', 'd_portuguesa_sp', 'd_noroeste', 'd_velo_clube',
];

export function buildLibertadoresGroupStage(
  lib32Ids: string[],
  clubsById: Map<string, Club>,
  startGroupDate: string,
  endGroupDate?: string,
  seed?: number
): { fixtures: MatchFixture[]; standings: LeagueStandingRow[] } {
  const yr = Number(startGroupDate.slice(0, 4)) || 2027;
  const drawSeed = seed ?? yr * 37;
  const resolvedEnd = endGroupDate || addDaysISO(startGroupDate, 49);
  const sortedClubs = lib32Ids
    .map((id) => clubsById.get(id))
    .filter((c): c is Club => Boolean(c))
    .sort((a, b) => b.reputation - a.reputation)
    .slice(0, 32);

  if (sortedClubs.length < 16) return { fixtures: [], standings: [] };

  const libGroups = [
    'Grupo A', 'Grupo B', 'Grupo C', 'Grupo D',
    'Grupo E', 'Grupo F', 'Grupo G', 'Grupo H',
  ];
  const libRows: LeagueStandingRow[] = [];
  const fixtures: MatchFixture[] = [];

  if (sortedClubs.length === 32) {
    const drawnGroups = runPotDrawWithCountryProtection(sortedClubs, 8, drawSeed + 11, {
      maxPerCountry: 1,
    });
    drawnGroups.forEach((grpClubs, gIdx) => {
      const groupName = libGroups[gIdx];
      grpClubs.forEach((c) => libRows.push(makeEmptyStandingRow(c.id, 'libertadores', groupName)));

      const pairings = buildRoundRobinPairings(
        grpClubs.map((c) => c.id),
        true,
        drawSeed + gIdx * 13 + 7
      );
      pairings.forEach((p, idx) => {
        const dt = getSpreadDate(startGroupDate, resolvedEnd, p.round, 6);
        fixtures.push({
          id: `fix_lib_${groupName}_r${p.round}_${idx}`,
          competitionId: 'libertadores',
          competitionName: `Libertadores ${yr} · ${groupName}`,
          competitionKind: 'league',
          groupName,
          round: p.round,
          roundLabel: `Grupos (${groupName}) · R${p.round}`,
          date: dt,
          homeClubId: p.homeId,
          awayClubId: p.awayId,
          played: false,
        });
      });
    });
  }
  return { fixtures, standings: libRows };
}

export function buildSulAmericanaGroupStage(
  sul32Ids: string[],
  clubsById: Map<string, Club>,
  startGroupDate: string,
  endGroupDate?: string,
  seed?: number
): { fixtures: MatchFixture[]; standings: LeagueStandingRow[] } {
  const yr = Number(startGroupDate.slice(0, 4)) || 2027;
  const drawSeed = seed ?? yr * 41;
  const resolvedEnd = endGroupDate || addDaysISO(startGroupDate, 49);
  const sortedClubs = sul32Ids
    .map((id) => clubsById.get(id))
    .filter((c): c is Club => Boolean(c))
    .sort((a, b) => b.reputation - a.reputation)
    .slice(0, 32);

  if (sortedClubs.length < 32) return { fixtures: [], standings: [] };

  const eightGroupNames = [
    'Grupo A', 'Grupo B', 'Grupo C', 'Grupo D',
    'Grupo E', 'Grupo F', 'Grupo G', 'Grupo H',
  ];
  const sulRows: LeagueStandingRow[] = [];
  const fixtures: MatchFixture[] = [];

  const drawnGroups = runPotDrawWithCountryProtection(sortedClubs, 8, drawSeed + 29, {
    maxPerCountry: 1,
  });

  drawnGroups.forEach((grpClubs, gIdx) => {
    const groupName = eightGroupNames[gIdx];
    grpClubs.forEach((c) => sulRows.push(makeEmptyStandingRow(c.id, 'sul_americana', groupName)));
    buildRoundRobinPairings(grpClubs.map((c) => c.id), true, drawSeed + gIdx * 17 + 11).forEach((p, idx) => {
      fixtures.push({
        id: `fix_sul_${groupName}_r${p.round}_${idx}`,
        competitionId: 'sul_americana',
        competitionName: `Copa Sul-Americana ${yr} · ${groupName}`,
        competitionKind: 'league',
        groupName,
        round: p.round,
        roundLabel: `Grupos (${groupName}) · R${p.round}`,
        date: getSpreadDate(startGroupDate, resolvedEnd, p.round, 6),
        homeClubId: p.homeId,
        awayClubId: p.awayId,
        played: false,
      });
    });
  });

  return { fixtures, standings: sulRows };
}

function selectSulAmericana28(
  clubs: Club[],
  excludeClubIds: Set<string>,
  focusClubs: Club[],
  snapshot?: QualificationSnapshot
): Club[] {
  const quotas: [string, number][] = [
    ['bra', 6],
    ['arg', 6],
    ['col', 3],
    ['chi', 3],
    ['ecu', 3],
    ['uru', 3],
    ['par', 1],
    ['per', 1],
    ['bol', 1],
    ['ven', 1],
  ];

  const byCountry = new Map<string, Club[]>();
  const pickedIds = new Set<string>();
  quotas.forEach(([cid, count]) => {
    const topDiv = cid === 'bra' ? 'bra_a' : `${cid}_1`;
    const candidates = getOrderedDivisionClubs(clubs, cid, topDiv, snapshot)
      .filter((c) => !excludeClubIds.has(c.id))
      .slice(0, count);
    candidates.forEach((c) => pickedIds.add(c.id));
    byCountry.set(cid, candidates);
  });

  if (!snapshot?.tables || Object.keys(snapshot.tables).length === 0) {
    focusClubs.forEach((fc) => {
      const isTopDiv = fc.divisionId === 'bra_a' || fc.divisionId.endsWith('_1');
      if (
        CONMEBOL_COUNTRIES.has(fc.countryId) &&
        isTopDiv &&
        !excludeClubIds.has(fc.id) &&
        !pickedIds.has(fc.id)
      ) {
        const list = byCountry.get(fc.countryId);
        if (list && list.length > 0) {
          pickedIds.delete(list[list.length - 1].id);
          list[list.length - 1] = fc;
          pickedIds.add(fc.id);
        }
      }
    });
  }

  const pool: Club[] = [];
  byCountry.forEach((arr) => pool.push(...arr));

  if (pool.length < 28) {
    const fallback = clubs
      .filter(
        (c) =>
          CONMEBOL_COUNTRIES.has(c.countryId) &&
          !excludeClubIds.has(c.id) &&
          !pickedIds.has(c.id) &&
          (c.divisionId === 'bra_a' || c.divisionId.endsWith('_1'))
      )
      .sort((a, b) => b.reputation - a.reputation);
    for (const fc of fallback) {
      if (pool.length >= 28) break;
      pool.push(fc);
      pickedIds.add(fc.id);
    }
  }

  return pool.sort((a, b) => b.reputation - a.reputation).slice(0, 28);
}

export function buildSwissLeaguePhasePairings(
  clubs36: Club[],
  rounds: number,
  seed = 2027
): { round: number; homeId: string; awayId: string }[] {
  const sorted = [...clubs36].sort((a, b) => b.reputation - a.reputation);
  const n = sorted.length;
  if (n < 4) return [];

  const potOf = new Map<string, number>();
  const potSize = Math.ceil(n / 4);
  sorted.forEach((c, i) => potOf.set(c.id, Math.min(3, Math.floor(i / potSize))));

  const countryOf = new Map<string, string>();
  sorted.forEach((c) => countryOf.set(c.id, c.countryId));

  // Try randomized/greedy edge-coloring across `rounds` 1-factors matching cross-pot & different-country rules
  for (let attempt = 0; attempt < 36; attempt++) {
    let s = (seed + attempt * 997) >>> 0 || 1;
    const rng = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    const playedAgainst = new Map<string, Set<string>>();
    const potsFaced = new Map<string, number[]>();
    const homeCount = new Map<string, number>();
    sorted.forEach((c) => {
      playedAgainst.set(c.id, new Set<string>());
      potsFaced.set(c.id, [0, 0, 0, 0]);
      homeCount.set(c.id, 0);
    });

    const out: { round: number; homeId: string; awayId: string }[] = [];
    let failedRound = false;
    const targetPerPot = rounds >= 8 ? 2 : 2;

    for (let r = 1; r <= rounds; r++) {
      const targetPotIdx = Math.min(3, Math.floor((r - 1) / 2));
      const matched = new Set<string>();
      // Order vertices prioritizing least flexible / home need
      const order = [...sorted].sort((a, b) => rng() - 0.5);
      const roundPairs: { homeId: string; awayId: string }[] = [];

      for (const u of order) {
        if (matched.has(u.id)) continue;
        let bestV: Club | null = null;
        let bestScore = -1e9;
        const uPlayed = playedAgainst.get(u.id)!;
        const uPots = potsFaced.get(u.id)!;
        const uCountry = countryOf.get(u.id);
        const uPot = potOf.get(u.id)!;

        for (const v of order) {
          if (v.id === u.id || matched.has(v.id)) continue;
          if (uPlayed.has(v.id)) continue;
          const vPot = potOf.get(v.id)!;
          const vPots = potsFaced.get(v.id)!;

          let score = 0;
          if (countryOf.get(v.id) !== uCountry) score += 200;
          else score -= 350;

          if (uPots[vPot] < targetPerPot) score += 90;
          else score -= 120;
          if (vPots[uPot] < targetPerPot) score += 90;
          else score -= 120;
          if (vPot === targetPotIdx || uPot === targetPotIdx) score += 25;

          const hU = homeCount.get(u.id) || 0;
          const hV = homeCount.get(v.id) || 0;
          score += Math.abs(hU - hV) * 8;
          score += rng() * 4;

          if (score > bestScore) {
            bestScore = score;
            bestV = v;
          }
        }

        if (!bestV) {
          failedRound = true;
          break;
        }
        matched.add(u.id);
        matched.add(bestV.id);
        uPlayed.add(bestV.id);
        playedAgainst.get(bestV.id)!.add(u.id);
        uPots[potOf.get(bestV.id)!] += 1;
        potsFaced.get(bestV.id)![uPot] += 1;

        const hU = homeCount.get(u.id) || 0;
        const hV = homeCount.get(bestV.id) || 0;
        const uHome = hU < hV ? true : hV < hU ? false : rng() < 0.5;
        const homeId = uHome ? u.id : bestV.id;
        const awayId = uHome ? bestV.id : u.id;
        homeCount.set(homeId, (homeCount.get(homeId) || 0) + 1);
        roundPairs.push({ homeId, awayId });
      }

      if (failedRound) break;
      roundPairs.forEach((p) => out.push({ round: r, homeId: p.homeId, awayId: p.awayId }));
    }

    if (!failedRound && out.length === Math.floor(n / 2) * rounds) {
      return out;
    }
  }

  // Fallback safe interleaving if any exotic odd count occurred
  const interleaved: string[] = [];
  for (let i = 0; i < potSize; i++) {
    for (let pot = 0; pot < 4; pot++) {
      const club = sorted[pot * potSize + i];
      if (club) interleaved.push(club.id);
    }
  }
  return buildRoundRobinPairings(interleaved, false).filter((p) => p.round <= rounds);
}

function buildTrackData(
  track: 'americas_world' | 'euro_saudi',
  clubs: Club[],
  focusClubId: string | string[] | null,
  startDate: string,
  snapshot?: QualificationSnapshot
): {
  fixtures: MatchFixture[];
  standings: Record<string, LeagueStandingRow[]>;
  cupFixtures: MatchFixture[];
  cupStandings: Record<string, LeagueStandingRow[]>;
  copaBrasilEntrants?: { f1: string[]; f2: string[]; f3: string[]; f5: string[] };
  preLibertadoresF2Seeds?: string[];
  nationalCupsStage: Record<string, number>;
  supercopasStage: Record<string, number>;
  copaBrasilStageVal: number;
  libertadoresStageVal: number;
  sulAmericanaStageVal: number;
  braDGroupsMap?: Map<string, string>;
  paulistaA1ClubIds?: string[];
} {
  const anchors = getSeasonAnchorDates(startDate);
  const yr = anchors.yr;
  const trackSeedYr = snapshot?.seedYear || (track === 'euro_saudi' ? anchors.euroEndYr : yr);
  const fixtures: MatchFixture[] = [];
  const standings: Record<string, LeagueStandingRow[]> = {};
  const cupFixtures: MatchFixture[] = [];
  const cupStandings: Record<string, LeagueStandingRow[]> = {};
  let braDGroupsMap: Map<string, string> | undefined;
  let paulistaA1ClubIds: string[] | undefined;

  const focusIds = Array.isArray(focusClubId)
    ? focusClubId
    : focusClubId
      ? [focusClubId]
      : [];
  const focusClubs = focusIds
    .map((id) => clubs.find((c) => c.id === id))
    .filter((c): c is Club => Boolean(c));
  const focusClub = focusClubs[0] || null;
  const clubsById = new Map(clubs.map((c) => [c.id, c]));

  const focusDivisions = focusIds
    .map((id) => clubs.find((c) => c.id === id)?.divisionId)
    .filter((d): d is string => Boolean(d));
  const scheduledDivIds = new Set<string>([...DIVISIONS.map((d) => d.id), ...focusDivisions]);

  // A. LEAGUE DIVISIONS FOR THIS TRACK
  for (const div of DIVISIONS) {
    const divIsEuroSaudi = isEuroSaudiCountry(div.countryId);
    if (track === 'euro_saudi' && !divIsEuroSaudi) continue;
    if (track === 'americas_world' && divIsEuroSaudi) continue;

    const divClubs = clubs.filter((c) => c.divisionId === div.id);
    if (divClubs.length === 0) continue;

    if (div.id !== 'bra_d') {
      standings[div.id] = divClubs.map((c) => makeEmptyStandingRow(c.id, div.id, c.groupName));
    }
    if (!scheduledDivIds.has(div.id) || divClubs.length < 2) {
      if (div.id === 'bra_d') {
        standings[div.id] = divClubs.map((c) => makeEmptyStandingRow(c.id, div.id, c.groupName));
      }
      continue;
    }

    let leagueStartDate = anchors.conmebolLeaguesStart;
    let leagueEndDate = anchors.conmebolLeaguesEnd;

    if (div.id === 'bra_a' || div.id === 'bra_b') {
      leagueStartDate = anchors.brasileiraoStart;
      leagueEndDate = anchors.brasileiraoEnd;
    } else if (div.id === 'bra_c') {
      leagueStartDate = anchors.serieCStart;
      leagueEndDate = anchors.serieCEnd;
    } else if (div.id === 'bra_d') {
      leagueStartDate = anchors.serieDStart;
      leagueEndDate = anchors.serieDEnd;
    } else if (div.countryId === 'usa') {
      leagueStartDate = anchors.usaLeagueStart;
      leagueEndDate = anchors.usaLeagueEnd;
    } else if (div.countryId === 'wor') {
      leagueStartDate = anchors.worLeagueStart;
      leagueEndDate = anchors.worLeagueEnd;
    } else if (divIsEuroSaudi) {
      leagueStartDate = anchors.euroLeaguesStart;
      leagueEndDate = anchors.euroLeaguesEnd;
    }

    const divSeed = trackSeedYr * 137 + hashStringSeed(div.id);

    if (div.id === 'bra_d') {
      const assignedGroups = snapshot
        ? assignSerieDGroupsForSeason(divClubs, trackSeedYr * 131 + 17)
        : new Map(divClubs.map((c) => [c.id, c.groupName || 'Grupo A1']));
      braDGroupsMap = assignedGroups;
      standings[div.id] = divClubs.map((c) =>
        makeEmptyStandingRow(c.id, div.id, assignedGroups.get(c.id) || c.groupName || 'Grupo A1')
      );

      const groups = new Map<string, Club[]>();
      divClubs.forEach((c) => {
        const g = assignedGroups.get(c.id) || c.groupName || 'Grupo A1';
        const arr = groups.get(g) || [];
        arr.push(c);
        groups.set(g, arr);
      });

      groups.forEach((groupClubs, groupName) => {
        const pairings = buildRoundRobinPairings(
          groupClubs.map((c) => c.id),
          true,
          divSeed + hashStringSeed(groupName)
        );
        const totalRounds = Math.max(1, ...pairings.map((p) => p.round));
        pairings.forEach((p, idx) => {
          fixtures.push({
            id: `fix_${div.id}_${groupName}_r${p.round}_${idx}`,
            competitionId: div.id,
            competitionName: `${div.name} · ${groupName}`,
            competitionKind: 'league',
            groupName,
            round: p.round,
            roundLabel: `Rodada ${p.round} (${groupName})`,
            date: getSpreadDate(leagueStartDate, leagueEndDate, p.round, totalRounds),
            homeClubId: p.homeId,
            awayClubId: p.awayId,
            played: false,
          });
        });
      });
    } else if (div.id === 'bra_c') {
      const pairings = buildRoundRobinPairings(
        divClubs.map((c) => c.id),
        false,
        divSeed
      );
      const totalRounds = Math.max(1, ...pairings.map((p) => p.round));
      pairings.forEach((p, idx) => {
        fixtures.push({
          id: `fix_${div.id}_r${p.round}_${idx}`,
          competitionId: div.id,
          competitionName: div.name,
          competitionKind: 'league',
          round: p.round,
          roundLabel: `1ª Fase · Rodada ${p.round}`,
          date: getSpreadDate(leagueStartDate, leagueEndDate, p.round, totalRounds),
          homeClubId: p.homeId,
          awayClubId: p.awayId,
          played: false,
        });
      });
    } else {
      const isDouble = divClubs.length <= 22;
      const pairings = buildRoundRobinPairings(
        divClubs.map((c) => c.id),
        isDouble,
        divSeed
      );
      const totalRounds = Math.max(1, ...pairings.map((p) => p.round));
      pairings.forEach((p, idx) => {
        fixtures.push({
          id: `fix_${div.id}_r${p.round}_${idx}`,
          competitionId: div.id,
          competitionName: div.name,
          competitionKind: 'league',
          round: p.round,
          roundLabel: `Rodada ${p.round}`,
          date: getSpreadDate(leagueStartDate, leagueEndDate, p.round, totalRounds),
          homeClubId: p.homeId,
          awayClubId: p.awayId,
          played: false,
        });
      });
    }
  }

  let copaBrasilEntrants: { f1: string[]; f2: string[]; f3: string[]; f5: string[] } | undefined;
  let preLibertadoresF2Seeds: string[] | undefined;
  const nationalCupsStage: Record<string, number> = {};
  const supercopasStage: Record<string, number> = {};
  let copaBrasilStageVal = 0;
  let libertadoresStageVal = 0;
  let sulAmericanaStageVal = 0;

  if (track === 'americas_world') {
    const eligibleBra = clubs.filter(
      (c) => c.countryId === 'bra' && c.divisionId !== 'reserve_pool'
    );
    const libDirect28 = selectLibertadoresDirect28(clubs, focusClubs, snapshot);
    const libDirectIds = new Set(libDirect28.map((c) => c.id));
    const preLib19 = selectPreLibertadores19(clubs, libDirectIds, focusClubs, snapshot);
    preLibertadoresF2Seeds = preLib19.phase2Seeds.map((c) => c.id);
    const preLibIds = new Set(preLib19.all19.map((c) => c.id));
    const allLibSeeded = new Set<string>([...libDirectIds, ...preLibIds]);
    const sulPool28 = selectSulAmericana28(clubs, allLibSeeded, focusClubs, snapshot);

    if (!anchors.isLateAmericasStart) {
      // 1. PRÉ-LIBERTADORES OFICIAL EM 3 FASES (F1: 6->3, F2: 3+13=16->8, F3: 8->4 Lib + 4 Sul)
      if (preLib19.phase1Six.length === 6) {
        const f1Sorted = [...preLib19.phase1Six].sort((a, b) => b.reputation - a.reputation);
        const f1Pairs = buildSeededPotCupPairs(
          f1Sorted.slice(0, 3).map((c) => c.id),
          f1Sorted.slice(3, 6).map((c) => c.id),
          trackSeedYr * 179 + 3
        );
        cupFixtures.push(
          ...buildTwoLeggedTieFixtures(f1Pairs, {
            idPrefix: 'fix_prelib_f1',
            competitionId: 'pre_libertadores',
            competitionName: `Pré-Libertadores ${yr} · 1ª Fase`,
            round: 1,
            stageLabel: '1ª Fase Preliminar',
            leg1Date: anchors.preLibertadores,
            leg2Date: addDaysISO(anchors.preLibertadores, 7),
          })
        );
      }

      if (libDirect28.length === 28) {
        cupStandings['libertadores'] = libDirect28.map((c, idx) =>
          makeEmptyStandingRow(c.id, 'libertadores', `Grupo ${String.fromCharCode(65 + (idx % 8))}`)
        );
      }
      if (sulPool28.length === 28) {
        cupStandings['sul_americana'] = sulPool28.map((c, idx) =>
          makeEmptyStandingRow(c.id, 'sul_americana', `Grupo ${String.fromCharCode(65 + (idx % 8))}`)
        );
      }
    } else {
      // Late start (Jul Euro career start): schedule Libertadores & Sul-Americana 32-team groups Jul-Aug so Nov Finals run cleanly
      const extra4Lib = preLib19.all19.slice(0, 4).map((c) => c.id);
      const libAll32 = Array.from(new Set([...libDirect28.map((c) => c.id), ...extra4Lib])).slice(0, 32);
      if (libAll32.length === 32) {
        const builtLib = buildLibertadoresGroupStage(
          libAll32,
          clubsById,
          clampMinDate(`${yr}-07-18`, anchors.minD),
          `${yr}-08-22`
        );
        cupStandings['libertadores'] = builtLib.standings;
        cupFixtures.push(...builtLib.fixtures);
        libertadoresStageVal = 1;
      }
      const extra4Sul = preLib19.all19.slice(4, 8).map((c) => c.id);
      const sulAll32 = Array.from(new Set([...sulPool28.map((c) => c.id), ...extra4Sul])).slice(0, 32);
      if (sulAll32.length === 32) {
        const builtSul = buildSulAmericanaGroupStage(
          sulAll32,
          clubsById,
          clampMinDate(`${yr}-07-19`, anchors.minD),
          `${yr}-08-23`
        );
        cupStandings['sul_americana'] = builtSul.standings;
        cupFixtures.push(...builtSul.fixtures);
        sulAmericanaStageVal = 1;
      }
    }

    // 2. COPA DO BRASIL (126 clubes · Fev a Dez)
    const serieAClubs = eligibleBra
      .filter((c) => c.divisionId === 'bra_a')
      .sort((a, b) => b.reputation - a.reputation);
    const braTierWeight = (divId: string) =>
      divId === 'bra_b' ? 3 : divId === 'bra_c' ? 2 : divId === 'bra_d' ? 1 : 0;
    const braBOrder = snapshot?.tables?.['bra_b'] || [];
    const braCOrder = snapshot?.tables?.['bra_c'] || [];
    const braPriorRank = new Map<string, number>();
    braBOrder.forEach((cid, i) => braPriorRank.set(cid, i));
    braCOrder.forEach((cid, i) => braPriorRank.set(cid, 100 + i));
    const nonSerieAClubs = eligibleBra
      .filter((c) => c.divisionId !== 'bra_a')
      .sort((a, b) => {
        const tw = braTierWeight(b.divisionId) - braTierWeight(a.divisionId);
        if (tw !== 0) return tw;
        const ra = braPriorRank.get(a.id);
        const rb = braPriorRank.get(b.id);
        if (ra !== undefined && rb !== undefined) return ra - rb;
        return b.reputation - a.reputation;
      });

    if (!anchors.isLateAmericasStart) {
      if (serieAClubs.length === 20 && nonSerieAClubs.length >= 106) {
        const f5Ids = serieAClubs.map((c) => c.id);
        const pool106 = nonSerieAClubs.slice(0, 106);

        // Campeões regionais (Nordeste, Verde, Sul-Sudeste) + Campeão Série C garantem vaga direta na 3ª Fase (caso fora da Série A)
        const f3EarnedIds: string[] = [];
        [
          snapshot?.cupWinners?.['copa_nordeste']?.championId,
          snapshot?.cupWinners?.['copa_verde']?.championId,
          snapshot?.cupWinners?.['copa_sul_sudeste']?.championId,
          snapshot?.cupWinners?.['bra_c']?.championId,
          snapshot?.cupWinners?.['bra_d']?.championId,
        ].forEach((cid) => {
          if (!cid || f3EarnedIds.includes(cid) || f3EarnedIds.length >= 4) return;
          const clubObj = clubsById.get(cid);
          if (clubObj && clubObj.countryId === 'bra' && clubObj.divisionId !== 'bra_a' && clubObj.divisionId !== 'reserve_pool') {
            f3EarnedIds.push(cid);
            if (!pool106.some((x) => x.id === cid)) {
              pool106[pool106.length - 1] = clubObj;
            }
          }
        });

        focusClubs.forEach((fc) => {
          if (
            fc.countryId === 'bra' &&
            fc.divisionId !== 'bra_a' &&
            fc.divisionId !== 'reserve_pool' &&
            !pool106.some((c) => c.id === fc.id)
          ) {
            pool106[pool106.length - 1] = fc;
          }
        });

        const f3Ids: string[] = [...f3EarnedIds];
        for (const c of pool106) {
          if (f3Ids.length >= 4) break;
          if (!f3Ids.includes(c.id)) f3Ids.push(c.id);
        }
        const f3Set = new Set(f3Ids);
        const remaining102 = pool106.filter((c) => !f3Set.has(c.id)).map((c) => c.id);
        const f2Ids = remaining102.slice(0, 74);
        const f1Ids = remaining102.slice(74, 102);
        copaBrasilEntrants = { f1: f1Ids, f2: f2Ids, f3: f3Ids, f5: f5Ids };

        const f1Pairs = buildSeededPotCupPairs(
          f1Ids.slice(0, 14),
          f1Ids.slice(14, 28),
          trackSeedYr * 173 + 5
        );
        cupFixtures.push(
          ...buildSingleLegTieFixtures(f1Pairs, {
            idPrefix: 'fix_cdb_s1',
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${yr}`,
            round: 1,
            roundLabel: '1ª Fase · Jogo Único (28 clubes)',
            date: anchors.copaBrasil,
          })
        );
        copaBrasilStageVal = 1;
      } else if (eligibleBra.length >= 4) {
        const braPool = eligibleBra.sort((a, b) => b.reputation - a.reputation).slice(0, 32);
        const pairs: [string, string][] = [];
        for (let i = 0; i < Math.floor(braPool.length / 2); i++) {
          pairs.push([braPool[braPool.length - 1 - i].id, braPool[i].id]);
        }
        cupFixtures.push(
          ...buildSingleLegTieFixtures(pairs, {
            idPrefix: 'fix_cdb_s1',
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${yr}`,
            round: 1,
            roundLabel: '1ª Fase · Jogo Único',
            date: anchors.copaBrasil,
          })
        );
        copaBrasilStageVal = 1;
      }
    } else {
      // Late Jul start: 32-team 5ª Fase (16-avos) starting Jul -> Dec 06 Final
      const pool32 = [
        ...serieAClubs,
        ...nonSerieAClubs.slice(0, Math.max(0, 32 - serieAClubs.length)),
      ]
        .slice(0, 32)
        .map((c) => c.id);
      if (pool32.length === 32) {
        const pairs: [string, string][] = [];
        for (let i = 0; i < 16; i++) {
          pairs.push([pool32[31 - i], pool32[i]]);
        }
        cupFixtures.push(
          ...buildTwoLeggedTieFixtures(pairs, {
            idPrefix: 'fix_cdb_s5',
            competitionId: 'copa_brasil',
            competitionName: `Copa do Brasil ${yr}`,
            round: 5,
            stageLabel: '5ª Fase (16-avos)',
            leg1Date: anchors.copaBrasilLate,
            leg2Date: addDaysISO(anchors.copaBrasilLate, 10),
          })
        );
        copaBrasilStageVal = 5;
      }
    }

    if (!anchors.isLateAmericasStart) {
      const libClubIds = libDirectIds;

      // 3. COPA DO NORDESTE (Jan -> Jun)
      const neCandidates = eligibleBra
        .filter((c) => NORDESTE_STATES.has(getClubState(c)))
        .sort((a, b) => {
          const aLib = libClubIds.has(a.id) ? 1 : 0;
          const bLib = libClubIds.has(b.id) ? 1 : 0;
          if (aLib !== bLib) return aLib - bLib;
          return b.reputation - a.reputation;
        });
      const nePool = neCandidates.slice(0, 20);
      if (
        focusClub &&
        focusClub.countryId === 'bra' &&
        NORDESTE_STATES.has(getClubState(focusClub)) &&
        focusClub.divisionId !== 'reserve_pool' &&
        !nePool.some((c) => c.id === focusClub.id) &&
        nePool.length === 20
      ) {
        nePool[nePool.length - 1] = focusClub;
      }

      if (nePool.length === 20) {
        const neShuffled = shuffleWithSeed(nePool, trackSeedYr * 191 + 13);
        const neGroups: Record<'Grupo A' | 'Grupo B' | 'Grupo C' | 'Grupo D', Club[]> = {
          'Grupo A': [],
          'Grupo B': [],
          'Grupo C': [],
          'Grupo D': [],
        };
        const neGroupNames = ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D'] as const;
        neShuffled.forEach((c, idx) => {
          neGroups[neGroupNames[idx % 4]].push(c);
        });
        const neRows: LeagueStandingRow[] = [];
        neGroupNames.forEach((gName) => {
          neGroups[gName].forEach((c) =>
            neRows.push(makeEmptyStandingRow(c.id, 'copa_nordeste', gName))
          );
        });
        cupStandings['copa_nordeste'] = neRows;

        const abPairings = buildCrossGroupPairings(
          neGroups['Grupo A'].map((c) => c.id),
          neGroups['Grupo B'].map((c) => c.id),
          trackSeedYr * 193 + 1
        );
        const cdPairings = buildCrossGroupPairings(
          neGroups['Grupo C'].map((c) => c.id),
          neGroups['Grupo D'].map((c) => c.id),
          trackSeedYr * 193 + 2
        );
        const maxAbRound = Math.max(1, ...abPairings.map((p) => p.round));
        const maxCdRound = Math.max(1, ...cdPairings.map((p) => p.round));

        abPairings.forEach((p, idx) => {
          cupFixtures.push({
            id: `fix_cne_ab_r${p.round}_${idx}`,
            competitionId: 'copa_nordeste',
            competitionName: `Copa do Nordeste ${yr} · Grupo A x B`,
            competitionKind: 'league',
            groupName: 'Grupo A x B',
            round: p.round,
            roundLabel: `Grupos (A x B) · Rodada ${p.round}`,
            date: getSpreadDate(anchors.regionaisStart, anchors.regionaisEnd, p.round, maxAbRound),
            homeClubId: p.homeId,
            awayClubId: p.awayId,
            played: false,
          });
        });

        cdPairings.forEach((p, idx) => {
          cupFixtures.push({
            id: `fix_cne_cd_r${p.round}_${idx}`,
            competitionId: 'copa_nordeste',
            competitionName: `Copa do Nordeste ${yr} · Grupo C x D`,
            competitionKind: 'league',
            groupName: 'Grupo C x D',
            round: p.round,
            roundLabel: `Grupos (C x D) · Rodada ${p.round}`,
            date: getSpreadDate(anchors.regionaisStart, anchors.regionaisEnd, p.round, maxCdRound),
            homeClubId: p.homeId,
            awayClubId: p.awayId,
            played: false,
          });
        });
      }

      // 4. COPA VERDE (Jan -> Jun)
      const nortePool = eligibleBra
        .filter((c) => NORTE_STATES.has(getClubState(c)))
        .sort((a, b) => b.reputation - a.reputation)
        .slice(0, 12);
      if (
        focusClub &&
        focusClub.countryId === 'bra' &&
        NORTE_STATES.has(getClubState(focusClub)) &&
        focusClub.divisionId !== 'reserve_pool' &&
        !nortePool.some((c) => c.id === focusClub.id) &&
        nortePool.length === 12
      ) {
        nortePool[nortePool.length - 1] = focusClub;
      }

      const coPool = eligibleBra
        .filter((c) => CENTRO_OESTE_ES_STATES.has(getClubState(c)))
        .sort((a, b) => b.reputation - a.reputation)
        .slice(0, 12);
      if (
        focusClub &&
        focusClub.countryId === 'bra' &&
        CENTRO_OESTE_ES_STATES.has(getClubState(focusClub)) &&
        focusClub.divisionId !== 'reserve_pool' &&
        !coPool.some((c) => c.id === focusClub.id) &&
        coPool.length === 12
      ) {
        coPool[coPool.length - 1] = focusClub;
      }

      if (nortePool.length === 12 && coPool.length === 12) {
        const norteDraw = shuffleWithSeed(nortePool, trackSeedYr * 197 + 3);
        const coDraw = shuffleWithSeed(coPool, trackSeedYr * 197 + 7);
        const cvGroups: { name: string; clubs: Club[] }[] = [
          { name: 'Norte A', clubs: norteDraw.filter((_, i) => i % 2 === 0) },
          { name: 'Norte B', clubs: norteDraw.filter((_, i) => i % 2 === 1) },
          { name: 'Centro-Oeste A', clubs: coDraw.filter((_, i) => i % 2 === 0) },
          { name: 'Centro-Oeste B', clubs: coDraw.filter((_, i) => i % 2 === 1) },
        ];
        const cvRows: LeagueStandingRow[] = [];
        cvGroups.forEach((grp, gIdx) => {
          grp.clubs.forEach((c) => cvRows.push(makeEmptyStandingRow(c.id, 'copa_verde', grp.name)));
          const pairings = buildRoundRobinPairings(
            grp.clubs.map((c) => c.id),
            false,
            trackSeedYr * 199 + gIdx * 11
          );
          const maxR = Math.max(1, ...pairings.map((p) => p.round));
          pairings.forEach((p, idx) => {
            cupFixtures.push({
              id: `fix_cv_${grp.name.replace(/\s+/g, '_')}_r${p.round}_${idx}`,
              competitionId: 'copa_verde',
              competitionName: `Copa Verde ${yr} · ${grp.name}`,
              competitionKind: 'league',
              groupName: grp.name,
              round: p.round,
              roundLabel: `${grp.name} · Rodada ${p.round}`,
              date: getSpreadDate(
                addDaysISO(anchors.regionaisStart, 1),
                anchors.regionaisEnd,
                p.round,
                maxR
              ),
              homeClubId: p.homeId,
              awayClubId: p.awayId,
              played: false,
            });
          });
        });
        cupStandings['copa_verde'] = cvRows;
      }

      // 5. COPA SUL-SUDESTE (Segundo escalão — nunca Série A)
      const ssPool: Club[] = [];
      const usedSS = new Set<string>();
      const nonSerieABra = eligibleBra.filter((c) => c.divisionId !== 'bra_a');

      SUL_SUDESTE_STATES.forEach((st) => {
        const candidates = nonSerieABra
          .filter((c) => getClubState(c) === st && !libClubIds.has(c.id))
          .sort((a, b) => b.reputation - a.reputation);
        candidates.slice(0, 2).forEach((c) => {
          ssPool.push(c);
          usedSS.add(c.id);
        });
      });

      if (ssPool.length < 12) {
        const extraSS = nonSerieABra
          .filter(
            (c) =>
              SUL_SUDESTE_STATES.includes(getClubState(c)) &&
              !usedSS.has(c.id) &&
              !libClubIds.has(c.id)
          )
          .sort((a, b) => b.reputation - a.reputation);
        for (const c of extraSS) {
          if (ssPool.length >= 12) break;
          ssPool.push(c);
          usedSS.add(c.id);
        }
      }

      if (
        focusClub &&
        focusClub.countryId === 'bra' &&
        focusClub.divisionId !== 'bra_a' &&
        focusClub.divisionId !== 'reserve_pool' &&
        SUL_SUDESTE_STATES.includes(getClubState(focusClub)) &&
        !usedSS.has(focusClub.id) &&
        ssPool.length === 12
      ) {
        const stateSt = getClubState(focusClub);
        const replaceIdx = ssPool.findIndex((c) => getClubState(c) === stateSt);
        if (replaceIdx >= 0) ssPool[replaceIdx] = focusClub;
        else ssPool[ssPool.length - 1] = focusClub;
      }

      if (ssPool.length === 12) {
        const ssDraw = shuffleWithSeed(ssPool, trackSeedYr * 203 + 19);
        const groupA = ssDraw.filter((_, i) => i % 2 === 0);
        const groupB = ssDraw.filter((_, i) => i % 2 === 1);
        cupStandings['copa_sul_sudeste'] = [
          ...groupA.map((c) => makeEmptyStandingRow(c.id, 'copa_sul_sudeste', 'Grupo A')),
          ...groupB.map((c) => makeEmptyStandingRow(c.id, 'copa_sul_sudeste', 'Grupo B')),
        ];
        const pairings = buildCrossGroupPairings(
          groupA.map((c) => c.id),
          groupB.map((c) => c.id),
          trackSeedYr * 207 + 5
        );
        const maxCssR = Math.max(1, ...pairings.map((p) => p.round));
        pairings.forEach((p, idx) => {
          cupFixtures.push({
            id: `fix_css_r${p.round}_${idx}`,
            competitionId: 'copa_sul_sudeste',
            competitionName: `Copa Sul-Sudeste ${yr} · Grupo A x B`,
            competitionKind: 'league',
            groupName: 'Grupo A x B',
            round: p.round,
            roundLabel: `Grupos (A x B) · Rodada ${p.round}`,
            date: getSpreadDate(
              addDaysISO(anchors.regionaisStart, 2),
              addDaysISO(anchors.regionaisEnd, 3),
              p.round,
              maxCssR
            ),
            homeClubId: p.homeId,
            awayClubId: p.awayId,
            played: false,
          });
        });
      }

      // 6. SUPERCOPAS SUL-AMERICANAS & RECOPA (baseadas nos campeões reais da temporada anterior)
      const braOrderedIds = getOrderedDivisionClubs(clubs, 'bra', 'bra_a', snapshot).map((c) => c.id);
      const cdbWinner = snapshot?.cupWinners?.['copa_brasil'];
      const scBraPair = resolveSupercopaPair(
        snapshot?.tables?.['bra_a']?.[0] || (clubsById.has('fla') ? 'fla' : braOrderedIds[0]),
        snapshot?.tables?.['bra_a']?.[1] || braOrderedIds[1],
        cdbWinner?.championId || (clubsById.has('cor') ? 'cor' : braOrderedIds[1]),
        cdbWinner?.runnerUpId,
        braOrderedIds
      );
      if (scBraPair) {
        cupFixtures.push(
          ...buildSingleLegTieFixtures([scBraPair], {
            idPrefix: 'fix_supercopa_bra',
            competitionId: 'supercopa_brasil',
            competitionName: `Supercopa Rei ${yr}`,
            round: 1,
            roundLabel: 'Final Única · Supercopa Rei',
            date: anchors.supercopas,
          })
        );
        supercopasStage['supercopa_brasil'] = 1;
      }

      const libChampId =
        snapshot?.lastChampions?.libertadores ||
        snapshot?.cupWinners?.['libertadores']?.championId ||
        (clubsById.has('fla') ? 'fla' : libDirect28[0]?.id);
      const sulChampId =
        snapshot?.lastChampions?.sul_americana ||
        snapshot?.cupWinners?.['sul_americana']?.championId ||
        (clubsById.has('lan_arg') ? 'lan_arg' : clubsById.has('rac_arg') ? 'rac_arg' : sulPool28[0]?.id);
      if (libChampId && sulChampId && libChampId !== sulChampId && clubsById.has(libChampId) && clubsById.has(sulChampId)) {
        cupFixtures.push(
          ...buildSingleLegTieFixtures([[libChampId, sulChampId]], {
            idPrefix: 'fix_recopa_sul',
            competitionId: 'recopa_sulamericana',
            competitionName: `Recopa Sul-Americana ${yr}`,
            round: 1,
            roundLabel: 'Final · Recopa Sul-Americana',
            date: anchors.recopa,
          })
        );
        supercopasStage['recopa_sulamericana'] = 1;
      }

      const argOrderedIds = getOrderedDivisionClubs(clubs, 'arg', 'arg_1', snapshot).map((c) => c.id);
      const argCupWinner = snapshot?.cupWinners?.['cup_arg'];
      const scArgPair = resolveSupercopaPair(
        snapshot?.tables?.['arg_1']?.[0] || argOrderedIds[0],
        snapshot?.tables?.['arg_1']?.[1] || argOrderedIds[1],
        argCupWinner?.championId,
        argCupWinner?.runnerUpId,
        argOrderedIds
      );
      if (scArgPair) {
        cupFixtures.push(
          ...buildSingleLegTieFixtures([scArgPair], {
            idPrefix: 'fix_supercopa_arg',
            competitionId: 'supercopa_arg',
            competitionName: `Supercopa Argentina ${yr}`,
            round: 1,
            roundLabel: 'Final Única · Supercopa Argentina',
            date: addDaysISO(anchors.supercopas, 3),
          })
        );
        supercopasStage['supercopa_arg'] = 1;
      }

      const tcArgPair = resolveSupercopaPair(
        snapshot?.tables?.['arg_1']?.[0] || argOrderedIds[0],
        snapshot?.tables?.['arg_1']?.[1] || argOrderedIds[1],
        argOrderedIds[2] || argCupWinner?.championId,
        argCupWinner?.runnerUpId,
        argOrderedIds
      );
      if (tcArgPair) {
        cupFixtures.push(
          ...buildSingleLegTieFixtures([tcArgPair], {
            idPrefix: 'fix_trofeo_campeones_arg',
            competitionId: 'trofeo_campeones_arg',
            competitionName: `Trofeo de Campeones ${yr}`,
            round: 1,
            roundLabel: 'Final Única · Trofeo de Campeones',
            date: addDaysISO(anchors.supercopas, 10),
          })
        );
        supercopasStage['trofeo_campeones_arg'] = 1;
      }

      // 7. ESTADUAIS DO BRASIL (Jan -> Mar, com acesso/rebaixamento Paulistão A1 <-> A2)
      const spAll = clubs.filter((c) => c.countryId === 'bra' && getClubState(c) === 'SP');
      const baseA1List =
        snapshot?.paulistaA1ClubIds && snapshot.paulistaA1ClubIds.length >= 8
          ? snapshot.paulistaA1ClubIds
          : PAULISTA_A1_IDS_BASE;
      const spA1IdsSet = new Set<string>();
      const spA1Clubs: Club[] = [];
      baseA1List.forEach((id) => {
        const found = spAll.find((c) => c.id === id);
        if (found && !spA1IdsSet.has(found.id) && spA1Clubs.length < 16) {
          spA1Clubs.push(found);
          spA1IdsSet.add(found.id);
        }
      });
      spAll
        .filter((c) => !spA1IdsSet.has(c.id))
        .sort((a, b) => b.reputation - a.reputation)
        .forEach((c) => {
          if (spA1Clubs.length < 16) {
            spA1Clubs.push(c);
            spA1IdsSet.add(c.id);
          }
        });
      paulistaA1ClubIds = spA1Clubs.map((c) => c.id);
      const spA2Clubs = spAll
        .filter((c) => !spA1IdsSet.has(c.id))
        .sort((a, b) => b.reputation - a.reputation)
        .slice(0, 16);

      if (spA1Clubs.length >= 8) {
        cupStandings['est_sp_a1'] = spA1Clubs.map((c) => makeEmptyStandingRow(c.id, 'est_sp_a1'));
        buildRoundRobinPairings(
          spA1Clubs.map((c) => c.id),
          false,
          trackSeedYr * 211 + hashStringSeed('est_sp_a1')
        )
          .filter((p) => p.round <= 8)
          .forEach((p, idx) => {
            cupFixtures.push({
              id: `fix_sp_a1_r${p.round}_${idx}`,
              competitionId: 'est_sp_a1',
              competitionName: `Paulistão Série A1 ${yr}`,
              competitionKind: 'league',
              round: p.round,
              roundLabel: `1ª Fase · Rodada ${p.round}`,
              date: getSpreadDate(anchors.estaduaisStart, anchors.estaduaisEnd, p.round, 8),
              homeClubId: p.homeId,
              awayClubId: p.awayId,
              played: false,
            });
          });
      }

      if (spA2Clubs.length >= 8) {
        cupStandings['est_sp_a2'] = spA2Clubs.map((c) => makeEmptyStandingRow(c.id, 'est_sp_a2'));
        buildRoundRobinPairings(
          spA2Clubs.map((c) => c.id),
          false,
          trackSeedYr * 211 + hashStringSeed('est_sp_a2')
        )
          .filter((p) => p.round <= 8)
          .forEach((p, idx) => {
            cupFixtures.push({
              id: `fix_sp_a2_r${p.round}_${idx}`,
              competitionId: 'est_sp_a2',
              competitionName: `Paulistão Série A2 ${yr}`,
              competitionKind: 'league',
              round: p.round,
              roundLabel: `1ª Fase · Rodada ${p.round}`,
              date: getSpreadDate(
                addDaysISO(anchors.estaduaisStart, 1),
                addDaysISO(anchors.estaduaisEnd, 1),
                p.round,
                8
              ),
              homeClubId: p.homeId,
              awayClubId: p.awayId,
              played: false,
            });
          });
      }

      ACTIVE_ESTADUAIS_CONFIG.forEach((est) => {
        const pool = clubs
          .filter((c) => c.countryId === 'bra' && getClubState(c) === est.stateCode)
          .sort((a, b) => b.reputation - a.reputation)
          .slice(0, est.maxTeams);
        if (pool.length < 4) return;
        cupStandings[est.id] = pool.map((c) => makeEmptyStandingRow(c.id, est.id));
        const estRounds = buildRoundRobinPairings(
          pool.map((c) => c.id),
          false,
          trackSeedYr * 211 + hashStringSeed(est.id)
        ).filter((p) => p.round <= 7);
        const maxEstR = Math.max(1, ...estRounds.map((p) => p.round));
        estRounds.forEach((p, idx) => {
          cupFixtures.push({
            id: `fix_${est.id}_r${p.round}_${idx}`,
            competitionId: est.id,
            competitionName: `${est.name} ${yr}`,
            competitionKind: 'league',
            round: p.round,
            roundLabel: `1ª Fase · Rodada ${p.round}`,
            date: getSpreadDate(anchors.estaduaisStart, anchors.estaduaisEnd, p.round, maxEstR),
            homeClubId: p.homeId,
            awayClubId: p.awayId,
            played: false,
          });
        });
      });
    }

    // 8. COPAS NACIONAIS AMÉRICA & MUNDO
    NATIONAL_CUPS_CONFIG.filter((cup) => !isEuroSaudiCountry(cup.countryId)).forEach((cup, cupIdx) => {
      const topTable = snapshot?.tables?.[`${cup.countryId}_1`] || [];
      const topRank = new Map(topTable.map((id, i) => [id, i]));
      const pool = clubs
        .filter((c) => c.countryId === cup.countryId && c.divisionId !== 'reserve_pool')
        .sort((a, b) => {
          const tA = a.divisionId.endsWith('_1') ? 1 : 0;
          const tB = b.divisionId.endsWith('_1') ? 1 : 0;
          if (tA !== tB) return tB - tA;
          const rA = topRank.get(a.id);
          const rB = topRank.get(b.id);
          if (rA !== undefined && rB !== undefined) return rA - rB;
          return b.reputation - a.reputation;
        })
        .slice(0, cup.size);
      focusClubs.forEach((fc) => {
        if (
          fc.countryId === cup.countryId &&
          fc.divisionId !== 'reserve_pool' &&
          !pool.some((c) => c.id === fc.id) &&
          pool.length === cup.size
        ) {
          pool[pool.length - 1] = fc;
        }
      });
      const targetSize = pool.length >= 16 ? 16 : pool.length >= 8 ? 8 : 0;
      if (targetSize === 0) return;
      const trimmed = pool.slice(0, targetSize);
      const half = targetSize / 2;
      const pairs = buildSeededPotCupPairs(
        trimmed.slice(0, half).map((c) => c.id),
        trimmed.slice(half, targetSize).map((c) => c.id),
        trackSeedYr * 181 + hashStringSeed(cup.id)
      );
      const roundLabel =
        targetSize === 16 ? 'Oitavas de Final · Jogo Único' : 'Quartas de Final · Jogo Único';
      const baseCupDate =
        cup.countryId === 'usa'
          ? anchors.usaCups
          : cup.countryId === 'wor'
            ? anchors.worCups
            : anchors.conmebolCups;
      cupFixtures.push(
        ...buildSingleLegTieFixtures(pairs, {
          idPrefix: `fix_${cup.id}_r1`,
          competitionId: cup.id,
          competitionName: cup.name,
          round: 1,
          roundLabel,
          date: addDaysISO(baseCupDate, cupIdx % 4),
        })
      );
      nationalCupsStage[cup.id] = 1;
    });

    // 9. MUNDIAL DE CLUBES FIFA (Quadrienal Jun–Jul)
    if (isClubWorldCupYear(yr) && startDate <= `${yr}-06-15`) {
      const recentChampOrder = new Map<string, number>();
      (snapshot?.mundialRecentChampionIds || []).forEach((id, i) => {
        if (!recentChampOrder.has(id)) recentChampOrder.set(id, i);
      });
      const pickTop = (predicate: (c: Club) => boolean, count: number, exclude: Set<string>) =>
        clubs
          .filter((c) => !exclude.has(c.id) && c.divisionId !== 'reserve_pool' && predicate(c))
          .sort((a, b) => {
            const ra = recentChampOrder.get(a.id);
            const rb = recentChampOrder.get(b.id);
            if (ra !== undefined && rb !== undefined) return ra - rb;
            if (ra !== undefined) return -1;
            if (rb !== undefined) return 1;
            return b.reputation - a.reputation;
          })
          .slice(0, count);

      const cwcPool: Club[] = [];
      const cwcUsed = new Set<string>();
      const addBatch = (arr: Club[]) => {
        arr.forEach((c) => {
          if (!cwcUsed.has(c.id) && cwcPool.length < 32) {
            cwcUsed.add(c.id);
            cwcPool.push(c);
          }
        });
      };

      const uefaSet = new Set(['eng', 'esp', 'ita', 'ger', 'fra', 'por', 'eur']);
      addBatch(pickTop((c) => uefaSet.has(c.countryId), 12, cwcUsed));
      addBatch(pickTop((c) => CONMEBOL_COUNTRIES.has(c.countryId), 6, cwcUsed));
      addBatch(
        pickTop(
          (c) =>
            c.countryId === 'ksa' ||
            ['ura_jpn', 'kobe_jpn', 'mar_jpn', 'uls_kor', 'ain_uae', 'als_qat'].includes(c.id),
          5,
          cwcUsed
        )
      );
      addBatch(
        pickTop(
          (c) =>
            c.countryId === 'usa' ||
            ['ame_mex', 'mty_mex', 'tig_mex', 'cruz_mex', 'pach_mex', 'chiv_mex', 'tol_mex', 'leon_mex'].includes(
              c.id
            ),
          5,
          cwcUsed
        )
      );
      addBatch(
        pickTop(
          (c) => ['alah_egy', 'wyd_mar', 'esp_tun', 'mam_rsa', 'zam_egy'].includes(c.id),
          3,
          cwcUsed
        )
      );
      addBatch(pickTop((c) => c.id === 'auk_nzl', 1, cwcUsed));
      if (cwcPool.length < 32) addBatch(pickTop(() => true, 32 - cwcPool.length, cwcUsed));
      focusClubs.forEach((fc) => {
        if (fc.divisionId !== 'reserve_pool' && !cwcUsed.has(fc.id) && cwcPool.length === 32) {
          cwcPool[cwcPool.length - 1] = fc;
          cwcUsed.add(fc.id);
        }
      });

      if (cwcPool.length === 32) {
        const cwcStart = anchors.mundial;
        const cwcGroups = ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D', 'Grupo E', 'Grupo F', 'Grupo G', 'Grupo H'];
        const cwcRows: LeagueStandingRow[] = [];
        const drawnCwcGroups = runPotDrawWithCountryProtection(
          [...cwcPool].sort((a, b) => b.reputation - a.reputation),
          8,
          yr * 97 + 13,
          { maxPerCountry: 2 }
        );
        cwcGroups.forEach((groupName, gIdx) => {
          const grpClubs = drawnCwcGroups[gIdx] || [
            cwcPool[gIdx],
            cwcPool[15 - gIdx],
            cwcPool[16 + gIdx],
            cwcPool[31 - gIdx],
          ];
          grpClubs.forEach((c) => cwcRows.push(makeEmptyStandingRow(c.id, 'mundial', groupName)));
          const pairings = buildRoundRobinPairings(
            grpClubs.map((c) => c.id),
            false,
            yr * 101 + gIdx * 13
          );
          pairings.forEach((p, idx) => {
            cupFixtures.push({
              id: `fix_cwc_${groupName}_r${p.round}_${idx}`,
              competitionId: 'mundial',
              competitionName: `Mundial de Clubes ${yr} · ${groupName}`,
              competitionKind: 'league',
              groupName,
              round: p.round,
              roundLabel: `${groupName} · Rodada ${p.round}`,
              date: addDaysISO(cwcStart, (p.round - 1) * 4),
              homeClubId: p.homeId,
              awayClubId: p.awayId,
              played: false,
            });
          });
        });
        cupStandings['mundial'] = cwcRows;
      }
    }
  } else {
    // TRACK 'euro_saudi'
    const euroDisplayLabel = `${anchors.euroStartYr}/${String(anchors.euroEndYr).slice(-2)}`;
    const uefaTopIds = new Set(['eng', 'esp', 'ita', 'ger', 'fra', 'por', 'eur']);
    const allUefaTop = clubs
      .filter((c) => uefaTopIds.has(c.countryId) && c.divisionId.endsWith('_1'))
      .sort((a, b) => b.reputation - a.reputation);

    const hasSnapshotTables = Boolean(snapshot?.tables && Object.keys(snapshot.tables).length > 0);

    const selectUefaByQuotas = (
      compKey: 'champions' | 'europa_league' | 'conference_league',
      quotas: [string, number][],
      targetTotal: number,
      excluded: Set<string>,
      allowFocusIfTopDiv: boolean
    ): Club[] => {
      const picked: Club[] = [];
      const pickedIds = new Set<string>();
      const byCountry = new Map<string, Club[]>();
      quotas.forEach(([cid]) => byCountry.set(cid, []));

      const tryAddTitleholder = (cid: string | undefined) => {
        if (!cid || excluded.has(cid) || pickedIds.has(cid)) return;
        const c = clubsById.get(cid);
        if (!c || !uefaTopIds.has(c.countryId)) return;
        pickedIds.add(c.id);
        picked.push(c);
        const list = byCountry.get(c.countryId) || [];
        list.push(c);
        byCountry.set(c.countryId, list);
      };

      if (compKey === 'champions') {
        tryAddTitleholder(snapshot?.lastChampions?.ucl || snapshot?.cupWinners?.['champions']?.championId);
        tryAddTitleholder(snapshot?.lastChampions?.uel || snapshot?.cupWinners?.['europa_league']?.championId);
      } else if (compKey === 'europa_league') {
        tryAddTitleholder(snapshot?.lastChampions?.uecl || snapshot?.cupWinners?.['conference_league']?.championId);
        ['cup_eng', 'cup_esp', 'cup_ita', 'cup_ger', 'cup_fra', 'cup_por', 'cup_eur'].forEach((cupId) => {
          tryAddTitleholder(snapshot?.cupWinners?.[cupId]?.championId);
        });
      }

      quotas.forEach(([cid, count]) => {
        const ordered = getOrderedDivisionClubs(clubs, cid, `${cid}_1`, snapshot);
        const list = byCountry.get(cid) || [];
        for (const c of ordered) {
          if (list.length >= count) break;
          if (!excluded.has(c.id) && !pickedIds.has(c.id)) {
            pickedIds.add(c.id);
            picked.push(c);
            list.push(c);
          }
        }
        byCountry.set(cid, list);
      });

      if (allowFocusIfTopDiv && !hasSnapshotTables) {
        focusClubs.forEach((fc) => {
          if (
            uefaTopIds.has(fc.countryId) &&
            fc.divisionId.endsWith('_1') &&
            !excluded.has(fc.id) &&
            !pickedIds.has(fc.id)
          ) {
            const list = byCountry.get(fc.countryId);
            if (list && list.length > 0 && fc.reputation >= 78) {
              const removed = list[list.length - 1];
              const idx = picked.findIndex((x) => x.id === removed.id);
              if (idx >= 0) picked[idx] = fc;
              list[list.length - 1] = fc;
              pickedIds.delete(removed.id);
              pickedIds.add(fc.id);
            }
          }
        });
      }

      if (picked.length < targetTotal) {
        for (const c of allUefaTop) {
          if (picked.length >= targetTotal) break;
          if (!excluded.has(c.id) && !pickedIds.has(c.id)) {
            picked.push(c);
            pickedIds.add(c.id);
          }
        }
      }

      return picked.slice(0, targetTotal);
    };

    // UEFA CHAMPIONS LEAGUE (36 clubes · Set->Jan)
    const uclQuotas: [string, number][] = [
      ['eng', 5], ['esp', 5], ['ita', 4], ['ger', 4], ['fra', 4], ['por', 2], ['eur', 12],
    ];
    const uclPool = selectUefaByQuotas('champions', uclQuotas, 36, new Set<string>(), true);
    const uclSet = new Set(uclPool.map((c) => c.id));
    if (uclPool.length >= 24) {
      cupStandings['champions'] = uclPool.map((c) => makeEmptyStandingRow(c.id, 'champions'));
      const pairings = buildSwissLeaguePhasePairings(uclPool, 8, anchors.euroEndYr * 53 + 7);
      pairings.forEach((p, idx) => {
        cupFixtures.push({
          id: `fix_ucl_r${p.round}_${idx}`,
          competitionId: 'champions',
          competitionName: `UEFA Champions League ${euroDisplayLabel}`,
          competitionKind: 'league',
          round: p.round,
          roundLabel: `Fase de Liga · Rodada ${p.round}/8`,
          date: getUefaLeaguePhaseDate(
            'champions',
            p.round,
            anchors.euroStartYr,
            anchors.euroEndYr,
            anchors.isSpringSprintForEuro,
            anchors.minD
          ),
          homeClubId: p.homeId,
          awayClubId: p.awayId,
          played: false,
        });
      });
    }

    // UEFA EUROPA LEAGUE (36 clubes · Set->Jan)
    const uelQuotas: [string, number][] = [
      ['eng', 2], ['esp', 2], ['ita', 2], ['ger', 2], ['fra', 2], ['por', 2], ['eur', 8],
    ];
    const uelPool = selectUefaByQuotas('europa_league', uelQuotas, 36, uclSet, true);
    const uelSet = new Set(uelPool.map((c) => c.id));
    if (uelPool.length >= 24) {
      cupStandings['europa_league'] = uelPool.map((c) => makeEmptyStandingRow(c.id, 'europa_league'));
      const pairings = buildSwissLeaguePhasePairings(uelPool, 8, anchors.euroEndYr * 53 + 19);
      pairings.forEach((p, idx) => {
        cupFixtures.push({
          id: `fix_uel_r${p.round}_${idx}`,
          competitionId: 'europa_league',
          competitionName: `UEFA Europa League ${euroDisplayLabel}`,
          competitionKind: 'league',
          round: p.round,
          roundLabel: `Fase de Liga · Rodada ${p.round}/8`,
          date: getUefaLeaguePhaseDate(
            'europa_league',
            p.round,
            anchors.euroStartYr,
            anchors.euroEndYr,
            anchors.isSpringSprintForEuro,
            anchors.minD
          ),
          homeClubId: p.homeId,
          awayClubId: p.awayId,
          played: false,
        });
      });
    }

    // UEFA CONFERENCE LEAGUE (36 clubes · Set->Dez)
    const uelPlusUcl = new Set([...uclSet, ...uelSet]);
    const ueclQuotas: [string, number][] = [
      ['eng', 1], ['esp', 1], ['ita', 1], ['ger', 1], ['fra', 1], ['por', 1],
    ];
    const ueclPool = selectUefaByQuotas('conference_league', ueclQuotas, 36, uelPlusUcl, true);
    if (ueclPool.length >= 24) {
      cupStandings['conference_league'] = ueclPool.map((c) =>
        makeEmptyStandingRow(c.id, 'conference_league')
      );
      const pairings = buildSwissLeaguePhasePairings(ueclPool, 6, anchors.euroEndYr * 53 + 31);
      pairings.forEach((p, idx) => {
        cupFixtures.push({
          id: `fix_uecl_r${p.round}_${idx}`,
          competitionId: 'conference_league',
          competitionName: `UEFA Conference League ${euroDisplayLabel}`,
          competitionKind: 'league',
          round: p.round,
          roundLabel: `Fase de Liga · Rodada ${p.round}/6`,
          date: getUefaLeaguePhaseDate(
            'conference_league',
            p.round,
            anchors.euroStartYr,
            anchors.euroEndYr,
            anchors.isSpringSprintForEuro,
            anchors.minD
          ),
          homeClubId: p.homeId,
          awayClubId: p.awayId,
          played: false,
        });
      });
    }

    // SUPERCOPAS EUROPEIAS & DA UEFA (Ago / Jan)
    if (!anchors.isSpringSprintForEuro) {
      const homeSc =
        snapshot?.lastChampions?.ucl ||
        snapshot?.cupWinners?.['champions']?.championId ||
        (clubsById.has('psg') ? 'psg' : uclPool[0]?.id);
      const awayScCandidate =
        snapshot?.lastChampions?.uel ||
        snapshot?.cupWinners?.['europa_league']?.championId ||
        (clubsById.has('tot') ? 'tot' : uelPool[0]?.id);
      const awaySc = awayScCandidate && awayScCandidate !== homeSc ? awayScCandidate : uelPool.find((c) => c.id !== homeSc)?.id;
      if (homeSc && awaySc && clubsById.has(homeSc) && clubsById.has(awaySc)) {
        cupFixtures.push(
          ...buildSingleLegTieFixtures([[homeSc, awaySc]], {
            idPrefix: 'fix_uefa_supercup',
            competitionId: 'uefa_supercup',
            competitionName: `Supercopa da UEFA ${euroDisplayLabel}`,
            round: 1,
            roundLabel: 'Final · Supercopa da UEFA',
            date: anchors.uefaSupercup,
          })
        );
        supercopasStage['uefa_supercup'] = 1;
      }

      const scheduleEuroTwoTeamSupercopa = (
        compId: string,
        compName: string,
        countryId: string,
        cupId: string,
        dateOffsetDays: number
      ) => {
        const divId = `${countryId}_1`;
        const ordered = getOrderedDivisionClubs(clubs, countryId, divId, snapshot).map((c) => c.id);
        const cupW = snapshot?.cupWinners?.[cupId];
        const pair = resolveSupercopaPair(
          snapshot?.tables?.[divId]?.[0] || ordered[0],
          snapshot?.tables?.[divId]?.[1] || ordered[1],
          cupW?.championId,
          cupW?.runnerUpId,
          ordered
        );
        if (pair) {
          cupFixtures.push(
            ...buildSingleLegTieFixtures([pair], {
              idPrefix: `fix_${compId}`,
              competitionId: compId,
              competitionName: `${compName} ${euroDisplayLabel}`,
              round: 1,
              roundLabel: `Final Única · ${compName}`,
              date: clampMinDate(addDaysISO(anchors.euroLeaguesStart, dateOffsetDays), anchors.minD),
            })
          );
          supercopasStage[compId] = 1;
        }
      };

      scheduleEuroTwoTeamSupercopa('community_shield', 'Community Shield', 'eng', 'cup_eng', -5);
      scheduleEuroTwoTeamSupercopa('dfl_supercup', 'DFL-Supercup', 'ger', 'cup_ger', -4);
      scheduleEuroTwoTeamSupercopa('trophee_champions', 'Trophée des Champions', 'fra', 'cup_fra', -4);
      scheduleEuroTwoTeamSupercopa('supertaca_por', 'Supertaça Cândido de Oliveira', 'por', 'cup_por', -3);
      scheduleEuroTwoTeamSupercopa('johan_cruyff_schaal', 'Johan Cruyff Schaal', 'eur', 'cup_eur', -5);

      const scheduleEuro4TeamSupercopa = (
        compId: string,
        compName: string,
        countryId: string,
        cupId: string,
        semiDate: string
      ) => {
        const divId = `${countryId}_1`;
        const ordered = getOrderedDivisionClubs(clubs, countryId, divId, snapshot).map((c) => c.id);
        const cupW = snapshot?.cupWinners?.[cupId];
        const four = resolve4TeamSupercopa(ordered.slice(0, 4), cupW?.championId, cupW?.runnerUpId);
        if (four) {
          cupFixtures.push(
            ...buildSingleLegTieFixtures(
              [
                [four[0], four[3]],
                [four[1], four[2]],
              ],
              {
                idPrefix: `fix_${compId}_sf`,
                competitionId: compId,
                competitionName: `${compName} ${euroDisplayLabel}`,
                round: 1,
                roundLabel: `Semifinal · ${compName}`,
                date: clampMinDate(semiDate, anchors.minD),
              }
            )
          );
          supercopasStage[compId] = 1;
        }
      };

      scheduleEuro4TeamSupercopa('supercopa_esp', 'Supercopa da Espanha', 'esp', 'cup_esp', `${anchors.euroEndYr}-01-07`);
      scheduleEuro4TeamSupercopa('supercoppa_ita', 'Supercoppa Italiana', 'ita', 'cup_ita', `${anchors.euroEndYr}-01-08`);
    }

    // COPAS NACIONAIS EUROPA + ARÁBIA SAUDITA (Out -> Mai)
    NATIONAL_CUPS_CONFIG.filter((cup) => isEuroSaudiCountry(cup.countryId)).forEach((cup, cupIdx) => {
      const topTable = snapshot?.tables?.[`${cup.countryId}_1`] || [];
      const topRank = new Map(topTable.map((id, i) => [id, i]));
      const pool = clubs
        .filter((c) => c.countryId === cup.countryId && c.divisionId !== 'reserve_pool')
        .sort((a, b) => {
          const tA = a.divisionId.endsWith('_1') ? 1 : 0;
          const tB = b.divisionId.endsWith('_1') ? 1 : 0;
          if (tA !== tB) return tB - tA;
          const rA = topRank.get(a.id);
          const rB = topRank.get(b.id);
          if (rA !== undefined && rB !== undefined) return rA - rB;
          return b.reputation - a.reputation;
        })
        .slice(0, cup.size);
      focusClubs.forEach((fc) => {
        if (
          fc.countryId === cup.countryId &&
          fc.divisionId !== 'reserve_pool' &&
          !pool.some((c) => c.id === fc.id) &&
          pool.length === cup.size
        ) {
          pool[pool.length - 1] = fc;
        }
      });
      const targetSize = pool.length >= 16 ? 16 : pool.length >= 8 ? 8 : 0;
      if (targetSize === 0) return;
      const trimmed = pool.slice(0, targetSize);
      const half = targetSize / 2;
      const pairs = buildSeededPotCupPairs(
        trimmed.slice(0, half).map((c) => c.id),
        trimmed.slice(half, targetSize).map((c) => c.id),
        trackSeedYr * 181 + hashStringSeed(cup.id)
      );
      const roundLabel =
        targetSize === 16 ? 'Oitavas de Final · Jogo Único' : 'Quartas de Final · Jogo Único';
      cupFixtures.push(
        ...buildSingleLegTieFixtures(pairs, {
          idPrefix: `fix_${cup.id}_r1`,
          competitionId: cup.id,
          competitionName: cup.name,
          round: 1,
          roundLabel,
          date: addDaysISO(anchors.euroCups, cupIdx % 4),
        })
      );
      nationalCupsStage[cup.id] = 1;
    });
  }

  // Resolve any same-club date collisions within this track cleanly
  const combinedResolved = resolveFixtureScheduleConflicts(
    [...fixtures, ...cupFixtures],
    [],
    {
      minDate: startDate,
      americasMaxDate: `${yr}-12-28`,
      euroMaxDate: `${anchors.euroEndYr}-06-23`,
    }
  );
  const resolvedFixtures = combinedResolved.slice(0, fixtures.length);
  const resolvedCupFixtures = combinedResolved.slice(fixtures.length);

  return {
    fixtures: resolvedFixtures,
    standings,
    cupFixtures: resolvedCupFixtures,
    cupStandings,
    copaBrasilEntrants,
    preLibertadoresF2Seeds,
    nationalCupsStage,
    supercopasStage,
    copaBrasilStageVal,
    libertadoresStageVal,
    sulAmericanaStageVal,
    braDGroupsMap,
    paulistaA1ClubIds,
  };
}

export function buildContinentalAndCupFixtures2026(
  clubs: Club[],
  focusClubId: string | string[] | null,
  startDate = '2027-01-10',
  snapshot?: QualificationSnapshot
): {
  fixtures: MatchFixture[];
  standings: Record<string, LeagueStandingRow[]>;
  copaBrasilEntrants?: { f1: string[]; f2: string[]; f3: string[]; f5: string[] };
  preLibertadoresF2Seeds?: string[];
  nationalCupsStage: Record<string, number>;
  supercopasStage: Record<string, number>;
} {
  const am = buildTrackData('americas_world', clubs, focusClubId, startDate, snapshot);
  const eu = buildTrackData('euro_saudi', clubs, focusClubId, startDate, snapshot);
  return {
    fixtures: [...am.cupFixtures, ...eu.cupFixtures],
    standings: { ...am.cupStandings, ...eu.cupStandings },
    copaBrasilEntrants: am.copaBrasilEntrants,
    preLibertadoresF2Seeds: am.preLibertadoresF2Seeds,
    nationalCupsStage: { ...am.nationalCupsStage, ...eu.nationalCupsStage },
    supercopasStage: { ...am.supercopasStage, ...eu.supercopasStage },
  };
}

export function createInitialSeasonState(
  clubs: Club[],
  focusClubId: string | string[] | null,
  startDate = '2027-01-10'
): SeasonState {
  const anchors = getSeasonAnchorDates(startDate);
  const am = buildTrackData('americas_world', clubs, focusClubId, startDate);
  const eu = buildTrackData('euro_saudi', clubs, focusClubId, startDate);

  const fixtures = [...am.fixtures, ...am.cupFixtures, ...eu.fixtures, ...eu.cupFixtures].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const standings: Record<string, LeagueStandingRow[]> = {
    ...am.standings,
    ...am.cupStandings,
    ...eu.standings,
    ...eu.cupStandings,
  };

  return {
    seasonYear: anchors.yr,
    americasYear: anchors.yr,
    euroYear: anchors.euroStartYr,
    euroEndYear: anchors.euroEndYr,
    lastAgedYear: anchors.yr,
    lastAmericasAgedYear: anchors.yr,
    lastEuroAgedYear: anchors.euroEndYr,
    lastSeasonChampions: {},
    lastSeasonTables: {},
    lastSeasonCupWinners: {},
    fixtures,
    standings,
    playerStats: {},
    competitionPlayerStats: {},
    careerPlayerRecords: {},
    clubHistories: {},
    annualAwards: [],
    awardsProcessedYears: [],
    pendingAnnualAwardYear: null,
    pendingMilestoneAlerts: [],
    transfers: [],
    incomingOffers: [],
    transferListedIds: [],
    serieCPhase2Generated: false,
    serieCFinalGenerated: false,
    serieDKnockoutRound: 0,
    copaBrasilStage: am.copaBrasilStageVal,
    copaBrasilEntrants: am.copaBrasilEntrants,
    preLibertadoresF2Seeds: am.preLibertadoresF2Seeds,
    copaNordesteStage: standings['copa_nordeste'] ? 1 : 0,
    copaVerdeStage: standings['copa_verde'] ? 1 : 0,
    copaSulSudesteStage: standings['copa_sul_sudeste'] ? 1 : 0,
    preLibertadoresStage: fixtures.some((f) => f.competitionId === 'pre_libertadores') ? 1 : 0,
    libertadoresStage: am.libertadoresStageVal,
    sulAmericanaStage: am.sulAmericanaStageVal,
    championsStage: standings['champions'] ? 1 : 0,
    europaLeagueStage: standings['europa_league'] ? 1 : 0,
    conferenceLeagueStage: standings['conference_league'] ? 1 : 0,
    recopaStage: fixtures.some((f) => f.competitionId === 'recopa_sulamericana') ? 1 : 0,
    supercopaBrasilStage: fixtures.some((f) => f.competitionId === 'supercopa_brasil') ? 1 : 0,
    uefaSuperCupStage: fixtures.some((f) => f.competitionId === 'uefa_supercup') ? 1 : 0,
    paulistaA1Stage: standings['est_sp_a1'] ? 1 : 0,
    paulistaA2Stage: standings['est_sp_a2'] ? 1 : 0,
    paulistaA1ClubIds: am.paulistaA1ClubIds,
    estaduaisStage: standings['est_sp_a1'] || standings['est_rj'] ? 1 : 0,
    nationalCupsStage: { ...am.nationalCupsStage, ...eu.nationalCupsStage },
    supercopasStage: { ...am.supercopasStage, ...eu.supercopasStage },
    intercontinentalStage: 0,
    mundialStage: standings['mundial'] ? 1 : 0,
    copaBrasilViceClubId: null,
    rejectedBidsByPlayerId: {},
    championRecords: [],
    careerChampionHistory: [],
  };
}

export function ensureSeasonState(save: CareerSave): SeasonState {
  if (save.seasonState && save.seasonState.fixtures && save.seasonState.standings) {
    return hydrateCareerRecordsOnState(save.seasonState, save.players, save.clubs);
  }
  return hydrateCareerRecordsOnState(
    createInitialSeasonState(save.clubs, save.currentClubId, save.currentDate),
    save.players,
    save.clubs
  );
}

const PT_COLLATOR = new Intl.Collator('pt-BR');

export function sortStandingsRows(rows: LeagueStandingRow[], clubsMap: Map<string, Club>): LeagueStandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.wins !== a.wins) return b.wins - a.wins;
    const sgA = a.goalsFor - a.goalsAgainst;
    const sgB = b.goalsFor - b.goalsAgainst;
    if (sgB !== sgA) return sgB - sgA;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    const nameA = clubsMap.get(a.clubId)?.name || '';
    const nameB = clubsMap.get(b.clubId)?.name || '';
    return PT_COLLATOR.compare(nameA, nameB);
  });
}

export function getNextMatchForClub(
  seasonState: SeasonState,
  clubId: string | null
): MatchFixture | null {
  if (!clubId) return null;
  let earliest: MatchFixture | null = null;
  const list = seasonState.fixtures;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (!f.played && (f.homeClubId === clubId || f.awayClubId === clubId)) {
      if (!earliest || f.date < earliest.date) {
        earliest = f;
      }
    }
  }
  return earliest;
}

export function getNextUnplayedDate(
  seasonState: SeasonState,
  clubId: string | null,
  fallbackDate: string
): string {
  const clubMatch = getNextMatchForClub(seasonState, clubId);
  if (clubMatch) return clubMatch.date;
  let earliestDate: string | null = null;
  const list = seasonState.fixtures;
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    if (!f.played && (!earliestDate || f.date < earliestDate)) {
      earliestDate = f.date;
    }
  }
  return earliestDate || addDaysISO(fallbackDate, 7);
}

export function rolloverTrackSeason(
  save: CareerSave,
  track: 'americas_world' | 'euro_saudi',
  options?: { advanceDateToStart?: boolean; silent?: boolean }
): CareerSave {
  const prevState = ensureSeasonState(save);
  const clubsMap = new Map(save.clubs.map((c) => [c.id, c]));

  const swaps = new Map<string, string>();
  const groupSwaps = new Map<string, string | undefined>();
  const applyPromoRelegation = (upperDivId: string, lowerDivId: string, count: number) => {
    if (count <= 0) return;
    const upRows = sortStandingsRows(prevState.standings[upperDivId] || [], clubsMap).filter(
      (r) => !swaps.has(r.clubId)
    );
    const lowRows = sortStandingsRows(prevState.standings[lowerDivId] || [], clubsMap).filter(
      (r) => !swaps.has(r.clubId)
    );
    const actualCount = Math.min(count, Math.floor(Math.min(upRows.length, lowRows.length) / 2));
    if (actualCount <= 0) return;
    for (let i = 0; i < actualCount; i++) {
      swaps.set(upRows[upRows.length - 1 - i].clubId, lowerDivId);
      swaps.set(lowRows[i].clubId, upperDivId);
    }
  };

  if (track === 'americas_world') {
    applyPromoRelegation('bra_a', 'bra_b', 4);
    const qB = sortStandingsRows(prevState.standings['bra_c_qB'] || [], clubsMap);
    const qC = sortStandingsRows(prevState.standings['bra_c_qC'] || [], clubsMap);
    const braBRows = sortStandingsRows(prevState.standings['bra_b'] || [], clubsMap).filter(
      (r) => !swaps.has(r.clubId)
    );
    const qPromotedUnique = Array.from(
      new Set([qB[0]?.clubId, qB[1]?.clubId, qC[0]?.clubId, qC[1]?.clubId].filter(Boolean))
    ).filter((id) => !swaps.has(id));
    if (qPromotedUnique.length === 4 && braBRows.length >= 4) {
      qPromotedUnique.forEach((id) => swaps.set(id, 'bra_b'));
      for (let i = 0; i < 4; i++) {
        swaps.set(braBRows[braBRows.length - 1 - i].clubId, 'bra_c');
      }
    } else {
      applyPromoRelegation('bra_b', 'bra_c', 4);
    }

    const braCRows = sortStandingsRows(prevState.standings['bra_c'] || [], clubsMap);
    const cRelegatedIds: string[] = [];
    for (let i = braCRows.length - 1; i >= 0 && cRelegatedIds.length < 4; i--) {
      const cid = braCRows[i].clubId;
      if (!swaps.has(cid)) cRelegatedIds.push(cid);
    }
    const dPromotedIds: string[] = [];
    const dSemiFixtures = prevState.fixtures.filter(
      (f) => f.competitionId === 'bra_d_ko' && f.id.startsWith('fix_bra_d_sf')
    );
    if (dSemiFixtures.length > 0) {
      const semiSet = new Set<string>();
      dSemiFixtures.forEach((f) => {
        semiSet.add(f.homeClubId);
        semiSet.add(f.awayClubId);
      });
      semiSet.forEach((id) => {
        if (dPromotedIds.length < 4 && !swaps.has(id) && !dPromotedIds.includes(id)) {
          dPromotedIds.push(id);
        }
      });
    }
    if (dPromotedIds.length < 4) {
      const dRowsAll = sortStandingsRows(prevState.standings['bra_d'] || [], clubsMap);
      for (let i = 0; i < dRowsAll.length && dPromotedIds.length < 4; i++) {
        const id = dRowsAll[i].clubId;
        if (!dPromotedIds.includes(id) && !swaps.has(id)) dPromotedIds.push(id);
      }
    }
    if (cRelegatedIds.length === 4 && dPromotedIds.length === 4) {
      const vacatedGroups = dPromotedIds.map(
        (id, idx) => clubsMap.get(id)?.groupName || `Grupo A${idx + 1}`
      );
      dPromotedIds.forEach((id) => {
        swaps.set(id, 'bra_c');
        groupSwaps.set(id, undefined);
      });
      cRelegatedIds.forEach((id, idx) => {
        swaps.set(id, 'bra_d');
        groupSwaps.set(id, vacatedGroups[idx] || `Grupo A${idx + 1}`);
      });
    }

    getPlayableCountries()
      .filter((country) => country.id !== 'bra' && !isEuroSaudiCountry(country.id))
      .forEach((country) => {
        const divs = getDivisionsByCountry(country.id);
        for (let i = 0; i < divs.length - 1; i++) {
          const upper = divs[i];
          const lower = divs[i + 1];
          const spots = upper.relegationSpots || lower.promotionSpots || 2;
          applyPromoRelegation(upper.id, lower.id, spots);
        }
      });
  } else {
    getPlayableCountries()
      .filter((country) => isEuroSaudiCountry(country.id))
      .forEach((country) => {
        const divs = getDivisionsByCountry(country.id);
        for (let i = 0; i < divs.length - 1; i++) {
          const upper = divs[i];
          const lower = divs[i + 1];
          const spots = upper.relegationSpots || lower.promotionSpots || 2;
          applyPromoRelegation(upper.id, lower.id, spots);
        }
      });
  }

  const prevAmericasYr =
    prevState.americasYear || prevState.seasonYear || Number(save.currentDate.slice(0, 4)) || 2027;
  const prevEuroEndYr = prevState.euroEndYear || prevState.seasonYear || 2027;
  const prevEuroStartYr = prevState.euroYear || prevEuroEndYr - 1;

  const newAmericasYr = track === 'americas_world' ? prevAmericasYr + 1 : prevAmericasYr;
  const newEuroStartYr = track === 'euro_saudi' ? prevEuroEndYr : prevState.euroYear || 2026;
  const newEuroEndYr = track === 'euro_saudi' ? prevEuroEndYr + 1 : prevEuroEndYr;

  const targetTrackStartDate =
    track === 'americas_world' ? `${newAmericasYr}-01-10` : `${newEuroStartYr}-07-15`;
  const effectiveTrackBuildDate = options?.advanceDateToStart
    ? targetTrackStartDate
    : save.currentDate >= `${newAmericasYr}-01-01` && track === 'americas_world'
      ? clampMinDate(targetTrackStartDate, save.currentDate)
      : track === 'euro_saudi'
        ? clampMinDate(`${newEuroStartYr}-06-25`, save.currentDate)
        : targetTrackStartDate;

  const newDate = options?.advanceDateToStart ? targetTrackStartDate : save.currentDate;

  // 1. Archive permanent club histories & promotion/relegation logs BEFORE updating divisions
  const belongsToThisTrackComp = (compId: string) =>
    track === 'euro_saudi'
      ? isEuroSaudiCompetition(compId)
      : !isEuroSaudiCompetition(compId);

  const isTrackClub = (club: Club) =>
    track === 'euro_saudi'
      ? isEuroSaudiCountry(club.countryId)
      : !isEuroSaudiCountry(club.countryId);

  const outgoingYear = track === 'americas_world' ? prevAmericasYr : prevEuroEndYr;
  const outgoingSeasonLabel =
    track === 'euro_saudi'
      ? `${prevEuroStartYr}/${String(prevEuroEndYr).slice(-2)}`
      : String(prevAmericasYr);

  const nextClubHistories = archiveOutgoingTrackClubHistories({
    prevHistories: prevState.clubHistories || {},
    prevState,
    clubs: save.clubs,
    swaps,
    track,
    outgoingYear,
    seasonLabel: outgoingSeasonLabel,
    isTrackClub,
    isTrackComp: belongsToThisTrackComp,
    sortRows: sortStandingsRows,
  });

  // 2. Compute & store Annual Awards Ceremony on calendar year completion (americas_world rollover)
  let stateAfterAwards = prevState;
  let awardNewsItem: CareerSave['news'][number] | null = null;
  if (track === 'americas_world') {
    const awardsRes = computeAndRecordAnnualAwards({
      save,
      state: prevState,
      clubs: save.clubs,
      players: save.players,
      year: prevAmericasYr,
      date: newDate,
      silent: options?.silent,
    });
    stateAfterAwards = awardsRes.state;
    awardNewsItem = awardsRes.awardNews;
  }

  const nextClubs = save.clubs.map((c) => {
    const nextDiv = swaps.get(c.id) || c.divisionId;
    const hasGroupSwap = groupSwaps.has(c.id);
    const promotedOrRelegated = nextDiv !== c.divisionId;
    const divMeta = promotedOrRelegated ? DIVISIONS.find((d) => d.id === nextDiv) : undefined;
    return {
      ...c,
      divisionId: nextDiv,
      groupName: hasGroupSwap ? groupSwaps.get(c.id) : c.groupName,
      boardConfidence: Math.max(55, Math.min(95, c.boardConfidence || 75)),
      boardExpectation: divMeta
        ? `Consolidar campanha na ${divMeta.shortName}`
        : c.boardExpectation,
    };
  });

  // 3. Fixed track-scoped annual aging (+1 year per track year, zero double-aging!)
  const prevAmAged =
    prevState.lastAmericasAgedYear ?? prevState.lastAgedYear ?? prevAmericasYr;
  const prevEuAged =
    prevState.lastEuroAgedYear ?? prevState.lastAgedYear ?? prevEuroEndYr;

  const agingRefYear = track === 'americas_world' ? newAmericasYr : newEuroEndYr;
  const shouldAgeTrackPlayers =
    track === 'americas_world'
      ? prevAmAged < newAmericasYr
      : prevEuAged < newEuroEndYr;

  const newlyRetired: RetiredPlayerRecord[] = [];
  const retiredIds = new Set<string>();
  const retiredNamesSummary: string[] = [];
  const nextClubsMap = new Map(nextClubs.map((c) => [c.id, c]));
  const nextCareerRecords = { ...(stateAfterAwards.careerPlayerRecords || {}) };

  const nextPlayersRaw: Player[] = [];
  save.players.forEach((p, idx) => {
    const pBelongsToTrack = track === 'euro_saudi'
      ? Boolean(p.clubId && isEuroSaudiCountry(clubsMap.get(p.clubId)?.countryId))
      : Boolean(!p.clubId || !isEuroSaudiCountry(clubsMap.get(p.clubId)?.countryId));

    const shouldAgeThisPlayer = shouldAgeTrackPlayers && pBelongsToTrack;
    const newAge = shouldAgeThisPlayer ? p.age + 1 : p.age;
    const mustRetire =
      newAge > 50 ||
      (shouldAgeThisPlayer &&
        (newAge >= 50 || (p.age >= 35 && p.retirementIntent === 'aposenta_fim_temporada')));

    if (mustRetire) {
      retiredIds.add(p.id);
      const clubObj = p.clubId ? nextClubsMap.get(p.clubId) : undefined;
      newlyRetired.push({
        id: p.id,
        name: p.name,
        age: Math.min(50, newAge),
        nationality: p.nationality,
        lastClubId: p.clubId,
        lastClubName: clubObj?.name || 'Sem Clube',
        primaryPosition: p.primaryPosition,
        overall: p.overall,
        year: agingRefYear,
      });

      const prevRec = nextCareerRecords[p.id] || createInitialPlayerCareerRecord(p, nextClubsMap);
      nextCareerRecords[p.id] = {
        ...prevRec,
        retired: true,
        retiredYear: agingRefYear,
        lastClubId: p.clubId,
        lastClubName: clubObj?.name || prevRec.lastClubName || 'Sem Clube',
        overall: p.overall,
        starTier: p.starTier,
      };

      if (p.clubId === save.currentClubId || p.overall >= 79) {
        retiredNamesSummary.push(`${p.name} (${Math.min(50, newAge)}a, ${clubObj?.shortName || 'Livre'})`);
      }
      return;
    }

    let newOvr = p.overall;
    let nextAttrs = p.attributes;
    if (shouldAgeThisPlayer) {
      const pSeason = prevState.playerStats?.[p.id];
      const perfBoost =
        pSeason && (pSeason.goals >= 12 || pSeason.matches >= 28) ? 1 : 0;

      if (newAge <= 23 && newOvr < p.potential) {
        newOvr = Math.min(p.potential, newOvr + (idx % 2 === 0 ? 1 : 2) + (perfBoost && newOvr + 1 < p.potential ? 1 : 0));
      } else if (newAge === 32 || newAge === 33) {
        const isGK = p.primaryPosition === 'GOL';
        const paceTrim = isGK ? 0 : 1;
        nextAttrs = {
          ...p.attributes,
          physical: {
            ...p.attributes.physical,
            pace: Math.max(35, p.attributes.physical.pace - paceTrim),
            stamina: Math.max(40, p.attributes.physical.stamina - 1),
          },
        };
        if (newAge === 33 && !isGK && newOvr > 66 && idx % 2 === 0) {
          newOvr = newOvr - 1;
        }
      } else if (newAge >= 34 && newOvr > 55) {
        const isGK = p.primaryPosition === 'GOL';
        const drop = newAge >= 38 ? (isGK ? 1 : 2) : isGK && idx % 2 === 0 ? 0 : 1;
        newOvr = Math.max(55, newOvr - drop);
        nextAttrs = {
          ...p.attributes,
          physical: {
            ...p.attributes.physical,
            pace: Math.max(30, p.attributes.physical.pace - (newAge >= 37 ? 2 : 1)),
            stamina: Math.max(35, p.attributes.physical.stamina - (newAge >= 37 ? 2 : 1)),
            agility: Math.max(35, p.attributes.physical.agility - 1),
          },
        };
      }
    }

    const contractCheckYr = track === 'americas_world' ? newAmericasYr : newEuroEndYr;
    const isHumanPlayerClub = Boolean(
      p.clubId &&
        (p.clubId === save.currentClubId ||
          (save.humanCoaches || []).some((h) => h.currentClubId === p.clubId))
    );
    const hasContractExpired = pBelongsToTrack && p.contractEndYear < contractCheckYr;
    const activeLoanForPlayer = (prevState.loans || []).find((l) => l.playerId === p.id);

    let nextClubIdForPlayer = p.clubId;
    let nextSquadRoleForPlayer = p.squadRole;
    let newEndYear = p.contractEndYear;
    if (hasContractExpired && !activeLoanForPlayer) {
      if (isHumanPlayerClub) {
        // Contrato vencido no clube do treinador vira Jogador Livre (sem renovação fantasma automática)
        nextClubIdForPlayer = null;
        nextSquadRoleForPlayer = 'Livre';
        newEndYear = contractCheckYr;
      } else {
        // Na IA, atletas dispensáveis ou que pediram para sair ficam livres; titulares renovam
        const shouldExpireToFree =
          Boolean(p.transferRequest) ||
          p.morale < 65 ||
          idx % 4 === 0;
        if (shouldExpireToFree) {
          nextClubIdForPlayer = null;
          nextSquadRoleForPlayer = 'Livre';
          newEndYear = contractCheckYr;
        } else {
          newEndYear = contractCheckYr + 1 + (idx % 3);
        }
      }
    }

    const updatedPlayerForIntent: Player = {
      ...p,
      age: newAge,
      overall: newOvr,
    };
    const nextRetirementIntent =
      newAge >= 35
        ? shouldAgeThisPlayer || !p.retirementIntent
          ? evaluateRetirementDecisionForAge(updatedPlayerForIntent)
          : p.retirementIntent
        : 'ativo';

    const economyChanged = shouldAgeThisPlayer && (newOvr !== p.overall || newAge >= 29);
    const nextMarketValue = economyChanged
      ? computeRealisticMarketValueBRL({
          overall: newOvr,
          potential: p.potential,
          age: newAge,
          primaryPosition: p.primaryPosition,
          starTier: p.starTier,
          clubId: nextClubIdForPlayer,
        })
      : p.marketValue;
    const pClub = nextClubIdForPlayer ? nextClubsMap.get(nextClubIdForPlayer) : undefined;
    const nextSalary = economyChanged
      ? computeWeeklySalaryBRL(nextMarketValue, newOvr, p.starTier, pClub)
      : p.weeklySalary;

    nextPlayersRaw.push({
      ...p,
      clubId: nextClubIdForPlayer,
      squadRole: nextSquadRoleForPlayer,
      age: newAge,
      overall: newOvr,
      attributes: nextAttrs,
      marketValue: nextMarketValue,
      weeklySalary: nextSalary,
      fitness: pBelongsToTrack ? 100 : p.fitness,
      injuryDaysLeft: pBelongsToTrack ? 0 : p.injuryDaysLeft,
      suspendedMatches: pBelongsToTrack ? 0 : p.suspendedMatches,
      accumulatedFatigue: pBelongsToTrack ? 0 : p.accumulatedFatigue ?? 0,
      fatigueRestMatches: pBelongsToTrack ? 0 : p.fatigueRestMatches ?? 0,
      yellowCardsByComp: pBelongsToTrack ? {} : p.yellowCardsByComp,
      suspendedByComp: pBelongsToTrack ? {} : p.suspendedByComp,
      retirementIntent: nextRetirementIntent,
      contractEndYear: newEndYear,
    });
  });

  // Resolve empréstimos que vencem nesta virada de temporada (retorno, obrigação ou opção de compra)
  const remainingLoans: NonNullable<SeasonState['loans']> = [];
  const loanBudgetDelta = new Map<string, number>();
  const loanTransfersLogged: NonNullable<SeasonState['transfers']> = [];
  const expiredContractReleaseIds = new Set<string>();
  const humanClubIdSet = new Set<string>([
    ...(save.currentClubId ? [save.currentClubId] : []),
    ...(save.humanCoaches || []).map((h) => h.currentClubId).filter((x): x is string => Boolean(x)),
  ]);
  const contractCheckYr = track === 'americas_world' ? newAmericasYr : newEuroEndYr;

  nextPlayersRaw.forEach((np, i) => {
    const prevPlayer = save.players.find((op) => op.id === np.id);
    if (prevPlayer && prevPlayer.clubId && np.clubId === null && humanClubIdSet.has(prevPlayer.clubId)) {
      expiredContractReleaseIds.add(np.id);
      const prevClub = nextClubsMap.get(prevPlayer.clubId);
      loanTransfersLogged.push({
        id: `tr_exp_${newDate}_${np.id}`,
        date: newDate,
        playerId: np.id,
        playerName: np.name,
        fromClubId: prevPlayer.clubId,
        fromClubName: prevClub?.name || 'Clube Anterior',
        toClubId: 'free_agent',
        toClubName: 'Livre no Mercado',
        fee: 0,
        weeklySalary: np.weeklySalary,
        type: 'Livre',
      });
    }
    void i;
  });

  (prevState.loans || []).forEach((loan) => {
    const toClub = nextClubsMap.get(loan.toClubId);
    const fromClub = nextClubsMap.get(loan.fromClubId);
    const belongs = toClub ? isTrackClub(toClub) : loan.returnDate <= newDate;
    if (!belongs) {
      remainingLoans.push(loan);
      return;
    }

    const pIdx = nextPlayersRaw.findIndex((p) => p.id === loan.playerId);
    if (pIdx < 0) return;
    const lp = nextPlayersRaw[pIdx];

    const aiExercisesOption =
      Boolean(loan.optionToBuyFee && loan.optionToBuyFee > 0) &&
      Boolean(toClub && !humanClubIdSet.has(toClub.id)) &&
      lp.overall >= (toClub?.reputation || 70) - 2 &&
      (toClub?.budget || 0) >= (loan.optionToBuyFee || 0) * 1.35;

    const executeMandatory = Boolean(loan.mandatoryBuyFee && loan.mandatoryBuyFee > 0);
    const purchaseFee = executeMandatory
      ? loan.mandatoryBuyFee || lp.marketValue
      : aiExercisesOption
        ? loan.optionToBuyFee || lp.marketValue
        : 0;

    if ((executeMandatory || aiExercisesOption) && toClub && fromClub) {
      loanBudgetDelta.set(toClub.id, (loanBudgetDelta.get(toClub.id) || 0) - purchaseFee);
      loanBudgetDelta.set(fromClub.id, (loanBudgetDelta.get(fromClub.id) || 0) + purchaseFee);
      nextPlayersRaw[pIdx] = {
        ...lp,
        clubId: toClub.id,
        contractEndYear: contractCheckYr + (loan.contractYearsOnBuy || 3),
        squadRole: 'Reserva',
      };
      loanTransfersLogged.push({
        id: `tr_loanbuy_${newDate}_${lp.id}`,
        date: newDate,
        playerId: lp.id,
        playerName: lp.name,
        fromClubId: fromClub.id,
        fromClubName: fromClub.name,
        toClubId: toClub.id,
        toClubName: toClub.name,
        fee: purchaseFee,
        weeklySalary: lp.weeklySalary,
        type: 'Compra',
      });
    } else if (fromClub) {
      // Retorno normal do empréstimo ao clube de origem
      if (toClub && humanClubIdSet.has(toClub.id)) {
        expiredContractReleaseIds.add(lp.id);
      }
      nextPlayersRaw[pIdx] = {
        ...lp,
        clubId: fromClub.id,
        contractEndYear: Math.max(lp.contractEndYear, contractCheckYr + 1),
        squadRole: 'Reserva',
      };
    }
  });

  if (loanBudgetDelta.size > 0) {
    for (let i = 0; i < nextClubs.length; i++) {
      const delta = loanBudgetDelta.get(nextClubs[i].id);
      if (delta) {
        nextClubs[i] = { ...nextClubs[i], budget: Math.round(nextClubs[i].budget + delta) };
      }
    }
  }

  // Garante reposição mínima apenas em emergência (< 18 atletas ou sem goleiro) para preservar elencos reais
  let nextPlayers = nextPlayersRaw;
  {
    const clubSquadStats = new Map<string, { count: number; gks: number }>();
    nextPlayers.forEach((p) => {
      if (!p.clubId) return;
      const cur = clubSquadStats.get(p.clubId) || { count: 0, gks: 0 };
      cur.count += 1;
      if (p.primaryPosition === 'GOL') cur.gks += 1;
      clubSquadStats.set(p.clubId, cur);
    });
    const addedReplacements: Player[] = [];
    let seq = 1;
    nextClubs.forEach((c) => {
      if (c.divisionId === 'reserve_pool') return;
      const st = clubSquadStats.get(c.id) || { count: 0, gks: 0 };
      let gks = st.gks;
      let total = st.count;
      if (gks === 0) {
        addedReplacements.push(createRetirementReplacementPlayer(c, 'GOL', agingRefYear, seq++));
        gks += 1;
        total += 1;
      }
      const neededPositions: Array<'ZAG' | 'MC' | 'ATA' | 'LD' | 'VOL' | 'PE'> = [
        'ZAG', 'MC', 'ATA', 'LD', 'VOL', 'PE',
      ];
      while (total < 18) {
        const pos = neededPositions[seq % neededPositions.length];
        addedReplacements.push(createRetirementReplacementPlayer(c, pos, agingRefYear, seq++));
        total += 1;
      }
    });
    if (addedReplacements.length > 0) {
      nextPlayers = [...nextPlayers, ...addedReplacements];
    }
  }

  // Snapshot outgoing tables, cup winners, and champions BEFORE rebuilding next season's track!
  const prevChampions = prevState.championRecords || [];
  const nextLastTables: Record<string, string[]> = { ...(prevState.lastSeasonTables || {}) };
  Object.entries(prevState.standings || {}).forEach(([divId, rows]) => {
    if (!belongsToThisTrackComp(divId) || !rows || rows.length === 0) return;
    nextLastTables[divId] = sortStandingsRows(rows, clubsMap).map((r) => r.clubId);
  });

  const nextLastCupWinners: Record<string, { championId: string; runnerUpId?: string }> = {
    ...(prevState.lastSeasonCupWinners || {}),
  };
  prevChampions.forEach((rec) => {
    if (!belongsToThisTrackComp(rec.competitionId)) return;
    // Try finding runner-up from played cup/ko final fixtures
    const koCompId =
      rec.competitionId === 'libertadores'
        ? 'libertadores_ko'
        : rec.competitionId === 'sul_americana'
          ? 'sul_americana_ko'
          : rec.competitionId === 'champions'
            ? 'champions_ko'
            : rec.competitionId === 'europa_league'
              ? 'europa_league_ko'
              : rec.competitionId === 'conference_league'
                ? 'conference_league_ko'
                : rec.competitionId;
    const compMatches = prevState.fixtures.filter(
      (f) => f.competitionId === koCompId && f.played
    );
    const lastMatch = compMatches[compMatches.length - 1];
    let runnerUpId: string | undefined;
    if (lastMatch) {
      runnerUpId = lastMatch.homeClubId === rec.clubId ? lastMatch.awayClubId : lastMatch.homeClubId;
    } else if (rec.competitionId === 'copa_brasil' && prevState.copaBrasilViceClubId) {
      runnerUpId = prevState.copaBrasilViceClubId;
    }
    nextLastCupWinners[rec.competitionId] = { championId: rec.clubId, runnerUpId };
  });

  const nextLastChamps = { ...(prevState.lastSeasonChampions || {}) };
  const findChamp = (cid: string) => prevChampions.find((r) => r.competitionId === cid)?.clubId;
  if (findChamp('champions')) nextLastChamps.ucl = findChamp('champions');
  if (findChamp('europa_league')) nextLastChamps.uel = findChamp('europa_league');
  if (findChamp('conference_league')) nextLastChamps.uecl = findChamp('conference_league');
  if (findChamp('ksa_1')) nextLastChamps.ksa_1 = findChamp('ksa_1');
  if (findChamp('libertadores')) nextLastChamps.libertadores = findChamp('libertadores');
  if (findChamp('sul_americana')) nextLastChamps.sul_americana = findChamp('sul_americana');
  if (findChamp('copa_brasil')) nextLastChamps.copa_brasil = findChamp('copa_brasil');
  if (findChamp('usa_1')) nextLastChamps.usa_1 = findChamp('usa_1');

  let nextPaulistaA1Ids: string[] | undefined = prevState.paulistaA1ClubIds;
  if (track === 'americas_world') {
    const curA1Rows = sortStandingsRows(prevState.standings['est_sp_a1'] || [], clubsMap);
    const curA2Rows = sortStandingsRows(prevState.standings['est_sp_a2'] || [], clubsMap);
    const currentA1List =
      prevState.paulistaA1ClubIds && prevState.paulistaA1ClubIds.length >= 8
        ? prevState.paulistaA1ClubIds
        : curA1Rows.map((r) => r.clubId);

    if (curA1Rows.length >= 8 && curA2Rows.length >= 2) {
      const spRelegated = new Set(curA1Rows.slice(-2).map((r) => r.clubId));
      const a2FinFix = prevState.fixtures.find(
        (f) => f.competitionId === 'est_sp_a2_ko' && f.round === 4
      );
      const spPromoted: string[] = [];
      if (a2FinFix) {
        spPromoted.push(a2FinFix.homeClubId, a2FinFix.awayClubId);
      } else {
        for (let i = 0; i < curA2Rows.length && spPromoted.length < 2; i++) {
          const id = curA2Rows[i].clubId;
          if (!currentA1List.includes(id)) spPromoted.push(id);
        }
      }
      const retainedA1 = currentA1List.filter((id) => !spRelegated.has(id));
      nextPaulistaA1Ids = Array.from(new Set([...retainedA1, ...spPromoted])).slice(0, 16);
    } else if (currentA1List.length >= 8) {
      nextPaulistaA1Ids = currentA1List;
    }
  }

  const mundialRecentChampionIds = Array.from(
    new Set(
      [...(prevState.careerChampionHistory || []), ...prevChampions.map((r) => ({ ...r, year: outgoingYear }))]
        .filter(
          (rec) =>
            rec.year >= agingRefYear - 4 &&
            [
              'champions',
              'libertadores',
              'europa_league',
              'sul_americana',
              'mundial',
              'intercontinental',
            ].includes(rec.competitionId)
        )
        .sort((a, b) => b.year - a.year)
        .map((rec) => rec.clubId)
    )
  );

  const qualificationSnapshot: QualificationSnapshot = {
    tables: nextLastTables,
    cupWinners: nextLastCupWinners,
    lastChampions: nextLastChamps,
    seedYear: agingRefYear,
    paulistaA1ClubIds: nextPaulistaA1Ids,
    mundialRecentChampionIds,
  };

  const focusIds: string[] = [];
  if (save.currentClubId) focusIds.push(save.currentClubId);
  (save.humanCoaches || []).forEach((h) => {
    if (h.currentClubId && !focusIds.includes(h.currentClubId)) focusIds.push(h.currentClubId);
  });

  const builtTrack = buildTrackData(
    track,
    nextClubs,
    focusIds,
    effectiveTrackBuildDate,
    qualificationSnapshot
  );

  const braDMap = builtTrack.braDGroupsMap;
  const syncedNextClubs =
    track === 'americas_world' && braDMap && braDMap.size > 0
      ? nextClubs.map((c) =>
          c.divisionId === 'bra_d' && braDMap.has(c.id)
            ? { ...c, groupName: braDMap.get(c.id) }
            : c
        )
      : nextClubs;

  // Preserve the OTHER track's fixtures, standings, competitionPlayerStats & championRecords
  const preservedFixtures = prevState.fixtures.filter((f) => !belongsToThisTrackComp(f.competitionId));
  const preservedStandings: Record<string, LeagueStandingRow[]> = {};
  Object.entries(prevState.standings).forEach(([k, v]) => {
    if (!belongsToThisTrackComp(k)) preservedStandings[k] = v;
  });

  const preservedCompStats: Record<string, Record<string, import('../types/game').PlayerSeasonStats>> = {};
  Object.entries(prevState.competitionPlayerStats || {}).forEach(([k, v]) => {
    if (!belongsToThisTrackComp(k)) preservedCompStats[k] = v;
  });

  const preservedChamps = prevChampions.filter((r) => !belongsToThisTrackComp(r.competitionId));

  const nextNationalCupsStage = { ...(prevState.nationalCupsStage || {}) };
  Object.entries(builtTrack.nationalCupsStage).forEach(([k, v]) => {
    nextNationalCupsStage[k] = v;
  });

  const nextSupercopasStage: Record<string, number> = {};
  Object.entries(prevState.supercopasStage || {}).forEach(([k, v]) => {
    if (!belongsToThisTrackComp(k)) nextSupercopasStage[k] = v;
  });
  Object.entries(builtTrack.supercopasStage).forEach(([k, v]) => {
    nextSupercopasStage[k] = v;
  });

  const resolvedNewTrackFixtures = resolveFixtureScheduleConflicts(
    [...builtTrack.fixtures, ...builtTrack.cupFixtures],
    preservedFixtures,
    {
      minDate: effectiveTrackBuildDate,
      americasMaxDate: `${newAmericasYr}-12-28`,
      euroMaxDate: `${newEuroEndYr}-06-23`,
    }
  );

  const mergedFixtures = [...preservedFixtures, ...resolvedNewTrackFixtures].sort(
    (a, b) => a.date.localeCompare(b.date)
  );
  const mergedStandings: Record<string, LeagueStandingRow[]> = {
    ...preservedStandings,
    ...builtTrack.standings,
    ...builtTrack.cupStandings,
  };

  let nextYouth = prevState.youthAcademy;
  if (shouldAgeTrackPlayers && prevState.youthAcademy) {
    const agedYouth: typeof prevState.youthAcademy = {};
    Object.entries(prevState.youthAcademy).forEach(([cid, list]) => {
      const cObj = nextClubsMap.get(cid);
      const clubInTrack = cObj ? isTrackClub(cObj) : track === 'americas_world';
      if (!clubInTrack) {
        agedYouth[cid] = list;
        return;
      }
      const nextList = list
        .map((y) => ({
          ...y,
          age: y.age + 1,
          development: Math.min(100, y.development + 20),
          overall: Math.min(y.potential, y.overall + 2),
        }))
        .filter((y) => y.age <= 20);
      if (cObj && nextList.length < 4) {
        const intakePositions: Array<'GOL' | 'ZAG' | 'MC' | 'ATA'> = ['GOL', 'ZAG', 'MC', 'ATA'];
        let intakeIdx = 0;
        while (nextList.length < 4) {
          const pos = intakePositions[intakeIdx % intakePositions.length];
          const baseOvr = Math.max(52, Math.min(66, Math.round((cObj.reputation || 65) * 0.78) + intakeIdx));
          const pot = Math.min(90, baseOvr + 14 + (intakeIdx % 6));
          nextList.push({
            id: `yp_gen_${cid}_${agingRefYear}_${intakeIdx}_${Math.floor(Math.random() * 10000)}`,
            name: `Revelação ${cObj.shortName} ${agingRefYear.toString().slice(-2)}-${intakeIdx + 1}`,
            age: 16 + (intakeIdx % 2),
            nationality: cObj.countryId === 'bra' ? 'Brasil' : cObj.city || 'Local',
            primaryPosition: pos,
            preferredFoot: intakeIdx % 3 === 0 ? 'Esquerdo' : 'Direito',
            development: 35,
            potentialStars: pot >= 84 ? 4 : 3,
            overall: baseOvr,
            potential: pot,
            estimatedValue: Math.max(120_000, baseOvr * 8_000),
            weeklySalary: 4_000,
            characteristics: 'Formação recente nas categorias de base.',
          });
          intakeIdx += 1;
        }
      }
      agedYouth[cid] = nextList;
    });
    nextYouth = agedYouth;
  }

  // Renova contratos de patrocínio para os clubes do hemisfério que iniciou nova temporada
  const nextActiveSponsors: Record<string, SponsorshipContract> = {};
  if (prevState.activeSponsors) {
    Object.entries(prevState.activeSponsors).forEach(([cid, contract]) => {
      const cCountry = nextClubsMap.get(cid)?.countryId;
      const clubInTrack =
        track === 'euro_saudi' ? isEuroSaudiCountry(cCountry) : !isEuroSaudiCountry(cCountry);
      if (!clubInTrack) {
        nextActiveSponsors[cid] = contract;
      }
    });
  }

  const minRetainedPrizeYr = Math.min(newAmericasYr, newEuroEndYr) - 2;
  const prunedPaidPrizeStages: Record<string, boolean> = {};
  Object.entries(prevState.paidPrizeStages || {}).forEach(([k, v]) => {
    const keyYr = Number(k.split('::')[0]);
    const numericYr = Number.isFinite(keyYr) ? keyYr : Number(k.slice(0, 4));
    if (!Number.isFinite(numericYr) || numericYr >= minRetainedPrizeYr) {
      prunedPaidPrizeStages[k] = v;
    }
  });

  // Reset season-scoped playerStats cleanly ONLY for players in this track (or on explicit full-year rollover)
  const nextSeasonPlayerStats: Record<string, import('../types/game').PlayerSeasonStats> = {};
  if (!options?.advanceDateToStart) {
    Object.entries(prevState.playerStats || {}).forEach(([pid, st]) => {
      const cObj = st.clubId ? nextClubsMap.get(st.clubId) : undefined;
      const statInTrack = cObj ? isTrackClub(cObj) : track === 'americas_world';
      if (!statInTrack && !retiredIds.has(pid)) {
        nextSeasonPlayerStats[pid] = st;
      }
    });
  }

  const nextSeasonState: SeasonState = {
    ...stateAfterAwards,
    seasonYear: track === 'americas_world' ? newAmericasYr : prevState.seasonYear,
    americasYear: newAmericasYr,
    euroYear: newEuroStartYr,
    euroEndYear: newEuroEndYr,
    lastAgedYear: Math.max(prevState.lastAgedYear || 0, newAmericasYr),
    lastAmericasAgedYear:
      track === 'americas_world' && shouldAgeTrackPlayers
        ? newAmericasYr
        : prevAmAged,
    lastEuroAgedYear:
      track === 'euro_saudi' && shouldAgeTrackPlayers
        ? newEuroEndYr
        : prevEuAged,
    lastSeasonChampions: nextLastChamps,
    lastSeasonTables: nextLastTables,
    lastSeasonCupWinners: nextLastCupWinners,
    fixtures: mergedFixtures,
    standings: mergedStandings,
    playerStats: nextSeasonPlayerStats,
    competitionPlayerStats: preservedCompStats,
    careerPlayerRecords: nextCareerRecords,
    clubHistories: nextClubHistories,
    nationalCupsStage: nextNationalCupsStage,
    supercopasStage: nextSupercopasStage,
    championRecords: preservedChamps,
    careerChampionHistory: prevState.careerChampionHistory || [],
    paidPrizeStages: prunedPaidPrizeStages,
    youthAcademy: nextYouth,
    activeSponsors: nextActiveSponsors,
    loans: remainingLoans,
    transfers:
      loanTransfersLogged.length > 0
        ? [...loanTransfersLogged, ...(prevState.transfers || [])].slice(0, 260)
        : prevState.transfers,
    retiredPlayers: [...newlyRetired, ...(prevState.retiredPlayers || [])].slice(0, 2000),
    ...(track === 'americas_world'
      ? {
          serieCPhase2Generated: false,
          serieCFinalGenerated: false,
          serieDKnockoutRound: 0,
          copaBrasilStage: builtTrack.copaBrasilStageVal,
          copaBrasilEntrants: builtTrack.copaBrasilEntrants,
          preLibertadoresF2Seeds: builtTrack.preLibertadoresF2Seeds,
          copaNordesteStage: mergedStandings['copa_nordeste'] ? 1 : 0,
          copaVerdeStage: mergedStandings['copa_verde'] ? 1 : 0,
          copaSulSudesteStage: mergedStandings['copa_sul_sudeste'] ? 1 : 0,
          preLibertadoresStage: mergedFixtures.some((f) => f.competitionId === 'pre_libertadores') ? 1 : 0,
          libertadoresStage: builtTrack.libertadoresStageVal,
          sulAmericanaStage: builtTrack.sulAmericanaStageVal,
          recopaStage: mergedFixtures.some((f) => f.competitionId === 'recopa_sulamericana') ? 1 : 0,
          supercopaBrasilStage: mergedFixtures.some((f) => f.competitionId === 'supercopa_brasil') ? 1 : 0,
          paulistaA1Stage: mergedStandings['est_sp_a1'] ? 1 : 0,
          paulistaA2Stage: mergedStandings['est_sp_a2'] ? 1 : 0,
          paulistaA1ClubIds: builtTrack.paulistaA1ClubIds,
          estaduaisStage: mergedStandings['est_sp_a1'] || mergedStandings['est_rj'] ? 1 : 0,
          intercontinentalStage: 0,
          mundialStage: mergedStandings['mundial'] ? 1 : 0,
          copaBrasilViceClubId: null,
        }
      : {
          championsStage: mergedStandings['champions'] ? 1 : 0,
          europaLeagueStage: mergedStandings['europa_league'] ? 1 : 0,
          conferenceLeagueStage: mergedStandings['conference_league'] ? 1 : 0,
          uefaSuperCupStage: mergedFixtures.some((f) => f.competitionId === 'uefa_supercup') ? 1 : 0,
        }),
  };

  // Remove jogadores aposentados, em fim de contrato ou devolvidos de empréstimo das escalações humanas
  const departedLineupIds = new Set<string>([...retiredIds, ...expiredContractReleaseIds]);
  let nextTactics = save.tactics;
  if (departedLineupIds.size > 0 && save.currentClubId) {
    const cleanMain = {
      ...save.tactics,
      starters: save.tactics.starters.filter((s) => !departedLineupIds.has(s.playerId)),
      benchIds: save.tactics.benchIds.filter((id) => !departedLineupIds.has(id)),
    };
    nextTactics = sanitizeTacticsForMatch(
      cleanMain,
      nextPlayers.filter((p) => p.clubId === save.currentClubId)
    ).tactics;
  }

  const nextHumanCoaches = save.humanCoaches?.map((slot) => {
    if (!slot.currentClubId || departedLineupIds.size === 0) return slot;
    const cleaned = {
      ...slot.tactics,
      starters: slot.tactics.starters.filter((s) => !departedLineupIds.has(s.playerId)),
      benchIds: slot.tactics.benchIds.filter((id) => !departedLineupIds.has(id)),
    };
    return {
      ...slot,
      tactics: sanitizeTacticsForMatch(
        cleaned,
        nextPlayers.filter((p) => p.clubId === slot.currentClubId)
      ).tactics,
    };
  });

  const primaryClub = save.currentClubId
    ? syncedNextClubs.find((c) => c.id === save.currentClubId)
    : null;
  const primaryInEuro = isEuroSaudiCountry(primaryClub?.countryId);
  const seasonLabel = primaryInEuro
    ? `${newEuroStartYr}/${String(newEuroEndYr).slice(-2)}`
    : String(newAmericasYr);

  const trackLabel =
    track === 'euro_saudi'
      ? `Temporada Europeia e Árabe ${newEuroStartYr}/${String(newEuroEndYr).slice(-2)}`
      : `Temporada Américas & Mundo ${newAmericasYr}`;

  const cwcMsg =
    track === 'americas_world' && isClubWorldCupYear(newAmericasYr)
      ? ` Ano de Mundial de Clubes FIFA (32 clubes em Junho)!`
      : '';

  const retiredNotice =
    retiredNamesSummary.length > 0
      ? ` Aposentadorias registradas: ${retiredNamesSummary.slice(0, 4).join(', ')}${
          retiredNamesSummary.length > 4 ? ` e +${retiredNamesSummary.length - 4}` : ''
        }.`
      : '';

  const extraSeasonNews = options?.silent
    ? save.news
    : [
        ...(awardNewsItem ? [awardNewsItem] : []),
        {
          id: `news_season_${track}_${newDate}_${Date.now()}`,
          date: newDate,
          category: 'Competição' as const,
          title: `${trackLabel} aberta oficialmente!`,
          summary: `Acessos, rebaixamentos e patrocínios da temporada renovados.${cwcMsg}${retiredNotice}`,
          read: false,
        },
        ...save.news,
      ].slice(0, 50);

  const rolledSave: CareerSave = {
    ...save,
    season: seasonLabel,
    currentDate: newDate,
    clubs: syncedNextClubs,
    players: nextPlayers,
    tactics: nextTactics,
    humanCoaches: nextHumanCoaches,
    seasonState: nextSeasonState,
    news: extraSeasonNews,
    updatedAt: new Date().toISOString(),
  };

  return bootstrapSeasonAIControl(rolledSave, {
    track,
    includeOpeningMarketWave: true,
    silent: options?.silent,
  });
}

export function startNextSeason(save: CareerSave): CareerSave {
  const primaryClub = save.currentClubId
    ? save.clubs.find((c) => c.id === save.currentClubId)
    : null;
  const track: 'americas_world' | 'euro_saudi' = isEuroSaudiCountry(primaryClub?.countryId)
    ? 'euro_saudi'
    : 'americas_world';
  return rolloverTrackSeason(save, track, { advanceDateToStart: true });
}
