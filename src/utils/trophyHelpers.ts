import { Club, ClubTitleHistory, SeasonState } from '../types/game';

export interface UnifiedClubTrophy {
  title: string;
  count: number;
  realCount: number;
  simCount: number;
  years: number[];
  isSimulated: boolean;
  hasMixed: boolean;
}

const stripYearAndStage = (name: string): string =>
  name
    .replace(/\s*·\s*.*$/u, '')
    .replace(/\s+\d{4}(?:\/\d{2,4})?$/u, '')
    .trim();

const normText = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export function canonicalizeTrophyName(rawName: string, competitionId?: string): string {
  if (competitionId) {
    switch (competitionId) {
      case 'bra_a':
        return 'Brasileirão Série A';
      case 'bra_b':
        return 'Brasileirão Série B';
      case 'bra_c':
        return 'Brasileirão Série C';
      case 'bra_d':
        return 'Brasileirão Série D';
      case 'copa_brasil':
        return 'Copa do Brasil';
      case 'supercopa_brasil':
        return 'Supercopa Rei';
      case 'copa_nordeste':
        return 'Copa do Nordeste';
      case 'copa_verde':
        return 'Copa Verde';
      case 'copa_sul_sudeste':
        return 'Copa Sul-Sudeste';
      case 'est_sp_a1':
        return 'Campeonato Paulista';
      case 'est_sp_a2':
        return 'Paulistão Série A2';
      case 'est_rj':
        return 'Campeonato Carioca';
      case 'est_mg':
        return 'Campeonato Mineiro';
      case 'est_rs':
        return 'Campeonato Gaúcho';
      case 'est_ba':
        return 'Campeonato Baiano';
      case 'est_pr':
        return 'Campeonato Paranaense';
      case 'est_ce':
        return 'Campeonato Cearense';
      case 'est_pe':
        return 'Campeonato Pernambucano';
      case 'libertadores':
        return 'Copa Libertadores';
      case 'sul_americana':
        return 'Copa Sul-Americana';
      case 'recopa_sulamericana':
        return 'Recopa Sul-Americana';
      case 'mundial':
        return 'Mundial de Clubes';
      case 'intercontinental':
        return 'Copa Intercontinental FIFA';
      case 'champions':
        return 'UEFA Champions League';
      case 'europa_league':
        return 'UEFA Europa League';
      case 'conference_league':
        return 'UEFA Conference League';
      case 'uefa_supercup':
        return 'Supercopa da UEFA';
      case 'eng_1':
        return 'Premier League';
      case 'esp_1':
        return 'La Liga';
      case 'ita_1':
        return 'Serie A';
      case 'ger_1':
        return 'Bundesliga';
      case 'fra_1':
        return 'Ligue 1';
      case 'por_1':
        return 'Liga Portugal';
      case 'arg_1':
        return 'Liga Profesional';
      case 'supercopa_arg':
        return 'Supercopa Argentina';
      case 'trofeo_campeones_arg':
        return 'Trofeo de Campeones';
      case 'community_shield':
        return 'FA Community Shield';
      case 'supercopa_esp':
        return 'Supercopa de España';
      case 'supercoppa_ita':
        return 'Supercoppa Italiana';
      case 'dfl_supercup':
        return 'DFL-Supercup';
      case 'trophee_champions':
        return 'Trophée des Champions';
      case 'supertaca_por':
        return 'Supertaça Cândido de Oliveira';
      case 'johan_cruyff_schaal':
        return 'Johan Cruyff Schaal';
      default:
        break;
    }
  }

  const base = stripYearAndStage(rawName);
  const n = normText(base);

  if (n === 'brasileirao serie a' || n === 'campeonato brasileiro') return 'Brasileirão Série A';
  if (n === 'brasileirao serie b') return 'Brasileirão Série B';
  if (n === 'brasileirao serie c') return 'Brasileirão Série C';
  if (n === 'brasileirao serie d') return 'Brasileirão Série D';
  if (n === 'copa do brasil') return 'Copa do Brasil';
  if (n === 'supercopa rei' || n === 'supercopa do brasil') return 'Supercopa Rei';
  if (n === 'paulistao serie a1' || n === 'campeonato paulista') return 'Campeonato Paulista';
  if (n === 'paulistao serie a2') return 'Paulistão Série A2';
  if (n === 'campeonato carioca' || n === 'carioca') return 'Campeonato Carioca';
  if (n === 'campeonato mineiro' || n === 'mineiro') return 'Campeonato Mineiro';
  if (n === 'campeonato gaucho' || n === 'gaucho') return 'Campeonato Gaúcho';
  if (n === 'copa libertadores' || n === 'copa libertadores da america' || n === 'libertadores') {
    return 'Copa Libertadores';
  }
  if (n === 'copa sul-americana' || n === 'copa sulamericana') return 'Copa Sul-Americana';
  if (n === 'recopa sul-americana' || n === 'recopa') return 'Recopa Sul-Americana';
  if (n === 'mundial de clubes' || n === 'mundial de clubes fifa') return 'Mundial de Clubes';
  if (n === 'copa intercontinental fifa' || n === 'copa intercontinental') {
    return 'Copa Intercontinental FIFA';
  }
  if (n === 'uefa champions league' || n === 'champions league') return 'UEFA Champions League';
  if (n === 'uefa europa league' || n === 'europa league') return 'UEFA Europa League';
  if (n === 'uefa conference league' || n === 'conference league') return 'UEFA Conference League';
  if (n === 'supercopa da uefa' || n === 'uefa super cup') return 'Supercopa da UEFA';
  if (n === 'serie a italia' || n === 'serie a') return 'Serie A';
  if (n === 'liga profesional argentina' || n === 'liga profesional') return 'Liga Profesional';
  if (n === 'premier league') return 'Premier League';
  if (n === 'la liga') return 'La Liga';
  if (n === 'bundesliga') return 'Bundesliga';
  if (n === 'ligue 1') return 'Ligue 1';
  if (n === 'liga portugal') return 'Liga Portugal';

  return base || rawName;
}

export function extractYearFromDateOrName(date?: string, competitionName?: string, fallbackYear = 2027): number {
  if (competitionName) {
    const match = competitionName.match(/(\d{4})(?:\/(\d{2,4}))?\s*$/);
    if (match) {
      if (match[2]) {
        const endNum = match[2].length === 2 ? Number(`${match[1].slice(0, 2)}${match[2]}`) : Number(match[2]);
        if (Number.isFinite(endNum)) return endNum;
      }
      const startNum = Number(match[1]);
      if (Number.isFinite(startNum)) return startNum;
    }
  }
  if (date && /^\d{4}/.test(date)) {
    const y = Number(date.slice(0, 4));
    if (Number.isFinite(y) && y > 1850) return y;
  }
  return fallbackYear;
}

export function buildClubTrophyGallery(club: Club, seasonState?: SeasonState): UnifiedClubTrophy[] {
  const byKey = new Map<
    string,
    {
      title: string;
      realCount: number;
      simCount: number;
      yearsSet: Set<number>;
    }
  >();

  const upsert = (rawTitle: string, count: number, years: number[] | undefined, isSim: boolean, compId?: string) => {
    const canonical = canonicalizeTrophyName(rawTitle, compId);
    const key = normText(canonical);
    let entry = byKey.get(key);
    if (!entry) {
      entry = {
        title: canonical,
        realCount: 0,
        simCount: 0,
        yearsSet: new Set<number>(),
      };
      byKey.set(key, entry);
    }
    if (isSim) {
      entry.simCount += Math.max(1, count);
    } else {
      entry.realCount += Math.max(1, count);
    }
    (years || []).forEach((y) => {
      if (Number.isFinite(y) && y > 1850) entry!.yearsSet.add(y);
    });
  };

  (club.realTitles || []).forEach((t: ClubTitleHistory) => {
    upsert(t.competition, t.count, t.years, false);
  });

  (club.simulatedTitles || []).forEach((t: ClubTitleHistory) => {
    const fallbackYr = extractYearFromDateOrName(undefined, t.competition, seasonState?.seasonYear || 2027);
    const yrs = t.years && t.years.length > 0 ? t.years : [fallbackYr];
    upsert(t.competition, t.count, yrs, true);
  });

  // Fallback safeguard: if current season championRecords has a title for this club not yet counted in simulatedTitles
  (seasonState?.championRecords || []).forEach((rec) => {
    if (rec.clubId !== club.id) return;
    const canonical = canonicalizeTrophyName(rec.competitionName, rec.competitionId);
    const key = normText(canonical);
    const yr = extractYearFromDateOrName(rec.date, rec.competitionName, seasonState?.seasonYear || 2027);
    const existing = byKey.get(key);
    if (!existing) {
      upsert(canonical, 1, [yr], true, rec.competitionId);
    } else if (existing.simCount === 0 && !existing.yearsSet.has(yr)) {
      upsert(canonical, 1, [yr], true, rec.competitionId);
    }
  });

  const out: UnifiedClubTrophy[] = [];
  byKey.forEach((v) => {
    const years = Array.from(v.yearsSet).sort((a, b) => a - b);
    out.push({
      title: v.title,
      count: v.realCount + v.simCount,
      realCount: v.realCount,
      simCount: v.simCount,
      years,
      isSimulated: v.simCount > 0,
      hasMixed: v.realCount > 0 && v.simCount > 0,
    });
  });

  // Sort simulated/newest acquisitions cleanly alongside highest counts
  return out.sort((a, b) => b.count - a.count || (b.simCount - a.simCount) || a.title.localeCompare(b.title));
}

export function getClubTotalTitleCount(club: Club): number {
  const realTotal = (club.realTitles || []).reduce((s, t) => s + t.count, 0);
  const simTotal = (club.simulatedTitles || []).reduce((s, t) => s + t.count, 0);
  return realTotal + simTotal;
}
