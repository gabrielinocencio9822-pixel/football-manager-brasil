import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Briefcase,
  Calendar,
  ChevronDown,
  Coins,
  Compass,
  Database,
  Download,
  Dumbbell,
  GraduationCap,
  History,
  Home,
  Landmark,
  LayoutGrid,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Music,
  Play,
  RefreshCw,
  Save,
  Search,
  Shield,
  Sliders,
  StepForward,
  Trophy,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { SettingsModal } from './SettingsModal';
import { useAppFullscreen } from '../utils/fullscreen';
import {
  CareerSave,
  CareerSection,
  Club,
  ClubTrainingSchedule,
  CustomAIManager,
  IncomingTransferOffer,
  JobOffer,
  MatchFixture,
  Player,
  PlayerAuction,
  PlayerAuctionBid,
  PositionCode,
  RetiredPlayerRecord,
  TacticsConfig,
  TrainingFocus,
  YouthPlayer,
} from '../types/game';
import { COUNTRIES, DIVISIONS } from '../data/countriesAndLeagues';
import {
  assignShirtNumbersForClub,
  applySeasonalRosterUpdate,
  buildDefaultTacticsForClub,
  getNextAvailableShirtNumber,
} from '../data/clubsAndPlayers';
import {
  addDaysISO,
  calculateAgeFromBirth,
  compressImageFile,
  formatCurrency,
  formatDateBR,
} from '../utils/formatters';
import { applyClubThemeToRoot, getClubTheme } from '../utils/clubTheme';
import { generateJobOffersForCoach } from '../utils/jobOffers';
import {
  addHumanCoachToSave,
  createQuickHumanCoachSlot,
  getActiveCoachIndex,
  getHumanClubIds,
  getHumanCoaches,
  MAX_HUMAN_COACHES,
  pruneMultiCoachReadyIds,
  removeHumanCoachFromSave,
  switchActiveCoach,
  syncActiveSlotToSave,
} from '../utils/multiCoach';
import { ensureCompleteStaff, generateCoachStaff } from '../utils/staffGenerator';
import { estimateStorageUsage, exportCareerBackup, flushIdbSaves } from '../utils/storage';
import { GameSettings, loadGameSettings, saveGameSettings } from '../utils/gameSettings';
import { syncSaveWith2026Database } from '../utils/sync2026';
import {
  ensureSeasonState,
  getNextMatchForClub,
  getNextUnplayedDate,
  isEuroSaudiCompetition,
  isEuroSaudiCountry,
  startNextSeason,
} from '../engine/seasonEngine';
import {
  advanceCalendarToDate,
  applyFixtureBatchToState,
  buildMatchNewsSummary,
  progressSeasonCompetitions,
} from '../engine/matchSimulator';
import {
  acceptNationalTeamOfferInSave,
  advanceCalendarStep,
  buildNationalTeamSquad,
  CalendarDecisionPrompt,
  CalendarSimulationMode,
  findNextEventDate,
  generateNationalTeamOffers,
  NATIONAL_TEAMS_CATALOG,
  renewCoachContractInSave,
  simulateNationalTeamMatch,
} from '../engine/calendarAdvanceEngine';
import { ClubBadge } from './ClubBadge';
import { BrasfootHomeScreen } from './BrasfootHomeScreen';
import { TacticsBoardView } from './TacticsBoardView';
import { CalendarView } from './CalendarView';
import { CompetitionsTableView } from './CompetitionsTableView';
import { TransfersView } from './TransfersView';
import { MatchDayModal } from './MatchDayModal';
import { OpponentScoutModal } from './OpponentScoutModal';
import { StadiumModal } from './StadiumModal';
import { JobCenterModal } from './JobCenterModal';
import { YouthAcademyModal, generateInitialYouthForClub } from './YouthAcademyModal';
import { ClubsDirectoryModal } from './ClubsDirectoryModal';
import { PlayerSearchModal } from './PlayerSearchModal';
import { ManagersModal, ManagersModalTab } from './ManagersModal';
import { HistoryCenterModal, HistoryCenterTab } from './HistoryCenterModal';
import { AnnualAwardsModal } from './AnnualAwardsModal';
import { ClubHistoryModal } from './ClubHistoryModal';
import { InterviewOutcome, PressInterviewModal } from './PressInterviewModal';
import { DatabaseEditorModal } from './DatabaseEditorModal';
import { PlayerStarBadge } from './PlayerStarBadge';
import { PlayerDetailsModal } from './PlayerDetailsModal';
import { getPlayerCareerTotalGoals } from '../engine/careerRecordsEngine';
import { FinancesHubView } from './FinancesHubView';
import { SeasonSponsorModal } from './SeasonSponsorModal';
import { TrainingCenterModal } from './TrainingCenterModal';
import { getStarTierLabel } from '../utils/playerEvolution';
import { sanitizeTacticsForMatch } from '../utils/tacticsHelpers';
import {
  BankLoanOffer,
  createBankLoanRecord,
  createSponsorshipContract,
  executeWeeklyTrainingSession,
  getClubTrainingSchedule,
  getClubTrainingWeekState,
  getSessionsNeededForPositionSwitch,
  hasSponsorForSeason,
  SponsorOfferTemplate,
  TRAINING_DAY_PLAN_LABELS,
} from '../utils/financeAndTraining';

interface CareerWorkspaceProps {
  save: CareerSave;
  onUpdateSave: (next: CareerSave, immediate?: boolean) => void;
  onSaveAsNewSlot: (save: CareerSave, newSlotName: string) => void;
  onExitToMenu: () => void;
}

const NAV_ITEMS: { id: CareerSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Início', icon: Home },
  { id: 'squad', label: 'Elenco', icon: Users },
  { id: 'tactics', label: 'Táticas', icon: LayoutGrid },
  { id: 'market', label: 'Transferências', icon: ArrowLeftRight },
  { id: 'finances', label: 'Finanças', icon: Landmark },
  { id: 'competitions', label: 'Competições', icon: Trophy },
  { id: 'calendar', label: 'Calendário', icon: Calendar },
  { id: 'staff', label: 'Comissão', icon: UserCheck },
  { id: 'profile', label: 'Carreira', icon: User },
  { id: 'save', label: 'Opções', icon: Save },
];

export const CareerWorkspace: React.FC<CareerWorkspaceProps> = ({
  save,
  onUpdateSave,
  onSaveAsNewSlot,
  onExitToMenu,
}) => {
  const commitSave = (next: CareerSave, immediate = false) => {
    onUpdateSave(syncActiveSlotToSave(next), immediate);
  };

  const humanCoaches = useMemo(() => getHumanCoaches(save), [save]);
  const activeCoachIndex = useMemo(() => getActiveCoachIndex(save), [save]);
  const humanClubIds = useMemo(() => getHumanClubIds(save), [save]);
  const isMultiHuman = humanCoaches.length > 1;
  const turnReadyIds = useMemo(
    () => pruneMultiCoachReadyIds(save),
    [save.multiCoachTurnReadyIds, humanCoaches]
  );
  const turnReadySet = useMemo(() => new Set(turnReadyIds), [turnReadyIds]);
  const multiCoachTurnWaitingOthers = useMemo(() => {
    if (!isMultiHuman) return false;
    const simulatedSet = new Set(turnReadyIds);
    simulatedSet.add(save.coach.id);
    return humanCoaches.some((hc) => !simulatedSet.has(hc.id));
  }, [isMultiHuman, turnReadyIds, save.coach.id, humanCoaches]);

  const [section, setSection] = useState<CareerSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [isSavingNow, setIsSavingNow] = useState(false);
  const [activeLiveFixture, setActiveLiveFixture] = useState<MatchFixture | null>(null);

  // Squad filter & selected player
  const [squadFilterPos, setSquadFilterPos] = useState<'ALL' | 'GOL' | 'DEF' | 'MEI' | 'ATA'>('ALL');
  const [squadSearch, setSquadSearch] = useState('');
  const [inspectedPlayerId, setInspectedPlayerId] = useState<string | null>(null);

  // Save as new slot input
  const [newSlotName, setNewSlotName] = useState(`${save.saveName} (Cópia)`);
  const [confirmResign, setConfirmResign] = useState(false);
  const [showCrestEditor, setShowCrestEditor] = useState(false);
  const [crestUrlDraft, setCrestUrlDraft] = useState('');
  const crestUploadRef = useRef<HTMLInputElement>(null);

  // Brasfoot Agenda, Técnicos, História dropdowns + Modals
  const [showAgendaMenu, setShowAgendaMenu] = useState(false);
  const [showTecnicosMenu, setShowTecnicosMenu] = useState(false);
  const [showHistoriaMenu, setShowHistoriaMenu] = useState(false);
  const agendaMenuRef = useRef<HTMLDivElement>(null);
  const tecnicosMenuRef = useRef<HTMLDivElement>(null);
  const historiaMenuRef = useRef<HTMLDivElement>(null);
  const [calendarInitialTab, setCalendarInitialTab] = useState<'club' | 'league' | 'friendly'>('club');
  const [showStadiumModal, setShowStadiumModal] = useState(false);
  const [showJobCenterModal, setShowJobCenterModal] = useState(false);
  const [showScoutModal, setShowScoutModal] = useState(false);
  const [showYouthModal, setShowYouthModal] = useState(false);
  const [showTimesModal, setShowTimesModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [managersModalTab, setManagersModalTab] = useState<ManagersModalTab | null>(null);
  const [historyModalTab, setHistoryModalTab] = useState<HistoryCenterTab | null>(null);
  const [clubHistoryModalClubId, setClubHistoryModalClubId] = useState<string | null>(null);
  const [showAwardsGallery, setShowAwardsGallery] = useState(false);
  const [manualAwardsYear, setManualAwardsYear] = useState<number | null>(null);
  const [showInterviewModal, setShowInterviewModal] = useState(false);
  const [interviewFixtureContext, setInterviewFixtureContext] = useState<MatchFixture | null>(null);
  const [showDatabaseEditorModal, setShowDatabaseEditorModal] = useState(false);
  const [marketInitialTab, setMarketInitialTab] = useState<'buy' | 'sell' | 'history'>('buy');
  const [preselectedSellPlayerId, setPreselectedSellPlayerId] = useState<string | null>(null);
  const [modalPlayerId, setModalPlayerId] = useState<string | null>(null);
  const [tableCompetitionId, setTableCompetitionId] = useState<string | undefined>(undefined);
  const [showSponsorModal, setShowSponsorModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [gameSettings, setGameSettings] = useState<GameSettings>(() => loadGameSettings());
  const { isFullscreen, toggleFullscreen } = useAppFullscreen();
  const [financesInitialTab, setFinancesInitialTab] = useState<'stadium' | 'sponsors' | 'bank'>('stadium');
  const [simProgress, setSimProgress] = useState<{
    active: boolean;
    paused: boolean;
    startDate: string;
    targetDate: string;
    mode: CalendarSimulationMode;
  } | null>(null);
  const [pendingDecisionPrompt, setPendingDecisionPrompt] = useState<CalendarDecisionPrompt | null>(null);
  const simControlRef = useRef<{
    cancel: boolean;
    paused: boolean;
    running: boolean;
    handledDates: Set<string>;
  }>({
    cancel: false,
    paused: false,
    running: false,
    handledDates: new Set<string>(),
  });
  const latestSaveRef = useRef(save);
  latestSaveRef.current = save;
  const promptedSponsorKeyRef = useRef<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      simControlRef.current.cancel = true;
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const seasonState = useMemo(
    () => ensureSeasonState(save),
    [save.seasonState, save.clubs, save.currentClubId, save.currentDate]
  );
  const clubsMap = useMemo(() => new Map(save.clubs.map((c) => [c.id, c])), [save.clubs]);
  const playersMap = useMemo(() => new Map(save.players.map((p) => [p.id, p])), [save.players]);
  const playersByClubMap = useMemo(() => {
    const map = new Map<string, Player[]>();
    for (let i = 0; i < save.players.length; i++) {
      const p = save.players[i];
      if (!p.clubId) continue;
      let arr = map.get(p.clubId);
      if (!arr) {
        arr = [];
        map.set(p.clubId, arr);
      }
      arr.push(p);
    }
    return map;
  }, [save.players]);
  const storageUsage = useMemo(
    () => (section === 'save' ? estimateStorageUsage() : { usedKB: 0, approxLimitKB: 5120, percent: 0 }),
    [section, save.updatedAt]
  );

  const currentClub = useMemo(
    () => (save.currentClubId ? clubsMap.get(save.currentClubId) || null : null),
    [clubsMap, save.currentClubId]
  );
  const clubTheme = useMemo(() => getClubTheme(currentClub), [currentClub]);

  useEffect(() => {
    applyClubThemeToRoot(currentClub);
  }, [currentClub]);

  const currentCountry = useMemo(
    () => (currentClub ? COUNTRIES.find((c) => c.id === currentClub.countryId) : COUNTRIES[0]),
    [currentClub]
  );

  const currentDivision = useMemo(
    () => (currentClub ? DIVISIONS.find((d) => d.id === currentClub.divisionId) : null),
    [currentClub]
  );

  const nextMatch = useMemo(
    () => getNextMatchForClub(seasonState, save.currentClubId),
    [seasonState, save.currentClubId]
  );

  const userInEuroSaudi = isEuroSaudiCountry(currentClub?.countryId);

  const hasUnplayedFixtures = useMemo(
    () => seasonState.fixtures.some((f) => !f.played),
    [seasonState.fixtures]
  );

  const hasUnplayedInUserTrack = useMemo(
    () =>
      seasonState.fixtures.some(
        (f) =>
          !f.played &&
          (userInEuroSaudi ? isEuroSaudiCompetition(f.competitionId) : !isEuroSaudiCompetition(f.competitionId))
      ),
    [seasonState.fixtures, userInEuroSaudi]
  );

  const euroEndYr = seasonState.euroEndYear || 2027;
  const americasYr = seasonState.americasYear || seasonState.seasonYear || 2027;

  const canStartNextSeason =
    !nextMatch &&
    (!hasUnplayedInUserTrack ||
      (userInEuroSaudi
        ? save.currentDate >= `${euroEndYr}-05-20`
        : save.currentDate >= `${americasYr}-12-01`));

  const nextSeasonButtonLabel = userInEuroSaudi
    ? `${euroEndYr}/${String(euroEndYr + 1).slice(-2)}`
    : `${americasYr + 1}`;

  const clubSquad = useMemo(() => {
    if (!currentClub) return [];
    return [...(playersByClubMap.get(currentClub.id) || [])].sort(
      (a, b) => b.overall - a.overall
    );
  }, [playersByClubMap, currentClub]);

  const filteredSquad = useMemo(() => {
    return clubSquad.filter((p) => {
      if (squadSearch.trim() && !p.name.toLowerCase().includes(squadSearch.toLowerCase())) {
        return false;
      }
      if (squadFilterPos === 'GOL') return p.primaryPosition === 'GOL';
      if (squadFilterPos === 'DEF') return ['ZAG', 'LD', 'LE'].includes(p.primaryPosition);
      if (squadFilterPos === 'MEI') return ['VOL', 'MC', 'MEI'].includes(p.primaryPosition);
      if (squadFilterPos === 'ATA') return ['PD', 'PE', 'ATA'].includes(p.primaryPosition);
      return true;
    });
  }, [clubSquad, squadSearch, squadFilterPos]);

  const inspectedPlayer = useMemo(() => {
    if (inspectedPlayerId) {
      return playersMap.get(inspectedPlayerId) || null;
    }
    return clubSquad[0] || save.players[0] || null;
  }, [inspectedPlayerId, playersMap, save.players, clubSquad]);

  const weeklyWageTotal = useMemo(
    () => clubSquad.reduce((acc, p) => acc + p.weeklySalary, 0),
    [clubSquad]
  );

  const squadAvgOverall = useMemo(() => {
    if (clubSquad.length === 0) return 0;
    return Math.round(clubSquad.reduce((acc, p) => acc + p.overall, 0) / clubSquad.length);
  }, [clubSquad]);

  const currentClubYouth = useMemo(() => {
    if (!currentClub) return [];
    const existing = seasonState.youthAcademy?.[currentClub.id] || [];
    if (existing.length > 0) return existing;
    return generateInitialYouthForClub(currentClub, clubSquad);
  }, [currentClub, seasonState.youthAcademy, clubSquad]);

  const flashSaved = (msg: string) => {
    setSaveNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null;
      setSaveNotice(null);
    }, 2800);
  };

  // Global keyboard shortcuts F4 (Agenda), F9 (Amistosos), F10 (Campeões), F11 (Artilheiros) + click-outside dropdowns
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'F4') {
        e.preventDefault();
        setCalendarInitialTab('club');
        setSection('calendar');
        setShowAgendaMenu(false);
      } else if (e.key === 'F9') {
        e.preventDefault();
        setCalendarInitialTab('friendly');
        setSection('calendar');
        setShowAgendaMenu(false);
      } else if (e.key === 'F10') {
        e.preventDefault();
        setHistoryModalTab('champions');
        setShowHistoriaMenu(false);
      } else if (e.key === 'F11') {
        e.preventDefault();
        setHistoryModalTab('scorers');
        setShowHistoriaMenu(false);
      } else if (e.key === 'Escape') {
        setShowAgendaMenu(false);
        setShowTecnicosMenu(false);
        setShowHistoriaMenu(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (agendaMenuRef.current && !agendaMenuRef.current.contains(target)) {
        setShowAgendaMenu(false);
      }
      if (tecnicosMenuRef.current && !tecnicosMenuRef.current.contains(target)) {
        setShowTecnicosMenu(false);
      }
      if (historiaMenuRef.current && !historiaMenuRef.current.contains(target)) {
        setShowHistoriaMenu(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!currentClub) return;
    const key = `${currentClub.id}::${save.season}`;
    if (!hasSponsorForSeason(seasonState, currentClub.id, save.season) && promptedSponsorKeyRef.current !== key) {
      promptedSponsorKeyRef.current = key;
      setShowSponsorModal(true);
    }
  }, [currentClub, save.season, seasonState]);

  const getEarliestHumanMatchBundle = (
    st: typeof seasonState,
    coaches: typeof humanCoaches
  ) => {
    const clubOrderMap = new Map<string, number>();
    coaches.forEach((hc, idx) => {
      if (hc.currentClubId && !clubOrderMap.has(hc.currentClubId)) {
        clubOrderMap.set(hc.currentClubId, idx);
      }
    });
    if (clubOrderMap.size === 0) {
      return { earliestDate: null as string | null, dayFixtures: [] as MatchFixture[] };
    }
    const humanUnplayed = st.fixtures.filter(
      (f) => !f.played && (clubOrderMap.has(f.homeClubId) || clubOrderMap.has(f.awayClubId))
    );
    if (humanUnplayed.length === 0) {
      return { earliestDate: null as string | null, dayFixtures: [] as MatchFixture[] };
    }
    humanUnplayed.sort((a, b) => a.date.localeCompare(b.date));
    const earliestDate = humanUnplayed[0].date;
    const dayFixtures = humanUnplayed
      .filter((f) => f.date === earliestDate)
      .sort((a, b) => {
        const aMin = Math.min(
          clubOrderMap.get(a.homeClubId) ?? 99,
          clubOrderMap.get(a.awayClubId) ?? 99
        );
        const bMin = Math.min(
          clubOrderMap.get(b.homeClubId) ?? 99,
          clubOrderMap.get(b.awayClubId) ?? 99
        );
        return aMin - bMin || a.id.localeCompare(b.id);
      });
    return { earliestDate, dayFixtures };
  };

  const findCoachIndexForFixture = (
    coaches: typeof humanCoaches,
    fx: MatchFixture,
    preferredIdx = 0
  ): number => {
    const pref = coaches[preferredIdx];
    if (
      pref?.currentClubId &&
      (pref.currentClubId === fx.homeClubId || pref.currentClubId === fx.awayClubId)
    ) {
      return preferredIdx;
    }
    const found = coaches.findIndex(
      (hc) =>
        hc.currentClubId &&
        (hc.currentClubId === fx.homeClubId || hc.currentClubId === fx.awayClubId)
    );
    return found >= 0 ? found : preferredIdx;
  };

  const launchQueuedFixtureIfPresent = (
    sourceSave: CareerSave,
    preferredIdx = getActiveCoachIndex(sourceSave)
  ): boolean => {
    const st = ensureSeasonState(sourceSave);
    const remainingIds = (sourceSave.pendingHumanMatchQueue || []).filter((id) =>
      st.fixtures.some((f) => f.id === id && !f.played)
    );
    if (remainingIds.length === 0) return false;
    const nextId = remainingIds[0];
    const nextFx = st.fixtures.find((f) => f.id === nextId && !f.played);
    if (!nextFx) return false;
    const coachesList = getHumanCoaches(sourceSave);
    const nextCoachIdx = findCoachIndexForFixture(coachesList, nextFx, preferredIdx);
    const updated = switchActiveCoach(
      { ...sourceSave, pendingHumanMatchQueue: remainingIds.slice(1) },
      nextCoachIdx
    );
    onUpdateSave(updated, true);
    setActiveLiveFixture(nextFx);
    return true;
  };

  // Match-to-Match ("De Jogo pra Jogo") progression with Multi-Coach turn sync
  const handleGoToNextMatch = () => {
    const syncedNow = syncActiveSlotToSave(save);
    if (launchQueuedFixtureIfPresent(syncedNow, activeCoachIndex)) {
      return;
    }

    if (isMultiHuman) {
      const readySet = new Set(pruneMultiCoachReadyIds(syncedNow));
      readySet.add(syncedNow.coach.id);
      const coachesList = getHumanCoaches(syncedNow);
      let nextUnreadyIdx = -1;
      for (let step = 1; step <= coachesList.length; step++) {
        const idx = (activeCoachIndex + step) % coachesList.length;
        if (!readySet.has(coachesList[idx].id)) {
          nextUnreadyIdx = idx;
          break;
        }
      }
      if (nextUnreadyIdx !== -1) {
        const updatedWithReady: CareerSave = {
          ...syncedNow,
          multiCoachTurnReadyIds: Array.from(readySet),
        };
        const switched = switchActiveCoach(updatedWithReady, nextUnreadyIdx);
        onUpdateSave(switched, true);
        flashSaved(
          `Turno de ${switched.coach.name} (${readySet.size}/${coachesList.length}) — ajuste seu time e confirme para jogar!`
        );
        return;
      }
    }

    const coachesList = getHumanCoaches(syncedNow);
    const { earliestDate, dayFixtures } = getEarliestHumanMatchBundle(seasonState, coachesList);

    if (!earliestDate || dayFixtures.length === 0) {
      handleAdvanceUnemployed(syncedNow);
      return;
    }

    const firstFx = dayFixtures[0];
    const restQueueIds = dayFixtures.slice(1).map((f) => f.id);
    const skipIds = dayFixtures.map((f) => f.id);

    const advanced = advanceCalendarToDate(syncedNow, seasonState, earliestDate, firstFx.id, {
      skipSameDate: true,
      skipMatchIds: skipIds,
    });

    // Refresh job offers for any unemployed human coach and sanitize tactics for all human clubs playing today
    const playingHumanClubSet = new Set<string>();
    dayFixtures.forEach((f) => {
      playingHumanClubSet.add(f.homeClubId);
      playingHumanClubSet.add(f.awayClubId);
    });
    const compForClub = new Map<string, string>();
    dayFixtures.forEach((f) => {
      compForClub.set(f.homeClubId, f.competitionId);
      compForClub.set(f.awayClubId, f.competitionId);
    });

    const sanitizedSummary: string[] = [];
    const playersByClubAdv = new Map<string, Player[]>();
    advanced.players.forEach((p) => {
      if (!p.clubId || !playingHumanClubSet.has(p.clubId)) return;
      const arr = playersByClubAdv.get(p.clubId) || [];
      arr.push(p);
      playersByClubAdv.set(p.clubId, arr);
    });

    const nextHumanCoaches = getHumanCoaches(advanced).map((hc) => {
      if (!hc.currentClubId || !playingHumanClubSet.has(hc.currentClubId)) return hc;
      const sq = playersByClubAdv.get(hc.currentClubId) || [];
      const san = sanitizeTacticsForMatch(
        hc.tactics,
        sq,
        compForClub.get(hc.currentClubId)
      );
      if (san.replacedNames.length > 0) {
        san.replacedNames.slice(0, 2).forEach((r) => {
          sanitizedSummary.push(`${r.outName} (${r.reason}) → ${r.inName}`);
        });
        return { ...hc, tactics: san.tactics };
      }
      return hc;
    });

    const curIdx = getActiveCoachIndex(advanced);
    const curSlot = nextHumanCoaches[curIdx];
    const targetCoachIdx = findCoachIndexForFixture(nextHumanCoaches, firstFx, curIdx);

    const preparedSave: CareerSave = {
      ...advanced,
      tactics: curSlot ? curSlot.tactics : advanced.tactics,
      humanCoaches: nextHumanCoaches,
      multiCoachTurnReadyIds: [],
      pendingHumanMatchQueue: restQueueIds,
      jobOffers: !advanced.currentClubId
        ? generateJobOffersForCoach(advanced.coach, advanced.clubs, earliestDate)
        : advanced.jobOffers,
    };

    const finalSave = switchActiveCoach(preparedSave, targetCoachIdx);
    onUpdateSave(finalSave, true);

    if (sanitizedSummary.length > 0) {
      flashSaved(`Escalação ajustada: ${sanitizedSummary.slice(0, 2).join(', ')}`);
    } else if (dayFixtures.length > 1) {
      flashSaved(
        `Rodada em andamento: ${dayFixtures.length} jogos de técnicos humanos hoje (${finalSave.coach.name} abre!).`
      );
    }
    setActiveLiveFixture(firstFx);
  };

  // Avanço Dia por Dia ("+1 Dia") executando o treino ou folga daquele dia automaticamente
  const handleAdvanceOneDay = () => {
    const synced = syncActiveSlotToSave(save);
    const coachesList = getHumanCoaches(synced);
    const anyHumanPlaysTodayOrPast = coachesList.some((hc) => {
      if (!hc.currentClubId) return false;
      const m = getNextMatchForClub(seasonState, hc.currentClubId);
      return Boolean(m && m.date <= save.currentDate);
    });

    if (anyHumanPlaysTodayOrPast) {
      flashSaved('Há partida(s) marcada(s) para hoje — confirme os técnicos para jogar!');
      handleGoToNextMatch();
      return;
    }

    const nextDate = addDaysISO(save.currentDate, 1);
    const humanSet = new Set(humanClubIds);
    const humanMatchesOnNextDate = seasonState.fixtures.filter(
      (f) =>
        !f.played &&
        f.date === nextDate &&
        (humanSet.has(f.homeClubId) || humanSet.has(f.awayClubId))
    );
    const keepMatchIds = humanMatchesOnNextDate.map((f) => f.id);

    const advanced = advanceCalendarToDate(
      synced,
      seasonState,
      nextDate,
      keepMatchIds[0],
      {
        skipSameDate: keepMatchIds.length > 0,
        skipMatchIds: keepMatchIds,
      }
    );

    const nextOffers = !synced.currentClubId
      ? generateJobOffersForCoach(synced.coach, advanced.clubs, nextDate)
      : save.jobOffers;

    commitSave(
      {
        ...advanced,
        jobOffers: nextOffers,
      },
      false
    );

    if (humanMatchesOnNextDate.length > 0) {
      if (keepMatchIds[0] && currentClub && nextMatch && nextMatch.date === nextDate) {
        const opp = clubsMap.get(
          nextMatch.homeClubId === currentClub.id ? nextMatch.awayClubId : nextMatch.homeClubId
        );
        flashSaved(`${formatDateBR(nextDate)} · Dia de Jogo x ${opp?.shortName || 'Rival'}!`);
      } else {
        flashSaved(
          `${formatDateBR(nextDate)} · ${humanMatchesOnNextDate.length} jogo(s) de técnico(s) humano(s) hoje!`
        );
      }
    } else if (currentClub) {
      const execPlan =
        advanced.seasonState?.trainingSchedules?.[currentClub.id]?.executedDates?.[nextDate];
      const planLabel = execPlan ? TRAINING_DAY_PLAN_LABELS[execPlan] : 'Dia livre';
      flashSaved(
        `${formatDateBR(nextDate)} · ${execPlan === 'folga' ? 'Folga (descanso)' : `Treino: ${planLabel}`}`
      );
    } else {
      flashSaved(`Avançado para ${formatDateBR(nextDate)}`);
    }
  };

  const handleStartNextSeason = () => {
    const nextSave = startNextSeason(save);
    commitSave(nextSave, true);
    flashSaved(`Temporada ${nextSave.season} iniciada!`);
  };

  const handleAdvanceUnemployed = (baseSaveInput?: CareerSave) => {
    const workingSave = syncActiveSlotToSave(baseSaveInput || save);
    if (!hasUnplayedFixtures) {
      handleStartNextSeason();
      return;
    }
    const coachesList = getHumanCoaches(workingSave);
    const { earliestDate, dayFixtures } = getEarliestHumanMatchBundle(seasonState, coachesList);
    if (earliestDate && dayFixtures.length > 0) {
      handleGoToNextMatch();
      return;
    }
    const targetDate = getNextUnplayedDate(seasonState, null, workingSave.currentDate);
    const advanced = advanceCalendarToDate(workingSave, seasonState, targetDate);
    const nextOffers = !workingSave.currentClubId
      ? generateJobOffersForCoach(workingSave.coach, advanced.clubs, targetDate)
      : workingSave.jobOffers;

    const news = !workingSave.currentClubId
      ? [
          {
            id: `news_${Date.now()}`,
            date: targetDate,
            category: 'Mercado' as const,
            title: `${workingSave.coach.name} recebe atualizações do mercado`,
            summary: `Rodada concluída em ${formatDateBR(targetDate)}. Há ${nextOffers.length} propostas disponíveis para avaliação.`,
            read: false,
          },
          ...advanced.news,
        ].slice(0, 30)
      : advanced.news;

    const cleared = switchActiveCoach(
      {
        ...advanced,
        multiCoachTurnReadyIds: [],
        pendingHumanMatchQueue: [],
        jobOffers: nextOffers,
        news,
      },
      0
    );
    onUpdateSave(cleared, true);
    flashSaved(`Avançado para ${formatDateBR(targetDate)}`);
  };

  const runCalendarLoop = async (
    startSave: CareerSave,
    targetDate: string,
    mode: CalendarSimulationMode
  ) => {
    if (simControlRef.current.running) return;
    simControlRef.current.cancel = false;
    simControlRef.current.paused = false;
    simControlRef.current.running = true;

    let working = syncActiveSlotToSave(startSave);
    setSimProgress({
      active: true,
      paused: false,
      startDate: working.currentDate,
      targetDate,
      mode,
    });

    try {
      let safety = 0;
      while (working.currentDate < targetDate && safety < 420) {
        safety += 1;
        if (simControlRef.current.cancel) {
          flashSaved(`Simulação interrompida em ${formatDateBR(working.currentDate)}.`);
          break;
        }
        while (simControlRef.current.paused && !simControlRef.current.cancel) {
          await new Promise((r) => setTimeout(r, 120));
        }
        if (simControlRef.current.cancel) {
          flashSaved(`Simulação interrompida em ${formatDateBR(working.currentDate)}.`);
          break;
        }

        const stepRes = advanceCalendarStep(working, targetDate, mode, {
          pauseOnDecisions: true,
          handledDecisionDates: simControlRef.current.handledDates,
        });
        working = stepRes.save;
        commitSave(working, stepRes.done);

        if (stepRes.pausedReason === 'human_match' && stepRes.pendingMatchFixture) {
          flashSaved(`Dia de jogo em ${formatDateBR(working.currentDate)}!`);
          setActiveLiveFixture(stepRes.pendingMatchFixture);
          break;
        }

        if (stepRes.pausedReason === 'important_decision' && stepRes.pendingDecision) {
          simControlRef.current.handledDates.add(stepRes.pendingDecision.date);
          setPendingDecisionPrompt(stepRes.pendingDecision);
          flashSaved(`Decisão necessária em ${formatDateBR(stepRes.pendingDecision.date)}`);
          break;
        }

        if (stepRes.done || stepRes.pausedReason === 'target_reached') {
          flashSaved(`Calendário avançado até ${formatDateBR(working.currentDate)}!`);
          break;
        }

        await new Promise((r) => setTimeout(r, 18));
      }
    } finally {
      simControlRef.current.running = false;
      setSimProgress(null);
    }
  };

  const handleStartAdvanceToDate = (targetDate: string, mode: CalendarSimulationMode) => {
    if (!targetDate || targetDate <= save.currentDate) return;
    runCalendarLoop(save, targetDate, mode);
  };

  const handleTogglePauseAdvance = () => {
    simControlRef.current.paused = !simControlRef.current.paused;
    setSimProgress((prev) => (prev ? { ...prev, paused: simControlRef.current.paused } : null));
  };

  const handleCancelAdvance = () => {
    simControlRef.current.cancel = true;
    simControlRef.current.paused = false;
  };

  const handleQuickJumpAdvance = (
    kind: 'day' | 'week' | 'next_match' | 'month' | 'important',
    mode: CalendarSimulationMode
  ) => {
    if (kind === 'day') {
      handleAdvanceOneDay();
      return;
    }
    if (kind === 'week') {
      runCalendarLoop(save, addDaysISO(save.currentDate, 7), mode);
      return;
    }
    if (kind === 'month') {
      runCalendarLoop(save, addDaysISO(save.currentDate, 30), mode);
      return;
    }
    if (kind === 'next_match') {
      handleGoToNextMatch();
      return;
    }
    const eventDate = findNextEventDate(save, save.currentDate);
    runCalendarLoop(save, eventDate, mode);
  };

  const handleRenewCoachContract = () => {
    const next = renewCoachContractInSave(save, 2);
    commitSave(next, true);
    flashSaved(`Contrato renovado até ${next.coach.contractEndYear}!`);
  };

  const handlePlayNationalTeamMatch = () => {
    const res = simulateNationalTeamMatch(save);
    if (!res) return;
    commitSave(res.save, true);
    flashSaved(res.summary);
  };

  const handleFinishLiveMatch = (
    completed: MatchFixture,
    updatedTactics: TacticsConfig,
    openInterview = false,
    simultaneousCompleted: MatchFixture[] = [],
    extraTacticsByClubId?: Record<string, TacticsConfig>
  ) => {
    const synced = syncActiveSlotToSave(save);
    const humanTacticsMap = new Map<string, TacticsConfig>();
    if (extraTacticsByClubId) {
      Object.entries(extraTacticsByClubId).forEach(([cid, tac]) => {
        humanTacticsMap.set(cid, tac);
      });
    }
    if (synced.currentClubId && !humanTacticsMap.has(synced.currentClubId)) {
      humanTacticsMap.set(synced.currentClubId, updatedTactics);
    }
    getHumanCoaches(synced).forEach((hc) => {
      if (hc.currentClubId && !humanTacticsMap.has(hc.currentClubId)) {
        humanTacticsMap.set(hc.currentClubId, hc.tactics);
      }
    });

    const applied = applyFixtureBatchToState(
      seasonState,
      [completed, ...simultaneousCompleted],
      synced.clubs,
      synced.players,
      new Set(humanClubIds),
      humanTacticsMap
    );

    const fallbackClub = (id: string): Club => ({
      id,
      name: id,
      shortName: id.slice(0, 3).toUpperCase(),
      countryId: 'bra',
      divisionId: 'bra_a',
      city: '',
      stadiumName: 'Estádio',
      stadiumCapacity: 20000,
      fanbaseSize: 50,
      fanCount: 100000,
      budget: 1000000,
      wageBudgetWeekly: 50000,
      reputation: 65,
      crest: { shape: 'shield', pattern: 'solid', primaryColor: '#1E293B', secondaryColor: '#FFFFFF', accentColor: '#10B981' },
      kits: {
        home: { pattern: 'solid', primaryColor: '#1E293B', secondaryColor: '#FFFFFF', accentColor: '#10B981' },
        away: { pattern: 'solid', primaryColor: '#FFFFFF', secondaryColor: '#1E293B', accentColor: '#10B981' },
        third: { pattern: 'solid', primaryColor: '#0F172A', secondaryColor: '#10B981', accentColor: '#FFFFFF' },
      },
      isCustom: false,
      rivals: [],
      realTitles: [],
      simulatedTitles: [],
      boardExpectation: '',
      boardConfidence: 70,
      ticketPrice: 40,
    });
    const home = clubsMap.get(completed.homeClubId) || fallbackClub(completed.homeClubId);
    const away = clubsMap.get(completed.awayClubId) || fallbackClub(completed.awayClubId);

    // Update stats, jobHistory, tactics, and board confidence for EVERY human coach involved in this match (supports 1P & 2P Hotseat)
    const confidenceDeltaByClub = new Map<string, number>();
    const updatedCoachesList = getHumanCoaches(synced).map((hc) => {
      const tacForSlot =
        hc.currentClubId && humanTacticsMap.get(hc.currentClubId)
          ? humanTacticsMap.get(hc.currentClubId)!
          : hc.tactics;
      if (
        !hc.currentClubId ||
        (hc.currentClubId !== completed.homeClubId && hc.currentClubId !== completed.awayClubId)
      ) {
        return tacForSlot !== hc.tactics ? { ...hc, tactics: tacForSlot } : hc;
      }

      const hIsHome = completed.homeClubId === hc.currentClubId;
      const ug = (hIsHome ? completed.homeGoals : completed.awayGoals) ?? 0;
      const og = (hIsHome ? completed.awayGoals : completed.homeGoals) ?? 0;
      const win = ug > og ? 1 : 0;
      const draw = ug === og ? 1 : 0;
      const loss = ug < og ? 1 : 0;
      const confDelta = win ? 2 : draw ? 0 : -4;
      confidenceDeltaByClub.set(hc.currentClubId, confDelta);
      const nextConf = Math.max(10, Math.min(100, (hc.coach.boardConfidence ?? 72) + confDelta));
      const nextPoorStreak = win ? 0 : loss ? (hc.coach.consecutivePoorResults ?? 0) + 1 : (hc.coach.consecutivePoorResults ?? 0);

      return {
        ...hc,
        tactics: tacForSlot,
        coach: {
          ...hc.coach,
          boardConfidence: nextConf,
          consecutivePoorResults: nextPoorStreak,
          careerStats: {
            ...hc.coach.careerStats,
            matches: hc.coach.careerStats.matches + 1,
            wins: hc.coach.careerStats.wins + win,
            draws: hc.coach.careerStats.draws + draw,
            losses: hc.coach.careerStats.losses + loss,
            goalsFor: hc.coach.careerStats.goalsFor + ug,
            goalsAgainst: hc.coach.careerStats.goalsAgainst + og,
          },
          jobHistory: hc.coach.jobHistory.map((job) =>
            job.endDate === null && job.entityType === 'club'
              ? {
                  ...job,
                  matches: job.matches + 1,
                  wins: job.wins + win,
                  draws: job.draws + draw,
                  losses: job.losses + loss,
                  goalsFor: job.goalsFor + ug,
                  goalsAgainst: job.goalsAgainst + og,
                }
              : job
          ),
        },
      };
    });

    const curIdx = getActiveCoachIndex(synced);
    const activeUpdatedCoach = updatedCoachesList[curIdx]?.coach || synced.coach;
    const activeUpdatedTactics =
      updatedCoachesList[curIdx]?.tactics || updatedTactics;

    const nextClubs = applied.updatedClubs.map((c) => {
      const confDelta = confidenceDeltaByClub.get(c.id);
      if (confDelta === undefined) return c;
      return { ...c, boardConfidence: Math.max(10, Math.min(100, c.boardConfidence + confDelta)) };
    });

    const progressed = progressSeasonCompetitions(
      { ...synced, coach: activeUpdatedCoach, humanCoaches: updatedCoachesList },
      applied.nextSeasonState,
      nextClubs,
      completed.date
    );

    const penScoreSuffix =
      completed.penaltyWinnerClubId &&
      completed.homePenalties !== undefined &&
      completed.awayPenalties !== undefined
        ? ` (${completed.homePenalties}x${completed.awayPenalties} pên.)`
        : '';

    const remainingQueueIds = (synced.pendingHumanMatchQueue || []).filter(
      (id) =>
        id !== completed.id &&
        progressed.seasonState.fixtures.some((f) => f.id === id && !f.played)
    );

    const nextSaveAfterMatch: CareerSave = {
      ...synced,
      clubs: progressed.clubs,
      players: applied.updatedPlayers,
      tactics: activeUpdatedTactics,
      seasonState: progressed.seasonState,
      coach: progressed.coach,
      humanCoaches: progressed.humanCoaches ?? updatedCoachesList,
      multiCoachTurnReadyIds: [],
      pendingHumanMatchQueue: remainingQueueIds,
      news: [
        ...(applied.milestoneNews || []),
        ...progressed.addedNews,
        {
          id: `news_${Date.now()}`,
          date: completed.date,
          category: 'Competição' as const,
          title: `${home.shortName} ${completed.homeGoals} x ${completed.awayGoals}${penScoreSuffix} ${away.shortName} (${completed.competitionName})`,
          summary: buildMatchNewsSummary(completed, home, away),
          read: false,
        },
        ...synced.news,
      ].slice(0, 35),
    };

    setActiveLiveFixture(null);
    if (openInterview) {
      onUpdateSave(syncActiveSlotToSave(nextSaveAfterMatch), true);
      setInterviewFixtureContext(completed);
      setShowInterviewModal(true);
      flashSaved(`Partida encerrada: ${home.shortName} ${completed.homeGoals}x${completed.awayGoals}${penScoreSuffix} ${away.shortName}`);
      return;
    }

    if (remainingQueueIds.length > 0 && launchQueuedFixtureIfPresent(nextSaveAfterMatch, curIdx)) {
      const nextSlotName =
        getHumanCoaches(nextSaveAfterMatch)[
          findCoachIndexForFixture(
            getHumanCoaches(nextSaveAfterMatch),
            progressed.seasonState.fixtures.find((f) => f.id === remainingQueueIds[0])!,
            curIdx
          )
        ]?.coach.name || 'próximo técnico';
      flashSaved(
        `Fim: ${home.shortName} ${completed.homeGoals}x${completed.awayGoals} ${away.shortName} · Próximo jogo na rodada: ${nextSlotName}!`
      );
      return;
    }

    commitSave(nextSaveAfterMatch, true);
    flashSaved(`Partida encerrada: ${home.shortName} ${completed.homeGoals}x${completed.awayGoals}${penScoreSuffix} ${away.shortName}`);
  };

  const handleCompleteInterview = (outcome: InterviewOutcome) => {
    if (!currentClub) return;
    const nextClubs = save.clubs.map((c) =>
      c.id === currentClub.id
        ? {
            ...c,
            boardConfidence: Math.max(
              10,
              Math.min(100, c.boardConfidence + outcome.boardConfidenceDelta)
            ),
          }
        : c
    );
    const nextPlayers = save.players.map((p) =>
      p.clubId === currentClub.id
        ? {
            ...p,
            morale: Math.max(15, Math.min(100, p.morale + outcome.squadMoraleDelta)),
          }
        : p
    );
    const nextCoach = {
      ...save.coach,
      reputationScore: Math.max(
        1,
        Math.min(100, save.coach.reputationScore + outcome.reputationDelta)
      ),
    };

    commitSave({
      ...save,
      clubs: nextClubs,
      players: nextPlayers,
      coach: nextCoach,
      news: [outcome.newsItem, ...save.news].slice(0, 35),
    }, true);
    flashSaved('Entrevista coletiva publicada!');
  };

  const handleScheduleFriendly = (opponentId: string, friendlyDate: string) => {
    if (!currentClub) return;
    const opp = clubsMap.get(opponentId);
    if (!opp) return;
    const newFx: MatchFixture = {
      id: `fix_friendly_${Date.now()}`,
      competitionId: 'friendly',
      competitionName: 'Amistoso Preparatório',
      competitionKind: 'friendly',
      round: 0,
      roundLabel: 'Amistoso',
      date: friendlyDate,
      homeClubId: currentClub.id,
      awayClubId: opp.id,
      played: false,
    };
    const nextFixtures = [...seasonState.fixtures, newFx].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    onUpdateSave({
      ...save,
      seasonState: { ...seasonState, fixtures: nextFixtures },
      news: [
        {
          id: `news_${Date.now()}`,
          date: save.currentDate,
          category: 'Clube' as const,
          title: `Amistoso marcado: ${currentClub.shortName} x ${opp.shortName}`,
          summary: `Partida agendada para ${formatDateBR(friendlyDate)} no ${currentClub.stadiumName}.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    });
    flashSaved(`Amistoso contra ${opp.name} agendado para ${formatDateBR(friendlyDate)}`);
  };

  const removeSoldPlayerFromTactics = (
    tactics: TacticsConfig,
    soldPlayerId: string,
    remainingClubPlayers: Player[]
  ): TacticsConfig => {
    const starterIdx = tactics.starters.findIndex((s) => s.playerId === soldPlayerId);
    let nextStarters = [...tactics.starters];
    let nextBenchIds = tactics.benchIds.filter((id) => id !== soldPlayerId);

    if (starterIdx >= 0) {
      const slot = nextStarters[starterIdx];
      const starterSet = new Set(nextStarters.map((s) => s.playerId));
      const replacement =
        remainingClubPlayers.find(
          (p) => !starterSet.has(p.id) && p.primaryPosition === slot.assignedRole
        ) ||
        remainingClubPlayers.find((p) => !starterSet.has(p.id) && p.primaryPosition !== 'GOL') ||
        remainingClubPlayers.find((p) => !starterSet.has(p.id));

      if (replacement) {
        nextStarters[starterIdx] = { ...slot, playerId: replacement.id };
        nextBenchIds = nextBenchIds.filter((id) => id !== replacement.id);
      } else {
        nextStarters = nextStarters.filter((s) => s.playerId !== soldPlayerId);
      }
    }

    const fallbackId = nextStarters[0]?.playerId || null;
    return {
      ...tactics,
      starters: nextStarters,
      benchIds: nextBenchIds,
      captainId: tactics.captainId === soldPlayerId ? fallbackId : tactics.captainId,
      freeKickTakerId: tactics.freeKickTakerId === soldPlayerId ? fallbackId : tactics.freeKickTakerId,
      penaltyTakerId: tactics.penaltyTakerId === soldPlayerId ? fallbackId : tactics.penaltyTakerId,
      cornerTakerId: tactics.cornerTakerId === soldPlayerId ? fallbackId : tactics.cornerTakerId,
    };
  };

  const handleBuyPlayer = (
    player: Player,
    fee: number,
    weeklySalary: number,
    clauses?: { sellOnPercent?: number; bonusClause?: string }
  ) => {
    if (!currentClub) return;
    if (fee > 0 && currentClub.budget < fee) {
      flashSaved('Saldo em caixa insuficiente para fechar esta contratação.');
      return;
    }
    const curYr = Number(save.currentDate.slice(0, 4)) || seasonState.seasonYear;
    const fromClub = player.clubId ? clubsMap.get(player.clubId) : null;
    const assignedNumber = getNextAvailableShirtNumber(clubSquad, player.primaryPosition);
    const prevSellOnPct = player.sellOnPercent || 0;
    const priorOriginTransfer =
      prevSellOnPct > 0 && fromClub
        ? seasonState.transfers.find((t) => t.playerId === player.id && t.toClubId === fromClub.id && t.fromClubId)
        : undefined;
    const sellOnPayout =
      fee > 0 && priorOriginTransfer?.fromClubId
        ? Math.round(fee * (prevSellOnPct / 100))
        : 0;

    const nextClubs = save.clubs.map((c) => {
      if (c.id === currentClub.id) return { ...c, budget: c.budget - fee };
      if (fromClub && c.id === fromClub.id) return { ...c, budget: c.budget + (fee - sellOnPayout) };
      if (sellOnPayout > 0 && priorOriginTransfer?.fromClubId === c.id) {
        return { ...c, budget: c.budget + sellOnPayout };
      }
      return c;
    });
    const nextPlayers = save.players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            clubId: currentClub.id,
            weeklySalary,
            contractEndYear: curYr + 3,
            squadRole: 'Reserva' as const,
            shirtNumber: assignedNumber,
            transferRequest: undefined,
            persuadedUntilDate: undefined,
            sellOnPercent: clauses?.sellOnPercent || undefined,
            transferBonusCondition: clauses?.bonusClause || undefined,
            unavailableFields: p.unavailableFields?.filter((f) => f !== 'contractEndYear'),
          }
        : p
    );
    const nextTransfers = [
      {
        id: `tr_${Date.now()}`,
        date: save.currentDate,
        playerId: player.id,
        playerName: player.name,
        fromClubId: player.clubId,
        fromClubName: fromClub?.name || 'Livre no Mercado',
        toClubId: currentClub.id,
        toClubName: currentClub.name,
        fee,
        weeklySalary,
        type: (player.clubId ? 'Compra' : 'Livre') as 'Compra' | 'Livre',
        sellOnPercent: clauses?.sellOnPercent,
        bonusClause: clauses?.bonusClause,
      },
      ...seasonState.transfers,
    ];
    commitSave({
      ...save,
      clubs: nextClubs,
      players: nextPlayers,
      coach: {
        ...save.coach,
        careerStats: {
          ...save.coach.careerStats,
          signings: save.coach.careerStats.signings + 1,
        },
      },
      seasonState: { ...seasonState, transfers: nextTransfers },
      news: [
        {
          id: `news_${Date.now()}`,
          date: save.currentDate,
          category: 'Mercado' as const,
          title: `${currentClub.name} contrata ${player.name} (#${assignedNumber})`,
          summary: fee > 0
            ? `Negócio fechado com ${fromClub?.name || 'clube anterior'} por ${formatCurrency(fee, currentCountry?.currencySymbol)}${clauses?.sellOnPercent ? ` (+${clauses.sellOnPercent}% futura venda)` : ''}.`
            : `Atleta livre assina contrato com salário de ${formatCurrency(weeklySalary, currentCountry?.currencySymbol)}/mês.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    }, true);
    flashSaved(`${player.name} contratado (camisa #${assignedNumber})!`);
  };

  const handleToggleTransferList = (playerId: string) => {
    const exists = seasonState.transferListedIds.includes(playerId);
    const nextIds = exists
      ? seasonState.transferListedIds.filter((id) => id !== playerId)
      : [...seasonState.transferListedIds, playerId];
    onUpdateSave({
      ...save,
      seasonState: { ...seasonState, transferListedIds: nextIds },
    });
  };

  const completePlayerSale = (
    soldPlayer: Player,
    buyerClub: Club,
    saleAmount: number,
    headlinePrefix: string,
    extraSeasonPatch?: Partial<typeof seasonState>
  ) => {
    if (!currentClub) return;
    const buyerPlayers = playersByClubMap.get(buyerClub.id) || [];
    const newNumber = getNextAvailableShirtNumber(buyerPlayers, soldPlayer.primaryPosition);
    const sellOnPct = soldPlayer.sellOnPercent || 0;
    const originRecord =
      sellOnPct > 0
        ? seasonState.transfers.find((t) => t.playerId === soldPlayer.id && t.toClubId === currentClub.id && t.fromClubId)
        : undefined;
    const sellOnPayout =
      originRecord?.fromClubId && saleAmount > 0
        ? Math.round(saleAmount * (sellOnPct / 100))
        : 0;
    const netSellerProceeds = saleAmount - sellOnPayout;

    const nextClubs = save.clubs.map((c) => {
      if (c.id === currentClub.id) return { ...c, budget: c.budget + netSellerProceeds };
      if (c.id === buyerClub.id) return { ...c, budget: c.budget - saleAmount };
      if (sellOnPayout > 0 && originRecord?.fromClubId === c.id) {
        return { ...c, budget: c.budget + sellOnPayout };
      }
      return c;
    });
    const nextPlayers = save.players.map((p) =>
      p.id === soldPlayer.id
        ? {
            ...p,
            clubId: buyerClub.id,
            shirtNumber: newNumber,
            transferRequest: undefined,
            persuadedUntilDate: undefined,
            sellOnPercent: undefined,
            transferBonusCondition: undefined,
          }
        : p
    );
    const remainingUserPlayers = nextPlayers.filter((p) => p.clubId === currentClub.id);
    const nextTactics = removeSoldPlayerFromTactics(
      save.tactics,
      soldPlayer.id,
      remainingUserPlayers
    );
    const nextTransfers = [
      {
        id: `tr_${Date.now()}`,
        date: save.currentDate,
        playerId: soldPlayer.id,
        playerName: soldPlayer.name,
        fromClubId: currentClub.id,
        fromClubName: currentClub.name,
        toClubId: buyerClub.id,
        toClubName: buyerClub.name,
        fee: saleAmount,
        weeklySalary: soldPlayer.weeklySalary,
        type: 'Venda' as const,
      },
      ...seasonState.transfers,
    ];

    commitSave({
      ...save,
      clubs: nextClubs,
      players: nextPlayers,
      tactics: nextTactics,
      coach: {
        ...save.coach,
        careerStats: {
          ...save.coach.careerStats,
          sales: save.coach.careerStats.sales + 1,
        },
      },
      seasonState: {
        ...seasonState,
        incomingOffers: seasonState.incomingOffers.filter((o) => o.playerId !== soldPlayer.id),
        transferListedIds: seasonState.transferListedIds.filter((id) => id !== soldPlayer.id),
        transfers: nextTransfers,
        ...extraSeasonPatch,
      },
      news: [
        {
          id: `news_${Date.now()}`,
          date: save.currentDate,
          category: 'Mercado' as const,
          title: `${headlinePrefix}: ${soldPlayer.name} → ${buyerClub.shortName}`,
          summary: `${currentClub.shortName} negociou ${soldPlayer.name} com o ${buyerClub.name} por ${formatCurrency(saleAmount, currentCountry?.currencySymbol)}.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    }, true);
    flashSaved(
      `${soldPlayer.name} vendido ao ${buyerClub.shortName} por ${formatCurrency(saleAmount, currentCountry?.currencySymbol)}!`
    );
  };

  const handleRespondIncomingOffer = (offer: IncomingTransferOffer, accept: boolean) => {
    if (!currentClub) return;
    const remainingOffers = seasonState.incomingOffers.filter((o) => o.id !== offer.id);
    if (!accept) {
      commitSave({
        ...save,
        seasonState: { ...seasonState, incomingOffers: remainingOffers },
      }, true);
      flashSaved(`Proposta por ${offer.playerName} recusada.`);
      return;
    }

    const soldPlayer = save.players.find((p) => p.id === offer.playerId);
    const buyerClub = clubsMap.get(offer.buyerClubId);
    if (!soldPlayer || !buyerClub) return;
    completePlayerSale(soldPlayer, buyerClub, offer.offerAmount, 'Venda concluída', {
      incomingOffers: remainingOffers,
    });
  };

  const handleQuickSellPlayer = (player: Player, buyerClub: Club, amount: number) => {
    if (clubSquad.length <= 13) {
      flashSaved('Mínimo de 14 jogadores no elenco exigido para vender.');
      return;
    }
    completePlayerSale(player, buyerClub, amount, 'Venda Rápida');
  };

  const handleStartAuction = (player: Player, startingBid: number) => {
    if (!currentClub) return;
    if (clubSquad.length <= 13) {
      flashSaved('Mínimo de 14 jogadores no elenco exigido para leiloar.');
      return;
    }
    // Select up to 6 rival clubs interested based on reputation & financial power
    const interested = save.clubs
      .filter(
        (c) =>
          c.id !== currentClub.id &&
          c.divisionId !== 'reserve_pool' &&
          c.budget >= startingBid * 0.65
      )
      .sort(
        (a, b) =>
          Math.abs(a.reputation - player.overall) -
          Math.abs(b.reputation - player.overall)
      )
      .slice(0, 6);

    const biddersPool =
      interested.length > 0
        ? interested
        : save.clubs
            .filter((c) => c.id !== currentClub.id && c.divisionId !== 'reserve_pool')
            .sort((a, b) => b.budget - a.budget)
            .slice(0, 4);

    // First round opening bid right away
    const firstBidder = biddersPool[Math.floor(Math.random() * biddersPool.length)];
    const openingBid = Math.round((startingBid * (1 + Math.random() * 0.05)) / 10000) * 10000;
    const bids: PlayerAuctionBid[] = firstBidder
      ? [
          {
            clubId: firstBidder.id,
            clubName: firstBidder.name,
            amount: openingBid,
            round: 1,
          },
        ]
      : [];

    const auction: PlayerAuction = {
      id: `auc_${Date.now()}`,
      playerId: player.id,
      playerName: player.name,
      startingBid,
      currentBid: firstBidder ? openingBid : startingBid,
      highestBidderClubId: firstBidder?.id || null,
      highestBidderClubName: firstBidder?.name || null,
      round: 1,
      maxRounds: 4,
      interestedClubIds: biddersPool.map((c) => c.id),
      bids,
      status: 'active',
    };

    onUpdateSave({
      ...save,
      seasonState: {
        ...seasonState,
        activeAuction: auction,
      },
    });
    flashSaved(`Leilão de ${player.name} aberto!`);
  };

  const handleAdvanceAuctionRound = () => {
    const auction = seasonState.activeAuction;
    if (!auction || auction.round >= auction.maxRounds || auction.status === 'finished') return;

    const targetPlayer = save.players.find((p) => p.id === auction.playerId);
    const maxCap = Math.round((targetPlayer?.marketValue || auction.startingBid) * 1.45);
    const nextRound = auction.round + 1;

    const candidateIds = auction.interestedClubIds.filter(
      (cid) => cid !== auction.highestBidderClubId
    );
    const nextBids = [...auction.bids];
    let currentBid = auction.currentBid;
    let highestId = auction.highestBidderClubId;
    let highestName = auction.highestBidderClubName;

    // 1 to 2 competing bids per round if still under valuation cap
    const shuffled = [...candidateIds].sort(() => Math.random() - 0.5).slice(0, 2);
    shuffled.forEach((cid) => {
      const club = clubsMap.get(cid);
      if (!club) return;
      const stepPct = 0.04 + Math.random() * 0.06;
      const proposed = Math.round((currentBid * (1 + stepPct)) / 10000) * 10000;
      if (proposed <= Math.max(maxCap, Math.round(auction.startingBid * 1.3))) {
        currentBid = proposed;
        highestId = club.id;
        highestName = club.name;
        nextBids.push({
          clubId: club.id,
          clubName: club.name,
          amount: proposed,
          round: nextRound,
        });
      }
    });

    const updatedAuction: PlayerAuction = {
      ...auction,
      round: nextRound,
      currentBid,
      highestBidderClubId: highestId,
      highestBidderClubName: highestName,
      bids: nextBids,
      status: nextRound >= auction.maxRounds ? 'finished' : 'active',
    };

    onUpdateSave({
      ...save,
      seasonState: {
        ...seasonState,
        activeAuction: updatedAuction,
      },
    });
    flashSaved(
      nextBids.length > auction.bids.length
        ? `Rodada ${nextRound}: novo lance de ${highestName}!`
        : `Rodada ${nextRound}: nenhum lance acima de ${formatCurrency(currentBid, currentCountry?.currencySymbol)}.`
    );
  };

  const handleFinalizeAuction = (accept: boolean) => {
    const auction = seasonState.activeAuction;
    if (!auction) return;
    if (!accept || !auction.highestBidderClubId) {
      commitSave({
        ...save,
        seasonState: { ...seasonState, activeAuction: null },
      }, true);
      flashSaved(`Leilão de ${auction.playerName} encerrado sem venda.`);
      return;
    }

    const player = save.players.find((p) => p.id === auction.playerId);
    const buyer = clubsMap.get(auction.highestBidderClubId);
    if (!player || !buyer) return;

    completePlayerSale(player, buyer, auction.currentBid, 'Leilão Arrematado', {
      activeAuction: null,
    });
  };

  const handleUploadClubCrest = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentClub) return;
    try {
      const url = await compressImageFile(file, 220);
      onUpdateSave({
        ...save,
        clubs: save.clubs.map((c) =>
          c.id === currentClub.id ? { ...c, crest: { ...c.crest, customImageUrl: url } } : c
        ),
      });
      setShowCrestEditor(false);
      flashSaved(`Escudo de ${currentClub.shortName} atualizado!`);
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveClubCrestUrl = () => {
    if (!currentClub) return;
    const trimmed = crestUrlDraft.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/|^data:image\//i.test(trimmed)) {
      flashSaved('Informe uma URL válida iniciada por http:// ou https://');
      return;
    }
    onUpdateSave({
      ...save,
      clubs: save.clubs.map((c) =>
        c.id === currentClub.id ? { ...c, crest: { ...c.crest, customImageUrl: trimmed } } : c
      ),
    });
    setCrestUrlDraft('');
    setShowCrestEditor(false);
    flashSaved(`Escudo por URL aplicado em ${currentClub.shortName}!`);
  };

  const handleRestoreOfficialCrest = () => {
    if (!currentClub) return;
    onUpdateSave({
      ...save,
      clubs: save.clubs.map((c) =>
        c.id === currentClub.id
          ? { ...c, crest: { ...c.crest, customImageUrl: undefined } }
          : c
      ),
    });
    setShowCrestEditor(false);
    flashSaved(`Escudo vetorial oficial restaurado para ${currentClub.shortName}`);
  };

  const handleAcceptOffer = (offer: JobOffer) => {
    const targetClub = clubsMap.get(offer.clubId);
    if (!targetClub) return;

    const closedHistory = save.coach.jobHistory.map((j) =>
      j.endDate === null
        ? { ...j, endDate: save.currentDate, leaveReason: 'Mudança de clube' }
        : j
    );

    const newJob = {
      id: `job_${Date.now()}`,
      entityType: 'club' as const,
      entityId: targetClub.id,
      entityName: targetClub.name,
      countryName: offer.countryName,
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

    const newSalary = Math.max(15000, offer.weeklySalary);
    const curYr = Number(save.currentDate.slice(0, 4)) || 2027;
    const syncedStaff = ensureCompleteStaff(save.staff, save.coach.nationality);

    commitSave({
      ...save,
      currentClubId: targetClub.id,
      staff: syncedStaff,
      tactics: buildDefaultTacticsForClub(targetClub.id, save.players),
      jobOffers: [],
      coach: {
        ...save.coach,
        contractSalaryMonthly: newSalary,
        contractEndYear: curYr + 2,
        boardConfidence: targetClub.boardConfidence ?? 75,
        consecutivePoorResults: 0,
        jobHistory: [newJob, ...closedHistory],
      },
      news: [
        {
          id: `news_${Date.now()}`,
          date: save.currentDate,
          category: 'Carreira' as const,
          title: `${targetClub.name} anuncia ${save.coach.name} como novo técnico`,
          summary: `O treinador chega acompanhado de sua comissão técnica própria (${syncedStaff.length} profissionais) com a missão: ${targetClub.boardExpectation}.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    }, true);

    setSection('overview');
    flashSaved(`Contrato assinado com ${targetClub.name}`);
  };

  const handleResign = () => {
    if (!currentClub) return;
    const closedHistory = save.coach.jobHistory.map((j) =>
      j.endDate === null
        ? { ...j, endDate: save.currentDate, leaveReason: 'Pedido de demissão' }
        : j
    );
    const nextOffers = generateJobOffersForCoach(
      save.coach,
      save.clubs,
      save.currentDate,
      currentClub.id
    );
    const syncedStaff = ensureCompleteStaff(save.staff, save.coach.nationality);

    commitSave({
      ...save,
      currentClubId: null,
      staff: syncedStaff,
      tactics: buildDefaultTacticsForClub(null, save.players),
      jobOffers: nextOffers,
      coach: {
        ...save.coach,
        jobHistory: closedHistory,
      },
      news: [
        {
          id: `news_${Date.now()}`,
          date: save.currentDate,
          category: 'Carreira' as const,
          title: `${save.coach.name} pede demissão do ${currentClub.name}`,
          summary: currentClub.isCustom
            ? `O treinador deixou o comando; ${currentClub.name} seguirá ativo no campeonato sob gestão da diretoria.`
            : `O treinador está livre no mercado e levou sua comissão técnica (${syncedStaff.length} profissionais) consigo.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    }, true);

    setConfirmResign(false);
    setSection('overview');
    flashSaved('Demissão confirmada. Você está livre no mercado.');
  };

  const handleRefreshOffers = () => {
    const offers = generateJobOffersForCoach(save.coach, save.clubs, save.currentDate, save.currentClubId);
    onUpdateSave({ ...save, jobOffers: offers });
    flashSaved('Lista de propostas atualizada.');
  };

  const handleStaffRename = (staffId: string, newName: string) => {
    commitSave({
      ...save,
      staff: save.staff.map((m) => (m.id === staffId ? { ...m, name: newName } : m)),
    });
  };

  const handleSaveClubFromStadium = (updatedClub: Club, notice?: string) => {
    onUpdateSave({
      ...save,
      clubs: save.clubs.map((c) => (c.id === updatedClub.id ? updatedClub : c)),
    });
    if (notice) flashSaved(notice);
  };

  const handleSignSponsor = (offer: SponsorOfferTemplate) => {
    if (!currentClub) return;
    const contract = createSponsorshipContract(currentClub.id, offer, save.season, save.currentDate);
    const nextClubs = save.clubs.map((c) =>
      c.id === currentClub.id ? { ...c, budget: c.budget + offer.signingBonus } : c
    );
    commitSave(
      {
        ...save,
        clubs: nextClubs,
        seasonState: {
          ...seasonState,
          activeSponsors: {
            ...(seasonState.activeSponsors || {}),
            [currentClub.id]: contract,
          },
        },
        news: [
          {
            id: `news_spon_${Date.now()}`,
            date: save.currentDate,
            category: 'Clube' as const,
            title: `${currentClub.shortName} fecha patrocínio com ${offer.sponsorName}`,
            summary: `Contrato ${offer.tierLabel} para ${save.season}: luvas imediatas de ${formatCurrency(offer.signingBonus, currentCountry?.currencySymbol)} + ${formatCurrency(offer.weeklyIncome, currentCountry?.currencySymbol)}/mês.`,
            read: false,
          },
          ...save.news,
        ].slice(0, 35),
      },
      true
    );
    setShowSponsorModal(false);
    flashSaved(`Patrocínio ${offer.sponsorName} assinado!`);
  };

  const handleTakeLoan = (offer: BankLoanOffer) => {
    if (!currentClub) return;
    const activeLoans = (seasonState.bankLoans || []).filter(
      (l) => l.clubId === currentClub.id && l.status === 'active' && l.remainingAmount > 0
    );
    if (activeLoans.length >= 3) {
      flashSaved('Limite de 3 empréstimos ativos simultâneos atingido.');
      return;
    }
    const newLoan = createBankLoanRecord(currentClub.id, offer, save.currentDate);
    const nextClubs = save.clubs.map((c) =>
      c.id === currentClub.id ? { ...c, budget: c.budget + offer.principal } : c
    );
    commitSave(
      {
        ...save,
        clubs: nextClubs,
        seasonState: {
          ...seasonState,
          bankLoans: [newLoan, ...(seasonState.bankLoans || [])],
        },
        news: [
          {
            id: `news_loan_${Date.now()}`,
            date: save.currentDate,
            category: 'Clube' as const,
            title: `${currentClub.shortName} contrata crédito de ${formatCurrency(offer.principal, currentCountry?.currencySymbol)}`,
            summary: `Operação aprovada com ${offer.lenderName} (${offer.weeksTotal}x mensais de ${formatCurrency(offer.weeklyInstallment, currentCountry?.currencySymbol)}).`,
            read: false,
          },
          ...save.news,
        ].slice(0, 35),
      },
      true
    );
    flashSaved(`Empréstimo de ${formatCurrency(offer.principal, currentCountry?.currencySymbol)} creditado!`);
  };

  const handlePayOffLoan = (loanId: string) => {
    if (!currentClub) return;
    const loan = (seasonState.bankLoans || []).find(
      (l) => l.id === loanId && l.clubId === currentClub.id && l.status === 'active'
    );
    if (!loan) return;
    if (currentClub.budget < loan.remainingAmount) {
      flashSaved('Saldo em caixa insuficiente para quitar este empréstimo agora.');
      return;
    }
    const nextClubs = save.clubs.map((c) =>
      c.id === currentClub.id ? { ...c, budget: c.budget - loan.remainingAmount } : c
    );
    const nextLoans = (seasonState.bankLoans || []).map((l) =>
      l.id === loan.id
        ? { ...l, remainingAmount: 0, weeksPaid: l.weeksTotal, status: 'paid' as const }
        : l
    );
    commitSave(
      {
        ...save,
        clubs: nextClubs,
        seasonState: {
          ...seasonState,
          bankLoans: nextLoans,
        },
      },
      true
    );
    flashSaved(`Empréstimo com ${loan.lenderName} quitado!`);
  };

  const handleUpdateTrainingSchedule = (nextSchedule: ClubTrainingSchedule) => {
    if (!currentClub) return;
    commitSave(
      {
        ...save,
        seasonState: {
          ...seasonState,
          trainingSchedules: {
            ...(seasonState.trainingSchedules || {}),
            [currentClub.id]: nextSchedule,
          },
        },
      },
      true
    );
    flashSaved('Agenda semanal de treinos e folgas atualizada!');
  };

  const handleRunTraining = (focus: TrainingFocus, focusPlayerIds: string[]) => {
    if (!currentClub) return;
    const trainingWeek = getClubTrainingWeekState(
      seasonState,
      currentClub.id,
      save.currentDate,
      save.staff
    );
    if (trainingWeek.sessionsUsed >= trainingWeek.maxSessionsPerWeek) {
      flashSaved('Todas as sessões extras desta semana já foram realizadas.');
      return;
    }
    const res = executeWeeklyTrainingSession({
      players: save.players,
      youthPlayers: currentClubYouth,
      clubId: currentClub.id,
      focus,
      focusPlayerIds,
      staff: save.staff,
    });
    const nextWeekState = {
      ...trainingWeek,
      sessionsUsed: trainingWeek.sessionsUsed + 1,
      lastFocus: focus,
      lastReport: res.report,
    };
    const curSchedule = getClubTrainingSchedule(seasonState, currentClub.id);
    const nextSchedule: ClubTrainingSchedule = {
      ...curSchedule,
      focusPlayerIds,
      executedDates: {
        ...(curSchedule.executedDates || {}),
        [save.currentDate]: focus,
      },
    };
    const extraNews =
      res.leveledUpNames.length > 0 || res.convertedPositions.length > 0
        ? [
            {
              id: `news_trn_${Date.now()}`,
              date: save.currentDate,
              category: 'Clube' as const,
              title: `CT ${currentClub.shortName}: destaques da semana de treinos`,
              summary: res.report,
              read: false,
            },
          ]
        : [];

    commitSave(
      {
        ...save,
        players: res.updatedPlayers,
        seasonState: {
          ...seasonState,
          trainingByClub: {
            ...(seasonState.trainingByClub || {}),
            [currentClub.id]: nextWeekState,
          },
          trainingSchedules: {
            ...(seasonState.trainingSchedules || {}),
            [currentClub.id]: nextSchedule,
          },
          youthAcademy: {
            ...(seasonState.youthAcademy || {}),
            [currentClub.id]: res.updatedYouthPlayers,
          },
        },
        news: [...extraNews, ...save.news].slice(0, 35),
      },
      true
    );
    flashSaved(
      res.convertedPositions.length > 0
        ? `${res.convertedPositions[0].playerName} mudou para ${res.convertedPositions[0].to}!`
        : res.leveledUpNames.length > 0
        ? `Treino aplicado · ${res.leveledUpNames[0]} subiu de OVR!`
        : 'Treino conjunto (elenco + base) concluído!'
    );
    return { report: res.report };
  };

  const handleStartPositionTraining = (playerId: string, targetPosition: PositionCode) => {
    const target = save.players.find((p) => p.id === playerId);
    if (!target || target.primaryPosition === targetPosition) return;
    const totalSessions = getSessionsNeededForPositionSwitch(
      target.primaryPosition,
      targetPosition,
      target.age
    );
    commitSave(
      {
        ...save,
        players: save.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                positionTraining: {
                  targetPosition,
                  progress: 0,
                  sessionsDone: 0,
                  totalSessions,
                },
              }
            : p
        ),
      },
      true
    );
    flashSaved(`${target.name} iniciou adaptação para ${targetPosition} (${totalSessions} sessões).`);
  };

  const handleCancelPositionTraining = (playerId: string) => {
    commitSave(
      {
        ...save,
        players: save.players.map((p) =>
          p.id === playerId ? { ...p, positionTraining: undefined } : p
        ),
      },
      true
    );
    flashSaved('Treino de mudança de posição cancelado.');
  };

  const handlePersuadeVeteranStay = (playerId: string) => {
    const target = save.players.find((p) => p.id === playerId);
    if (!target) return;
    if (target.age >= 50) {
      flashSaved(`${target.name} atingiu o limite máximo de 50 anos e se aposentará ao fim da temporada.`);
      return;
    }
    const yr = Number(save.season.slice(0, 4)) || seasonState.seasonYear || 2027;
    commitSave(
      {
        ...save,
        players: save.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                retirementIntent: 'avaliando' as const,
                retirementPersuadedYear: yr,
                morale: Math.min(100, p.morale + 5),
              }
            : p
        ),
      },
      true
    );
    flashSaved(`${target.name} aceitou repensar e disputar mais uma temporada!`);
  };

  const handleRetireVeteranNow = (playerId: string) => {
    if (!currentClub) return;
    const target = save.players.find((p) => p.id === playerId && p.clubId === currentClub.id);
    if (!target || target.age < 35) return;

    const remainingSquad = save.players.filter(
      (p) => p.clubId === currentClub.id && p.id !== playerId
    );
    if (remainingSquad.length < 11) {
      flashSaved('É necessário manter ao menos 11 jogadores no elenco para aposentar um atleta.');
      return;
    }
    if (
      target.primaryPosition === 'GOL' &&
      !remainingSquad.some((p) => p.primaryPosition === 'GOL')
    ) {
      flashSaved('Contrate ou promova outro goleiro antes de aposentar este goleiro.');
      return;
    }

    const retireYear = Number(save.season.slice(0, 4)) || seasonState.seasonYear || 2027;
    const retiredRecord: RetiredPlayerRecord = {
      id: target.id,
      name: target.name,
      age: target.age,
      nationality: target.nationality,
      lastClubId: currentClub.id,
      lastClubName: currentClub.name,
      primaryPosition: target.primaryPosition,
      overall: target.overall,
      year: retireYear,
    };

    const nextPlayers = save.players.filter((p) => p.id !== playerId);
    let nextStarters = [...save.tactics.starters];
    let nextBench = save.tactics.benchIds.filter((id) => id !== playerId);
    const starterIdx = nextStarters.findIndex((s) => s.playerId === playerId);
    if (starterIdx !== -1) {
      const starterIdSet = new Set(nextStarters.map((s) => s.playerId));
      const neededSlot = nextStarters[starterIdx];
      const availablePool = remainingSquad.filter((p) => !starterIdSet.has(p.id));
      const benchOrder = new Map(nextBench.map((id, i) => [id, i]));
      const replacement =
        availablePool
          .slice()
          .sort((a, b) => {
            if (neededSlot.assignedRole === 'GOL') {
              const aGk = a.primaryPosition === 'GOL' ? 1 : 0;
              const bGk = b.primaryPosition === 'GOL' ? 1 : 0;
              if (aGk !== bGk) return bGk - aGk;
            }
            const aBench = benchOrder.has(a.id) ? 1 : 0;
            const bBench = benchOrder.has(b.id) ? 1 : 0;
            if (aBench !== bBench) return bBench - aBench;
            return b.overall - a.overall;
          })[0] || null;

      if (replacement) {
        nextStarters[starterIdx] = {
          ...neededSlot,
          playerId: replacement.id,
        };
        nextBench = nextBench.filter((id) => id !== replacement.id);
      } else {
        nextStarters = nextStarters.filter((s) => s.playerId !== playerId);
      }
    }

    const fallbackStarterId = nextStarters[0]?.playerId || remainingSquad[0]?.id || null;
    const nextTactics: TacticsConfig = {
      ...save.tactics,
      starters: nextStarters,
      benchIds: nextBench,
      captainId: save.tactics.captainId === playerId ? fallbackStarterId : save.tactics.captainId,
      freeKickTakerId:
        save.tactics.freeKickTakerId === playerId
          ? fallbackStarterId
          : save.tactics.freeKickTakerId,
      penaltyTakerId:
        save.tactics.penaltyTakerId === playerId
          ? fallbackStarterId
          : save.tactics.penaltyTakerId,
      cornerTakerId:
        save.tactics.cornerTakerId === playerId ? fallbackStarterId : save.tactics.cornerTakerId,
    };

    const nextNews = [
      {
        id: `news_retire_${target.id}_${Date.now()}`,
        date: save.currentDate,
        category: 'Clube' as const,
        title: `${target.name} anuncia aposentadoria aos ${target.age} anos`,
        summary: `Em comum acordo com o comando técnico, o veterano ${target.name} (${target.primaryPosition}, OVR ${target.overall}) encerrou oficialmente sua carreira profissional pelo ${currentClub.name}.`,
        read: false,
      },
      ...save.news,
    ].slice(0, 80);

    const nextCareerRecords = { ...(seasonState.careerPlayerRecords || {}) };
    if (nextCareerRecords[playerId]) {
      nextCareerRecords[playerId] = {
        ...nextCareerRecords[playerId],
        retired: true,
        retiredYear: retireYear,
        lastClubId: currentClub.id,
        lastClubName: currentClub.name,
      };
    }

    const nextSave: CareerSave = syncActiveSlotToSave({
      ...save,
      players: nextPlayers,
      tactics: nextTactics,
      news: nextNews,
      seasonState: {
        ...seasonState,
        transferListedIds: seasonState.transferListedIds.filter((id) => id !== playerId),
        incomingOffers: seasonState.incomingOffers.filter((o) => o.playerId !== playerId),
        loans: (seasonState.loans || []).filter((l) => l.playerId !== playerId),
        activeAuction:
          seasonState.activeAuction?.playerId === playerId ? null : seasonState.activeAuction,
        retiredPlayers: [retiredRecord, ...(seasonState.retiredPlayers || [])].slice(0, 2000),
        careerPlayerRecords: nextCareerRecords,
      },
    });

    if (inspectedPlayerId === playerId) {
      setInspectedPlayerId(remainingSquad[0]?.id || null);
    }
    if (modalPlayerId === playerId) {
      setModalPlayerId(null);
    }
    commitSave(nextSave, true);
    soundEngine.playMenuConfirm();
    flashSaved(`${target.name} aposentou-se oficialmente pelo ${currentClub.shortName}.`);
  };

  const handleConvinceTransferRequestStay = (playerId: string) => {
    const target = save.players.find((p) => p.id === playerId);
    if (!target || !target.transferRequest) return;
    const loyaltyScore = target.personality.loyalty + (target.morale >= 65 ? 10 : 0);
    const persuaded =
      target.transferRequest.urgency === 'media'
        ? loyaltyScore >= 55 || Math.random() < 0.72
        : loyaltyScore >= 72 || Math.random() < 0.45;

    if (persuaded) {
      const nextListed = seasonState.transferListedIds.filter((id) => id !== playerId);
      commitSave(
        {
          ...save,
          players: save.players.map((p) =>
            p.id === playerId
              ? {
                  ...p,
                  transferRequest: undefined,
                  persuadedUntilDate: addDaysISO(save.currentDate, 90),
                  morale: Math.min(100, p.morale + 12),
                }
              : p
          ),
          seasonState: {
            ...seasonState,
            transferListedIds: nextListed,
          },
        },
        true
      );
      flashSaved(`${target.name} aceitou ficar e retomou o foco no ${currentClub?.shortName || 'clube'}!`);
    } else {
      const nextListed = seasonState.transferListedIds.includes(playerId)
        ? seasonState.transferListedIds
        : [...seasonState.transferListedIds, playerId];
      commitSave(
        {
          ...save,
          players: save.players.map((p) =>
            p.id === playerId
              ? {
                  ...p,
                  transferRequest: p.transferRequest
                    ? { ...p.transferRequest, urgency: 'alta' as const }
                    : undefined,
                  persuadedUntilDate: addDaysISO(save.currentDate, 20),
                }
              : p
          ),
          seasonState: {
            ...seasonState,
            transferListedIds: nextListed,
          },
        },
        true
      );
      flashSaved(`${target.name} manteve o pedido de saída e foi colocado na lista de vendas.`);
    }
  };

  const handleChangeShirtNumberInSquad = (player: Player, rawNum: number) => {
    if (!currentClub) return;
    const num = Math.max(1, Math.min(99, Math.floor(rawNum || 1)));
    const prevNum = player.shirtNumber ?? 99;
    if (num === prevNum) return;

    const conflicting = clubSquad.find((p) => p.id !== player.id && p.shirtNumber === num);
    const nextPlayers = save.players.map((p) => {
      if (p.id === player.id) return { ...p, shirtNumber: num };
      if (conflicting && p.id === conflicting.id) return { ...p, shirtNumber: prevNum };
      return p;
    });
    commitSave({ ...save, players: nextPlayers });
    flashSaved(
      conflicting
        ? `Camisa #${num} atribuída a ${player.name} (trocada com ${conflicting.name} → #${prevNum}).`
        : `${player.name} agora veste a camisa #${num}.`
    );
  };

  const handleLoanPlayer = (
    player: Player,
    fee: number,
    clauses?: {
      optionToBuyFee?: number;
      mandatoryBuyFee?: number;
      wageSplitPct?: number;
      contractYearsOnBuy?: number;
    }
  ) => {
    if (!currentClub || !player.clubId) return;
    if (fee > 0 && currentClub.budget < fee) {
      flashSaved('Saldo em caixa insuficiente para pagar a taxa de empréstimo.');
      return;
    }
    const curYr = Number(save.currentDate.slice(0, 4)) || seasonState.seasonYear;
    const fromClub = clubsMap.get(player.clubId);
    const assignedNumber = getNextAvailableShirtNumber(clubSquad, player.primaryPosition);
    const nextClubs = save.clubs.map((c) => {
      if (c.id === currentClub.id) return { ...c, budget: c.budget - fee };
      if (fromClub && c.id === fromClub.id) return { ...c, budget: c.budget + fee };
      return c;
    });
    const nextPlayers = save.players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            clubId: currentClub.id,
            contractEndYear: curYr,
            squadRole: 'Reserva' as const,
            shirtNumber: assignedNumber,
            transferRequest: undefined,
            persuadedUntilDate: undefined,
          }
        : p
    );
    const loanRecord = {
      id: `loan_${Date.now()}`,
      playerId: player.id,
      playerName: player.name,
      fromClubId: player.clubId,
      toClubId: currentClub.id,
      fee,
      returnDate: `${curYr}-12-31`,
      optionToBuyFee: clauses?.optionToBuyFee,
      mandatoryBuyFee: clauses?.mandatoryBuyFee,
      wageSplitPct: clauses?.wageSplitPct ?? 100,
      contractYearsOnBuy: clauses?.contractYearsOnBuy ?? 3,
    };
    const nextTransfers = [
      {
        id: `tr_${Date.now()}`,
        date: save.currentDate,
        playerId: player.id,
        playerName: `${player.name} (Empréstimo)`,
        fromClubId: player.clubId,
        fromClubName: fromClub?.name || 'Clube Anterior',
        toClubId: currentClub.id,
        toClubName: currentClub.name,
        fee,
        weeklySalary: player.weeklySalary,
        type: 'Empréstimo' as const,
      },
      ...seasonState.transfers,
    ];
    commitSave({
      ...save,
      clubs: nextClubs,
      players: nextPlayers,
      seasonState: {
        ...seasonState,
        loans: [loanRecord, ...(seasonState.loans || [])],
        transfers: nextTransfers,
      },
      news: [
        {
          id: `news_${Date.now()}`,
          date: save.currentDate,
          category: 'Mercado' as const,
          title: `${currentClub.shortName} acerta empréstimo de ${player.name}`,
          summary: `${player.name} chega por empréstimo do ${fromClub?.name || 'clube'} até ${curYr}${clauses?.mandatoryBuyFee ? ` (obrigação ${formatCurrency(clauses.mandatoryBuyFee, currentCountry?.currencySymbol)})` : clauses?.optionToBuyFee ? ` (opção ${formatCurrency(clauses.optionToBuyFee, currentCountry?.currencySymbol)})` : ''}.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    }, true);
    flashSaved(`${player.name} emprestado (#${assignedNumber})!`);
  };

  const handleExerciseLoanOption = (loanId: string) => {
    if (!currentClub) return;
    const loan = (seasonState.loans || []).find((l) => l.id === loanId);
    if (!loan || loan.toClubId !== currentClub.id) return;
    const buyFee = loan.mandatoryBuyFee || loan.optionToBuyFee;
    if (!buyFee) return;
    if (currentClub.budget < buyFee) {
      flashSaved('Orçamento insuficiente para exercer a opção de compra.');
      return;
    }
    const player = save.players.find((p) => p.id === loan.playerId);
    const fromClub = clubsMap.get(loan.fromClubId);
    if (!player) return;
    const curYr = Number(save.currentDate.slice(0, 4)) || seasonState.seasonYear;
    const nextClubs = save.clubs.map((c) => {
      if (c.id === currentClub.id) return { ...c, budget: c.budget - buyFee };
      if (c.id === loan.fromClubId) return { ...c, budget: c.budget + buyFee };
      return c;
    });
    const nextPlayers = save.players.map((p) =>
      p.id === player.id
        ? {
            ...p,
            clubId: currentClub.id,
            contractEndYear: curYr + (loan.contractYearsOnBuy || 3),
            unavailableFields: p.unavailableFields?.filter((f) => f !== 'contractEndYear'),
          }
        : p
    );
    commitSave({
      ...save,
      clubs: nextClubs,
      players: nextPlayers,
      seasonState: {
        ...seasonState,
        loans: (seasonState.loans || []).filter((l) => l.id !== loanId),
        transfers: [
          {
            id: `tr_opt_${Date.now()}`,
            date: save.currentDate,
            playerId: player.id,
            playerName: player.name,
            fromClubId: loan.fromClubId,
            fromClubName: fromClub?.name || 'Clube Anterior',
            toClubId: currentClub.id,
            toClubName: currentClub.name,
            fee: buyFee,
            weeklySalary: player.weeklySalary,
            type: 'Compra' as const,
          },
          ...seasonState.transfers,
        ],
      },
      news: [
        {
          id: `news_opt_${Date.now()}`,
          date: save.currentDate,
          category: 'Mercado' as const,
          title: `${currentClub.shortName} compra ${player.name} em definitivo`,
          summary: `Clube exerceu cláusula de ${formatCurrency(buyFee, currentCountry?.currencySymbol)} junto ao ${fromClub?.shortName || 'clube anterior'}.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    }, true);
    flashSaved(`${player.name} comprado em definitivo!`);
  };

  const handleRenewPlayerContract = (playerId: string, extraYears: number, newSalary: number) => {
    if (!currentClub) return;
    const player = save.players.find((p) => p.id === playerId && p.clubId === currentClub.id);
    if (!player) return;
    const curYr = Number(save.currentDate.slice(0, 4)) || seasonState.seasonYear;
    const baseYr = Math.max(curYr, player.contractEndYear);
    const nextEndYr = Math.min(curYr + 6, baseYr + Math.max(1, extraYears));
    commitSave({
      ...save,
      players: save.players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              contractEndYear: nextEndYr,
              weeklySalary: newSalary,
              morale: Math.min(100, p.morale + 5),
              unavailableFields: p.unavailableFields?.filter((f) => f !== 'contractEndYear'),
            }
          : p
      ),
    }, true);
    flashSaved(`Contrato de ${player.name} renovado até ${nextEndYr}!`);
  };

  const handleEnsureYouthPool = () => {
    if (!currentClub) return;
    const map = seasonState.youthAcademy || {};
    const existing = map[currentClub.id] || [];
    const hasRealOrPromoted =
      existing.some((y) => y.id.startsWith('yp_real_')) ||
      save.players.some((p) => p.clubId === currentClub.id && p.id.startsWith('pro_yp_real_'));
    if (existing.length > 0 && hasRealOrPromoted) return;

    const realPool = generateInitialYouthForClub(currentClub, clubSquad);
    if (existing.length > 0 && !realPool.some((y) => y.id.startsWith('yp_real_'))) {
      return;
    }

    commitSave({
      ...save,
      seasonState: {
        ...seasonState,
        youthAcademy: {
          ...map,
          [currentClub.id]: realPool,
        },
      },
    });
  };

  const handlePromoteYouth = (yp: YouthPlayer) => {
    if (!currentClub) return;
    const assignedNumber = getNextAvailableShirtNumber(clubSquad, yp.primaryPosition);
    const birthYear = seasonState.seasonYear - yp.age;
    const promotedPlayer: Player = {
      id: `pro_${yp.id}_${Date.now()}`,
      name: yp.nickname ? `${yp.name} (${yp.nickname})` : yp.name,
      age: yp.age,
      birthDate: `${birthYear}-05-15`,
      nationality: yp.nationality,
      heightCm: yp.primaryPosition === 'GOL' ? 188 : 178,
      preferredFoot: yp.preferredFoot,
      primaryPosition: yp.primaryPosition,
      secondaryPositions: [],
      overall: yp.overall,
      potential: yp.potential,
      clubId: currentClub.id,
      marketValue: yp.estimatedValue,
      weeklySalary: yp.weeklySalary,
      contractEndYear: seasonState.seasonYear + 4,
      morale: 84,
      fitness: 96,
      injuryDaysLeft: 0,
      suspendedMatches: 0,
      attributes: {
        technical: {
          passing: Math.min(90, yp.overall + 3),
          finishing: Math.min(90, yp.overall + (yp.primaryPosition === 'ATA' ? 5 : -4)),
          dribbling: Math.min(90, yp.overall + 4),
          marking: Math.min(90, yp.overall + (yp.primaryPosition === 'ZAG' ? 6 : -6)),
          crossing: Math.min(90, yp.overall + 1),
          goalkeeping: yp.primaryPosition === 'GOL' ? yp.overall + 4 : 15,
        },
        physical: {
          pace: Math.min(92, yp.overall + 7),
          stamina: Math.min(92, yp.overall + 5),
          strength: Math.min(88, yp.overall - 2),
          agility: Math.min(92, yp.overall + 6),
        },
        mental: {
          vision: Math.min(88, yp.overall),
          positioning: Math.min(88, yp.overall + 1),
          composure: Math.min(88, yp.overall - 1),
          workRate: 78,
        },
      },
      personality: {
        leadership: 55,
        professionalism: 78,
        discipline: 74,
        ambition: 84,
        loyalty: 80,
        temperament: 72,
      },
      isGenerated: true,
      squadRole: 'Base',
      shirtNumber: assignedNumber,
    };

    const currentYouthList = (seasonState.youthAcademy?.[currentClub.id] || []).filter(
      (item) => item.id !== yp.id
    );

    commitSave({
      ...save,
      players: [promotedPlayer, ...save.players],
      coach: {
        ...save.coach,
        careerStats: {
          ...save.coach.careerStats,
          youthPromoted: save.coach.careerStats.youthPromoted + 1,
        },
      },
      seasonState: {
        ...seasonState,
        youthAcademy: {
          ...(seasonState.youthAcademy || {}),
          [currentClub.id]: currentYouthList,
        },
      },
      news: [
        {
          id: `news_${Date.now()}`,
          date: save.currentDate,
          category: 'Clube' as const,
          title: `Base: ${promotedPlayer.name} promovido ao profissional (#${assignedNumber})`,
          summary: `Revelado na Academia de Juniores do ${currentClub.shortName}, o jovem de ${yp.age} anos integra o elenco principal.`,
          read: false,
        },
        ...save.news,
      ].slice(0, 35),
    }, true);
    flashSaved(`${promotedPlayer.name} promovido ao elenco (#${assignedNumber})!`);
  };

  const handleDismissYouth = (youthId: string) => {
    if (!currentClub) return;
    const list = (seasonState.youthAcademy?.[currentClub.id] || []).filter(
      (item) => item.id !== youthId
    );
    commitSave({
      ...save,
      seasonState: {
        ...seasonState,
        youthAcademy: {
          ...(seasonState.youthAcademy || {}),
          [currentClub.id]: list,
        },
      },
    }, true);
    flashSaved('Jovem dispensado da Academia.');
  };

  const handleRenameYouth = (youthId: string, nickname: string) => {
    if (!currentClub) return;
    const list = (seasonState.youthAcademy?.[currentClub.id] || []).map((item) =>
      item.id === youthId ? { ...item, nickname: nickname || undefined } : item
    );
    commitSave({
      ...save,
      seasonState: {
        ...seasonState,
        youthAcademy: {
          ...(seasonState.youthAcademy || {}),
          [currentClub.id]: list,
        },
      },
    }, true);
    flashSaved('Apelido atualizado na Academia!');
  };

  const handleAddAIManager = (manager: CustomAIManager) => {
    const nextManagers = [manager, ...(seasonState.aiManagers || [])];
    const nextSwitches = manager.clubId
      ? [
          {
            id: `sw_${Date.now()}`,
            date: save.currentDate,
            coachName: manager.name,
            fromClubName: 'Mercado Livre',
            toClubName: clubsMap.get(manager.clubId)?.name || 'Clube',
            reason: 'Contratação registrada',
          },
          ...(seasonState.managerSwitches || []),
        ]
      : seasonState.managerSwitches || [];

    onUpdateSave({
      ...save,
      seasonState: {
        ...seasonState,
        aiManagers: nextManagers,
        managerSwitches: nextSwitches,
      },
    });
    flashSaved(`Técnico ${manager.name} adicionado!`);
  };

  const handleRemoveAIManager = (managerId: string) => {
    commitSave({
      ...save,
      seasonState: {
        ...seasonState,
        aiManagers: (seasonState.aiManagers || []).filter((m) => m.id !== managerId),
      },
    });
    flashSaved('Técnico removido da lista.');
  };

  const handleRegisterRejectedBid = (playerId: string, reason: string) => {
    const prevMap = seasonState.rejectedBidsByPlayerId || {};
    const prevEntry = prevMap[playerId];
    const nextStrikes = (prevEntry?.strikes || 0) + 1;
    commitSave({
      ...save,
      seasonState: {
        ...seasonState,
        rejectedBidsByPlayerId: {
          ...prevMap,
          [playerId]: {
            strikes: nextStrikes,
            lastReason: reason,
            lockedUntilDate: nextStrikes >= 4 ? save.currentDate : prevEntry?.lockedUntilDate,
          },
        },
      },
    });
  };

  const handleAddHumanCoach = (name: string, nationality: string, clubId: string | null) => {
    if (humanCoaches.length >= MAX_HUMAN_COACHES) {
      flashSaved(`Limite de ${MAX_HUMAN_COACHES} técnicos humanos atingido.`);
      return;
    }
    const targetClub = clubId ? clubsMap.get(clubId) || null : null;
    const slot = createQuickHumanCoachSlot(name, nationality, targetClub, save.players, save.currentDate);
    slot.staff = generateCoachStaff(nationality, 1);
    const nextSave = addHumanCoachToSave(save, slot, true);
    onUpdateSave(nextSave, true);
    flashSaved(`${slot.coach.name} assumiu ${targetClub ? targetClub.shortName : 'carreira livre'}!`);
  };

  const handleSwitchHumanCoach = (targetIndex: number) => {
    const nextSave = switchActiveCoach(save, targetIndex);
    onUpdateSave(nextSave, true);
    flashSaved(`Controle alternado para ${nextSave.coach.name}.`);
  };

  const handleRemoveHumanCoach = (coachId: string) => {
    const nextSave = removeHumanCoachFromSave(save, coachId);
    onUpdateSave(nextSave, true);
    flashSaved('Técnico humano removido do save.');
  };

  const getClubNameById = (clubId: string | null) => {
    if (!clubId) return 'Sem Clube (Livre)';
    return clubsMap.get(clubId)?.name || 'Desconhecido';
  };

  const coachAge = calculateAgeFromBirth(save.coach.birthDate, save.currentDate);
  const nextOpponent = nextMatch
    ? clubsMap.get(nextMatch.homeClubId === save.currentClubId ? nextMatch.awayClubId : nextMatch.homeClubId) || null
    : null;

  return (
    <div className="min-h-screen ps2-console-bg ps2-carbon-mesh text-slate-100 flex flex-col">
      {/* Hidden Crest Upload Input */}
      <input
        ref={crestUploadRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleUploadClubCrest}
        className="hidden"
      />

      {/* Live Brasfoot Match Modal */}
      {activeLiveFixture && currentClub && (() => {
        const homeHumanSlot = humanCoaches.find(
          (hc) => hc.currentClubId === activeLiveFixture.homeClubId
        );
        const awayHumanSlot = humanCoaches.find(
          (hc) => hc.currentClubId === activeLiveFixture.awayClubId
        );
        const isHotseat2P =
          Boolean(homeHumanSlot && awayHumanSlot) &&
          activeLiveFixture.homeClubId !== activeLiveFixture.awayClubId;

        return (
          <MatchDayModal
            key={activeLiveFixture.id}
            fixture={activeLiveFixture}
            clubs={save.clubs}
            players={save.players}
            userClubId={currentClub.id}
            userCoachName={save.coach.name}
            userTactics={save.tactics}
            selectedKit={save.selectedKit || 'home'}
            seasonState={seasonState}
            currencySymbol={currentCountry?.currencySymbol || 'R$'}
            isHotseat2P={isHotseat2P}
            humanClubIds={humanClubIds}
            homeHumanCoachName={homeHumanSlot?.coach.name}
            awayHumanCoachName={awayHumanSlot?.coach.name}
            homeHumanTactics={
              homeHumanSlot
                ? homeHumanSlot.currentClubId === save.currentClubId
                  ? save.tactics
                  : homeHumanSlot.tactics
                : undefined
            }
            awayHumanTactics={
              awayHumanSlot
                ? awayHumanSlot.currentClubId === save.currentClubId
                  ? save.tactics
                  : awayHumanSlot.tactics
                : undefined
            }
            awaySelectedKit={
              awayHumanSlot
                ? awayHumanSlot.currentClubId === save.currentClubId
                  ? save.selectedKit || 'home'
                  : awayHumanSlot.selectedKit || 'home'
                : undefined
            }
            onChangeKit={(kit, clubId) => {
              const targetClubId = clubId || save.currentClubId;
              const updatedList = humanCoaches.map((hc) =>
                hc.currentClubId === targetClubId ? { ...hc, selectedKit: kit } : hc
              );
              const nextSave: CareerSave = {
                ...save,
                selectedKit:
                  targetClubId === save.currentClubId ? kit : save.selectedKit || 'home',
                humanCoaches: updatedList,
              };
              onUpdateSave(syncActiveSlotToSave(nextSave));
            }}
            onFinishMatch={handleFinishLiveMatch}
          />
        );
      })()}

      {/* Opponent Scouting & Tactical Plan Modal */}
      {showScoutModal && currentClub && nextOpponent && (
        <OpponentScoutModal
          userClub={currentClub}
          opponentClub={nextOpponent}
          userPlayers={clubSquad}
          opponentPlayers={playersByClubMap.get(nextOpponent.id) || []}
          userTactics={save.tactics}
          seasonState={seasonState}
          fixture={nextMatch}
          currencySymbol={currentCountry?.currencySymbol || 'R$'}
          onApplyTacticalPlan={(patch, planTitle) => {
            commitSave({
              ...save,
              tactics: {
                ...save.tactics,
                ...patch,
              },
            });
            setShowScoutModal(false);
            flashSaved(`Plano "${planTitle}" aplicado à tática!`);
          }}
          onClose={() => setShowScoutModal(false)}
        />
      )}

      {/* Press Interview Modal ("Coletiva de Imprensa") */}
      {showInterviewModal && currentClub && (
        <PressInterviewModal
          save={save}
          currentClub={currentClub}
          clubs={save.clubs}
          squad={clubSquad}
          seasonState={seasonState}
          currencySymbol={currentCountry?.currencySymbol || 'R$'}
          lastFixture={interviewFixtureContext}
          nextFixture={nextMatch}
          onCompleteInterview={handleCompleteInterview}
          onClose={() => {
            setShowInterviewModal(false);
            setInterviewFixtureContext(null);
            launchQueuedFixtureIfPresent(save, activeCoachIndex);
          }}
        />
      )}

      {/* Brasfoot Stadium Modal */}
      {showStadiumModal && currentClub && (
        <StadiumModal
          club={currentClub}
          country={currentCountry}
          weeklyWageTotal={weeklyWageTotal}
          isModal
          onSaveClub={handleSaveClubFromStadium}
          onClose={() => setShowStadiumModal(false)}
        />
      )}

      {/* Calendar Important Decision Pause Modal */}
      {pendingDecisionPrompt && (
        <div className="fixed inset-0 z-[82] flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-lg rounded-sm border-2 border-amber-400/70 club-workspace-bg text-slate-100 shadow-2xl overflow-hidden">
            <div className="ps2-header-bar px-5 py-3.5 flex items-center justify-between border-b border-amber-500/40">
              <div className="flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-amber-300" />
                <span className="font-display text-base font-extrabold uppercase tracking-wider text-amber-300">
                  Decisão da Carreira · {formatDateBR(pendingDecisionPrompt.date)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPendingDecisionPrompt(null)}
                className="text-slate-300 hover:text-white cursor-pointer"
                aria-label="Fechar decisão"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <h3 className="font-display text-xl font-bold text-white">
                {pendingDecisionPrompt.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {pendingDecisionPrompt.summary}
              </p>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
                {pendingDecisionPrompt.type === 'club_job_offer' && pendingDecisionPrompt.offer && (
                  <button
                    type="button"
                    onClick={() => {
                      const of = pendingDecisionPrompt.offer!;
                      setPendingDecisionPrompt(null);
                      handleAcceptOffer(of);
                    }}
                    className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Aceitar Proposta
                  </button>
                )}
                {pendingDecisionPrompt.type === 'national_team_offer' &&
                  pendingDecisionPrompt.nationalOffer && (
                    <button
                      type="button"
                      onClick={() => {
                        const ntOf = pendingDecisionPrompt.nationalOffer!;
                        const next = acceptNationalTeamOfferInSave(save, ntOf);
                        commitSave(next, true);
                        setPendingDecisionPrompt(null);
                        flashSaved(`Você assumiu a ${ntOf.countryName}!`);
                      }}
                      className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase cursor-pointer"
                    >
                      Assumir Seleção
                    </button>
                  )}
                {pendingDecisionPrompt.type === 'contract_renewal' && (
                  <button
                    type="button"
                    onClick={() => {
                      handleRenewCoachContract();
                      setPendingDecisionPrompt(null);
                    }}
                    className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Renovar (+2 anos)
                  </button>
                )}
                {pendingDecisionPrompt.type === 'transfer_bid' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDecisionPrompt(null);
                      setMarketInitialTab('sell');
                      setSection('market');
                    }}
                    className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Ir ao Mercado
                  </button>
                )}
                {pendingDecisionPrompt.type === 'coach_fired' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDecisionPrompt(null);
                      setShowJobCenterModal(true);
                    }}
                    className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase cursor-pointer"
                  >
                    Ver Novas Propostas
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPendingDecisionPrompt(null)}
                  className="ps2-tab rounded-sm px-4 py-2 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  {pendingDecisionPrompt.type === 'board_ultimatum' ||
                  pendingDecisionPrompt.type === 'coach_fired'
                    ? 'Ciente'
                    : 'Recusar / Decidir Depois'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Job Center Modal ("Central de Empregos") */}
      {showJobCenterModal && (
        <JobCenterModal
          coach={save.coach}
          currentClubId={save.currentClubId}
          clubs={save.clubs}
          jobOffers={save.jobOffers}
          currentDate={save.currentDate}
          onRefreshOffers={handleRefreshOffers}
          onSelectJobOffer={handleAcceptOffer}
          onClose={() => setShowJobCenterModal(false)}
        />
      )}

      {/* Youth Academy Modal ("Academia de Juniores") */}
      {showYouthModal && currentClub && (
        <YouthAcademyModal
          club={currentClub}
          youthPlayers={seasonState.youthAcademy?.[currentClub.id] || []}
          currencySymbol={currentCountry?.currencySymbol || 'R$'}
          onEnsureYouthPool={handleEnsureYouthPool}
          onPromoteYouth={handlePromoteYouth}
          onDismissYouth={handleDismissYouth}
          onRenameYouth={handleRenameYouth}
          onClose={() => setShowYouthModal(false)}
        />
      )}

      {/* Clubs Directory & Trophy Gallery Modal ("Times") */}
      {showTimesModal && (
        <ClubsDirectoryModal
          clubs={save.clubs}
          players={save.players}
          seasonState={seasonState}
          userClub={currentClub}
          userCoachName={save.coach.name}
          currencySymbol={currentCountry?.currencySymbol || 'R$'}
          onBuyPlayer={handleBuyPlayer}
          onLoanPlayer={handleLoanPlayer}
          onRejectedBid={handleRegisterRejectedBid}
          onOpenMarket={() => {
            setPreselectedSellPlayerId(null);
            setMarketInitialTab('buy');
            setSection('market');
          }}
          onOpenClubHistory={(cid) => setClubHistoryModalClubId(cid)}
          onClose={() => setShowTimesModal(false)}
        />
      )}

      {/* Player Search Modal ("Procura") */}
      {showSearchModal && (
        <PlayerSearchModal
          clubs={save.clubs}
          players={save.players}
          seasonState={seasonState}
          userClub={currentClub}
          currencySymbol={currentCountry?.currencySymbol || 'R$'}
          onBuyPlayer={handleBuyPlayer}
          onLoanPlayer={handleLoanPlayer}
          onRejectedBid={handleRegisterRejectedBid}
          onOpenMarketTab={(tab) => {
            setPreselectedSellPlayerId(null);
            setMarketInitialTab(tab);
            setSection('market');
          }}
          onClose={() => setShowSearchModal(false)}
        />
      )}

      {/* Managers Ranking / Add-Remove / Switches / Trophies Modal ("Técnicos") */}
      {managersModalTab && (
        <ManagersModal
          save={save}
          clubs={save.clubs}
          seasonState={seasonState}
          initialTab={managersModalTab}
          onAddAIManager={handleAddAIManager}
          onRemoveAIManager={handleRemoveAIManager}
          onAddHumanCoach={handleAddHumanCoach}
          onSwitchHumanCoach={handleSwitchHumanCoach}
          onRemoveHumanCoach={handleRemoveHumanCoach}
          onOpenStaffSection={() => setSection('staff')}
          onClose={() => setManagersModalTab(null)}
        />
      )}

      {/* World History & Records Modal ("História") */}
      {historyModalTab && (
        <HistoryCenterModal
          save={save}
          clubs={save.clubs}
          players={save.players}
          seasonState={seasonState}
          initialTab={historyModalTab}
          currencySymbol={currentCountry?.currencySymbol || 'R$'}
          onOpenClubHistory={(cid) => setClubHistoryModalClubId(cid)}
          onOpenAnnualAwards={(yr) => {
            setManualAwardsYear(yr ?? null);
            setShowAwardsGallery(true);
          }}
          onClose={() => setHistoryModalTab(null)}
        />
      )}

      {/* Club History & Trophies Modal ("História do Clube") */}
      {clubHistoryModalClubId && (
        <ClubHistoryModal
          clubs={save.clubs}
          players={save.players}
          seasonState={seasonState}
          initialClubId={clubHistoryModalClubId}
          userClubId={save.currentClubId}
          userCoachName={save.coach.name}
          currencySymbol={currentCountry?.currencySymbol || 'R$'}
          onSelectPlayer={(pid) => {
            setClubHistoryModalClubId(null);
            setModalPlayerId(pid);
          }}
          onClose={() => setClubHistoryModalClubId(null)}
        />
      )}

      {/* Annual Awards Ceremony & Winners Gallery ("Bola de Ouro & Prêmios Anuais") */}
      {!activeLiveFixture && (showAwardsGallery || seasonState.pendingAnnualAwardYear) && (
        <AnnualAwardsModal
          awards={seasonState.annualAwards || []}
          clubs={save.clubs}
          initialYear={(manualAwardsYear ?? seasonState.pendingAnnualAwardYear) || undefined}
          userClubId={save.currentClubId}
          isCeremonyPending={Boolean(seasonState.pendingAnnualAwardYear && !showAwardsGallery)}
          onOpenClubHistory={(cid) => {
            setShowAwardsGallery(false);
            if (seasonState.pendingAnnualAwardYear) {
              commitSave(
                {
                  ...save,
                  seasonState: { ...seasonState, pendingAnnualAwardYear: undefined },
                },
                true
              );
            }
            setClubHistoryModalClubId(cid);
          }}
          onClose={() => {
            setShowAwardsGallery(false);
            setManualAwardsYear(null);
            if (seasonState.pendingAnnualAwardYear) {
              commitSave(
                {
                  ...save,
                  seasonState: { ...seasonState, pendingAnnualAwardYear: undefined },
                },
                true
              );
            }
          }}
        />
      )}

      {/* Special Career Goal Milestone Celebration Notification */}
      {!activeLiveFixture &&
        !seasonState.pendingAnnualAwardYear &&
        !showAwardsGallery &&
        (seasonState.pendingMilestoneAlerts?.length || 0) > 0 && (() => {
          const alert = seasonState.pendingMilestoneAlerts![0];
          const remainingCount = seasonState.pendingMilestoneAlerts!.length - 1;
          const clubObj = alert.clubId ? clubsMap.get(alert.clubId) : null;
          return (
            <div className="fixed inset-0 z-[78] flex items-center justify-center bg-black/75 p-4">
              <div className="w-full max-w-lg rounded-xl border-2 border-amber-400/70 club-workspace-bg text-slate-100 shadow-2xl overflow-hidden">
                <div className="ps2-header-bar px-5 py-3.5 flex items-center justify-between border-b border-amber-500/40">
                  <div className="flex items-center gap-2.5">
                    <Trophy className="h-5 w-5 text-amber-300" />
                    <span className="font-display text-base font-extrabold uppercase tracking-wider text-amber-300">
                      Marco Histórico Alcançado!
                    </span>
                  </div>
                  <span className="rounded bg-amber-500 px-2 py-0.5 font-mono text-xs font-black text-slate-950 tabular-nums">
                    {alert.milestone.toLocaleString('pt-BR')} GOLS
                  </span>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex items-center gap-4">
                    {clubObj && (
                      <ClubBadge
                        crest={clubObj.crest}
                        shortName={clubObj.shortName}
                        clubId={clubObj.id}
                        size={54}
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <p className="text-base font-extrabold text-white leading-snug">
                        {alert.message}
                      </p>
                      <p className="text-xs text-slate-300">
                        {alert.clubName} · {formatDateBR(alert.date)} · Total oficial na carreira:{' '}
                        <strong className="font-mono text-emerald-300">
                          {alert.totalGoals.toLocaleString('pt-BR')} gols
                        </strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
                    {playersMap.has(alert.playerId) ? (
                      <button
                        type="button"
                        onClick={() => {
                          const nextAlerts = (seasonState.pendingMilestoneAlerts || []).slice(1);
                          commitSave(
                            {
                              ...save,
                              seasonState: { ...seasonState, pendingMilestoneAlerts: nextAlerts },
                            },
                            true
                          );
                          setModalPlayerId(alert.playerId);
                        }}
                        className="ps2-tab rounded-sm px-3.5 py-2 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                      >
                        Ver Ficha do Jogador
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const nextAlerts = (seasonState.pendingMilestoneAlerts || []).slice(1);
                        commitSave(
                          {
                            ...save,
                            seasonState: { ...seasonState, pendingMilestoneAlerts: nextAlerts },
                          },
                          true
                        );
                      }}
                      className="ps2-action-primary rounded-sm px-5 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                    >
                      {remainingCount > 0 ? `Próximo Marco (${remainingCount})` : 'Continuar'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {/* In-Career Player & Club Editor Modal */}
      {showDatabaseEditorModal && (
        <DatabaseEditorModal
          clubs={save.clubs}
          players={save.players}
          initialTab="players"
          inCareerMode
          onDatabaseChanged={() => {}}
          onSaveClubInCareer={(club, isNew) => {
            const nextClubs = isNew
              ? [club, ...save.clubs]
              : save.clubs.map((c) => (c.id === club.id ? club : c));
            commitSave({ ...save, clubs: nextClubs });
          }}
          onSavePlayerInCareer={(player, isNew) => {
            const exists = playersMap.has(player.id);
            const rawPlayers =
              isNew || !exists
                ? [player, ...save.players]
                : save.players.map((p) => (p.id === player.id ? player : p));
            let nextPlayers = rawPlayers;
            if (player.clubId) {
              const assigned = assignShirtNumbersForClub(
                rawPlayers.filter((p) => p.clubId === player.clubId)
              );
              const assignedById = new Map(assigned.map((p) => [p.id, p.shirtNumber]));
              nextPlayers = rawPlayers.map((p) =>
                p.clubId === player.clubId
                  ? { ...p, shirtNumber: assignedById.get(p.id) ?? p.shirtNumber ?? 99 }
                  : p
              );
            }
            commitSave({ ...save, players: nextPlayers });
          }}
          onDeleteCustomPlayerInCareer={(playerId) => {
            const nextPlayers = save.players.filter((p) => p.id !== playerId);
            commitSave({ ...save, players: nextPlayers });
          }}
          onClose={() => setShowDatabaseEditorModal(false)}
        />
      )}

      {/* Full Player Details Modal (opened on double-click) */}
      {modalPlayerId && (() => {
        const detailPl = playersMap.get(modalPlayerId);
        if (!detailPl) return null;
        const detailClub = detailPl.clubId ? clubsMap.get(detailPl.clubId) || null : null;
        const isStarter = save.tactics.starters.some((s) => s.playerId === detailPl.id);
        return (
          <PlayerDetailsModal
            player={detailPl}
            club={detailClub}
            userClub={currentClub}
            stats={seasonState.playerStats[detailPl.id]}
            careerRecord={seasonState.careerPlayerRecords?.[detailPl.id]}
            currencySymbol={currentCountry?.currencySymbol || 'R$'}
            isTransferListed={seasonState.transferListedIds.includes(detailPl.id)}
            isStarter={detailPl.clubId === currentClub?.id ? isStarter : undefined}
            onChangeShirtNumber={(num) => handleChangeShirtNumberInSquad(detailPl, num)}
            onToggleTransferList={() => handleToggleTransferList(detailPl.id)}
            onPersuadeStay={
              detailPl.clubId === currentClub?.id
                ? () => handlePersuadeVeteranStay(detailPl.id)
                : undefined
            }
            onConvinceTransferStay={
              detailPl.clubId === currentClub?.id
                ? () => handleConvinceTransferRequestStay(detailPl.id)
                : undefined
            }
            onRetirePlayer={
              detailPl.clubId === currentClub?.id && detailPl.age >= 35
                ? () => handleRetireVeteranNow(detailPl.id)
                : undefined
            }
            onClose={() => setModalPlayerId(null)}
          />
        );
      })()}

      {/* Season Master Sponsor Modal */}
      {showSponsorModal && currentClub && (
        <SeasonSponsorModal
          club={currentClub}
          seasonLabel={save.season}
          currentContract={seasonState.activeSponsors?.[currentClub.id]}
          onSelectSponsor={handleSignSponsor}
          onClose={() => setShowSponsorModal(false)}
        />
      )}

      {/* Weekly Training & Position Change Modal */}
      {showTrainingModal && currentClub && (
        <TrainingCenterModal
          club={currentClub}
          players={clubSquad}
          youthPlayers={currentClubYouth}
          trainingWeek={getClubTrainingWeekState(
            seasonState,
            currentClub.id,
            save.currentDate,
            save.staff
          )}
          schedule={getClubTrainingSchedule(seasonState, currentClub.id)}
          onUpdateSchedule={handleUpdateTrainingSchedule}
          onRunTraining={handleRunTraining}
          onStartPositionTraining={handleStartPositionTraining}
          onCancelPositionTraining={handleCancelPositionTraining}
          onClose={() => setShowTrainingModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={gameSettings}
          onChangeSettings={setGameSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Slide-Out Navigation Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 border-r border-slate-800 club-card flex flex-col justify-between transition-transform duration-200 lg:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4 club-card-header">
            <span className="font-display text-xl font-bold tracking-wide text-white whitespace-nowrap">
              FM BRASIL
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="border-b border-slate-800 px-4 py-4 space-y-3">
            <div className="flex items-center gap-3">
              {currentClub ? (
                <ClubBadge crest={currentClub.crest} shortName={currentClub.shortName} clubId={currentClub.id} size={44} />
              ) : (
                <div className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900">
                  <Compass className="h-5 w-5 text-amber-400" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">
                  {currentClub ? currentClub.name : 'Sem Clube'}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {currentDivision ? currentDivision.shortName : 'Livre no mercado'}
                </p>
              </div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
            {currentClub && nextMatch && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleGoToNextMatch();
                }}
                className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-sm font-bold shadow-sm cursor-pointer mb-2"
                style={{ backgroundColor: clubTheme.primaryButtonBg, color: clubTheme.primaryButtonText }}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Play className="h-4 w-4 fill-current shrink-0" />
                  <span>Próximo jogo</span>
                </span>
                <span className="font-mono text-xs opacity-90">{nextOpponent?.shortName}</span>
              </button>
            )}
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'calendar') setCalendarInitialTab('club');
                    if (item.id === 'market') {
                      setPreselectedSellPlayerId(null);
                      setMarketInitialTab('buy');
                    }
                    setSection(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[42px] flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                  }`}
                  style={
                    active
                      ? { backgroundColor: clubTheme.primaryButtonBg, borderColor: clubTheme.uiAccent, color: clubTheme.primaryButtonText }
                      : undefined
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
            <div className="pt-2 mt-2 border-t border-slate-800 space-y-1">
              {currentClub && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleEnsureYouthPool();
                      setShowTrainingModal(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full min-h-[42px] flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800/60 hover:text-white cursor-pointer"
                  >
                    <Dumbbell className="h-4 w-4 shrink-0 club-text-accent" />
                    <span>Treinamento</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowYouthModal(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full min-h-[42px] flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white cursor-pointer"
                  >
                    <GraduationCap className="h-4 w-4 shrink-0" />
                    <span>Juniores</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowTimesModal(true);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white cursor-pointer"
              >
                <Shield className="h-4 w-4 shrink-0" />
                <span>Times</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSearchModal(true);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white cursor-pointer"
              >
                <Search className="h-4 w-4 shrink-0" />
                <span>Procurar Jogadores</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setManagersModalTab('ranking');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white cursor-pointer"
              >
                <Award className="h-4 w-4 shrink-0" />
                <span>Ranking de Técnicos</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHistoryModalTab('champions');
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white cursor-pointer"
              >
                <History className="h-4 w-4 shrink-0" />
                <span>História do Futebol</span>
              </button>
              {currentClub && (
                <button
                  type="button"
                  onClick={() => {
                    setClubHistoryModalClubId(currentClub.id);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-amber-300 hover:bg-slate-800/60 hover:text-amber-200 cursor-pointer"
                >
                  <Landmark className="h-4 w-4 shrink-0" />
                  <span>História do Clube</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setManualAwardsYear(null);
                  setShowAwardsGallery(true);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white cursor-pointer"
              >
                <Award className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Premiações Anuais</span>
              </button>
            </div>
          </nav>
        </div>

        <div className="border-t border-slate-800 p-3">
          <button
            type="button"
            onClick={onExitToMenu}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 club-card club-hover-border px-3 py-2 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Menu Principal
          </button>
        </div>
      </aside>

      {/* Top Pro Manager Header: Utility Row + Clean Navigation Bar */}
      <header
        className="sticky top-0 z-30 ps2-header-bar"
        style={{ borderBottomColor: clubTheme.uiAccent }}
      >
        {/* Row 1: Club Identity, Date & Primary Match/System Actions */}
        <div className="max-w-[1640px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="ps2-tab inline-flex h-10 w-10 items-center justify-center rounded-sm text-slate-200 hover:text-white lg:hidden cursor-pointer shrink-0"
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAgendaMenu(false);
                setShowTecnicosMenu(false);
                setShowHistoriaMenu(false);
                setSection('overview');
              }}
              className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
            >
              {currentClub ? (
                <ClubBadge crest={currentClub.crest} shortName={currentClub.shortName} clubId={currentClub.id} size={36} />
              ) : (
                <div className="ps2-panel-dark flex h-9 w-9 shrink-0 items-center justify-center rounded-sm">
                  <Compass className="h-4 w-4 text-amber-400" />
                </div>
              )}
              <div className="min-w-0">
                <p className="font-display text-base sm:text-lg font-extrabold italic tracking-wide text-white truncate group-hover:opacity-90 transition-colors leading-tight">
                  {currentClub ? currentClub.name : save.coach.name}
                </p>
                <p className="text-[11px] font-medium text-slate-400 truncate">
                  {currentDivision ? currentDivision.shortName : 'Livre no mercado'} · {save.coach.name}
                </p>
              </div>
            </button>

            <div className="hidden sm:flex items-center gap-2.5 pl-3 ml-1 border-l border-slate-800 text-xs shrink-0">
              <span className="ps2-panel-dark inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 font-mono tabular-nums text-slate-100 font-bold">
                <Calendar className="h-3.5 w-3.5 club-text-accent" />
                {formatDateBR(save.currentDate)}
              </span>
              {saveNotice && (
                <span className="club-text-accent font-semibold truncate max-w-[200px]">
                  {saveNotice}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {humanCoaches.length > 1 && (
              <select
                aria-label="Alternar técnico humano"
                value={activeCoachIndex}
                onChange={(e) => handleSwitchHumanCoach(Number(e.target.value))}
                className="h-9 rounded-lg border border-amber-500/40 club-card px-2.5 text-xs font-semibold text-amber-200 focus:outline-none cursor-pointer"
                title="Alternar controle entre técnicos humanos do save"
              >
                {humanCoaches.map((slot, idx) => {
                  const cl = slot.currentClubId ? clubsMap.get(slot.currentClubId) : null;
                  return (
                    <option key={slot.id} value={idx}>
                      {slot.coach.name} ({cl ? cl.shortName : 'Livre'})
                    </option>
                  );
                })}
              </select>
            )}

            {(!currentClub || !nextMatch || nextMatch.date > save.currentDate) && (
              <button
                type="button"
                data-gp-r2="true"
                onClick={handleAdvanceOneDay}
                title="Avançar 1 dia (executa o treino ou folga programado)"
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border club-btn-soft px-3 text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                <StepForward className="h-3.5 w-3.5" />
                <span>+1 Dia</span>
              </button>
            )}

            {currentClub && nextMatch ? (
              <button
                type="button"
                data-gp-start="true"
                onClick={handleGoToNextMatch}
                title={
                  multiCoachTurnWaitingOthers
                    ? 'Confirma que seu time está pronto e passa o turno ao próximo técnico humano'
                    : nextMatch.date > save.currentDate
                      ? 'Avança direto para o jogo com treinos automáticos'
                      : 'Entrar na partida de hoje'
                }
                className="inline-flex h-9 items-center gap-2 rounded-sm px-3.5 text-xs font-extrabold uppercase tracking-wider hover:brightness-110 shadow-md whitespace-nowrap cursor-pointer"
                style={{ backgroundColor: clubTheme.primaryButtonBg, color: clubTheme.primaryButtonText }}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">
                  {multiCoachTurnWaitingOthers
                    ? `Confirmar & Próx. (${Math.min(humanCoaches.length, turnReadySet.size + (turnReadySet.has(save.coach.id) ? 0 : 1))}/${humanCoaches.length})`
                    : nextMatch.date > save.currentDate
                      ? 'Próximo Jogo'
                      : 'Jogar Hoje'}
                </span>
                <span className="font-mono tabular-nums opacity-90">
                  {formatDateBR(nextMatch.date).slice(0, 5)} · {nextOpponent?.shortName}
                </span>
              </button>
            ) : canStartNextSeason ? (
              <button
                type="button"
                data-gp-start="true"
                onClick={handleStartNextSeason}
                className="ps2-action-gold inline-flex h-9 items-center gap-1.5 rounded-sm px-3.5 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5" />
                Iniciar {nextSeasonButtonLabel}
              </button>
            ) : (
              <button
                type="button"
                data-gp-start="true"
                onClick={() => (isMultiHuman ? handleGoToNextMatch() : handleAdvanceUnemployed())}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm px-3.5 text-xs font-extrabold uppercase tracking-wider hover:brightness-110 whitespace-nowrap cursor-pointer"
                style={{ backgroundColor: clubTheme.primaryButtonBg, color: clubTheme.primaryButtonText }}
              >
                <Calendar className="h-3.5 w-3.5" />
                {multiCoachTurnWaitingOthers
                  ? `Confirmar & Próx. (${Math.min(humanCoaches.length, turnReadySet.size + (turnReadySet.has(save.coach.id) ? 0 : 1))}/${humanCoaches.length})`
                  : 'Avançar Rodada'}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playTabSwitch();
                void toggleFullscreen();
              }}
              title={isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
              className="ps2-tab hidden sm:inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 club-text-accent" />
              )}
              <span className="hidden 2xl:inline">{isFullscreen ? 'Sair Tela Cheia' : 'Tela Cheia'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextEnabled = !gameSettings.musicEnabled;
                const next = { ...gameSettings, musicEnabled: nextEnabled };
                setGameSettings(next);
                saveGameSettings(next);
                soundEngine.syncSettings(next);
                if (nextEnabled) {
                  soundEngine.unlockAndStartMusicIfEnabled();
                } else {
                  soundEngine.stopMenuMusic();
                }
              }}
              title={gameSettings.musicEnabled ? 'Silenciar Música' : 'Ativar Música'}
              className="ps2-tab inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <Music
                className={`h-3.5 w-3.5 ${
                  gameSettings.musicEnabled ? 'club-text-accent' : 'text-slate-500'
                }`}
              />
              <span className="hidden 2xl:inline">
                {gameSettings.musicEnabled ? 'Música' : 'Mudo'}
              </span>
            </button>

            <button
              type="button"
              data-gp-l2="true"
              onClick={() => {
                soundEngine.playTabSwitch();
                setShowSettingsModal(true);
              }}
              title="Configurações de Áudio, Gráficos 3D e Controle"
              className="ps2-tab inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <Sliders className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden xl:inline">Config</span>
            </button>

            <button
              type="button"
              disabled={isSavingNow}
              onClick={async () => {
                if (isSavingNow) return;
                soundEngine.playMenuConfirm();
                setIsSavingNow(true);
                setSaveNotice('Salvando...');
                try {
                  commitSave({ ...save }, true);
                  const ok = await flushIdbSaves();
                  flashSaved(
                    ok ? 'Carreira salva!' : 'Falha ao salvar no armazenamento do navegador.'
                  );
                } finally {
                  setIsSavingNow(false);
                }
              }}
              className="ps2-tab inline-flex h-9 items-center gap-1.5 rounded-sm px-3 text-xs font-semibold text-slate-200 hover:text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5 club-text-accent" />
              <span className="hidden sm:inline">{isSavingNow ? 'Salvando...' : 'Salvar'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuBack();
                onExitToMenu();
              }}
              title="Voltar ao Menu Principal"
              className="ps2-tab hidden sm:inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Menu</span>
            </button>
          </div>
        </div>

        {/* Row 2: Clean Spacious Primary Navigation Menu */}
        <div className="hidden lg:block club-workspace-bg">
          <nav className="max-w-[1640px] mx-auto px-4 sm:px-6 py-1.5 flex items-center justify-between gap-2">
            <div data-gp-tab-group="true" className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'overview', label: 'Início', icon: Home },
                  { id: 'squad', label: 'Elenco', icon: Users },
                  { id: 'tactics', label: 'Táticas', icon: LayoutGrid },
                  { id: 'market', label: 'Transferências', icon: ArrowLeftRight },
                  { id: 'finances', label: 'Finanças', icon: Landmark },
                  { id: 'competitions', label: 'Competições', icon: Trophy },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-gp-tab-active={active ? 'true' : undefined}
                    onClick={() => {
                      setShowAgendaMenu(false);
                      setShowTecnicosMenu(false);
                      setShowHistoriaMenu(false);
                      if (item.id === 'competitions') {
                        setTableCompetitionId(currentClub?.divisionId || 'bra_a');
                      }
                      if (item.id === 'market') {
                        setPreselectedSellPlayerId(null);
                        setMarketInitialTab('buy');
                      }
                      setSection(item.id);
                    }}
                    className={`inline-flex h-9 items-center gap-2 rounded-sm px-3 text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'shadow-sm font-extrabold'
                        : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border-transparent'
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: clubTheme.primaryButtonBg,
                            borderColor: clubTheme.uiAccent,
                            color: clubTheme.primaryButtonText,
                          }
                        : undefined
                    }
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {/* Calendário + dropdown */}
              <div ref={agendaMenuRef} className="relative flex items-stretch">
                <button
                  type="button"
                  onClick={() => {
                    setShowTecnicosMenu(false);
                    setShowHistoriaMenu(false);
                    setShowAgendaMenu(false);
                    setCalendarInitialTab('club');
                    setSection('calendar');
                  }}
                  className={`inline-flex h-9 items-center gap-2 rounded-l-sm pl-3 pr-2 text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border-y border-l ${
                    section === 'calendar' || showAgendaMenu
                      ? 'font-extrabold'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border-transparent'
                  }`}
                  style={
                    section === 'calendar' || showAgendaMenu
                      ? {
                          backgroundColor: clubTheme.primaryButtonBg,
                          borderColor: clubTheme.uiAccent,
                          color: clubTheme.primaryButtonText,
                        }
                      : undefined
                  }
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>Calendário</span>
                </button>
                <button
                  type="button"
                  aria-label="Opções de Calendário"
                  onClick={() => {
                    setShowTecnicosMenu(false);
                    setShowHistoriaMenu(false);
                    setShowAgendaMenu((v) => !v);
                  }}
                  className={`inline-flex h-9 items-center px-1.5 rounded-r-sm border-y border-r cursor-pointer ${
                    section === 'calendar' || showAgendaMenu
                      ? 'font-extrabold'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-white border-transparent'
                  }`}
                  style={
                    section === 'calendar' || showAgendaMenu
                      ? {
                          backgroundColor: clubTheme.primaryButtonBg,
                          borderColor: clubTheme.uiAccent,
                          color: clubTheme.primaryButtonText,
                        }
                      : undefined
                  }
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>

                {showAgendaMenu && (
                  <div className="ps2-panel absolute left-0 top-full mt-1.5 w-56 rounded-sm text-slate-100 shadow-2xl z-50 divide-y divide-slate-800 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarInitialTab('club');
                        setSection('calendar');
                        setShowAgendaMenu(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                    >
                      <span>Jogos do seu time</span>
                      <span className="font-mono text-[11px] club-text-accent">F4</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCalendarInitialTab('friendly');
                        setSection('calendar');
                        setShowAgendaMenu(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                    >
                      <span>Jogos Amistosos</span>
                      <span className="font-mono text-[11px] club-text-accent">F9</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowJobCenterModal(true);
                        setShowAgendaMenu(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                    >
                      <span>Central de Empregos</span>
                      <Briefcase className="h-3.5 w-3.5 club-text-accent" />
                    </button>
                  </div>
                )}
              </div>

              {/* Próximo Jogo */}
              {currentClub && nextMatch && (
                <button
                  type="button"
                  onClick={() => {
                    setShowAgendaMenu(false);
                    setShowTecnicosMenu(false);
                    setShowHistoriaMenu(false);
                    handleGoToNextMatch();
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-sm px-3 text-xs font-bold uppercase tracking-wide club-btn-soft border transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current shrink-0" />
                  <span>Próximo jogo</span>
                </button>
              )}

              {/* Treinamento */}
              <button
                type="button"
                onClick={() => {
                  setShowAgendaMenu(false);
                  setShowTecnicosMenu(false);
                  setShowHistoriaMenu(false);
                  if (currentClub) {
                    handleEnsureYouthPool();
                    setShowTrainingModal(true);
                  } else {
                    flashSaved('Assuma um clube para acessar o Centro de Treinamentos.');
                  }
                }}
                className={`inline-flex h-9 items-center gap-2 rounded-sm px-3 text-xs font-bold uppercase tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  showTrainingModal
                    ? 'font-extrabold'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border-transparent'
                }`}
                style={
                  showTrainingModal
                    ? {
                        backgroundColor: clubTheme.primaryButtonBg,
                        borderColor: clubTheme.uiAccent,
                        color: clubTheme.primaryButtonText,
                      }
                    : undefined
                }
              >
                <Dumbbell className="h-3.5 w-3.5 shrink-0" />
                <span>Treinamento</span>
              </button>
            </div>

            {/* Secondary Management Tools */}
            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setShowAgendaMenu(false);
                  setShowTecnicosMenu(false);
                  setShowHistoriaMenu(false);
                  if (currentClub) {
                    setShowYouthModal(true);
                  } else {
                    flashSaved('Assuma um clube para acessar a Academia de Juniores.');
                  }
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800/70 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Juniores</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAgendaMenu(false);
                  setShowTecnicosMenu(false);
                  setShowHistoriaMenu(false);
                  setShowTimesModal(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800/70 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Clubes</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowAgendaMenu(false);
                  setShowTecnicosMenu(false);
                  setShowHistoriaMenu(false);
                  setShowSearchModal(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800/70 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                <span>Buscar</span>
              </button>

              <div ref={tecnicosMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowAgendaMenu(false);
                    setShowHistoriaMenu(false);
                    setShowTecnicosMenu((v) => !v);
                  }}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    showTecnicosMenu || section === 'staff'
                      ? 'font-bold'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border-transparent'
                  }`}
                  style={
                    showTecnicosMenu || section === 'staff'
                      ? {
                          backgroundColor: clubTheme.primaryButtonBg,
                          borderColor: clubTheme.uiAccent,
                          color: clubTheme.primaryButtonText,
                        }
                      : undefined
                  }
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Técnicos</span>
                  <ChevronDown className="h-3 w-3 opacity-75" />
                </button>

                {showTecnicosMenu && (
                  <div className="ps2-panel absolute right-0 top-full mt-1.5 w-60 rounded-sm text-slate-100 shadow-2xl z-50 divide-y divide-slate-800 overflow-hidden">
                    {(
                      [
                        ['ranking', 'Ranking de técnicos'],
                        ['manage', 'Adicionar/remover técnicos'],
                        ['switches', 'Últimas trocas de técnicos'],
                        ['trophies', 'Troféus do Técnico'],
                      ] as [ManagersModalTab, string][]
                    ).map(([tabId, label]) => (
                      <button
                        key={tabId}
                        type="button"
                        onClick={() => {
                          setManagersModalTab(tabId);
                          setShowTecnicosMenu(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setSection('staff');
                        setShowTecnicosMenu(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-bold club-text-accent hover:bg-slate-800 cursor-pointer"
                    >
                      Minha Comissão Técnica
                    </button>
                    {currentClub && (
                      <button
                        type="button"
                        onClick={() => {
                          setInterviewFixtureContext(null);
                          setShowInterviewModal(true);
                          setShowTecnicosMenu(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                      >
                        Coletiva de Imprensa (Entrevista)
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div ref={historiaMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowAgendaMenu(false);
                    setShowTecnicosMenu(false);
                    setShowHistoriaMenu((v) => !v);
                  }}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    showHistoriaMenu || section === 'profile'
                      ? 'font-bold'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border-transparent'
                  }`}
                  style={
                    showHistoriaMenu || section === 'profile'
                      ? {
                          backgroundColor: clubTheme.primaryButtonBg,
                          borderColor: clubTheme.uiAccent,
                          color: clubTheme.primaryButtonText,
                        }
                      : undefined
                  }
                >
                  <History className="h-3.5 w-3.5" />
                  <span>História</span>
                  <ChevronDown className="h-3 w-3 opacity-75" />
                </button>

                {showHistoriaMenu && (
                  <div className="ps2-panel absolute right-0 top-full mt-1.5 w-64 rounded-sm text-slate-100 shadow-2xl z-50 divide-y divide-slate-800 overflow-hidden">
                    {(
                      [
                        ['champions', 'Campeões', 'F10'],
                        ['club_ranking', 'Ranking Clubes', ''],
                        ['scorers', 'Artilheiros', 'F11'],
                        ['assists', 'Líderes de Assistências', ''],
                        ['trophies', 'Galeria de Troféus', ''],
                        ['totw', 'Time da Rodada', ''],
                        ['toty', 'Time do Ano', ''],
                        ['ballon_dor', 'Bola de Ouro', ''],
                        ['transfers', 'Transferências de Jogadores', ''],
                        ['h2h', 'Histórico de confrontos', ''],
                      ] as [HistoryCenterTab, string, string][]
                    ).map(([hId, label, sc]) => (
                      <button
                        key={hId}
                        type="button"
                        onClick={() => {
                          setHistoryModalTab(hId);
                          setShowHistoriaMenu(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-semibold hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                      >
                        <span>{label}</span>
                        {sc && <span className="font-mono text-[11px] club-text-accent">{sc}</span>}
                      </button>
                    ))}
                    {currentClub && (
                      <button
                        type="button"
                        onClick={() => {
                          setClubHistoryModalClubId(currentClub.id);
                          setShowHistoriaMenu(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                      >
                        História do Clube ({currentClub.shortName})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setManualAwardsYear(null);
                        setShowAwardsGallery(true);
                        setShowHistoriaMenu(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-bold text-emerald-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Premiações Anuais (Bola de Ouro)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSection('profile');
                        setShowHistoriaMenu(false);
                      }}
                      className="w-full px-3.5 py-2.5 text-left text-xs font-bold club-text-accent hover:bg-slate-800 cursor-pointer"
                    >
                      Perfil &amp; Carreira do Técnico
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowAgendaMenu(false);
                  setShowTecnicosMenu(false);
                  setShowHistoriaMenu(false);
                  setSection('save');
                }}
                className={`inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  section === 'save'
                    ? 'font-bold'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border-transparent'
                }`}
                style={
                  section === 'save'
                    ? {
                        backgroundColor: clubTheme.primaryButtonBg,
                        borderColor: clubTheme.uiAccent,
                        color: clubTheme.primaryButtonText,
                      }
                    : undefined
                }
              >
                <Save className="h-3.5 w-3.5" />
                <span>Opções</span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Multi-Coach Turn Sync Ribbon */}
      {isMultiHuman && (
        <div className="border-b border-amber-500/30 club-card-header px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="font-bold text-amber-300 whitespace-nowrap">
              Modo {humanCoaches.length} Técnicos:
            </span>
            {humanCoaches.map((slot, idx) => {
              const cl = slot.currentClubId ? clubsMap.get(slot.currentClubId) : null;
              const isCur = idx === activeCoachIndex;
              const isReady = turnReadySet.has(slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => handleSwitchHumanCoach(idx)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                    isCur
                      ? 'club-border-accent club-bg-soft text-white'
                      : isReady
                        ? 'club-border-accent club-bg-soft club-text-accent'
                        : 'border-slate-700 club-card text-slate-300 hover:border-amber-400/50 hover:text-white'
                  }`}
                  title={
                    isCur
                      ? 'Técnico no controle agora'
                      : isReady
                        ? `${slot.coach.name} já confirmou este turno — clique para editar`
                        : `Clique para alternar para ${slot.coach.name}`
                  }
                >
                  <span>{isReady ? '✓' : isCur ? '●' : '⏳'}</span>
                  <span className="truncate max-w-[110px]">{slot.coach.name}</span>
                  <span className="font-mono text-[10px] text-amber-300">
                    ({cl ? cl.shortName : 'Livre'})
                  </span>
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-slate-400">
            {multiCoachTurnWaitingOthers
              ? 'Ao confirmar partida, o controle passa ao próximo técnico antes dos jogos começarem.'
              : 'Todos prontos — clique para iniciar os jogos juntos!'}
          </span>
        </div>
      )}

      {/* Active Viewport */}
      {section === 'overview' && currentClub ? (
        <main className="flex-1 w-full">
          <BrasfootHomeScreen
            save={save}
            currentClub={currentClub}
            currentCountry={currentCountry}
            currentDivision={currentDivision}
            clubSquad={clubSquad}
            nextMatch={nextMatch}
            clubsMap={clubsMap}
            showCrestEditor={showCrestEditor}
            crestUrlDraft={crestUrlDraft}
            onSetCrestUrlDraft={setCrestUrlDraft}
            onToggleCrestEditor={() => {
              setCrestUrlDraft(currentClub.crest.customImageUrl || '');
              setShowCrestEditor((v) => !v);
            }}
            onTriggerCrestUpload={() => crestUploadRef.current?.click()}
            onSaveClubCrestUrl={handleSaveClubCrestUrl}
            onRestoreOfficialCrest={handleRestoreOfficialCrest}
            onPlayNextMatch={handleGoToNextMatch}
            playButtonLabel={
              multiCoachTurnWaitingOthers
                ? `Próx. Técnico (${Math.min(humanCoaches.length, turnReadySet.size + (turnReadySet.has(save.coach.id) ? 0 : 1))}/${humanCoaches.length})`
                : undefined
            }
            onAdvanceOneDay={handleAdvanceOneDay}
            onNavigateSection={(sec) => {
              if (sec === 'market') {
                setPreselectedSellPlayerId(null);
                setMarketInitialTab('buy');
              }
              setSection(sec);
            }}
            onInspectPlayerInSquad={(playerId) => {
              setInspectedPlayerId(playerId);
              setModalPlayerId(playerId);
            }}
            onToggleTransferList={handleToggleTransferList}
            onConvinceTransferStay={handleConvinceTransferRequestStay}
            onRetirePlayer={handleRetireVeteranNow}
            onOpenScoutModal={() => setShowScoutModal(true)}
            onQuickSellOrAuctionPlayer={(playerId) => {
              setPreselectedSellPlayerId(playerId);
              setMarketInitialTab('sell');
              setSection('market');
            }}
            onOpenStadiumModal={() => setShowStadiumModal(true)}
            onOpenTrainingModal={() => setShowTrainingModal(true)}
            onOpenFinancesHub={(tab) => {
              setFinancesInitialTab(tab || 'bank');
              setSection('finances');
            }}
            onOpenSponsorModal={() => setShowSponsorModal(true)}
            onOpenInterview={() => {
              setInterviewFixtureContext(null);
              setShowInterviewModal(true);
            }}
            onOpenFullTable={(compId) => {
              setTableCompetitionId(compId);
              setSection('competitions');
            }}
            onOpenClubHistory={() => setClubHistoryModalClubId(currentClub.id)}
            onUpdateSave={commitSave}
            onFlashSaved={flashSaved}
          />
        </main>
      ) : (
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* 1. PAINEL DO CLUBE DESEMPREGADO */}
          {section === 'overview' && (
            <div className="space-y-6">
              {!currentClub && (
                /* UNEMPLOYED DASHBOARD WITH REAL JOB OFFERS */
                <section className="ps2-panel rounded-sm p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <p className="text-xs font-medium text-amber-400">Situação Atual · Livre no Mercado</p>
                      <h1 className="font-display text-3xl font-extrabold italic text-white mt-1">
                        {save.coach.name} busca novo clube
                      </h1>
                      <p className="text-xs text-slate-400 mt-1">
                        Sua comissão técnica ({save.staff.length} profissionais) segue vinculada a você e assumirá junto no próximo clube.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshOffers}
                      className="ps2-tab rounded-sm px-4 py-2 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                    >
                      Buscar Novas Propostas
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {save.jobOffers.map((offer) => {
                      const clubObj = clubsMap.get(offer.clubId);
                      return (
                        <div
                          key={offer.id}
                          className="ps2-panel-dark rounded-sm p-4 flex flex-col justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5">
                            {clubObj && (
                              <ClubBadge crest={clubObj.crest} shortName={clubObj.shortName} clubId={clubObj.id} size={48} />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="text-base font-bold text-white truncate">{offer.clubName}</p>
                              <p className="text-xs text-slate-400">
                                {offer.countryName} · {offer.divisionName}
                              </p>
                              <p className="text-xs text-slate-300 mt-1">{offer.objective}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                            <span className="font-mono club-text-accent tabular-nums">
                              Verba: {formatCurrency(offer.transferBudget)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAcceptOffer(offer)}
                              className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                            >
                              Aceitar Proposta
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* 2. CALENDÁRIO DE JOGO A JOGO */}
          {section === 'calendar' && (
            <CalendarView
              currentDate={save.currentDate}
              currentClub={currentClub}
              clubs={save.clubs}
              seasonState={seasonState}
              initialTab={calendarInitialTab}
              simulationProgress={simProgress}
              onStartAdvanceToDate={handleStartAdvanceToDate}
              onTogglePauseAdvance={handleTogglePauseAdvance}
              onCancelAdvance={handleCancelAdvance}
              onQuickJump={handleQuickJumpAdvance}
              trainingWeek={
                currentClub
                  ? getClubTrainingWeekState(
                      seasonState,
                      currentClub.id,
                      save.currentDate,
                      save.staff
                    )
                  : undefined
              }
              trainingSchedule={
                currentClub ? getClubTrainingSchedule(seasonState, currentClub.id) : undefined
              }
              onUpdateTrainingSchedule={currentClub ? handleUpdateTrainingSchedule : undefined}
              onAdvanceOneDay={handleAdvanceOneDay}
              onPlayNextMatch={handleGoToNextMatch}
              onAdvanceUnemployed={handleAdvanceUnemployed}
              onScheduleFriendly={handleScheduleFriendly}
              onOpenScoutModal={nextOpponent ? () => setShowScoutModal(true) : undefined}
              onOpenJobCenter={() => setShowJobCenterModal(true)}
              onOpenTrainingModal={currentClub ? () => setShowTrainingModal(true) : undefined}
              onStartNextSeason={handleStartNextSeason}
              canStartNextSeason={canStartNextSeason}
            />
          )}

          {/* 3. ELENCO & ESCALAÇÃO */}
          {section === 'squad' && (
            <div className="space-y-6">
              {!currentClub ? (
                <div className="ps2-panel rounded-sm p-10 text-center space-y-3">
                  <Users className="mx-auto h-10 w-10 text-slate-500" />
                  <h2 className="font-display text-2xl font-bold text-white">Você está sem clube no momento</h2>
                  <button
                    type="button"
                    onClick={() => setSection('overview')}
                    className="ps2-action-primary rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    Ver Propostas
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="lg:col-span-8 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="ps2-panel-dark flex items-center gap-1 rounded-sm p-1">
                        {(['ALL', 'GOL', 'DEF', 'MEI', 'ATA'] as const).map((pos) => (
                          <button
                            key={pos}
                            type="button"
                            onClick={() => setSquadFilterPos(pos)}
                            className={`rounded-sm px-3 py-1.5 text-xs font-bold uppercase tracking-wide cursor-pointer ${
                              squadFilterPos === pos
                                ? 'club-pill-active font-extrabold'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {pos === 'ALL' ? 'Todos' : pos}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full sm:w-56">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                        <input
                          type="text"
                          value={squadSearch}
                          onChange={(e) => setSquadSearch(e.target.value)}
                          placeholder="Filtrar atleta..."
                          className="w-full rounded-sm border border-slate-700 club-card-header py-2 pl-8 pr-3 text-xs text-white club-focus"
                        />
                      </div>
                    </div>

                    <div className="overflow-x-auto ps2-panel rounded-sm">
                      <table className="w-full text-left text-xs">
                        <thead className="ps2-table-header text-slate-300">
                          <tr>
                            <th className="px-3 py-3 font-medium text-center">Nº</th>
                            <th className="px-3.5 py-3 font-medium">Pos</th>
                            <th className="px-3.5 py-3 font-medium">Jogador</th>
                            <th className="px-3.5 py-3 font-medium text-right">Idade</th>
                            <th className="px-3.5 py-3 font-medium text-right">OVR</th>
                            <th className="px-3.5 py-3 font-medium text-right">Energia</th>
                            <th className="px-3.5 py-3 font-medium text-right">Moral</th>
                            <th className="px-3.5 py-3 font-medium text-right">Valor</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {filteredSquad.map((p) => {
                            const selected = inspectedPlayer?.id === p.id;
                            return (
                              <tr
                                key={p.id}
                                onClick={() => setInspectedPlayerId(p.id)}
                                onDoubleClick={() => setModalPlayerId(p.id)}
                                title="Clique duas vezes para abrir ficha completa do jogador"
                                className={`cursor-pointer transition-colors ${
                                  selected ? 'club-bg-soft' : 'hover:bg-slate-800/40'
                                }`}
                              >
                                <td className="px-3 py-2.5 text-center font-mono font-bold text-amber-300">
                                  {p.shirtNumber ?? '-'}
                                </td>
                                <td className="px-3.5 py-2.5 font-mono font-bold club-text-accent">
                                  {p.primaryPosition}
                                </td>
                                <td className="px-3.5 py-2.5">
                                  <div className="flex items-center gap-1.5">
                                    <PlayerStarBadge tier={p.starTier} size={13} />
                                    <p className="font-semibold text-white">{p.name}</p>
                                  </div>
                                  <p className="text-[11px] text-slate-400">
                                    {p.nationality} · {p.isGenerated ? 'Criado pelo jogo' : 'Base real'}
                                  </p>
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-300">
                                  {p.age}
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-mono font-bold tabular-nums text-white">
                                  {p.overall}
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                                  <span
                                    className={
                                      p.fitness >= 80
                                        ? 'text-emerald-400'
                                        : p.fitness >= 60
                                        ? 'text-amber-400'
                                        : 'text-red-400'
                                    }
                                  >
                                    {p.fitness}%
                                  </span>
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-mono tabular-nums club-text-accent">
                                  {p.morale}%
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-slate-300">
                                  {formatCurrency(p.marketValue, currentCountry?.currencySymbol)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="lg:col-span-4">
                    {inspectedPlayer && (
                      <PlayerDossierCard
                        player={inspectedPlayer}
                        clubName={getClubNameById(inspectedPlayer.clubId)}
                        careerGoals={getPlayerCareerTotalGoals(
                          seasonState.careerPlayerRecords?.[inspectedPlayer.id]
                        )}
                        careerTitles={
                          seasonState.careerPlayerRecords?.[inspectedPlayer.id]?.titlesWon || 0
                        }
                        canEditShirtNumber={inspectedPlayer.clubId === currentClub.id}
                        onChangeShirtNumber={(num) => handleChangeShirtNumberInSquad(inspectedPlayer, num)}
                        onRetirePlayer={
                          inspectedPlayer.clubId === currentClub.id && inspectedPlayer.age >= 35
                            ? () => handleRetireVeteranNow(inspectedPlayer.id)
                            : undefined
                        }
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. TÁTICA */}
          {section === 'tactics' && (
            <TacticsBoardView
              club={currentClub}
              squad={clubSquad}
              tactics={save.tactics}
              selectedKit={save.selectedKit || 'home'}
              nextMatch={nextMatch}
              nextOpponent={nextOpponent}
              currencySymbol={currentCountry?.currencySymbol || 'R$'}
              onSelectKit={(kit) => commitSave({ ...save, selectedKit: kit })}
              onPlayNextMatch={handleGoToNextMatch}
              onBackToClub={() => setSection('overview')}
              onUpdateTactics={(next) => onUpdateSave({ ...save, tactics: next })}
            />
          )}

          {/* 5. TABELA & COPAS */}
          {section === 'competitions' && (
            <CompetitionsTableView
              currentClubId={save.currentClubId}
              clubs={save.clubs}
              players={save.players}
              seasonState={seasonState}
              initialCompetitionId={tableCompetitionId}
              onUpdateCustomRegulations={(nextRegs) =>
                commitSave({
                  ...save,
                  seasonState: { ...seasonState, customRegulations: nextRegs },
                })
              }
              onClose={() => setSection('overview')}
            />
          )}

          {/* 6. TRANSFERÊNCIAS */}
          {section === 'market' && (
            <TransfersView
              currentDate={save.currentDate}
              currentClub={currentClub}
              clubs={save.clubs}
              players={save.players}
              seasonState={seasonState}
              currencySymbol={currentCountry?.currencySymbol || 'R$'}
              initialTab={marketInitialTab}
              preselectedSellPlayerId={preselectedSellPlayerId}
              onBuyPlayer={handleBuyPlayer}
              onLoanPlayer={handleLoanPlayer}
              onExerciseLoanOption={handleExerciseLoanOption}
              onRenewPlayerContract={handleRenewPlayerContract}
              onRejectedBid={handleRegisterRejectedBid}
              onToggleTransferList={handleToggleTransferList}
              onConvinceTransferStay={handleConvinceTransferRequestStay}
              onRespondIncomingOffer={handleRespondIncomingOffer}
              onQuickSellPlayer={handleQuickSellPlayer}
              onStartAuction={handleStartAuction}
              onAdvanceAuctionRound={handleAdvanceAuctionRound}
              onFinalizeAuction={handleFinalizeAuction}
            />
          )}

          {/* 7. COMISSÃO TÉCNICA */}
          {section === 'staff' && (
            <div className="space-y-6">
              <div className="border-b border-slate-800 pb-4">
                <h1 className="font-display text-3xl font-bold text-white">
                  Comissão Técnica Pessoal
                </h1>
                <p className="text-xs text-slate-400 mt-1">
                  Estes {save.staff.length} profissionais pertencem à sua carreira e acompanham você em qualquer clube.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {save.staff.map((member) => (
                  <div
                    key={member.id}
                    className="ps2-panel rounded-sm p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold club-text-accent">{member.role}</span>
                      <span className="font-mono text-slate-300 tabular-nums">
                        Avaliação {member.rating}/20 · {member.age} anos
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Nome do Profissional (Editável)
                      </label>
                      <input
                        type="text"
                        value={member.name}
                        onChange={(e) => handleStaffRename(member.id, e.target.value)}
                        className="w-full rounded-sm border border-slate-700 club-card-header px-3 py-2 text-sm font-semibold text-white club-focus"
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Nacionalidade: {member.nationality}</span>
                      <span>Especialidade: {member.specialty}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. FINANÇAS, PATROCÍNIOS & BANCO */}
          {section === 'finances' && (
            <div className="space-y-6">
              {!currentClub ? (
                <div className="ps2-panel rounded-sm p-10 text-center text-sm text-slate-400">
                  Assuma um clube para gerenciar orçamento, patrocínios, empréstimos bancários e receita de estádio.
                </div>
              ) : (
                <FinancesHubView
                  key={`${currentClub.id}_${financesInitialTab}`}
                  club={currentClub}
                  country={currentCountry}
                  seasonLabel={save.season}
                  weeklyWageTotal={weeklyWageTotal}
                  staff={save.staff}
                  activeSponsor={seasonState.activeSponsors?.[currentClub.id]}
                  loans={(seasonState.bankLoans || []).filter((l) => l.clubId === currentClub.id)}
                  initialTab={financesInitialTab}
                  onSaveClub={handleSaveClubFromStadium}
                  onSignSponsor={handleSignSponsor}
                  onTakeLoan={handleTakeLoan}
                  onPayOffLoan={handlePayOffLoan}
                />
              )}
            </div>
          )}

          {/* 9. PERFIL & HISTÓRICO */}
          {section === 'profile' && (
            <div className="space-y-6">
              <section className="ps2-panel rounded-sm p-6 flex flex-wrap items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-sm border border-slate-700 bg-slate-900 flex items-center justify-center">
                    {save.coach.photoUrl ? (
                      <img
                        src={save.coach.photoUrl}
                        alt={save.coach.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-10 w-10 text-slate-500" />
                    )}
                  </div>

                  <div>
                    <h1 className="font-display text-3xl font-extrabold italic text-white">{save.coach.name}</h1>
                    <p className="text-xs text-slate-400 mt-1">
                      {save.coach.nationality} · {coachAge} anos ({formatDateBR(save.coach.birthDate)}) · {save.coach.city}
                    </p>
                    <p className="text-xs club-text-accent mt-1 font-medium">
                      {save.coach.reputationTier} (Rep {save.coach.reputationScore}) · Estilo {save.coach.style}
                    </p>
                    {currentClub && (
                      <p className="text-xs text-slate-300 mt-1 font-mono">
                        Contrato até {save.coach.contractEndYear || Number(save.currentDate.slice(0, 4)) + 2} · Salário{' '}
                        {formatCurrency(save.coach.contractSalaryMonthly || 35000)}/mês · Diretoria{' '}
                        {save.coach.boardConfidence ?? currentClub.boardConfidence}%
                      </p>
                    )}
                  </div>
                </div>

                {currentClub && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRenewCoachContract}
                      className="rounded-sm border club-btn-soft px-3.5 py-2 text-xs font-bold cursor-pointer"
                    >
                      Renovar Contrato (+2 anos)
                    </button>
                    {confirmResign ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleResign}
                          className="rounded-sm bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                        >
                          Confirmar Demissão
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResign(false)}
                          className="ps2-tab rounded-sm px-3 py-2 text-xs text-slate-300 cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResign(true)}
                        className="rounded-sm border border-red-500/40 bg-red-950/30 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-950/60 cursor-pointer"
                      >
                        Pedir Demissão do Clube
                      </button>
                    )}
                  </div>
                )}
              </section>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-6">
                {[
                  ['Jogos', save.coach.careerStats.matches],
                  ['Vitórias', save.coach.careerStats.wins],
                  ['Empates', save.coach.careerStats.draws],
                  ['Derrotas', save.coach.careerStats.losses],
                  [
                    'Aproveitamento',
                    save.coach.careerStats.matches > 0
                      ? `${Math.round(
                          ((save.coach.careerStats.wins * 3 + save.coach.careerStats.draws) /
                            (save.coach.careerStats.matches * 3)) *
                            100
                        )}%`
                      : '0%',
                  ],
                  ['Títulos', save.coach.careerStats.titles],
                ].map(([label, val]) => (
                  <div key={String(label)} className="ps2-panel rounded-sm p-4">
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-white tabular-nums">{val}</p>
                  </div>
                ))}
              </div>

              {/* Seleção Nacional Section */}
              <section className="ps2-panel rounded-sm p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <h2 className="font-display text-xl font-extrabold italic uppercase text-white">
                      Seleção Nacional
                    </h2>
                    <p className="text-xs text-slate-400">
                      {save.coach.nationalTeamId
                        ? `Comandando atualmente: ${
                            NATIONAL_TEAMS_CATALOG.find((n) => n.id === save.coach.nationalTeamId)?.name ||
                            save.coach.nationalTeamId
                          }`
                        : 'Atingindo reputação 68+ ou conquistas relevantes, você pode assumir uma seleção.'}
                    </p>
                  </div>
                  {save.coach.nationalTeamId ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handlePlayNationalTeamMatch}
                        className="ps2-action-primary rounded-sm px-3.5 py-2 text-xs font-extrabold uppercase cursor-pointer"
                      >
                        Simular Amistoso Data FIFA
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          commitSave({
                            ...save,
                            coach: {
                              ...save.coach,
                              nationalTeamId: null,
                              jobHistory: save.coach.jobHistory.map((j) =>
                                j.endDate === null && j.entityType === 'national_team'
                                  ? { ...j, endDate: save.currentDate, leaveReason: 'Deixou seleção' }
                                  : j
                              ),
                            },
                          })
                        }
                        className="ps2-tab rounded-sm px-3 py-2 text-xs font-semibold text-red-300 cursor-pointer"
                      >
                        Deixar Seleção
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const offers = generateNationalTeamOffers(
                          { ...save.coach, reputationScore: Math.max(72, save.coach.reputationScore) },
                          save.currentDate
                        );
                        commitSave({
                          ...save,
                          seasonState: { ...seasonState, nationalTeamJobOffers: offers },
                        });
                        flashSaved(
                          offers.length > 0
                            ? `${offers.length} convite(s) de seleção disponíveis!`
                            : 'Nenhuma seleção aberta no momento.'
                        );
                      }}
                      className="ps2-tab rounded-sm px-3.5 py-2 text-xs font-bold text-amber-300 cursor-pointer"
                    >
                      Buscar Convites de Seleção
                    </button>
                  )}
                </div>

                {save.coach.nationalTeamId ? (() => {
                  const convocados = buildNationalTeamSquad(save.coach.nationalTeamId, save.players);
                  return (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-amber-300">
                        Pré-Convocação Atual ({convocados.length} atletas elegíveis)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        {convocados.slice(0, 12).map((p) => (
                          <div
                            key={p.id}
                            className="ps2-panel-dark rounded-sm px-2.5 py-1.5 flex items-center justify-between"
                          >
                            <span className="truncate font-semibold text-white">{p.name}</span>
                            <span className="font-mono text-amber-300 ml-2">
                              {p.primaryPosition} {p.overall}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })() : (
                  (seasonState.nationalTeamJobOffers || []).length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(seasonState.nationalTeamJobOffers || []).map((ntOf) => (
                        <div
                          key={ntOf.id}
                          className="ps2-panel-dark rounded-sm p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <p className="text-xs font-bold text-white">{ntOf.countryName}</p>
                            <p className="text-[11px] text-slate-400">
                              {ntOf.confederation} · {formatCurrency(ntOf.monthlySalary)}/mês
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = acceptNationalTeamOfferInSave(save, ntOf);
                              commitSave(next, true);
                              flashSaved(`Assumiu a ${ntOf.countryName}!`);
                            }}
                            className="ps2-action-primary rounded-sm px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                          >
                            Assumir
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </section>

              <section className="ps2-panel rounded-sm p-5 space-y-4">
                <h2 className="ps2-plate -mx-5 -mt-5 px-5 py-3 font-display text-xl font-extrabold italic uppercase text-white">
                  Histórico de Clubes
                </h2>
                {save.coach.jobHistory.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">Nenhum clube comandado até o momento.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 text-slate-400">
                        <tr>
                          <th className="py-2.5 pr-4">Clube</th>
                          <th className="py-2.5 pr-4">País</th>
                          <th className="py-2.5 pr-4">Chegada</th>
                          <th className="py-2.5 pr-4">Saída</th>
                          <th className="py-2.5 pr-4">Motivo</th>
                          <th className="py-2.5 text-right">Jogos</th>
                          <th className="py-2.5 text-right">V-E-D</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {save.coach.jobHistory.map((job) => (
                          <tr key={job.id}>
                            <td className="py-3 pr-4 font-semibold text-white">{job.entityName}</td>
                            <td className="py-3 pr-4 text-slate-300">{job.countryName}</td>
                            <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">
                              {formatDateBR(job.startDate)}
                            </td>
                            <td className="py-3 pr-4 font-mono tabular-nums text-slate-300">
                              {job.endDate ? formatDateBR(job.endDate) : 'Atual'}
                            </td>
                            <td className="py-3 pr-4 text-slate-400">{job.leaveReason || 'Em atividade'}</td>
                            <td className="py-3 text-right font-mono tabular-nums text-white">{job.matches}</td>
                            <td className="py-3 text-right font-mono tabular-nums club-text-accent">
                              {job.wins}-{job.draws}-{job.losses}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 10. SALVAR & SISTEMA */}
          {section === 'save' && (
            <div className="max-w-2xl space-y-6 ps2-screen-enter">
              <div className="ps2-plate rounded-sm px-5 py-4">
                <h1 className="font-display text-3xl font-extrabold uppercase tracking-wider text-white">
                  Memory Card, Opções e Backup
                </h1>
                <p className="text-xs text-slate-300 mt-1">
                  O progresso é salvo automaticamente. Gerencie saves, backup JSON e configurações do console.
                </p>
              </div>

              <section className="ps2-panel rounded-sm p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-white">Espaço Atual: {save.saveName}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Última atualização: {new Date(save.updatedAt).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(true)}
                      className="ps2-action-gold inline-flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                    >
                      <Sliders className="h-4 w-4" />
                      Configurações 3D / Áudio
                    </button>
                    <button
                      type="button"
                      disabled={isSavingNow}
                      onClick={async () => {
                        if (isSavingNow) return;
                        soundEngine.playMenuConfirm();
                        setIsSavingNow(true);
                        setSaveNotice('Salvando...');
                        try {
                          const synced = syncActiveSlotToSave({ ...save });
                          onUpdateSave(synced, true);
                          const ok = await flushIdbSaves();
                          flashSaved(
                            ok
                              ? 'Progresso gravado neste espaço com sucesso!'
                              : 'Erro ao gravar progresso no navegador.'
                          );
                        } finally {
                          setIsSavingNow(false);
                        }
                      }}
                      className="ps2-action-primary inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      {isSavingNow ? 'Salvando...' : 'Salvar Agora'}
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-4 space-y-2">
                  <label className="block text-xs font-medium text-slate-300">
                    Salvar em Novo Espaço (Clonar Carreira)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSlotName}
                      onChange={(e) => setNewSlotName(e.target.value)}
                      className="flex-1 rounded-sm border border-slate-700 club-card-header px-3 py-2 text-sm text-white club-focus"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSlotName.trim()) return;
                        onSaveAsNewSlot(save, newSlotName.trim());
                        flashSaved(`Novo save "${newSlotName.trim()}" criado`);
                      }}
                      className="ps2-tab rounded-sm px-4 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Criar Novo Save
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => exportCareerBackup(save)}
                    className="ps2-tab inline-flex items-center gap-2 rounded-sm px-4 py-2.5 text-xs font-bold text-slate-200 hover:text-white cursor-pointer"
                  >
                    <Download className="h-4 w-4 club-text-accent" />
                    Exportar Backup (.json)
                  </button>

                  <button
                    type="button"
                    onClick={onExitToMenu}
                    className="ps2-tab inline-flex items-center gap-2 rounded-sm px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Voltar ao Menu Principal
                  </button>
                </div>
              </section>

              <section className="ps2-panel rounded-sm p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-extrabold italic uppercase text-white flex items-center gap-2">
                      <RefreshCw className="h-4 w-4 club-text-accent" />
                      Atualizar Base 2027 (Preservar Progresso)
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Sincroniza os escudos vetoriais, uniformes, elencos reais e torneios de 2027 sem apagar sua tabela, transferências, tática, treinador ou clubes personalizados.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const res = syncSaveWith2026Database(save, {
                        updateVisuals: true,
                        updateSquadsAndCompetitions: false,
                      });
                      commitSave(res.updatedSave, true);
                      flashSaved(res.summary);
                    }}
                    className="ps2-tab inline-flex items-center gap-2 whitespace-nowrap rounded-sm px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5 club-text-accent" />
                    Atualizar Escudos e Uniformes 2027
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const res = syncSaveWith2026Database(save, {
                        updateVisuals: true,
                        updateSquadsAndCompetitions: true,
                      });
                      commitSave(res.updatedSave, true);
                      flashSaved(res.summary);
                    }}
                    className="ps2-action-primary inline-flex items-center gap-2 whitespace-nowrap rounded-sm px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Sincronizar Elencos e Competições 2027
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const res = applySeasonalRosterUpdate(save);
                      commitSave(res.save, true);
                      flashSaved(
                        `Atualização sazonal: +${res.addedCount} reais adicionados e ${res.updatedCount} sincronizados!`
                      );
                    }}
                    className="ps2-action-gold inline-flex items-center gap-2 whitespace-nowrap rounded-sm px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Atualizar Elencos da Temporada
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDatabaseEditorModal(true)}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-sm border club-btn-soft px-4 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    <Database className="h-3.5 w-3.5" />
                    Criar / Editar Jogadores e Clubes
                  </button>
                </div>

                <div className="border-t border-slate-800 pt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Armazenamento Local do Navegador</span>
                    <span className="font-mono font-semibold text-slate-200 tabular-nums">
                      {storageUsage.usedKB} KB / {storageUsage.approxLimitKB} KB ({storageUsage.percent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full club-card-header border border-slate-800">
                    <div
                      className={`h-full transition-all ${
                        storageUsage.percent >= 85
                          ? 'bg-red-500'
                          : storageUsage.percent >= 65
                          ? 'bg-amber-500'
                          : 'club-bar-fill'
                      }`}
                      style={{ width: `${storageUsage.percent}%` }}
                    />
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>
      )}
    </div>
  );
};

const PlayerDossierCard: React.FC<{
  player: Player;
  clubName: string;
  careerGoals?: number;
  careerTitles?: number;
  canEditShirtNumber?: boolean;
  onChangeShirtNumber?: (num: number) => void;
  onRetirePlayer?: () => void;
}> = ({
  player,
  clubName,
  careerGoals = 0,
  careerTitles = 0,
  canEditShirtNumber = false,
  onChangeShirtNumber,
  onRetirePlayer,
}) => {
  const [confirmRetire, setConfirmRetire] = useState(false);

  useEffect(() => {
    setConfirmRetire(false);
  }, [player.id]);

  return (
    <div className="ps2-panel rounded-sm p-5 space-y-4 sticky top-20">
      <div className="ps2-plate -mx-5 -mt-5 px-5 py-3 flex items-start justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-bold club-text-accent">
            #{player.shirtNumber ?? '-'} · {player.primaryPosition}
            {player.secondaryPositions.length > 0 ? ` / ${player.secondaryPositions.join(', ')}` : ''}
          </span>
          <div className="flex items-center gap-2 mt-0.5">
            <h3 className="font-display text-2xl font-extrabold italic text-white">{player.name}</h3>
            <PlayerStarBadge tier={player.starTier} size={16} />
          </div>
          <p className="text-xs text-slate-400">
            {clubName} · {player.nationality}
          </p>
        </div>
        <div className="text-right font-mono tabular-nums">
          <span className="text-[11px] text-slate-400 block">OVR / POT</span>
          <span className="text-xl font-bold text-white">
            {player.overall} <span className="text-slate-500">/</span>{' '}
            <span className="club-text-accent">{player.potential}</span>
          </span>
        </div>
      </div>

      {/* Star Tier & Constant Evolution Progress */}
      <div className="ps2-panel-dark rounded-sm px-3 py-2 text-xs space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <PlayerStarBadge tier={player.starTier} size={13} />
            {getStarTierLabel(player.starTier)}
          </span>
          <span className="font-mono text-[11px] club-text-accent tabular-nums">
            Evolução: {Math.round(player.evolutionXp ?? 0)}/100 XP
          </span>
        </div>
        <div className="h-1.5 w-full rounded-sm bg-slate-800 overflow-hidden">
          <div
            className="h-full club-bar-fill transition-all"
            style={{ width: `${Math.max(4, Math.min(100, Math.round(player.evolutionXp ?? 0)))}%` }}
          />
        </div>
      </div>

      {canEditShirtNumber && onChangeShirtNumber && (
        <div className="ps2-panel-dark flex items-center justify-between rounded-sm px-3 py-2 text-xs">
          <span className="text-slate-300 font-medium">Número da Camisa (1–99)</span>
          <input
            type="number"
            min={1}
            max={99}
            value={player.shirtNumber ?? 99}
            onChange={(e) => onChangeShirtNumber(Number(e.target.value))}
            className="w-16 rounded-sm border border-slate-700 club-card px-2 py-1 text-center font-mono font-bold text-amber-300"
          />
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="ps2-panel-dark rounded-sm p-2.5">
          <span className="text-slate-400 block">Idade / Altura</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {player.age} anos ·{' '}
            {player.unavailableFields?.includes('heightCm') ? 'Indisponível' : `${player.heightCm} cm`}
          </span>
        </div>
        <div className="ps2-panel-dark rounded-sm p-2.5">
          <span className="text-slate-400 block">Pé Dominante</span>
          <span className="font-semibold text-white">
            {player.unavailableFields?.includes('preferredFoot') ? 'Indisponível' : player.preferredFoot}
          </span>
        </div>
        <div className="ps2-panel-dark rounded-sm p-2.5">
          <span className="text-slate-400 block">Valor de Mercado</span>
          <span className="font-mono font-semibold club-text-accent tabular-nums">
            {formatCurrency(player.marketValue, 'R$')}
          </span>
        </div>
        <div className="ps2-panel-dark rounded-sm p-2.5">
          <span className="text-slate-400 block">Gols / Títulos Carreira</span>
          <span className="font-mono font-semibold text-amber-300 tabular-nums">
            {careerGoals.toLocaleString('pt-BR')}G · {careerTitles} tit.
          </span>
        </div>
      </div>

      {onRetirePlayer && player.age >= 35 && (
        <div className="rounded-sm border border-amber-500/35 bg-amber-950/20 p-3 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-amber-200">Veterano 35+ · Aposentadoria</span>
            <span className="font-mono text-[11px] text-amber-300 tabular-nums">{player.age} anos</span>
          </div>
          {!confirmRetire ? (
            <button
              type="button"
              onClick={() => setConfirmRetire(true)}
              className="w-full rounded-sm border border-rose-500/50 bg-rose-950/35 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-900/50 cursor-pointer"
            >
              Aposentar Jogador Agora
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmRetire(false);
                  onRetirePlayer();
                }}
                className="flex-1 rounded-sm bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
              >
                Confirmar Aposentadoria
              </button>
              <button
                type="button"
                onClick={() => setConfirmRetire(false)}
                className="ps2-tab rounded-sm px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3 text-xs">
        <div>
          <p className="font-semibold text-slate-300 mb-1.5">Técnicos</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {[
              ['Passe', player.attributes.technical.passing],
              ['Finalização', player.attributes.technical.finishing],
              ['Drible', player.attributes.technical.dribbling],
              ['Marcação', player.attributes.technical.marking],
              ['Cruzamento', player.attributes.technical.crossing],
              ['Goleiro', player.attributes.technical.goalkeeping],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex justify-between">
                <span className="text-slate-400">{label}</span>
                <span className="font-mono font-semibold text-white tabular-nums">{val}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-800 pt-2.5">
          <p className="font-semibold text-slate-300 mb-1.5">Físicos & Mentais</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            {[
              ['Velocidade', player.attributes.physical.pace],
              ['Resistência', player.attributes.physical.stamina],
              ['Força', player.attributes.physical.strength],
              ['Visão', player.attributes.mental.vision],
              ['Posicionamento', player.attributes.mental.positioning],
              ['Frieza', player.attributes.mental.composure],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex justify-between">
                <span className="text-slate-400">{label}</span>
                <span className="font-mono font-semibold text-white tabular-nums">{val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
