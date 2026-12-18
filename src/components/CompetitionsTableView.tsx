import React, { useEffect, useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { Club, Player, PlayerSeasonStats, SeasonState } from '../types/game';
import {
  COUNTRIES,
  DIVISIONS,
  getPlayableCountries,
} from '../data/countriesAndLeagues';
import {
  getEffectiveCompetitionRules,
  REAL_COMPETITION_REGULATIONS_2027,
} from '../data/competitionFormats';
import { getCompetitionHistoricalStats } from '../data/historicalRecords';
import { formatDateBR } from '../utils/formatters';
import { soundEngine } from '../utils/soundEngine';
import {
  ACTIVE_ESTADUAIS_CONFIG,
  isClubWorldCupYear,
  isEuroSaudiCompetition,
  NATIONAL_CUPS_CONFIG,
  sortStandingsRows,
} from '../engine/seasonEngine';
import { ClubBadge } from './ClubBadge';
import { KnockoutBracketTree } from './KnockoutBracketTree';

const NATIONAL_SUPERCOPAS_CONFIG: { id: string; name: string; euro: boolean }[] = [
  { id: 'supercopa_brasil', name: 'Brasil - Supercopa Rei', euro: false },
  { id: 'supercopa_arg', name: 'Argentina - Supercopa Argentina', euro: false },
  { id: 'trofeo_campeones_arg', name: 'Argentina - Trofeo de Campeones', euro: false },
  { id: 'community_shield', name: 'Inglaterra - FA Community Shield', euro: true },
  { id: 'supercopa_esp', name: 'Espanha - Supercopa de España (4 clubes)', euro: true },
  { id: 'supercoppa_ita', name: 'Itália - Supercoppa Italiana (4 clubes)', euro: true },
  { id: 'dfl_supercup', name: 'Alemanha - DFL-Supercup', euro: true },
  { id: 'trophee_champions', name: 'França - Trophée des Champions', euro: true },
  { id: 'supertaca_por', name: 'Portugal - Supertaça Cândido de Oliveira', euro: true },
  { id: 'johan_cruyff_schaal', name: 'Países Baixos - Johan Cruyff Schaal', euro: true },
];

interface CompetitionsTableViewProps {
  currentClubId: string | null;
  clubs: Club[];
  players: Player[];
  seasonState: SeasonState;
  initialScope?: TopScope;
  initialCompetitionId?: string;
  onUpdateCustomRegulations?: (
    customRegulations: Record<string, Record<string, string | number | boolean>>
  ) => void;
  onClose?: () => void;
}

type TopScope = 'nacional' | 'internacional' | 'estadual' | 'regional';
type TournamentMode =
  | 'leagues'
  | 'national_cup'
  | 'regionais'
  | 'copa_brasil'
  | 'estadual_league'
  | 'libertadores'
  | 'pre_libertadores'
  | 'sul_americana'
  | 'recopa_sulamericana'
  | 'champions'
  | 'europa_league'
  | 'conference_league'
  | 'uefa_supercup'
  | 'intercontinental'
  | 'mundial';
type RegionalKey = 'copa_nordeste' | 'copa_verde' | 'copa_sul_sudeste';
type CupBoardKey = string;

const EIGHT_GROUPS = [
  'Grupo A',
  'Grupo B',
  'Grupo C',
  'Grupo D',
  'Grupo E',
  'Grupo F',
  'Grupo G',
  'Grupo H',
];

const STATE_CHAMPIONSHIPS: { code: string; name: string }[] = [
  { code: 'SP_A1', name: 'Paulista Série A1' },
  { code: 'SP_A2', name: 'Paulista Série A2' },
  { code: 'RJ', name: 'Carioca' },
  { code: 'MG', name: 'Mineiro' },
  { code: 'RS', name: 'Gaúcho' },
  { code: 'PR', name: 'Paranaense' },
  { code: 'BA', name: 'Baiano' },
  { code: 'CE', name: 'Cearense' },
  { code: 'PE', name: 'Pernambucano' },
  { code: 'SC', name: 'Catarinense' },
  { code: 'GO', name: 'Goiano' },
  { code: 'AC', name: 'Acreano' },
  { code: 'AL', name: 'Alagoano' },
  { code: 'AP', name: 'Amapaense' },
  { code: 'AM', name: 'Amazonense' },
  { code: 'DF', name: 'Brasiliense' },
  { code: 'ES', name: 'Capixaba' },
  { code: 'MA', name: 'Maranhense' },
  { code: 'MT', name: 'Matogrossense' },
  { code: 'MS', name: 'Sul-Matogrossense' },
  { code: 'PA', name: 'Paraense' },
  { code: 'PB', name: 'Paraibano' },
  { code: 'PI', name: 'Piauiense' },
  { code: 'RN', name: 'Potiguar' },
  { code: 'RO', name: 'Rondoniense' },
  { code: 'RR', name: 'Roraimense' },
  { code: 'SE', name: 'Sergipano' },
  { code: 'TO', name: 'Tocantinense' },
];

const REGIONAL_GROUPS_MAP: Record<RegionalKey, string[]> = {
  copa_nordeste: ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D'],
  copa_verde: ['Norte A', 'Norte B', 'Centro-Oeste A', 'Centro-Oeste B'],
  copa_sul_sudeste: ['Grupo A', 'Grupo B'],
};

const getRegionalTitle = (key: RegionalKey, yr: number): string => {
  if (key === 'copa_nordeste') return `Copa do Nordeste ${yr} (20 clubes)`;
  if (key === 'copa_verde') return `Copa Verde ${yr} · Norte + Centro-Oeste (24 clubes)`;
  return `Copa Sul-Sudeste ${yr} (12 clubes)`;
};

export const CompetitionsTableView: React.FC<CompetitionsTableViewProps> = ({
  currentClubId,
  clubs,
  players,
  seasonState,
  initialScope = 'nacional',
  initialCompetitionId,
  onUpdateCustomRegulations,
  onClose,
}) => {
  const americasYr = seasonState.americasYear || seasonState.seasonYear || 2027;
  const euroStartYr = seasonState.euroYear || 2026;
  const euroEndYr = seasonState.euroEndYear || 2027;
  const euroLabel = `${euroStartYr}/${String(euroEndYr).slice(-2)}`;
  const nextMundialYear = (() => {
    const rem = (americasYr - 2025) % 4;
    return rem === 0 ? americasYr : americasYr + (4 - rem);
  })();
  const initialClubObj = currentClubId ? clubs.find((c) => c.id === currentClubId) : null;
  const initialDiv = initialClubObj?.divisionId || 'bra_a';

  const [scope, setScope] = useState<TopScope>(initialScope);
  const [mode, setMode] = useState<TournamentMode>(
    initialScope === 'estadual'
      ? 'estadual_league'
      : initialScope === 'regional'
      ? 'regionais'
      : initialScope === 'internacional'
      ? 'libertadores'
      : 'leagues'
  );
  const [divisionId, setDivisionId] = useState(
    initialDiv === 'reserve_pool' ? 'bra_a' : initialDiv
  );
  const [selectedNationalCupId, setSelectedNationalCupId] = useState<string>('cup_eng');
  const [serieDGroup, setSerieDGroup] = useState<string>('Grupo A1');
  const [continentalGroup, setContinentalGroup] = useState<string>('Grupo A');
  const [regionalComp, setRegionalComp] = useState<RegionalKey>('copa_nordeste');
  const [regionalGroup, setRegionalGroup] = useState<string>('Grupo A');
  const [estadualSelection, setEstadualSelection] = useState<string>(() => {
    if (initialClubObj?.stateCode === 'SP') {
      const inA2 = (seasonState.standings['est_sp_a2'] || []).some(
        (r) => r.clubId === initialClubObj.id
      );
      return inA2 ? 'SP_A2' : 'SP_A1';
    }
    if (
      initialClubObj?.stateCode &&
      STATE_CHAMPIONSHIPS.some((s) => s.code === initialClubObj.stateCode)
    ) {
      return initialClubObj.stateCode;
    }
    return 'SP_A1';
  });
  const [estadualPhase, setEstadualPhase] = useState<'primeira' | 'mata_mata'>('primeira');
  const [cupBoard, setCupBoard] = useState<CupBoardKey>('copa_brasil');
  const [subTab, setSubTab] = useState<'table' | 'matches' | 'scorers' | 'rules'>('table');

  useEffect(() => {
    if (!initialCompetitionId) return;
    setSubTab('table');
    if (initialCompetitionId === 'copa_brasil') {
      setScope('nacional');
      setMode('copa_brasil');
      setCupBoard('copa_brasil');
    } else if (
      NATIONAL_SUPERCOPAS_CONFIG.some((s) => s.id === initialCompetitionId) ||
      NATIONAL_CUPS_CONFIG.some((c) => c.id === initialCompetitionId)
    ) {
      setScope('nacional');
      setMode('national_cup');
      setSelectedNationalCupId(initialCompetitionId);
      setCupBoard(initialCompetitionId);
    } else if (
      initialCompetitionId === 'libertadores' ||
      initialCompetitionId === 'pre_libertadores' ||
      initialCompetitionId === 'sul_americana' ||
      initialCompetitionId === 'recopa_sulamericana' ||
      initialCompetitionId === 'champions' ||
      initialCompetitionId === 'europa_league' ||
      initialCompetitionId === 'conference_league' ||
      initialCompetitionId === 'uefa_supercup' ||
      initialCompetitionId === 'intercontinental' ||
      initialCompetitionId === 'mundial'
    ) {
      setScope('internacional');
      setMode(initialCompetitionId);
      setCupBoard(
        ['libertadores', 'sul_americana', 'champions', 'europa_league', 'conference_league', 'mundial'].includes(
          initialCompetitionId
        )
          ? `${initialCompetitionId}_ko`
          : initialCompetitionId
      );
    } else if (
      initialCompetitionId === 'copa_nordeste' ||
      initialCompetitionId === 'copa_verde' ||
      initialCompetitionId === 'copa_sul_sudeste'
    ) {
      setScope('regional');
      setMode('regionais');
      setRegionalComp(initialCompetitionId);
      setRegionalGroup(REGIONAL_GROUPS_MAP[initialCompetitionId][0]);
      setCupBoard(`${initialCompetitionId}_ko`);
    } else if (initialCompetitionId.startsWith('est_')) {
      setScope('estadual');
      setMode('estadual_league');
      const code =
        initialCompetitionId === 'est_sp_a1'
          ? 'SP_A1'
          : initialCompetitionId === 'est_sp_a2'
          ? 'SP_A2'
          : initialCompetitionId.replace(/^est_/, '').toUpperCase();
      setEstadualSelection(code);
      setCupBoard(`${initialCompetitionId}_ko`);
    } else if (DIVISIONS.some((d) => d.id === initialCompetitionId)) {
      setScope('nacional');
      setMode('leagues');
      setDivisionId(initialCompetitionId);
      if (initialCompetitionId === 'bra_d') setCupBoard('bra_d_ko');
      else if (initialCompetitionId === 'bra_c') setCupBoard('bra_c_final');
    }
  }, [initialCompetitionId]);

  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const playersMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const playableLeagues = useMemo(() => {
    const playableCountryIds = new Set(getPlayableCountries().map((c) => c.id));
    return DIVISIONS.filter((d) => playableCountryIds.has(d.countryId)).map((d) => {
      const country = COUNTRIES.find((c) => c.id === d.countryId);
      return {
        ...d,
        label: `${country?.name || d.countryId} - ${d.name}`,
      };
    });
  }, []);

  const activeDiv =
    DIVISIONS.find((d) => d.id === divisionId) ||
    DIVISIONS.find((d) => d.id === 'bra_a')!;

  const handleScopeChange = (nextScope: TopScope) => {
    setScope(nextScope);
    setSubTab('table');
    if (nextScope === 'nacional') {
      setMode('leagues');
    } else if (nextScope === 'internacional') {
      setMode('libertadores');
      setCupBoard('libertadores_ko');
    } else if (nextScope === 'regional') {
      setMode('regionais');
      setCupBoard(`${regionalComp}_ko`);
    } else if (nextScope === 'estadual') {
      setMode('estadual_league');
      const codeId =
        estadualSelection === 'SP_A1'
          ? 'est_sp_a1'
          : estadualSelection === 'SP_A2'
          ? 'est_sp_a2'
          : `est_${estadualSelection.toLowerCase()}`;
      setCupBoard(`${codeId}_ko`);
    }
  };

  const handleRegionalChange = (key: RegionalKey) => {
    setRegionalComp(key);
    setRegionalGroup(REGIONAL_GROUPS_MAP[key][0]);
    setCupBoard(`${key}_ko`);
  };

  const serieDGroups = useMemo(() => {
    if (activeDiv?.id !== 'bra_d') return [];
    const set = new Set<string>();
    clubs
      .filter((c) => c.divisionId === 'bra_d' && c.groupName)
      .forEach((c) => c.groupName && set.add(c.groupName));
    return Array.from(set).sort(
      (a, b) => Number(a.replace(/\D/g, '')) - Number(b.replace(/\D/g, ''))
    );
  }, [clubs, activeDiv]);

  const estadualCompId =
    estadualSelection === 'SP_A1'
      ? 'est_sp_a1'
      : estadualSelection === 'SP_A2'
      ? 'est_sp_a2'
      : `est_${estadualSelection.toLowerCase()}`;

  const is8GroupContinental =
    mode === 'libertadores' ||
    mode === 'sul_americana' ||
    ((mode === 'europa_league' || mode === 'conference_league') &&
      (seasonState.standings[mode] || []).some((r) => Boolean(r.groupName)));

  const isSingleUefaLeague =
    mode === 'champions' ||
    ((mode === 'europa_league' || mode === 'conference_league') && !is8GroupContinental);

  const continentalGroupsAvailable = useMemo(() => {
    const targetComp = is8GroupContinental ? mode : 'libertadores';
    const raw = seasonState.standings[targetComp] || [];
    const set = new Set(raw.map((r) => r.groupName).filter(Boolean) as string[]);
    const list = EIGHT_GROUPS.filter((g) => set.has(g));
    return list.length > 0 ? list : ['Grupo A', 'Grupo B', 'Grupo C', 'Grupo D'];
  }, [seasonState.standings, is8GroupContinental, mode]);

  const tableRows = useMemo(() => {
    if (mode === 'regionais') {
      const raw = seasonState.standings[regionalComp] || [];
      return sortStandingsRows(raw.filter((r) => r.groupName === regionalGroup), clubsMap);
    }
    if (is8GroupContinental) {
      const raw = seasonState.standings[mode] || [];
      const targetGrp = continentalGroupsAvailable.includes(continentalGroup)
        ? continentalGroup
        : continentalGroupsAvailable[0];
      return sortStandingsRows(raw.filter((r) => r.groupName === targetGrp), clubsMap);
    }
    if (mode === 'mundial') {
      const raw = seasonState.standings['mundial'] || [];
      const targetGrp = EIGHT_GROUPS.includes(continentalGroup) ? continentalGroup : 'Grupo A';
      return sortStandingsRows(raw.filter((r) => r.groupName === targetGrp), clubsMap);
    }
    if (isSingleUefaLeague) {
      return sortStandingsRows(seasonState.standings[mode] || [], clubsMap);
    }
    if (
      mode === 'copa_brasil' ||
      mode === 'national_cup' ||
      mode === 'pre_libertadores' ||
      mode === 'intercontinental' ||
      mode === 'recopa_sulamericana' ||
      mode === 'uefa_supercup'
    ) {
      return [];
    }
    if (mode === 'estadual_league') {
      const liveRows = seasonState.standings[estadualCompId];
      if (liveRows && liveRows.length > 0) {
        return sortStandingsRows(liveRows, clubsMap);
      }
      const stateCodeMatch = estadualSelection.startsWith('SP') ? 'SP' : estadualSelection;
      const stateClubs = clubs
        .filter((c) => c.countryId === 'bra' && c.stateCode === stateCodeMatch)
        .sort((a, b) => b.reputation - a.reputation);
      return stateClubs.map((c) => ({
        clubId: c.id,
        divisionId: estadualCompId,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        form: [] as ('V' | 'E' | 'D')[],
      }));
    }
    if (!activeDiv) return [];
    const raw = seasonState.standings[activeDiv.id] || [];
    const filtered =
      activeDiv.id === 'bra_d' ? raw.filter((r) => r.groupName === serieDGroup) : raw;
    return sortStandingsRows(filtered, clubsMap);
  }, [
    mode,
    regionalComp,
    regionalGroup,
    is8GroupContinental,
    continentalGroup,
    continentalGroupsAvailable,
    activeDiv,
    seasonState.standings,
    serieDGroup,
    clubsMap,
    clubs,
    estadualSelection,
    estadualCompId,
  ]);

  const serieCQuadB = useMemo(
    () => sortStandingsRows(seasonState.standings['bra_c_qB'] || [], clubsMap),
    [seasonState.standings, clubsMap]
  );
  const serieCQuadC = useMemo(
    () => sortStandingsRows(seasonState.standings['bra_c_qC'] || [], clubsMap),
    [seasonState.standings, clubsMap]
  );

  const copaBrasilMatches = useMemo(() => {
    return seasonState.fixtures
      .filter((f) => f.competitionId === 'copa_brasil')
      .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date));
  }, [seasonState.fixtures]);

  const activeSingleCupMatches = useMemo(() => {
    const cid =
      mode === 'national_cup'
        ? selectedNationalCupId
        : mode === 'recopa_sulamericana' ||
          mode === 'uefa_supercup' ||
          mode === 'pre_libertadores' ||
          mode === 'intercontinental'
        ? mode
        : '';
    if (!cid) return [];
    return seasonState.fixtures
      .filter((f) => f.competitionId === cid)
      .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date));
  }, [seasonState.fixtures, mode, selectedNationalCupId]);

  const estadualKoMatches = useMemo(() => {
    const koId = `${estadualCompId}_ko`;
    return seasonState.fixtures
      .filter((f) => f.competitionId === koId)
      .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date));
  }, [seasonState.fixtures, estadualCompId]);

  const regionalKoMatches = useMemo(() => {
    const koId = `${regionalComp}_ko`;
    return seasonState.fixtures
      .filter((f) => f.competitionId === koId)
      .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date));
  }, [seasonState.fixtures, regionalComp]);

  const activeCompetitionId =
    mode === 'leagues'
      ? activeDiv.id
      : mode === 'national_cup'
      ? selectedNationalCupId
      : mode === 'estadual_league'
      ? estadualCompId
      : mode === 'regionais'
      ? regionalComp
      : mode;

  const activeFixturesAll = useMemo(() => {
    if (mode === 'copa_brasil') return copaBrasilMatches;
    if (
      mode === 'national_cup' ||
      mode === 'recopa_sulamericana' ||
      mode === 'uefa_supercup' ||
      mode === 'pre_libertadores' ||
      mode === 'intercontinental'
    ) {
      return activeSingleCupMatches;
    }
    if (mode === 'estadual_league') {
      return seasonState.fixtures.filter(
        (f) => f.competitionId === estadualCompId || f.competitionId === `${estadualCompId}_ko`
      );
    }
    if (mode === 'regionais') {
      return seasonState.fixtures.filter(
        (f) => f.competitionId === regionalComp || f.competitionId === `${regionalComp}_ko`
      );
    }
    if (is8GroupContinental) {
      return seasonState.fixtures.filter(
        (f) => f.competitionId === mode || f.competitionId === `${mode}_ko`
      );
    }
    if (mode === 'mundial') {
      return seasonState.fixtures.filter((f) => f.competitionId === 'mundial' || f.competitionId === 'mundial_ko');
    }
    if (isSingleUefaLeague) {
      return seasonState.fixtures.filter((f) => f.competitionId === mode || f.competitionId === `${mode}_ko`);
    }
    return seasonState.fixtures.filter((f) => f.competitionId === activeDiv.id);
  }, [
    mode,
    copaBrasilMatches,
    activeSingleCupMatches,
    estadualCompId,
    regionalComp,
    is8GroupContinental,
    isSingleUefaLeague,
    seasonState.fixtures,
    activeDiv.id,
  ]);

  const divisionMatches = useMemo(() => {
    if (mode === 'copa_brasil') return copaBrasilMatches.slice(0, 80);
    if (
      mode === 'national_cup' ||
      mode === 'recopa_sulamericana' ||
      mode === 'uefa_supercup' ||
      mode === 'pre_libertadores' ||
      mode === 'intercontinental'
    ) {
      return activeSingleCupMatches.slice(0, 80);
    }
    if (mode === 'regionais' || mode === 'estadual_league') {
      return activeFixturesAll
        .slice()
        .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date))
        .slice(0, 60);
    }
    if (is8GroupContinental || mode === 'mundial') {
      return activeFixturesAll
        .filter((f) => !f.groupName || f.groupName === continentalGroup)
        .slice(0, 60);
    }
    if (isSingleUefaLeague) return activeFixturesAll.slice(0, 60);
    return activeFixturesAll
      .filter((f) => activeDiv.id !== 'bra_d' || f.groupName === serieDGroup)
      .slice(0, 80);
  }, [
    mode,
    copaBrasilMatches,
    activeSingleCupMatches,
    activeFixturesAll,
    is8GroupContinental,
    continentalGroup,
    activeDiv.id,
    serieDGroup,
  ]);

  const cupMatches = useMemo(() => {
    return seasonState.fixtures
      .filter((f) => f.competitionId === cupBoard)
      .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date));
  }, [seasonState.fixtures, cupBoard]);

  const canonicalStatIds = useMemo(() => {
    if (activeCompetitionId === 'libertadores') {
      return ['libertadores', 'libertadores_ko', 'pre_libertadores'];
    }
    if (activeCompetitionId === 'sul_americana') {
      return ['sul_americana', 'sul_americana_ko'];
    }
    if (activeCompetitionId === 'champions') {
      return ['champions', 'champions_ko'];
    }
    if (activeCompetitionId === 'europa_league') {
      return ['europa_league', 'europa_league_ko'];
    }
    if (activeCompetitionId === 'conference_league') {
      return ['conference_league', 'conference_league_ko'];
    }
    if (activeCompetitionId === 'mundial') {
      return ['mundial', 'mundial_ko'];
    }
    if (activeCompetitionId === 'bra_c') {
      return ['bra_c', 'bra_c_qB', 'bra_c_qC', 'bra_c_final'];
    }
    if (activeCompetitionId === 'bra_d') {
      return ['bra_d', 'bra_d_ko'];
    }
    if (
      activeCompetitionId.startsWith('est_') ||
      activeCompetitionId === 'copa_nordeste' ||
      activeCompetitionId === 'copa_verde' ||
      activeCompetitionId === 'copa_sul_sudeste'
    ) {
      return [activeCompetitionId, `${activeCompetitionId}_ko`];
    }
    return [activeCompetitionId];
  }, [activeCompetitionId]);

  const activeCompetitionStatsList = useMemo(() => {
    const playedByClub = new Map<string, number>();
    const playedFixtures = activeFixturesAll.filter((f) => f.played);
    playedFixtures.forEach((fx) => {
      playedByClub.set(fx.homeClubId, (playedByClub.get(fx.homeClubId) || 0) + 1);
      playedByClub.set(fx.awayClubId, (playedByClub.get(fx.awayClubId) || 0) + 1);
    });

    const merged = new Map<string, PlayerSeasonStats>();
    const compStatsMap = seasonState.competitionPlayerStats || {};
    canonicalStatIds.forEach((cid) => {
      const bucket = compStatsMap[cid];
      if (!bucket) return;
      Object.values(bucket).forEach((st) => {
        const cur = merged.get(st.playerId);
        if (cur) {
          cur.goals += st.goals;
          cur.assists += st.assists;
          cur.yellowCards += st.yellowCards;
          cur.redCards += st.redCards;
          cur.matches += st.matches;
        } else {
          merged.set(st.playerId, { ...st });
        }
      });
    });

    // If competitionPlayerStats hasn't been populated yet (e.g. legacy save), reconstruct strictly from this competition's played fixtures
    if (merged.size === 0 && playedFixtures.length > 0) {
      const playerByNameAndClub = new Map<string, Player>();
      players.forEach((p) => {
        if (p.clubId) playerByNameAndClub.set(`${p.clubId}::${p.name}`, p);
      });
      playedFixtures.forEach((fx) => {
        (fx.events || []).forEach((ev) => {
          const scorer = playerByNameAndClub.get(`${ev.clubId}::${ev.playerName}`);
          if (scorer) {
            const cur = merged.get(scorer.id) || {
              playerId: scorer.id,
              clubId: ev.clubId,
              goals: 0,
              assists: 0,
              yellowCards: 0,
              redCards: 0,
              matches: playedByClub.get(ev.clubId) || 1,
            };
            if (ev.type === 'goal') cur.goals += 1;
            else if (ev.type === 'yellow') cur.yellowCards += 1;
            else if (ev.type === 'red') cur.redCards += 1;
            merged.set(scorer.id, cur);
          }
          if (ev.type === 'goal' && ev.assistName) {
            const assister = playerByNameAndClub.get(`${ev.clubId}::${ev.assistName}`);
            if (assister) {
              const curA = merged.get(assister.id) || {
                playerId: assister.id,
                clubId: ev.clubId,
                goals: 0,
                assists: 0,
                yellowCards: 0,
                redCards: 0,
                matches: playedByClub.get(ev.clubId) || 1,
              };
              curA.assists += 1;
              merged.set(assister.id, curA);
            }
          }
        });
      });
    }

    return Array.from(merged.values()).map((st) => {
      const clubMatches = playedByClub.get(st.clubId) || 0;
      const effectiveMatches =
        st.matches > 0
          ? st.matches
          : clubMatches > 0
          ? clubMatches
          : st.goals > 0 || st.assists > 0
          ? 1
          : 0;
      return {
        ...st,
        matches: effectiveMatches,
      };
    });
  }, [activeFixturesAll, canonicalStatIds, players, seasonState.competitionPlayerStats]);

  // Sidebar Box 1: Top 5 Scorers strictly for active competition
  const sidebarScorers = useMemo(() => {
    return activeCompetitionStatsList
      .filter((st) => st.goals > 0)
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.matches - b.matches)
      .slice(0, 5);
  }, [activeCompetitionStatsList]);

  // Sidebar Box 2: Top 5 Match Ratings strictly for active competition
  const sidebarBestRatings = useMemo(() => {
    return activeCompetitionStatsList
      .filter((st) => st.matches > 0)
      .map((st) => {
        const pl = playersMap.get(st.playerId);
        const rawRating = pl
          ? 6.4 +
            Math.min(
              2.4,
              (st.goals * 0.45 + st.assists * 0.3) / st.matches + (pl.morale - 65) / 80
            )
          : 6.5;
        return {
          ...st,
          rating: rawRating,
          player: pl,
        };
      })
      .filter((x) => x.player)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 5);
  }, [activeCompetitionStatsList, playersMap]);

  // Sidebar Box 3: Competition Statistics & History
  const sidebarHistoryStats = useMemo(() => {
    const played = activeFixturesAll.filter((f) => f.played);
    let totalGoals = 0;
    let bestDiff = 0;
    let biggestWinText = '(ainda não há goleadas)';

    played.forEach((fx) => {
      const hg = fx.homeGoals ?? 0;
      const ag = fx.awayGoals ?? 0;
      totalGoals += hg + ag;
      const diff = Math.abs(hg - ag);
      if (diff >= 3 && diff > bestDiff) {
        bestDiff = diff;
        const h = clubsMap.get(fx.homeClubId)?.shortName || fx.homeClubId;
        const a = clubsMap.get(fx.awayClubId)?.shortName || fx.awayClubId;
        biggestWinText = `${h} ${hg}x${ag} ${a}`;
      }
    });

    const avgGoals =
      played.length > 0
        ? `${(totalGoals / played.length).toFixed(2).replace('.', ',')} (${totalGoals} G/${played.length} J)`
        : '-- (0 G/0 J)';

    const historyStats = getCompetitionHistoricalStats(
      activeCompetitionId,
      clubs,
      seasonState.championRecords || []
    );

    return {
      avgGoals,
      biggestWinText,
      lastChampion: historyStats.lastChampionLabel,
      mostTitlesName: historyStats.mostTitlesName,
      mostTitlesClub: historyStats.mostTitlesClub,
      mostTitlesCount: historyStats.mostTitlesCount,
    };
  }, [activeFixturesAll, clubsMap, seasonState.championRecords, activeCompetitionId, clubs]);

  const topScorers = useMemo(() => {
    return activeCompetitionStatsList
      .filter((st) => st.goals > 0 || st.assists > 0)
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.matches - b.matches)
      .slice(0, 30);
  }, [activeCompetitionStatsList]);

  const getZoneIndicator = (posIndex: number, total: number, contextId: string) => {
    const pos = posIndex + 1;
    if (contextId === 'regionais') {
      if (pos <= 2) return { bar: 'border-l-4 border-l-blue-600', label: 'Mata-Mata' };
      return { bar: 'border-l-4 border-l-transparent', label: '' };
    }
    if (contextId === 'est_sp_a1') {
      if (pos <= 8) return { bar: 'border-l-4 border-l-blue-600', label: 'Quartas de Final' };
      if (total >= 10 && pos > total - 2) {
        return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento A2' };
      }
      return { bar: 'border-l-4 border-l-transparent', label: '' };
    }
    if (contextId === 'est_sp_a2') {
      if (pos <= 2) return { bar: 'border-l-4 border-l-emerald-500', label: 'Acesso A1 / Quartas' };
      if (pos <= 8) return { bar: 'border-l-4 border-l-sky-400', label: 'Quartas de Final' };
      if (total >= 10 && pos > total - 2) {
        return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento A3' };
      }
      return { bar: 'border-l-4 border-l-transparent', label: '' };
    }
    if (contextId.startsWith('est_')) {
      if (pos <= 4) return { bar: 'border-l-4 border-l-blue-600', label: 'Semifinais' };
      return { bar: 'border-l-4 border-l-transparent', label: '' };
    }
    if (
      contextId === 'libertadores' ||
      contextId === 'sul_americana' ||
      contextId === 'mundial' ||
      ((contextId === 'europa_league' || contextId === 'conference_league') && is8GroupContinental)
    ) {
      if (pos <= 2) return { bar: 'border-l-4 border-l-blue-600', label: 'Classificado' };
      if (contextId === 'libertadores' && pos === 3) {
        return { bar: 'border-l-4 border-l-amber-500', label: 'Playoff Sul-Americana' };
      }
      return { bar: 'border-l-4 border-l-transparent', label: '' };
    }
    if (
      contextId === 'champions' ||
      contextId === 'europa_league' ||
      contextId === 'conference_league'
    ) {
      if (pos <= 8) return { bar: 'border-l-4 border-l-blue-600', label: 'Oitavas de Final' };
      if (pos <= 24) return { bar: 'border-l-4 border-l-amber-500', label: 'Playoffs 16-avos' };
      return { bar: 'border-l-4 border-l-red-600', label: 'Eliminado' };
    }
    if (contextId === 'bra_a') {
      if (pos <= 4) return { bar: 'border-l-4 border-l-blue-600', label: 'Libertadores' };
      if (pos <= 6) return { bar: 'border-l-4 border-l-sky-400', label: 'Pré-Liberta' };
      if (pos <= 12) return { bar: 'border-l-4 border-l-amber-500', label: 'Sul-Americana' };
      if (pos > total - 4) return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
    } else if (contextId === 'eng_1' || contextId === 'esp_1') {
      if (pos <= 5) return { bar: 'border-l-4 border-l-blue-600', label: 'Champions League' };
      if (pos <= 7) return { bar: 'border-l-4 border-l-sky-400', label: 'Europa League' };
      if (pos === 8) return { bar: 'border-l-4 border-l-amber-500', label: 'Conference League' };
      if (pos > total - 3) return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
    } else if (contextId === 'ita_1' || contextId === 'ger_1' || contextId === 'fra_1') {
      if (pos <= 4) return { bar: 'border-l-4 border-l-blue-600', label: 'Champions League' };
      if (pos <= 6) return { bar: 'border-l-4 border-l-sky-400', label: 'Europa League' };
      if (pos === 7) return { bar: 'border-l-4 border-l-amber-500', label: 'Conference League' };
      if (pos > total - 3) return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
    } else if (contextId === 'por_1') {
      if (pos <= 2) return { bar: 'border-l-4 border-l-blue-600', label: 'Champions League' };
      if (pos <= 4) return { bar: 'border-l-4 border-l-sky-400', label: 'Europa League' };
      if (pos === 5) return { bar: 'border-l-4 border-l-amber-500', label: 'Conference League' };
      if (pos > total - 3) return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
    } else if (contextId === 'eur_1') {
      if (pos <= 12) return { bar: 'border-l-4 border-l-blue-600', label: 'Champions League' };
      if (pos <= 18) return { bar: 'border-l-4 border-l-sky-400', label: 'Europa League' };
      if (pos <= 20) return { bar: 'border-l-4 border-l-amber-500', label: 'Conference League' };
      if (activeDiv && activeDiv.relegationSpots > 0 && pos > total - activeDiv.relegationSpots) {
        return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
      }
    } else if (contextId === 'arg_1') {
      if (pos <= 5) return { bar: 'border-l-4 border-l-blue-600', label: 'Libertadores' };
      if (pos <= 7) return { bar: 'border-l-4 border-l-sky-400', label: 'Pré-Liberta' };
      if (pos <= 13) return { bar: 'border-l-4 border-l-amber-500', label: 'Sul-Americana' };
      if (activeDiv && activeDiv.relegationSpots > 0 && pos > total - activeDiv.relegationSpots) {
        return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
      }
    } else if (
      contextId === 'col_1' ||
      contextId === 'uru_1' ||
      contextId === 'ecu_1' ||
      contextId === 'chi_1'
    ) {
      if (pos <= 2) return { bar: 'border-l-4 border-l-blue-600', label: 'Libertadores' };
      if (pos <= 4) return { bar: 'border-l-4 border-l-sky-400', label: 'Pré-Liberta' };
      if (pos <= 7) return { bar: 'border-l-4 border-l-amber-500', label: 'Sul-Americana' };
      if (activeDiv && activeDiv.relegationSpots > 0 && pos > total - activeDiv.relegationSpots) {
        return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
      }
    } else if (
      contextId === 'par_1' ||
      contextId === 'per_1' ||
      contextId === 'bol_1' ||
      contextId === 'ven_1'
    ) {
      if (pos <= 2) return { bar: 'border-l-4 border-l-blue-600', label: 'Libertadores' };
      if (pos === 3) return { bar: 'border-l-4 border-l-sky-400', label: 'Pré-Liberta' };
      if (pos <= 5) return { bar: 'border-l-4 border-l-amber-500', label: 'Sul-Americana' };
      if (activeDiv && activeDiv.relegationSpots > 0 && pos > total - activeDiv.relegationSpots) {
        return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
      }
    } else if (contextId === 'bra_b') {
      if (pos <= 4) return { bar: 'border-l-4 border-l-emerald-500', label: 'Acesso' };
      if (pos > total - 4) return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
    } else if (contextId === 'bra_c') {
      if (pos <= 8) return { bar: 'border-l-4 border-l-emerald-500', label: 'Quadrangular' };
      if (pos >= total - 3) return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
    } else if (contextId === 'bra_d') {
      if (pos <= 4) return { bar: 'border-l-4 border-l-blue-600', label: 'Mata-Mata' };
    } else if (activeDiv) {
      if (activeDiv.promotionSpots > 0 && pos <= activeDiv.promotionSpots) {
        return { bar: 'border-l-4 border-l-emerald-500', label: 'Acesso' };
      }
      if (activeDiv.relegationSpots > 0 && pos > total - activeDiv.relegationSpots) {
        return { bar: 'border-l-4 border-l-red-600', label: 'Rebaixamento' };
      }
    }
    return { bar: 'border-l-4 border-l-transparent', label: '' };
  };

  const yr = isEuroSaudiCompetition(activeCompetitionId) ? euroLabel : String(americasYr);

  const activeEstadualName =
    STATE_CHAMPIONSHIPS.find((s) => s.code === estadualSelection)?.name || estadualSelection;

  const matchedSupercopa = NATIONAL_SUPERCOPAS_CONFIG.find((s) => s.id === selectedNationalCupId);
  const activeNationalCupName = matchedSupercopa
    ? `${matchedSupercopa.name.replace(/^[^-]+-\s*/, '')} ${matchedSupercopa.euro ? euroLabel : americasYr}`
    : NATIONAL_CUPS_CONFIG.find((c) => c.id === selectedNationalCupId)?.name || `Copa Nacional ${yr}`;

  const activeTableTitle =
    mode === 'regionais'
      ? `${getRegionalTitle(regionalComp, americasYr)} · ${regionalGroup}`
      : mode === 'copa_brasil'
      ? `Copa do Brasil ${americasYr} · 126 Clubes · Fase ${seasonState.copaBrasilStage || 1}ª/9`
      : mode === 'national_cup'
      ? `${activeNationalCupName} · Mata-Mata`
      : mode === 'recopa_sulamericana'
      ? `Recopa Sul-Americana ${americasYr} · Final`
      : mode === 'uefa_supercup'
      ? `Supercopa da UEFA ${euroLabel} · Final`
      : mode === 'estadual_league'
      ? `Campeonato ${activeEstadualName} ${americasYr} · ${
          estadualPhase === 'primeira' ? 'Primeira Fase' : 'Mata-Mata Estadual'
        }`
      : mode === 'libertadores'
      ? `Copa Libertadores ${americasYr} · ${continentalGroup}`
      : mode === 'pre_libertadores'
      ? `Pré-Libertadores CONMEBOL ${americasYr} · Fase ${Math.min(3, seasonState.preLibertadoresStage || 1)}/3`
      : mode === 'sul_americana'
      ? `Copa Sul-Americana ${americasYr} · ${continentalGroup}`
      : mode === 'europa_league'
      ? is8GroupContinental
        ? `UEFA Europa League ${euroLabel} · ${continentalGroup}`
        : `UEFA Europa League ${euroLabel} · Fase de Liga (36 clubes)`
      : mode === 'conference_league'
      ? is8GroupContinental
        ? `UEFA Conference League ${euroLabel} · ${continentalGroup}`
        : `UEFA Conference League ${euroLabel} · Fase de Liga (36 clubes)`
      : mode === 'champions'
      ? `UEFA Champions League ${euroLabel} · Fase de Liga (36 clubes)`
      : mode === 'intercontinental'
      ? `Copa Intercontinental da FIFA ${americasYr}`
      : mode === 'mundial'
      ? `Mundial de Clubes FIFA ${isClubWorldCupYear(americasYr) ? americasYr : nextMundialYear} · ${continentalGroup}`
      : `${activeDiv?.name || ''}${activeDiv?.id === 'bra_d' ? ` · ${serieDGroup}` : ''} · ${yr}`;

  const inlineTableKoInfo = useMemo(() => {
    if (
      mode === 'libertadores' ||
      mode === 'sul_americana' ||
      mode === 'champions' ||
      mode === 'europa_league' ||
      mode === 'conference_league' ||
      mode === 'mundial'
    ) {
      const koId = `${mode}_ko`;
      const fx = seasonState.fixtures
        .filter((f) => f.competitionId === koId)
        .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date));
      if (fx.length === 0) return null;
      return {
        koId,
        fixtures: fx,
        standings: seasonState.standings[mode],
        title: activeTableTitle.split(' · ')[0],
        subtitle: 'Chaveamento Mata-Mata',
      };
    }
    if (mode === 'leagues' && (activeDiv?.id === 'bra_d' || activeDiv?.id === 'bra_c')) {
      const koId = activeDiv.id === 'bra_d' ? 'bra_d_ko' : 'bra_c_final';
      const fx = seasonState.fixtures
        .filter((f) => f.competitionId === koId)
        .sort((a, b) => b.round - a.round || a.date.localeCompare(b.date));
      if (fx.length === 0) return null;
      return {
        koId,
        fixtures: fx,
        standings: seasonState.standings[activeDiv.id],
        title: `${activeDiv.name} ${americasYr}`,
        subtitle: activeDiv.id === 'bra_d' ? 'Mata-Mata & Playoffs' : 'Final Série C',
      };
    }
    return null;
  }, [mode, activeDiv, seasonState.fixtures, seasonState.standings, activeTableTitle, americasYr]);

  const activeContextId =
    mode === 'leagues'
      ? activeDiv?.id || 'bra_a'
      : mode === 'estadual_league'
      ? estadualCompId
      : mode;

  const hasRelegationZone = useMemo(() => {
    if (activeContextId === 'bra_d' || activeContextId === 'regionais') return false;
    if (
      activeContextId === 'libertadores' ||
      activeContextId === 'sul_americana' ||
      activeContextId === 'mundial'
    ) {
      return false;
    }
    if (activeContextId.startsWith('est_') && activeContextId !== 'est_sp_a1' && activeContextId !== 'est_sp_a2') {
      return false;
    }
    if (mode === 'leagues' && activeDiv && activeDiv.relegationSpots === 0) return false;
    return true;
  }, [activeContextId, mode, activeDiv]);

  return (
    <div className="ps2-panel rounded-sm shadow-2xl overflow-hidden">
      {/* PS2 BROADCAST TOP BAR */}
      <div className="ps2-header-bar px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          {(
            [
              ['nacional', 'nacional'],
              ['internacional', 'internacional'],
              ['estadual', 'estadual'],
              ['regional', 'regional'],
            ] as [TopScope, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                soundEngine.playTabSwitch();
                handleScopeChange(id);
              }}
              className={`px-3 py-1 text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer rounded-sm ${
                scope === id
                  ? 'ps2-action-primary'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
            TEMPORADA {yr}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuBack();
                onClose();
              }}
              className="h-6 px-2.5 flex items-center justify-center rounded-sm border border-slate-500 bg-slate-900 text-xs font-bold text-slate-200 hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Fechar tabelas"
            >
              Fechar
            </button>
          )}
        </div>
      </div>

      {/* MAIN CONSOLE WORKSPACE */}
      <div className="p-3 sm:p-4 space-y-3 club-workspace-bg">
        {/* Crowned Champions Strip */}
        {(seasonState.championRecords || []).length > 0 && (
          <div className="ps2-panel-dark rounded-sm px-3 py-2 flex flex-wrap items-center gap-3 text-xs text-white">
            <span className="inline-flex items-center gap-1 font-bold text-amber-300 shrink-0">
              <Trophy className="h-3.5 w-3.5" />
              Campeões:
            </span>
            <div className="flex flex-wrap gap-3">
              {(seasonState.championRecords || []).map((rec) => {
                const c = clubsMap.get(rec.clubId);
                return (
                  <span key={rec.competitionId} className="inline-flex items-center gap-1.5">
                    {c && <ClubBadge crest={c.crest} shortName={c.shortName} clubId={c.id} size={16} />}
                    <strong>{c?.name}</strong>
                    <span className="club-text-secondary">({rec.competitionName})</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Top Controls + Clean 4-Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Competition Selector */}
            {scope === 'nacional' && (
              <select
                value={
                  mode === 'copa_brasil'
                    ? 'cup:copa_brasil'
                    : mode === 'national_cup'
                    ? `cup:${selectedNationalCupId}`
                    : divisionId
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'cup:copa_brasil') {
                    setMode('copa_brasil');
                    setCupBoard('copa_brasil');
                  } else if (val.startsWith('cup:')) {
                    const cid = val.slice(4);
                    setMode('national_cup');
                    setSelectedNationalCupId(cid);
                    setCupBoard(cid);
                  } else {
                    setMode('leagues');
                    setDivisionId(val);
                    if (val === 'bra_d') setCupBoard('bra_d_ko');
                    else if (val === 'bra_c') setCupBoard('bra_c_final');
                  }
                }}
                className="min-w-[240px] rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
              >
                <optgroup label="Ligas Nacionais">
                  {playableLeagues.map((lg) => (
                    <option key={lg.id} value={lg.id}>
                      {lg.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Copas Nacionais &amp; Supercopas">
                  <option value="cup:copa_brasil">Brasil - Copa do Brasil {americasYr} (126 Clubes)</option>
                  {NATIONAL_SUPERCOPAS_CONFIG.map((sup) => (
                    <option key={sup.id} value={`cup:${sup.id}`}>
                      {sup.name} {sup.euro ? euroLabel : americasYr}
                    </option>
                  ))}
                  {NATIONAL_CUPS_CONFIG.map((cup) => (
                    <option key={cup.id} value={`cup:${cup.id}`}>
                      {cup.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            )}

            {scope === 'internacional' && (
              <select
                value={mode}
                onChange={(e) => {
                  const m = e.target.value as TournamentMode;
                  setMode(m);
                  if (m === 'libertadores') setCupBoard('libertadores_ko');
                  if (m === 'pre_libertadores') setCupBoard('pre_libertadores');
                  if (m === 'sul_americana') setCupBoard('sul_americana_ko');
                  if (m === 'recopa_sulamericana') setCupBoard('recopa_sulamericana');
                  if (m === 'champions') setCupBoard('champions_ko');
                  if (m === 'europa_league') setCupBoard('europa_league_ko');
                  if (m === 'conference_league') setCupBoard('conference_league_ko');
                  if (m === 'uefa_supercup') setCupBoard('uefa_supercup');
                  if (m === 'intercontinental') setCupBoard('intercontinental');
                  if (m === 'mundial') setCupBoard('mundial_ko');
                }}
                className="min-w-[260px] rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
              >
                <option value="libertadores">CONMEBOL - Libertadores {americasYr} (32 clubes)</option>
                <option value="pre_libertadores">CONMEBOL - Pré-Libertadores {americasYr}</option>
                <option value="sul_americana">CONMEBOL - Sul-Americana {americasYr} (32 clubes)</option>
                <option value="recopa_sulamericana">CONMEBOL - Recopa Sul-Americana {americasYr}</option>
                <option value="champions">UEFA - Champions League {euroLabel} (36 clubes)</option>
                <option value="europa_league">UEFA - Europa League {euroLabel} (36 clubes)</option>
                <option value="conference_league">UEFA - Conference League {euroLabel} (36 clubes)</option>
                <option value="uefa_supercup">UEFA - Supercopa da Europa {euroLabel}</option>
                <option value="intercontinental">FIFA - Copa Intercontinental {americasYr}</option>
                <option value="mundial">
                  FIFA - Mundial de Clubes {isClubWorldCupYear(americasYr) ? americasYr : `(Próx. ${nextMundialYear})`}
                </option>
              </select>
            )}

            {scope === 'regional' && (
              <select
                value={regionalComp}
                onChange={(e) => handleRegionalChange(e.target.value as RegionalKey)}
                className="min-w-[230px] rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
              >
                <option value="copa_nordeste">Brasil - Copa do Nordeste {americasYr}</option>
                <option value="copa_verde">Brasil - Copa Verde {americasYr} (Norte + CO)</option>
                <option value="copa_sul_sudeste">Brasil - Copa Sul-Sudeste {americasYr}</option>
              </select>
            )}

            {scope === 'estadual' && (
              <>
                <select
                  value={estadualSelection}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEstadualSelection(val);
                    setMode('estadual_league');
                    const nextId =
                      val === 'SP_A1'
                        ? 'est_sp_a1'
                        : val === 'SP_A2'
                        ? 'est_sp_a2'
                        : `est_${val.toLowerCase()}`;
                    setCupBoard(`${nextId}_ko`);
                  }}
                  className="min-w-[230px] rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
                >
                  {STATE_CHAMPIONSHIPS.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.name} ({st.code})
                    </option>
                  ))}
                </select>

                <select
                  value={estadualPhase}
                  onChange={(e) => setEstadualPhase(e.target.value as 'primeira' | 'mata_mata')}
                  className="rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
                >
                  <option value="primeira">Primeira Fase</option>
                  <option value="mata_mata">Mata-Mata Estadual</option>
                </select>
              </>
            )}

            {/* Optional Group Selector */}
            {mode === 'leagues' && activeDiv.id === 'bra_d' && serieDGroups.length > 0 && (
              <select
                value={serieDGroup}
                onChange={(e) => setSerieDGroup(e.target.value)}
                className="rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
              >
                {serieDGroups.map((grp) => (
                  <option key={grp} value={grp}>
                    {grp}
                  </option>
                ))}
              </select>
            )}

            {mode === 'regionais' && (
              <select
                value={regionalGroup}
                onChange={(e) => setRegionalGroup(e.target.value)}
                className="rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
              >
                {REGIONAL_GROUPS_MAP[regionalComp].map((grp) => (
                  <option key={grp} value={grp}>
                    {grp}
                  </option>
                ))}
              </select>
            )}

            {(is8GroupContinental || mode === 'mundial') && (
              <select
                value={continentalGroup}
                onChange={(e) => setContinentalGroup(e.target.value)}
                className="rounded-sm border border-slate-500 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-sm"
              >
                {(is8GroupContinental ? continentalGroupsAvailable : EIGHT_GROUPS).map((grp) => (
                  <option key={grp} value={grp}>
                    {grp}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Unified 4-Tab Bar */}
          <div className="ps2-panel-dark flex flex-wrap items-center gap-1 rounded-sm p-0.5">
            {(
              [
                ['table', 'Classificação'],
                ['matches', 'Chave & Jogos'],
                ['scorers', 'Artilharia'],
                ['rules', 'Regulamento'],
              ] as [typeof subTab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  soundEngine.playTabSwitch();
                  setSubTab(id);
                }}
                className={`px-3 py-1 text-xs font-extrabold uppercase tracking-wider rounded-sm transition-colors cursor-pointer ${
                  subTab === id
                    ? 'ps2-action-gold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* TWO-COLUMN BRASFOOT LAYOUT: LEFT TABLE + RIGHT STATS SIDEBAR */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 items-start">
          {/* LEFT MAIN PANEL */}
          <div className="lg:col-span-8 space-y-3">

            {subTab === 'table' && mode === 'copa_brasil' && (
              <div className="border club-border-accent club-card p-3 space-y-3 text-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
                  <div>
                    <p className="text-sm font-bold">{activeTableTitle}</p>
                    <p className="text-[11px] text-slate-300">
                      Fases 1–4 jogo único · Fases 5–8 ida e volta · Final única ·{' '}
                      <strong className="club-text-accent">2 vagas para a Libertadores (Campeão e Vice)</strong>
                    </p>
                    {seasonState.copaBrasilViceClubId && (
                      <p className="text-[11px] text-amber-300 font-semibold mt-0.5">
                        Vice-Campeão classificado à Pré-Libertadores:{' '}
                        {clubsMap.get(seasonState.copaBrasilViceClubId)?.name}
                      </p>
                    )}
                  </div>
                  <span className="font-mono text-xs text-amber-300 font-bold">
                    126 participantes
                  </span>
                </div>
                {copaBrasilMatches.length > 0 && (
                  <KnockoutBracketTree
                    fixtures={copaBrasilMatches}
                    clubsMap={clubsMap}
                    currentClubId={currentClubId}
                    competitionTitle={`Copa do Brasil ${americasYr}`}
                    subtitle="Chaveamento Rumo ao Título"
                    competitionId="copa_brasil"
                    copaBrasilEntrants={seasonState.copaBrasilEntrants}
                    allClubs={clubs}
                  />
                )}
                <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2 max-h-[420px] overflow-y-auto pr-1">
                  {copaBrasilMatches.map((fx) => {
                    const h = clubsMap.get(fx.homeClubId);
                    const a = clubsMap.get(fx.awayClubId);
                    const involvesUser =
                      currentClubId &&
                      (fx.homeClubId === currentClubId || fx.awayClubId === currentClubId);
                    return (
                      <div
                        key={fx.id}
                        className={`flex items-center justify-between px-2.5 py-1.5 text-xs gap-2 border ${
                          involvesUser
                            ? 'club-border-accent club-bg-soft text-white ring-1 ring-inset ring-amber-400/70'
                            : 'border-slate-300 bg-[#F1F5F9] text-[#0F172A]'
                        }`}
                      >
                        <span className="font-mono text-[10px] font-bold w-16 shrink-0">
                          {formatDateBR(fx.date).slice(0, 5)} · {fx.round}ªF
                        </span>
                        <span className="truncate font-semibold flex-1 text-right">{h?.name}</span>
                        <span className="font-mono font-bold px-1.5 shrink-0">
                          {fx.played ? `${fx.homeGoals}-${fx.awayGoals}` : 'x'}
                        </span>
                        <span className="truncate font-semibold flex-1">{a?.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {subTab === 'table' &&
              (mode === 'national_cup' ||
                mode === 'recopa_sulamericana' ||
                mode === 'uefa_supercup' ||
                mode === 'pre_libertadores' ||
                mode === 'intercontinental') && (
                <div className="border club-border-accent club-card p-3 space-y-3 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
                    <div>
                      <p className="text-sm font-bold">{activeTableTitle}</p>
                      <p className="text-[11px] text-slate-300">
                        {mode === 'pre_libertadores'
                          ? '4 vencedores da Fase Final avançam aos Grupos da Libertadores · Eliminados vão à Sul-Americana'
                          : mode === 'intercontinental'
                          ? 'Jogo único: Campeão MLS x Campeão Libertadores · Campeão Saudi Pro League x Campeão Champions → Final Única'
                          : 'Confrontos eliminatórios em jogo único oficial'}
                      </p>
                    </div>
                  </div>
                  {activeSingleCupMatches.length > 0 && (
                    <KnockoutBracketTree
                      fixtures={activeSingleCupMatches}
                      clubsMap={clubsMap}
                      currentClubId={currentClubId}
                      competitionTitle={activeTableTitle.split(' · ')[0]}
                      subtitle="Chaveamento Eliminatório"
                      competitionId={mode === 'national_cup' ? selectedNationalCupId : mode}
                      preLibertadoresF2Seeds={seasonState.preLibertadoresF2Seeds}
                    />
                  )}
                  <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2 max-h-[420px] overflow-y-auto pr-1">
                    {activeSingleCupMatches.length === 0 ? (
                      <p className="col-span-2 py-8 text-center text-xs text-slate-300">
                        Nenhum confronto agendado para esta competição ainda neste save.
                      </p>
                    ) : (
                      activeSingleCupMatches.map((fx) => {
                        const h = clubsMap.get(fx.homeClubId);
                        const a = clubsMap.get(fx.awayClubId);
                        const involvesUser =
                          currentClubId &&
                          (fx.homeClubId === currentClubId || fx.awayClubId === currentClubId);
                        return (
                          <div
                            key={fx.id}
                            className={`flex items-center justify-between px-2.5 py-1.5 text-xs gap-2 border ${
                              involvesUser
                                ? 'club-border-accent club-bg-soft text-white ring-1 ring-inset ring-amber-400/70'
                                : 'border-slate-300 bg-[#F1F5F9] text-[#0F172A]'
                            }`}
                          >
                            <span className="font-mono text-[10px] font-bold w-24 truncate shrink-0">
                              {formatDateBR(fx.date).slice(0, 5)} · {fx.roundLabel}
                            </span>
                            <span className="truncate font-semibold flex-1 text-right">{h?.name}</span>
                            <span className="font-mono font-bold px-1.5 shrink-0">
                              {fx.played ? `${fx.homeGoals}-${fx.awayGoals}` : 'x'}
                            </span>
                            <span className="truncate font-semibold flex-1">{a?.name}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

            {subTab === 'table' &&
              mode !== 'copa_brasil' &&
              mode !== 'national_cup' &&
              mode !== 'recopa_sulamericana' &&
              mode !== 'uefa_supercup' &&
              mode !== 'pre_libertadores' &&
              mode !== 'intercontinental' && (
              <>
                {mode === 'estadual_league' && estadualPhase === 'mata_mata' && (
                  <div className="border club-border-accent club-card p-3 space-y-2 text-white">
                    <p className="text-xs font-bold text-amber-300">
                      Mata-Mata Estadual · {activeEstadualName} {americasYr}
                    </p>
                    {estadualKoMatches.length > 0 ? (
                      <>
                        <KnockoutBracketTree
                          fixtures={estadualKoMatches}
                          clubsMap={clubsMap}
                          currentClubId={currentClubId}
                          competitionTitle={`${activeEstadualName} ${americasYr}`}
                          subtitle="Fase Final Estadual"
                          competitionId={`${estadualCompId}_ko`}
                          standings={seasonState.standings[estadualCompId]}
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                          {estadualKoMatches.map((fx) => {
                            const h = clubsMap.get(fx.homeClubId);
                            const a = clubsMap.get(fx.awayClubId);
                            return (
                              <div
                                key={fx.id}
                                className="flex items-center justify-between bg-[#F1F5F9] text-[#0F172A] px-2.5 py-2 gap-2"
                              >
                                <span className="text-[10px] font-bold text-slate-800 w-24 truncate shrink-0">
                                  {fx.roundLabel}
                                </span>
                                <span className="truncate flex-1 text-right font-semibold">
                                  {h?.shortName}
                                </span>
                                <span className="font-mono font-bold px-1.5">
                                  {fx.played ? `${fx.homeGoals}-${fx.awayGoals}` : 'x'}
                                </span>
                                <span className="truncate flex-1 font-semibold">
                                  {a?.shortName}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    ) : tableRows.length >= 4 ? (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                        {(estadualSelection.startsWith('SP') && tableRows.length >= 8
                          ? [
                              { label: 'Quartas 1 (1ºx8º)', h: clubsMap.get(tableRows[0]?.clubId), a: clubsMap.get(tableRows[7]?.clubId) },
                              { label: 'Quartas 2 (4ºx5º)', h: clubsMap.get(tableRows[3]?.clubId), a: clubsMap.get(tableRows[4]?.clubId) },
                              { label: 'Quartas 3 (2ºx7º)', h: clubsMap.get(tableRows[1]?.clubId), a: clubsMap.get(tableRows[6]?.clubId) },
                              { label: 'Quartas 4 (3ºx6º)', h: clubsMap.get(tableRows[2]?.clubId), a: clubsMap.get(tableRows[5]?.clubId) },
                            ]
                          : [
                              { label: 'Semifinal 1 (1ºx4º)', h: clubsMap.get(tableRows[0]?.clubId), a: clubsMap.get(tableRows[3]?.clubId) },
                              { label: 'Semifinal 2 (2ºx3º)', h: clubsMap.get(tableRows[1]?.clubId), a: clubsMap.get(tableRows[2]?.clubId) },
                            ]
                        )
                          .filter((pair) => pair.h && pair.a && pair.h.id !== pair.a.id)
                          .map((pair) => (
                            <div
                              key={pair.label}
                              className="flex items-center justify-between bg-[#F1F5F9] text-[#0F172A] px-2.5 py-2 gap-2"
                            >
                              <span className="text-[10px] font-bold text-slate-800 w-24 shrink-0">
                                {pair.label}
                              </span>
                              <span className="truncate flex-1 text-right font-semibold">
                                {pair.h?.shortName}
                              </span>
                              <span className="font-mono font-bold px-1.5">x</span>
                              <span className="truncate flex-1 font-semibold">
                                {pair.a?.shortName}
                              </span>
                            </div>
                          ))}
                      </div>
                    ) : null}
                  </div>
                )}

                <div className="border border-slate-800 bg-[#F1F5F9] overflow-x-auto shadow">
                  {tableRows.length === 0 ? (
                    <p className="p-8 text-center text-xs font-semibold text-slate-700">
                      {mode === 'mundial' && !isClubWorldCupYear(americasYr)
                        ? `O Mundial de Clubes FIFA acontece de 4 em 4 anos (32 clubes em 8 grupos). Próxima edição oficial: ${nextMundialYear}.`
                        : 'Tabela ainda não inicializada para este torneio neste save.'}
                    </p>
                  ) : (
                    <table className="w-full border-collapse text-left text-xs text-[#0F172A]">
                      <thead>
                        <tr className="ps2-header-bar text-white font-bold">
                          <th className="w-8 px-2 py-1.5 text-center">#</th>
                          <th className="px-2 py-1.5">Clube</th>
                          <th className="w-9 px-1.5 py-1.5 text-center">PG</th>
                          <th className="w-8 px-1.5 py-1.5 text-center">J</th>
                          <th className="w-8 px-1.5 py-1.5 text-center">V</th>
                          <th className="w-8 px-1.5 py-1.5 text-center">E</th>
                          <th className="w-8 px-1.5 py-1.5 text-center">D</th>
                          <th className="w-9 px-1.5 py-1.5 text-center">GP</th>
                          <th className="w-9 px-1.5 py-1.5 text-center">GC</th>
                          <th className="w-9 px-1.5 py-1.5 text-center">SG</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tableRows.map((row, idx) => {
                          const club = clubsMap.get(row.clubId);
                          if (!club) return null;
                          const zone = getZoneIndicator(idx, tableRows.length, activeContextId);
                          const sg = row.goalsFor - row.goalsAgainst;
                          const isUser = club.id === currentClubId;

                          return (
                            <tr
                              key={row.clubId}
                              style={
                                isUser
                                  ? {
                                      backgroundColor: 'color-mix(in srgb, var(--club-primary) 20%, #FFFFFF)',
                                    }
                                  : undefined
                              }
                              className={`border-b border-slate-300 ${zone.bar} ${
                                isUser
                                  ? 'font-bold text-[#090D16]'
                                  : idx % 2 === 0
                                  ? 'bg-white hover:bg-slate-100'
                                  : 'bg-[#E2E8F0] hover:bg-slate-100'
                              }`}
                            >
                              <td className="px-2 py-1 text-center font-mono font-bold tabular-nums">
                                {idx + 1}
                              </td>
                              <td className="px-2 py-1">
                                <div className="flex items-center gap-2">
                                  <ClubBadge
                                    crest={club.crest}
                                    shortName={club.shortName}
                                    clubId={club.id}
                                    size={18}
                                  />
                                  <span className="truncate font-semibold">{club.name}</span>
                                </div>
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono font-bold tabular-nums">
                                {row.points}
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono tabular-nums">
                                {row.played}
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono tabular-nums">
                                {row.wins}
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono tabular-nums">
                                {row.draws}
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono tabular-nums">
                                {row.losses}
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono tabular-nums">
                                {row.goalsFor}
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono tabular-nums">
                                {row.goalsAgainst}
                              </td>
                              <td className="px-1.5 py-1 text-center font-mono font-semibold tabular-nums">
                                {sg > 0 ? `+${sg}` : sg}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>

                {/* Regional Knockout Preview if generated */}
                {mode === 'regionais' && regionalKoMatches.length > 0 && (
                  <div className="border club-border-accent club-card p-3 space-y-2 text-white">
                    <p className="text-xs font-bold text-amber-300">
                      Mata-Mata · {getRegionalTitle(regionalComp, americasYr)}
                    </p>
                    <KnockoutBracketTree
                      fixtures={regionalKoMatches}
                      clubsMap={clubsMap}
                      currentClubId={currentClubId}
                      competitionTitle={getRegionalTitle(regionalComp, americasYr)}
                      subtitle="Mata-Mata Regional"
                      competitionId={`${regionalComp}_ko`}
                      standings={seasonState.standings[regionalComp]}
                    />
                    <div className="grid grid-cols-1 gap-1.5 md:grid-cols-2">
                      {regionalKoMatches.map((fx) => {
                        const h = clubsMap.get(fx.homeClubId);
                        const a = clubsMap.get(fx.awayClubId);
                        return (
                          <div
                            key={fx.id}
                            className="flex items-center justify-between bg-[#F1F5F9] text-[#0F172A] px-2.5 py-1.5 text-xs gap-2"
                          >
                            <span className="text-[10px] font-bold text-slate-800 w-24 truncate">
                              {fx.roundLabel}
                            </span>
                            <span className="truncate flex-1 text-right font-semibold">
                              {h?.name}
                            </span>
                            <span className="font-mono font-bold px-1.5">
                              {fx.played ? `${fx.homeGoals}-${fx.awayGoals}` : 'x'}
                            </span>
                            <span className="truncate flex-1 font-semibold">{a?.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Série C Quadrangulares */}
                {mode === 'leagues' &&
                  activeDiv?.id === 'bra_c' &&
                  (serieCQuadB.length > 0 || serieCQuadC.length > 0) && (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {[
                        { title: 'Quadrangular Grupo B', rows: serieCQuadB },
                        { title: 'Quadrangular Grupo C', rows: serieCQuadC },
                      ].map((q) => (
                        <div key={q.title} className="border border-slate-700 bg-[#F1F5F9]">
                          <div className="ps2-header-bar px-2.5 py-1.5 text-xs font-bold text-amber-300">
                            {q.title}
                          </div>
                          <table className="w-full text-left text-xs text-[#0F172A]">
                            <tbody>
                              {q.rows.map((r, i) => {
                                const c = clubsMap.get(r.clubId);
                                if (!c) return null;
                                return (
                                  <tr
                                    key={r.clubId}
                                    className={`border-b border-slate-300 ${
                                      i < 2 ? 'border-l-4 border-l-blue-600' : ''
                                    }`}
                                  >
                                    <td className="px-2 py-1 font-mono font-bold">{i + 1}</td>
                                    <td className="px-2 py-1 font-semibold">{c.name}</td>
                                    <td className="px-2 py-1 text-right font-mono font-bold">
                                      {r.points}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ))}
                    </div>
                  )}

                {/* Continental / Mundial / Série C & D Knockout Bracket Preview */}
                {inlineTableKoInfo && (
                  <KnockoutBracketTree
                    fixtures={inlineTableKoInfo.fixtures}
                    clubsMap={clubsMap}
                    currentClubId={currentClubId}
                    competitionTitle={inlineTableKoInfo.title}
                    subtitle={inlineTableKoInfo.subtitle}
                    competitionId={inlineTableKoInfo.koId}
                    standings={inlineTableKoInfo.standings}
                    allClubs={clubs}
                  />
                )}

                {/* Zone Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-200 px-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-1.5 bg-emerald-500" /> Acesso
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-1.5 bg-blue-500" /> Classificação / Libertadores
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-1.5 bg-sky-300" /> Pré-Libertadores
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-1.5 bg-amber-400" /> Sul-Americana / Playoff
                  </span>
                  {hasRelegationZone && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-3 w-1.5 bg-red-500" /> Rebaixamento
                    </span>
                  )}
                </div>
              </>
            )}

            {/* MATCHES & KNOCKOUT */}
            {subTab === 'matches' && (
              <div className="space-y-3">
                <div className="border club-border-accent club-card p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-amber-300">Chaveamento &amp; Mata-Matas</h3>
                    <select
                      value={cupBoard}
                      onChange={(e) => setCupBoard(e.target.value as CupBoardKey)}
                      className="rounded-sm border border-slate-500 bg-white px-2 py-1 text-xs font-bold text-[#0F172A]"
                    >
                      <option value="copa_brasil">Copa do Brasil {americasYr} (126 clubes)</option>
                      {NATIONAL_SUPERCOPAS_CONFIG.map((sup) => (
                        <option key={sup.id} value={sup.id}>
                          {sup.name.replace(/^[^-]+-\s*/, '')} {sup.euro ? euroLabel : americasYr}
                        </option>
                      ))}
                      <option value="est_sp_a1_ko">Paulistão Série A1 · Mata-Mata</option>
                      <option value="est_sp_a2_ko">Paulistão Série A2 · Mata-Mata</option>
                      {ACTIVE_ESTADUAIS_CONFIG.map((est) => (
                        <option key={`${est.id}_ko`} value={`${est.id}_ko`}>
                          {est.name} · Mata-Mata
                        </option>
                      ))}
                      <option value="copa_nordeste_ko">Copa do Nordeste · Mata-Mata</option>
                      <option value="copa_verde_ko">Copa Verde · Mata-Mata</option>
                      <option value="copa_sul_sudeste_ko">Copa Sul-Sudeste · Mata-Mata</option>
                      <option value="pre_libertadores">Pré-Libertadores {americasYr}</option>
                      <option value="libertadores_ko">Libertadores {americasYr} · Mata-Mata</option>
                      <option value="sul_americana_ko">Sul-Americana {americasYr} · Mata-Mata</option>
                      <option value="recopa_sulamericana">Recopa Sul-Americana {americasYr}</option>
                      <option value="bra_d_ko">Série D · Mata-Mata &amp; Playoffs</option>
                      <option value="bra_c_final">Série C · Final</option>
                      <option value="champions_ko">Champions League {euroLabel} · Mata-Mata</option>
                      <option value="europa_league_ko">Europa League {euroLabel} · Mata-Mata</option>
                      <option value="conference_league_ko">Conference League {euroLabel} · Mata-Mata</option>
                      <option value="uefa_supercup">Supercopa da UEFA {euroLabel}</option>
                      <option value="intercontinental">Copa Intercontinental FIFA {americasYr}</option>
                      <option value="mundial_ko">Mundial de Clubes · Mata-Mata</option>
                      {NATIONAL_CUPS_CONFIG.map((cup) => (
                        <option key={cup.id} value={cup.id}>
                          {cup.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {cupMatches.length > 0 && (
                    <KnockoutBracketTree
                      fixtures={cupMatches}
                      clubsMap={clubsMap}
                      currentClubId={currentClubId}
                      competitionTitle={
                        cupMatches[0]?.competitionName || cupBoard.replace(/_ko$/, '').toUpperCase()
                      }
                      subtitle="Chaveamento Oficial"
                      competitionId={cupBoard}
                      standings={seasonState.standings[cupBoard.replace(/_ko$/, '')]}
                      copaBrasilEntrants={seasonState.copaBrasilEntrants}
                      preLibertadoresF2Seeds={seasonState.preLibertadoresF2Seeds}
                      allClubs={clubs}
                    />
                  )}

                  <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                    {cupMatches.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-300">
                        Os confrontos desta fase serão gerados após o término da etapa classificatória.
                      </p>
                    ) : (
                      cupMatches.map((fx) => {
                        const h = clubsMap.get(fx.homeClubId);
                        const a = clubsMap.get(fx.awayClubId);
                        return (
                          <div
                            key={fx.id}
                            className="flex items-center justify-between bg-[#F1F5F9] text-[#0F172A] px-2.5 py-1.5 text-xs gap-2"
                          >
                            <span className="font-mono text-[10px] font-bold text-slate-800 w-28 truncate">
                              {formatDateBR(fx.date).slice(0, 5)} · {fx.roundLabel}
                            </span>
                            <span className="truncate flex-1 text-right font-semibold flex items-center justify-end gap-1.5">
                              {h?.name}
                              {h && <ClubBadge crest={h.crest} shortName={h.shortName} clubId={h.id} size={15} />}
                            </span>
                            <span className="font-mono font-bold px-1.5 shrink-0">
                              {fx.played ? `${fx.homeGoals}-${fx.awayGoals}` : 'x'}
                            </span>
                            <span className="truncate flex-1 font-semibold flex items-center gap-1.5">
                              {a && <ClubBadge crest={a.crest} shortName={a.shortName} clubId={a.id} size={15} />}
                              {a?.name}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="border club-border-accent club-card p-3 space-y-2">
                  <h3 className="text-xs font-bold text-amber-300">
                    Rodadas · {activeTableTitle}
                  </h3>
                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                    {divisionMatches.map((fx) => {
                      const h = clubsMap.get(fx.homeClubId);
                      const a = clubsMap.get(fx.awayClubId);
                      return (
                        <div
                          key={fx.id}
                          className="flex items-center justify-between bg-[#F1F5F9] text-[#0F172A] px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-mono text-[11px] text-slate-600 w-20 shrink-0">
                            {formatDateBR(fx.date).slice(0, 5)} · R{fx.round}
                          </span>
                          <span className="truncate flex-1 text-right pr-2 font-semibold">
                            {h?.shortName}
                          </span>
                          <span className="font-mono font-bold text-slate-900 px-2 tabular-nums">
                            {fx.played ? `${fx.homeGoals}-${fx.awayGoals}` : 'x'}
                          </span>
                          <span className="truncate flex-1 pl-2 font-semibold">
                            {a?.shortName}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* FULL SCORERS (Scoped Strictly to Active Competition) */}
            {subTab === 'scorers' && (
              <div className="border border-slate-700 bg-[#F1F5F9] overflow-x-auto">
                {topScorers.length === 0 ? (
                  <p className="p-8 text-center text-xs font-semibold text-slate-700">
                    Ainda não há gols registrados nesta competição neste ciclo.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs text-[#0F172A]">
                    <thead>
                      <tr className="ps2-header-bar text-white font-bold">
                        <th className="px-3 py-1.5">#</th>
                        <th className="px-3 py-1.5">Jogador</th>
                        <th className="px-3 py-1.5">Clube</th>
                        <th className="px-3 py-1.5 text-right">J</th>
                        <th className="px-3 py-1.5 text-right">Gols</th>
                        <th className="px-3 py-1.5 text-right">Assist.</th>
                        <th className="px-3 py-1.5 text-right">CA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topScorers.map((st, idx) => {
                        const p = playersMap.get(st.playerId);
                        const c = clubsMap.get(st.clubId);
                        if (!p) return null;
                        return (
                          <tr
                            key={st.playerId}
                            className={`border-b border-slate-300 ${
                              idx % 2 === 0 ? 'bg-white' : 'bg-[#E2E8F0]'
                            }`}
                          >
                            <td className="px-3 py-1.5 font-mono font-bold">{idx + 1}</td>
                            <td className="px-3 py-1.5 font-semibold">
                              {p.name}{' '}
                              <span className="font-mono text-[10px] text-slate-700">
                                ({p.primaryPosition})
                              </span>
                            </td>
                            <td className="px-3 py-1.5 text-slate-700">{c?.name || '-'}</td>
                            <td className="px-3 py-1.5 text-right font-mono tabular-nums">{st.matches}</td>
                            <td className="px-3 py-1.5 text-right font-mono font-bold text-slate-900">
                              {st.goals}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono">{st.assists}</td>
                            <td className="px-3 py-1.5 text-right font-mono text-amber-700">
                              {st.yellowCards}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* REGULATIONS */}
            {subTab === 'rules' && (() => {
              const eff = getEffectiveCompetitionRules(activeCompetitionId, seasonState.customRegulations);
              const handleRulePatch = (patch: Record<string, string | number | boolean>) => {
                if (!onUpdateCustomRegulations) return;
                const currentAll = seasonState.customRegulations || {};
                onUpdateCustomRegulations({
                  ...currentAll,
                  [activeCompetitionId]: {
                    ...(currentAll[activeCompetitionId] || {}),
                    ...patch,
                  },
                });
              };
              return (
                <div className="space-y-3">
                  <div className="border border-slate-500 bg-[#0F172A] p-3.5 text-white space-y-2 rounded-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Regras Efetivas · {activeCompetitionId}
                        </span>
                        <h4 className="font-display text-base font-bold">{activeTableTitle}</h4>
                      </div>
                      <span className="font-mono text-xs text-slate-300">
                        {eff.pointsWin}V / {eff.pointsDraw}E / {eff.pointsLoss}D · {eff.maxSubstitutions} subs (+{eff.extraTimeSubBonus} na prorr.) · Susp. {eff.yellowAccumulationSuspend} CA
                      </span>
                    </div>
                    {onUpdateCustomRegulations && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                        <label className="space-y-1">
                          <span className="block text-[10px] text-slate-300">Substituições</span>
                          <select
                            value={eff.maxSubstitutions}
                            onChange={(e) => handleRulePatch({ maxSubstitutions: Number(e.target.value) })}
                            className="w-full rounded-sm bg-slate-800 border border-slate-600 px-2 py-1 text-white"
                          >
                            <option value={3}>3 substituições</option>
                            <option value={5}>5 substituições</option>
                            <option value={6}>6 substituições</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="block text-[10px] text-slate-300">Suspensão p/ Amarelos</span>
                          <select
                            value={eff.yellowAccumulationSuspend}
                            onChange={(e) => handleRulePatch({ yellowAccumulationSuspend: Number(e.target.value) })}
                            className="w-full rounded-sm bg-slate-800 border border-slate-600 px-2 py-1 text-white"
                          >
                            <option value={2}>2 amarelos</option>
                            <option value={3}>3 amarelos</option>
                            <option value={5}>5 amarelos</option>
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="block text-[10px] text-slate-300">Pontos p/ Vitória</span>
                          <select
                            value={eff.pointsWin}
                            onChange={(e) => handleRulePatch({ pointsWin: Number(e.target.value) })}
                            className="w-full rounded-sm bg-slate-800 border border-slate-600 px-2 py-1 text-white"
                          >
                            <option value={3}>3 pontos</option>
                            <option value={2}>2 pontos</option>
                          </select>
                        </label>
                        <label className="flex items-center gap-2 pt-4 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={eff.extraTimeOnKnockoutTie}
                            onChange={(e) => handleRulePatch({ extraTimeOnKnockoutTie: e.target.checked })}
                          />
                          <span className="text-[11px] text-slate-200">Prorrogação no mata-mata</span>
                        </label>
                      </div>
                    )}
                    <p className="text-[10px] text-slate-400 pt-1">
                      Regulamento segue as regras oficiais vigentes da competição (quando detalhes de temporadas futuras estão indisponíveis, aplica-se a base oficial atual editável acima).
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {REAL_COMPETITION_REGULATIONS_2027.map((reg) => (
                      <div
                        key={reg.id}
                        className="border border-slate-300 bg-[#F1F5F9] p-3.5 text-[#0F172A] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2 border-b border-slate-300 pb-1.5">
                          <div>
                            <span className="text-[10px] font-bold text-slate-700">{reg.scope}</span>
                            <h4 className="font-display text-lg font-bold">{reg.name}</h4>
                          </div>
                          <span className="font-mono text-xs font-bold shrink-0">
                            {reg.participants} clubes
                          </span>
                        </div>
                        <div className="space-y-1 text-[11px] text-slate-700">
                          {reg.stages.map((st, idx) => (
                            <p key={idx}>{st}</p>
                          ))}
                        </div>
                        <p className="text-[11px] font-semibold text-[#7A1418]">
                          {reg.qualificationAndRelegation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* RIGHT SIDEBAR: CLASSIC BRASFOOT 3 STACKED BOXES + ACTION BUTTONS */}
          <aside className="lg:col-span-4 space-y-3">
            {/* Box 1: Artilheiros */}
            <div className="border border-slate-700 bg-[#D4D8DD] text-[#0F172A] text-xs">
              <div className="ps2-header-bar text-white px-2.5 py-1.5 flex items-center font-bold">
                <span className="flex-1">Artilheiros</span>
                <span className="w-8 text-center">G</span>
                <span className="w-8 text-center">J</span>
              </div>
              <div className="divide-y divide-slate-400/50">
                {[0, 1, 2, 3, 4].map((slotIdx) => {
                  const st = sidebarScorers[slotIdx];
                  const pl = st ? playersMap.get(st.playerId) : null;
                  const cl = st ? clubsMap.get(st.clubId) : null;
                  return (
                    <div key={slotIdx} className="px-2.5 py-1.5 flex items-center gap-1.5">
                      {pl ? (
                        <>
                          <span className="flex-1 truncate font-semibold">
                            {pl.name}{' '}
                            <span className="text-[10px] text-slate-600">({cl?.shortName})</span>
                          </span>
                          <span className="w-8 text-center font-mono font-bold tabular-nums">
                            {st.goals}
                          </span>
                          <span className="w-8 text-center font-mono tabular-nums">
                            {st.matches}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-600">(ainda não definido)</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Box 2: Melhores Notas Médias */}
            <div className="border border-slate-700 bg-[#D4D8DD] text-[#0F172A] text-xs">
              <div className="ps2-header-bar text-white px-2.5 py-1.5 flex items-center font-bold">
                <span className="flex-1">Melhores Notas Médias</span>
                <span className="w-10 text-center">N</span>
                <span className="w-8 text-center">J</span>
              </div>
              <div className="divide-y divide-slate-400/50">
                {[0, 1, 2, 3, 4].map((slotIdx) => {
                  const item = sidebarBestRatings[slotIdx];
                  return (
                    <div key={slotIdx} className="px-2.5 py-1.5 flex items-center gap-1.5">
                      {item && item.player ? (
                        <>
                          <span className="flex-1 truncate font-semibold">
                            {item.player.name}
                          </span>
                          <span className="w-10 text-center font-mono font-bold tabular-nums">
                            {item.rating.toFixed(2).replace('.', ',')}
                          </span>
                          <span className="w-8 text-center font-mono tabular-nums">
                            {item.matches}
                          </span>
                        </>
                      ) : (
                        <span className="text-slate-600">(ainda não definido)</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Box 3: Estatísticas e história */}
            <div className="border border-slate-700 bg-[#D4D8DD] text-[#0F172A] text-xs">
              <div className="ps2-header-bar text-white px-2.5 py-1.5 font-bold">
                Estatísticas e história
              </div>
              <div className="p-2.5 space-y-2">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">Média de gols:</span>
                  <span className="font-mono text-right">{sidebarHistoryStats.avgGoals}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">Maior goleada:</span>
                  <span className="text-right font-semibold truncate">
                    {sidebarHistoryStats.biggestWinText}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">Último campeão:</span>
                  <span className="text-right font-semibold truncate">
                    {sidebarHistoryStats.lastChampion}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">Maior vencedor:</span>
                  <span className="text-right font-semibold truncate">
                    {sidebarHistoryStats.mostTitlesCount > 0
                      ? `${sidebarHistoryStats.mostTitlesName} (${sidebarHistoryStats.mostTitlesCount})`
                      : '(ainda não definido)'}
                  </span>
                </div>
                {sidebarHistoryStats.mostTitlesClub ? (
                  <div className="pt-1 flex justify-start">
                    <ClubBadge
                      crest={sidebarHistoryStats.mostTitlesClub.crest}
                      shortName={sidebarHistoryStats.mostTitlesClub.shortName}
                      clubId={sidebarHistoryStats.mostTitlesClub.id}
                      size={36}
                    />
                  </div>
                ) : (
                  <div className="pt-1 flex justify-start">
                    <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-amber-600/40 bg-gradient-to-b from-amber-200 to-amber-500 text-amber-950 shadow-sm">
                      <Trophy className="h-5 w-5" />
                    </div>
                  </div>
                )}
              </div>
            </div>

          </aside>
        </div>
      </div>
    </div>
  );
};
