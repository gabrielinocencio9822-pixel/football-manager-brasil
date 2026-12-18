import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Coins,
  Crosshair,
  Crown,
  FastForward,
  Gamepad2,
  LayoutGrid,
  ListChecks,
  Maximize2,
  Mic,
  Minimize2,
  Pause,
  Play,
  Settings2,
  Shield,
  ShieldAlert,
  Sparkles,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { DefaultMatchMode, GameSettings, loadGameSettings, saveGameSettings } from '../utils/gameSettings';
import { soundEngine } from '../utils/soundEngine';
import {
  detectGamepadBrand,
  getConnectedGamepads,
  isGamepadButtonPressed,
  isGamepadStartPressed,
  readGamepadAxes,
} from '../utils/gamepadInput';
import {
  Live3DEventPayload,
  Live3DTelemetryDelta,
  Match3DEngine,
} from './Match3DEngine';
import {
  Club,
  KitDesign,
  MatchEvent,
  MatchFixture,
  Player,
  SeasonState,
  TacticsConfig,
} from '../types/game';
import { formatDateBR } from '../utils/formatters';
import {
  computeMatchdayFinancials,
  getStrengthFromUserTactics,
  simulateMatchInstant,
} from '../engine/matchSimulator';
import { resolveClubManager } from '../data/realYouthAndManagers2026';
import { getEffectiveCompetitionRules } from '../data/competitionFormats';
import { getCompetitionCardRule, getRefereeForFixture } from '../data/referees';
import { computeMinuteStaminaPercent } from '../engine/pesGameplayPhysics';
import { isPlayerSuspendedForCompetition } from '../utils/financeAndTraining';
import { applyClubThemeToRoot } from '../utils/clubTheme';
import { ClubBadge } from './ClubBadge';
import { HalftimeTacticsModal } from './HalftimeTacticsModal';
import { KitPreview } from './KitPreview';
import { OpponentScoutModal } from './OpponentScoutModal';
import { PenaltyShootoutModal } from './PenaltyShootoutModal';
import { SettingsModal } from './SettingsModal';
import { computeLiveMatchTelemetry, TopElevenPitch } from './TopElevenPitch';

interface MatchDayModalProps {
  fixture: MatchFixture;
  clubs: Club[];
  players: Player[];
  userClubId: string;
  userCoachName?: string;
  userTactics: TacticsConfig;
  selectedKit: 'home' | 'away' | 'third';
  seasonState: SeasonState;
  currencySymbol: string;
  isHotseat2P?: boolean;
  humanClubIds?: string[];
  homeHumanCoachName?: string;
  awayHumanCoachName?: string;
  homeHumanTactics?: TacticsConfig;
  awayHumanTactics?: TacticsConfig;
  awaySelectedKit?: 'home' | 'away' | 'third';
  onChangeKit: (kit: 'home' | 'away' | 'third', clubId?: string) => void;
  onFinishMatch: (
    completed: MatchFixture,
    updatedTactics: TacticsConfig,
    openInterview?: boolean,
    simultaneousCompleted?: MatchFixture[],
    extraTacticsByClubId?: Record<string, TacticsConfig>
  ) => void;
}

type SimSpeed = 'paused' | '1x' | '2x' | '4x';
type MatchPhase =
  | 'PRE'
  | 'PRE_PRESENTATION'
  | 'WAIT_START'
  | 'COIN_TOSS'
  | 'H1'
  | 'H1_ADDED'
  | 'HT'
  | 'H2'
  | 'H2_ADDED'
  | 'ET_PRE'
  | 'ET1'
  | 'ET_HT'
  | 'ET2'
  | 'PENALTIES'
  | 'FINISHED';

function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65 ? '#0F172A' : '#FFFFFF';
}

function hexDistance(a: string, b: string): number {
  const ca = a.replace('#', '');
  const cb = b.replace('#', '');
  if (ca.length !== 6 || cb.length !== 6) return 999;
  return (
    Math.abs(parseInt(ca.slice(0, 2), 16) - parseInt(cb.slice(0, 2), 16)) +
    Math.abs(parseInt(ca.slice(2, 4), 16) - parseInt(cb.slice(2, 4), 16)) +
    Math.abs(parseInt(ca.slice(4, 6), 16) - parseInt(cb.slice(4, 6), 16))
  );
}

function hexClose(a: string, b: string): boolean {
  return hexDistance(a, b) < 135;
}

const MULTI_COLOR_PATTERNS = new Set([
  'vertical',
  'hoops',
  'hoops_thin',
  'halves',
  'quartered',
  'tricolor_vertical',
]);

function kitsClash(a: KitDesign, b: KitDesign): boolean {
  if (hexClose(a.primaryColor, b.primaryColor)) return true;
  if (MULTI_COLOR_PATTERNS.has(a.pattern) && hexClose(a.secondaryColor, b.primaryColor)) return true;
  if (MULTI_COLOR_PATTERNS.has(b.pattern) && hexClose(a.primaryColor, b.secondaryColor)) return true;
  if (
    MULTI_COLOR_PATTERNS.has(a.pattern) &&
    MULTI_COLOR_PATTERNS.has(b.pattern) &&
    hexClose(a.secondaryColor, b.secondaryColor)
  ) {
    return true;
  }
  return false;
}

function resolveNonClashingOpponentKit(userKit: KitDesign, oppKits: Club['kits']): KitDesign {
  const candidates = [oppKits.home, oppKits.away, oppKits.third];
  const clean = candidates.find((cand) => !kitsClash(userKit, cand));
  if (clean) return clean;
  // Fallback: pick whichever of away / third has greatest color separation from userKit
  return hexDistance(userKit.primaryColor, oppKits.third.primaryColor) >
    hexDistance(userKit.primaryColor, oppKits.away.primaryColor)
    ? oppKits.third
    : oppKits.away;
}

function formatClockDisplay(
  min: number,
  phase: MatchPhase,
  addedMin: number,
  hasPenalties: boolean
): string {
  if (phase === 'PRE' || phase === 'PRE_PRESENTATION') return 'Pré-jogo';
  if (phase === 'WAIT_START') return 'Aguardando START';
  if (phase === 'COIN_TOSS') return 'Cara ou Coroa';
  if (phase === 'H1') return `${min}' - 1º tempo`;
  if (phase === 'H1_ADDED') return `45'+${addedMin} - Acrésc.`;
  if (phase === 'HT') return `45' - Intervalo`;
  if (phase === 'H2') return `${min}' - 2º tempo`;
  if (phase === 'H2_ADDED') return `90'+${addedMin} - Acrésc.`;
  if (phase === 'ET_PRE') return `90' - Prorrogação`;
  if (phase === 'ET1') return `${min}' - 1º T. Prorr.`;
  if (phase === 'ET_HT') return `105' - Int. Prorr.`;
  if (phase === 'ET2') return `${min}' - 2º T. Prorr.`;
  if (phase === 'PENALTIES') return 'Pênaltis';
  return hasPenalties ? 'Fim (Pênaltis)' : min > 90 ? `${min}' - Fim (Prorr.)` : "90' - Fim de jogo";
}

function formatEventMinute(ev: MatchEvent): string {
  return ev.addedMinute && ev.addedMinute > 0 ? `${ev.minute}+${ev.addedMinute}'` : `${ev.minute}'`;
}

function formatShortEvent(ev: MatchEvent): string {
  const half = ev.minute <= 45 ? '1º' : ev.minute <= 90 ? '2º' : 'PR';
  return `${ev.playerName} ${formatEventMinute(ev)} - ${half}`;
}

export const MatchDayModal: React.FC<MatchDayModalProps> = ({
  fixture,
  clubs,
  players,
  userClubId,
  userCoachName,
  userTactics,
  selectedKit,
  seasonState,
  currencySymbol,
  isHotseat2P = false,
  humanClubIds,
  homeHumanCoachName,
  awayHumanCoachName,
  homeHumanTactics,
  awayHumanTactics,
  awaySelectedKit,
  onChangeKit,
  onFinishMatch,
}) => {
  const clubsMap = useMemo(() => new Map(clubs.map((c) => [c.id, c])), [clubs]);
  const fallbackClubFor = (id: string): Club =>
    clubs[0] || {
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
    };
  const homeClub = clubsMap.get(fixture.homeClubId) || fallbackClubFor(fixture.homeClubId);
  const awayClub = clubsMap.get(fixture.awayClubId) || fallbackClubFor(fixture.awayClubId);
  const userIsHome = homeClub.id === userClubId;
  const hotseatActive = Boolean(isHotseat2P && homeHumanTactics && awayHumanTactics);
  const [activeControlSide, setActiveControlSide] = useState<'home' | 'away'>(
    userIsHome ? 'home' : 'away'
  );
  const controlledSide: 'home' | 'away' = hotseatActive
    ? activeControlSide
    : userIsHome
      ? 'home'
      : 'away';
  const controlledClub = controlledSide === 'home' ? homeClub : awayClub;
  const controlledOpponent = controlledSide === 'home' ? awayClub : homeClub;

  useEffect(() => {
    applyClubThemeToRoot(controlledClub);
    return () => {
      const userHomeOrAway = userIsHome ? homeClub : awayClub;
      applyClubThemeToRoot(userHomeOrAway);
    };
  }, [controlledClub, userIsHome, homeClub, awayClub]);

  const [phase, setPhase] = useState<MatchPhase>('PRE');
  const [minute, setMinute] = useState(0);
  const [addedMinute, setAddedMinute] = useState(0);
  const [firstHalfAdded, setFirstHalfAdded] = useState(0);
  const [secondHalfAdded, setSecondHalfAdded] = useState(0);
  const [speed, setSpeed] = useState<SimSpeed>('paused');
  const lastActiveSpeedRef = useRef<'1x' | '2x' | '4x'>('1x');
  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const initHomeTactics = homeHumanTactics || userTactics;
  const initAwayTactics = awayHumanTactics || userTactics;
  const [homeMentality, setHomeMentality] = useState<TacticsConfig['mentality']>(
    initHomeTactics.mentality
  );
  const [awayMentality, setAwayMentality] = useState<TacticsConfig['mentality']>(
    initAwayTactics.mentality
  );
  const [homeLiveTactics, setHomeLiveTactics] = useState<TacticsConfig>(initHomeTactics);
  const [awayLiveTactics, setAwayLiveTactics] = useState<TacticsConfig>(initAwayTactics);
  const [homeSubsUsed, setHomeSubsUsed] = useState(0);
  const [awaySubsUsed, setAwaySubsUsed] = useState(0);
  const [homeSubbedOutIds, setHomeSubbedOutIds] = useState<string[]>([]);
  const [awaySubbedOutIds, setAwaySubbedOutIds] = useState<string[]>([]);

  const mentality = controlledSide === 'home' ? homeMentality : awayMentality;
  const setMentality = (m: TacticsConfig['mentality']) => {
    if (controlledSide === 'home') setHomeMentality(m);
    else setAwayMentality(m);
  };
  const liveTactics = controlledSide === 'home' ? homeLiveTactics : awayLiveTactics;
  const setLiveTactics = (next: TacticsConfig | ((prev: TacticsConfig) => TacticsConfig)) => {
    if (controlledSide === 'home') setHomeLiveTactics(next);
    else setAwayLiveTactics(next);
  };
  const subsUsed = controlledSide === 'home' ? homeSubsUsed : awaySubsUsed;
  const subbedOutIds = controlledSide === 'home' ? homeSubbedOutIds : awaySubbedOutIds;

  const [subOutId, setSubOutId] = useState<string | null>(null);
  const [selectedBenchId, setSelectedBenchId] = useState<string | null>(null);
  const [extraTimePlayed, setExtraTimePlayed] = useState(false);
  const [showTacticsModal, setShowTacticsModal] = useState(false);
  const [showQuickSubModal, setShowQuickSubModal] = useState(false);
  const [expelledGkModal, setExpelledGkModal] = useState<{
    side: 'home' | 'away';
    club: Club;
    expelledPlayer: Player;
  } | null>(null);
  const [gkOutfieldPickId, setGkOutfieldPickId] = useState<string | null>(null);
  const [gkBenchPickId, setGkBenchPickId] = useState<string | null>(null);
  const wasPausedBeforeQuickModalRef = useRef<boolean>(false);
  const [penaltyResult, setPenaltyResult] = useState<{
    homePenalties: number;
    awayPenalties: number;
    penaltyWinnerClubId: string;
  } | null>(null);
  const [dragBenchId, setDragBenchId] = useState<string | null>(null);
  const [dragStarterId, setDragStarterId] = useState<string | null>(null);
  const [dragHoverStarterId, setDragHoverStarterId] = useState<string | null>(null);
  const [dragHoverBenchId, setDragHoverBenchId] = useState<string | null>(null);
  const [showScoutModal, setShowScoutModal] = useState(false);
  const [boardCompFilter, setBoardCompFilter] = useState<string>('ALL');
  const [isFullscreenPitch, setIsFullscreenPitch] = useState(false);
  const [activeDrawerTab, setActiveDrawerTab] = useState<'subs' | 'events' | 'games' | null>(null);
  const [showMatchSettings, setShowMatchSettings] = useState(false);
  const [matchSettingsTab, setMatchSettingsTab] = useState<'audio' | 'gamepad'>('gamepad');
  const [matchSettings, setMatchSettings] = useState<GameSettings>(() => loadGameSettings());
  const toggleMatchSfxMute = () => {
    const cur = loadGameSettings();
    const updated: GameSettings = { ...cur, sfxEnabled: !cur.sfxEnabled };
    saveGameSettings(updated);
    setMatchSettings(updated);
    soundEngine.syncSettings(updated);
    if (updated.sfxEnabled) {
      soundEngine.playMenuConfirm();
    }
  };
  const [aiLineupOverride, setAiLineupOverride] = useState<Player[] | null>(null);
  const [matchViewMode, setMatchViewMode] = useState<DefaultMatchMode>(
    () => loadGameSettings().defaultMatchMode
  );
  const [stats3D, setStats3D] = useState({
    possHomeTicks: 1,
    possAwayTicks: 1,
    shotsHome: 0,
    shotsOnHome: 0,
    shotsAway: 0,
    shotsOnAway: 0,
    tacklesHome: 0,
    tacklesAway: 0,
    cornersHome: 0,
    cornersAway: 0,
  });
  const [homeInitialDir, setHomeInitialDir] = useState<1 | -1>(1);
  const [initialKickoffTeam, setInitialKickoffTeam] = useState<'home' | 'away'>(
    () => (controlledSide === 'away' ? 'away' : 'home')
  );
  const [connectedPadLabel, setConnectedPadLabel] = useState<string>('');
  const [liveStaminaById, setLiveStaminaById] = useState<Record<string, number>>({});
  const [coinTossState, setCoinTossState] = useState<{
    stage: 'pick_face' | 'spinning' | 'choose' | 'ai_decided';
    pickedFace: 'CARA' | 'COROA';
    coinFace: 'CARA' | 'COROA';
    tossStartedAt: number;
    landed: boolean;
    winnerSide: 'home' | 'away';
    choiceIdx: number;
    aiSummary: string;
    chosenHomeDir?: 1 | -1;
    chosenKickoff?: 'home' | 'away';
  }>({
    stage: 'pick_face',
    pickedFace: 'CARA',
    coinFace: 'CARA',
    tossStartedAt: 0,
    landed: false,
    winnerSide: 'home',
    choiceIdx: 0,
    aiSummary: '',
  });
  const yellowIdsRef = useRef<Set<string>>(new Set());
  const redIdsRef = useRef<Set<string>>(new Set());
  const [sentOffIds, setSentOffIds] = useState<string[]>([]);
  const [heatmapPoints, setHeatmapPoints] = useState<{ x: number; y: number; side: 'home' | 'away' }[]>([]);
  const [passLinks, setPassLinks] = useState<{ fromName: string; toName: string; side: 'home' | 'away'; count: number }[]>([]);
  const aiSubsDoneRef = useRef<number>(0);
  const aiSubbedIdsRef = useRef<Set<string>>(new Set());

  const markSentOff = (playerId: string) => {
    redIdsRef.current.add(playerId);
    setSentOffIds((prev) => (prev.includes(playerId) ? prev : [...prev, playerId]));
  };

  const referee = useMemo(() => getRefereeForFixture(fixture), [fixture]);
  const cardRule = useMemo(() => getCompetitionCardRule(fixture.competitionId), [fixture.competitionId]);
  const compRules = useMemo(
    () => getEffectiveCompetitionRules(fixture.competitionId, seasonState.customRegulations),
    [fixture.competitionId, seasonState.customRegulations]
  );

  const matchStarted =
    phase !== 'PRE' &&
    phase !== 'PRE_PRESENTATION' &&
    phase !== 'WAIT_START' &&
    phase !== 'COIN_TOSS';
  const finished = phase === 'FINISHED';
  const isHalftime = phase === 'HT';
  const maxSubs = compRules.maxSubstitutions + (extraTimePlayed ? compRules.extraTimeSubBonus : 0);

  const isFinalMatch =
    /\bfinal\b/i.test(fixture.roundLabel) &&
    !/oitavas|quartas|semi/i.test(fixture.roundLabel);
  const explicitEtOverride =
    seasonState.customRegulations?.[fixture.competitionId]?.extraTimeOnKnockoutTie;
  const shouldPlayExtraTime =
    explicitEtOverride !== undefined ? explicitEtOverride : isFinalMatch;
  const isSingleLegDecisive =
    fixture.competitionKind === 'cup' && fixture.allowDraw === false;
  const isSecondLegDecisive =
    fixture.competitionKind === 'cup' && fixture.leg === 2;
  const isDecisiveKnockout = isSingleLegDecisive || isSecondLegDecisive;

  const leg1Fixture = useMemo(() => {
    if (!isSecondLegDecisive || !fixture.tieId) return undefined;
    return seasonState.fixtures.find(
      (f) => f.tieId === fixture.tieId && f.leg === 1 && f.played
    );
  }, [isSecondLegDecisive, fixture.tieId, seasonState.fixtures]);

  const isAggregateTied = (hg: number, ag: number): boolean => {
    if (!isDecisiveKnockout) return false;
    if (isSingleLegDecisive) return hg === ag;
    if (leg1Fixture) {
      const hAgg =
        hg +
        (leg1Fixture.homeClubId === homeClub.id
          ? leg1Fixture.homeGoals ?? 0
          : leg1Fixture.awayGoals ?? 0);
      const aAgg =
        ag +
        (leg1Fixture.homeClubId === awayClub.id
          ? leg1Fixture.homeGoals ?? 0
          : leg1Fixture.awayGoals ?? 0);
      return hAgg === aAgg;
    }
    return hg === ag;
  };

  useEffect(() => {
    if (!isFullscreenPitch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreenPitch(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreenPitch]);

  const kitLocked = matchStarted || minute > 0 || finished;

  const playerMap = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);

  const resolvedHomeCoachName = homeHumanCoachName || (userIsHome ? userCoachName : undefined);
  const resolvedAwayCoachName = awayHumanCoachName || (!userIsHome ? userCoachName : undefined);

  const homeManager = useMemo(
    () =>
      resolveClubManager(
        homeClub,
        (userIsHome || hotseatActive) && resolvedHomeCoachName
          ? {
              currentClubId: homeClub.id,
              coach: {
                name: resolvedHomeCoachName,
                nationality: 'Brasil',
                reputationScore: 70,
                careerStats: { titles: 0 },
              },
            }
          : null,
        seasonState
      ),
    [homeClub, userIsHome, hotseatActive, resolvedHomeCoachName, seasonState]
  );

  const awayManager = useMemo(
    () =>
      resolveClubManager(
        awayClub,
        (!userIsHome || hotseatActive) && resolvedAwayCoachName
          ? {
              currentClubId: awayClub.id,
              coach: {
                name: resolvedAwayCoachName,
                nationality: 'Brasil',
                reputationScore: 70,
                careerStats: { titles: 0 },
              },
            }
          : null,
        seasonState
      ),
    [awayClub, userIsHome, hotseatActive, resolvedAwayCoachName, seasonState]
  );

  // Pre-simulate all simultaneous AI-only unplayed matches on the exact same date once on modal mount
  // Never auto-simulate matches involving other human coaches so they can play them in turn!
  const simultaneousMatches = useMemo(() => {
    const protectedHumanClubs = new Set(
      humanClubIds && humanClubIds.length > 0 ? humanClubIds : [userClubId]
    );
    const sameDatePending = seasonState.fixtures.filter(
      (f) =>
        !f.played &&
        f.date === fixture.date &&
        f.id !== fixture.id &&
        !protectedHumanClubs.has(f.homeClubId) &&
        !protectedHumanClubs.has(f.awayClubId)
    );
    if (sameDatePending.length === 0) return [] as MatchFixture[];

    const playersByClub = new Map<string, Player[]>();
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p.clubId) continue;
      let arr = playersByClub.get(p.clubId);
      if (!arr) {
        arr = [];
        playersByClub.set(p.clubId, arr);
      }
      arr.push(p);
    }

    return sameDatePending.map((fx) =>
      simulateMatchInstant(
        fx,
        clubs,
        players,
        undefined,
        undefined,
        clubsMap,
        playersByClub
      )
    );
  }, [fixture.id]);

  const homeStartersList = useMemo(
    () =>
      homeLiveTactics.starters
        .map((s) => ({ slot: s, player: playerMap.get(s.playerId) }))
        .filter((x): x is { slot: typeof homeLiveTactics.starters[number]; player: Player } => Boolean(x.player)),
    [homeLiveTactics.starters, playerMap]
  );

  const awayStartersList = useMemo(
    () =>
      awayLiveTactics.starters
        .map((s) => ({ slot: s, player: playerMap.get(s.playerId) }))
        .filter((x): x is { slot: typeof awayLiveTactics.starters[number]; player: Player } => Boolean(x.player)),
    [awayLiveTactics.starters, playerMap]
  );

  const userStarters = controlledSide === 'home' ? homeStartersList : awayStartersList;

  const userBench = useMemo(
    () => liveTactics.benchIds.map((id) => playerMap.get(id)).filter((p): p is Player => Boolean(p)),
    [liveTactics.benchIds, playerMap]
  );

  const aiClub = userIsHome ? awayClub : homeClub;
  const userClubPlayers = useMemo(
    () => players.filter((p) => p.clubId === controlledClub.id),
    [players, controlledClub.id]
  );
  const aiClubPlayers = useMemo(
    () => players.filter((p) => p.clubId === controlledOpponent.id),
    [players, controlledOpponent.id]
  );
  const aiLineup = useMemo(() => {
    const oppRaw = players.filter((p) => p.clubId === aiClub.id);
    const sq = oppRaw
      .filter(
        (p) =>
          p.injuryDaysLeft <= 0 &&
          !isPlayerSuspendedForCompetition(p, fixture.competitionId) &&
          (p.fatigueRestMatches ?? 0) <= 0
      )
      .sort((a, b) => b.overall - a.overall);
    const fallbackSq =
      sq.length >= 11 ? sq : [...oppRaw].sort((a, b) => b.overall - a.overall);
    const gk = fallbackSq.find((p) => p.primaryPosition === 'GOL') || fallbackSq[0];
    const outfieldFirst = fallbackSq.filter((p) => p.id !== gk?.id && p.primaryPosition !== 'GOL');
    const extraGks = fallbackSq.filter((p) => p.id !== gk?.id && p.primaryPosition === 'GOL');
    const rest = [...outfieldFirst, ...extraGks].slice(0, 10);
    return gk ? [gk, ...rest] : rest;
  }, [players, aiClub.id, fixture.competitionId]);

  const activeAiLineup = aiLineupOverride || aiLineup;

  const aiTactics = useMemo<TacticsConfig>(() => {
    const coords: [number, number][] = [
      [50, 92],
      [16, 72],
      [38, 76],
      [62, 76],
      [84, 72],
      [26, 50],
      [50, 56],
      [74, 50],
      [20, 22],
      [50, 14],
      [80, 22],
    ];
    return {
      name: '4-3-3 IA',
      mentality: 'Equilibrado',
      playFocus: 'Misto',
      pressing: 'Média',
      marking: 'Zona',
      defensiveLine: 'Equilibrada',
      tempo: 'Controlado',
      captainId: activeAiLineup[2]?.id || activeAiLineup[0]?.id || null,
      freeKickTakerId: activeAiLineup[9]?.id || activeAiLineup[7]?.id || null,
      penaltyTakerId: activeAiLineup[9]?.id || null,
      cornerTakerId: activeAiLineup[8]?.id || activeAiLineup[10]?.id || null,
      starters: activeAiLineup.slice(0, 11).map((p, idx) => ({
        playerId: p.id,
        x: coords[idx]?.[0] ?? 50,
        y: coords[idx]?.[1] ?? 50,
        assignedRole: idx === 0 ? 'GOL' : p.primaryPosition === 'GOL' ? 'MC' : p.primaryPosition,
      })),
      benchIds: [],
    };
  }, [activeAiLineup]);

  const homeLineup = useMemo(
    () => (hotseatActive || userIsHome ? homeStartersList.map((x) => x.player) : activeAiLineup),
    [hotseatActive, userIsHome, homeStartersList, activeAiLineup]
  );
  const awayLineup = useMemo(
    () => (hotseatActive || !userIsHome ? awayStartersList.map((x) => x.player) : activeAiLineup),
    [hotseatActive, userIsHome, awayStartersList, activeAiLineup]
  );

  const preMatchFinancials = useMemo(
    () =>
      computeMatchdayFinancials({
        fixture,
        homeClub,
        awayClub,
      }),
    [fixture, homeClub, awayClub]
  );
  const attendance = preMatchFinancials.attendance;

  const baseTelemetry = useMemo(
    () =>
      computeLiveMatchTelemetry({
        homeClub,
        awayClub,
        userClubId: controlledClub.id,
        minute,
        homeGoals,
        awayGoals,
        mentality,
        events,
      }),
    [homeClub, awayClub, controlledClub.id, minute, homeGoals, awayGoals, mentality, events]
  );

  const telemetry = useMemo(() => {
    if (matchViewMode !== '3d_playable') return baseTelemetry;
    const totalPoss = Math.max(1, stats3D.possHomeTicks + stats3D.possAwayTicks);
    const pHome = Math.max(22, Math.min(78, Math.round((stats3D.possHomeTicks / totalPoss) * 100)));
    const pAway = 100 - pHome;
    return {
      ...baseTelemetry,
      possessionHome: pHome,
      possessionAway: pAway,
      shotsHome: Math.max(stats3D.shotsHome, homeGoals),
      shotsAway: Math.max(stats3D.shotsAway, awayGoals),
      shotsOnTargetHome: Math.max(stats3D.shotsOnHome, homeGoals),
      shotsOffTargetHome: Math.max(0, stats3D.shotsHome - stats3D.shotsOnHome),
      shotsOnTargetAway: Math.max(stats3D.shotsOnAway, awayGoals),
      shotsOffTargetAway: Math.max(0, stats3D.shotsAway - stats3D.shotsOnAway),
      tacklesHome: stats3D.tacklesHome,
      tacklesAway: stats3D.tacklesAway,
      cornersHome: stats3D.cornersHome,
      cornersAway: stats3D.cornersAway,
    };
  }, [matchViewMode, baseTelemetry, stats3D, homeGoals, awayGoals]);

  const lastGoalSide = useMemo<'home' | 'away' | null>(
    () => events.find((e) => e.type === 'goal')?.teamSide ?? null,
    [events]
  );

  const openQuickSubModal = () => {
    if (finished || phase === 'PENALTIES') return;
    wasPausedBeforeQuickModalRef.current = speed === 'paused';
    setSpeed('paused');
    setSubOutId(null);
    setSelectedBenchId(null);
    setShowQuickSubModal(true);
  };

  const closeQuickSubModalAndResume = () => {
    setShowQuickSubModal(false);
    setSubOutId(null);
    setSelectedBenchId(null);
    if (
      !wasPausedBeforeQuickModalRef.current &&
      matchStarted &&
      !finished &&
      phase !== 'HT' &&
      phase !== 'ET_PRE' &&
      phase !== 'ET_HT' &&
      phase !== 'PENALTIES'
    ) {
      applySpeed(lastActiveSpeedRef.current);
    }
  };

  const handleGkRedCardCheck = (side: 'home' | 'away', expelledPlayer: Player) => {
    const isHumanSide = hotseatActive || (side === 'home' ? userIsHome : !userIsHome);
    if (!isHumanSide) {
      const currentAi = aiLineupOverride || aiLineup;
      const wasGk = currentAi[0]?.id === expelledPlayer.id || expelledPlayer.primaryPosition === 'GOL';
      if (!wasGk) return;
      const currentIds = new Set(currentAi.map((p) => p.id));
      const reserveGk =
        aiSubsDoneRef.current < maxSubs
          ? aiClubPlayers.find(
              (p) =>
                p.primaryPosition === 'GOL' &&
                !currentIds.has(p.id) &&
                !aiSubbedIdsRef.current.has(p.id) &&
                !redIdsRef.current.has(p.id) &&
                p.injuryDaysLeft <= 0 &&
                !isPlayerSuspendedForCompetition(p, fixture.competitionId)
            )
          : undefined;
      const activeOutfield = currentAi.filter(
        (p) => p.id !== expelledPlayer.id && !redIdsRef.current.has(p.id)
      );
      if (reserveGk && activeOutfield.length > 0) {
        const sacrificed = activeOutfield[activeOutfield.length - 1];
        aiSubsDoneRef.current += 1;
        aiSubbedIdsRef.current.add(reserveGk.id);
        aiSubbedIdsRef.current.add(sacrificed.id);
        const swapped = currentAi.map((p) =>
          p.id === sacrificed.id ? reserveGk : p
        );
        const nextOrder = [
          reserveGk,
          ...swapped.filter((p) => p.id !== reserveGk.id),
        ];
        setAiLineupOverride(nextOrder);
      } else if (activeOutfield.length > 0) {
        const improvised = activeOutfield[0];
        const nextOrder = [
          improvised,
          ...currentAi.filter((p) => p.id !== improvised.id),
        ];
        setAiLineupOverride(nextOrder);
      }
      return;
    }

    const sideTactics = side === 'home' ? homeLiveTactics : awayLiveTactics;
    const expelledSlot = sideTactics.starters.find((s) => s.playerId === expelledPlayer.id);
    const wasActiveGk =
      expelledSlot?.assignedRole === 'GOL' ||
      (expelledPlayer.primaryPosition === 'GOL' &&
        !sideTactics.starters.some(
          (s) => s.assignedRole === 'GOL' && s.playerId !== expelledPlayer.id && !redIdsRef.current.has(s.playerId)
        ));
    if (!wasActiveGk) return;

    const sideSubbedOutSet = new Set(side === 'home' ? homeSubbedOutIds : awaySubbedOutIds);
    const benchGks = sideTactics.benchIds
      .map((id) => playerMap.get(id))
      .filter(
        (p): p is Player =>
          Boolean(p) &&
          p!.primaryPosition === 'GOL' &&
          !sideSubbedOutSet.has(p!.id) &&
          !redIdsRef.current.has(p!.id) &&
          p!.injuryDaysLeft <= 0 &&
          !isPlayerSuspendedForCompetition(p!, fixture.competitionId)
      );
    const activeOutfieldIds = sideTactics.starters
      .filter((s) => s.playerId !== expelledPlayer.id && !redIdsRef.current.has(s.playerId))
      .map((s) => s.playerId);

    wasPausedBeforeQuickModalRef.current = speed === 'paused';
    setSpeed('paused');
    setShowQuickSubModal(false);
    setShowTacticsModal(false);
    if (hotseatActive) setActiveControlSide(side);
    setGkBenchPickId(benchGks[0]?.id || null);
    setGkOutfieldPickId(activeOutfieldIds[activeOutfieldIds.length - 1] || activeOutfieldIds[0] || null);
    setExpelledGkModal({
      side,
      club: side === 'home' ? homeClub : awayClub,
      expelledPlayer,
    });
  };

  const simulateMinuteEvents = (nextMin: number, addedMin = 0, allowInteractiveModal = true) => {
    const activeHomeBase =
      hotseatActive || userIsHome
        ? getStrengthFromUserTactics({ ...homeLiveTactics, mentality: homeMentality }, players, homeMentality)
        : null;
    const activeAwayBase =
      hotseatActive || !userIsHome
        ? getStrengthFromUserTactics({ ...awayLiveTactics, mentality: awayMentality }, players, awayMentality)
        : null;

    const homePool = activeHomeBase ? activeHomeBase.lineup : activeAiLineup;
    const awayPool = activeAwayBase ? activeAwayBase.lineup : activeAiLineup;

    const activeHomeLineup = homePool.filter((p) => !redIdsRef.current.has(p.id));
    const activeAwayLineup = awayPool.filter((p) => !redIdsRef.current.has(p.id));
    const homeRedPenalty = Math.max(0, homePool.length - activeHomeLineup.length) * 4.5;
    const awayRedPenalty = Math.max(0, awayPool.length - activeAwayLineup.length) * 4.5;

    const aiAvgHome =
      activeHomeLineup.length > 0
        ? activeHomeLineup.reduce((s, p) => s + p.overall, 0) / activeHomeLineup.length
        : homeClub.reputation;
    const aiAvgAway =
      activeAwayLineup.length > 0
        ? activeAwayLineup.reduce((s, p) => s + p.overall, 0) / activeAwayLineup.length
        : awayClub.reputation;

    const homeOvr =
      (activeHomeBase
        ? activeHomeBase.att * 0.55 + activeHomeBase.mid * 0.45 - homeRedPenalty
        : aiAvgHome - homeRedPenalty) + 3;
    const awayOvr = activeAwayBase
      ? activeAwayBase.att * 0.55 + activeAwayBase.mid * 0.45 - awayRedPenalty
      : aiAvgAway - awayRedPenalty;
    const homeDef =
      (activeHomeBase
        ? activeHomeBase.def * 0.65 + activeHomeBase.gk * 0.35 - homeRedPenalty
        : aiAvgHome - homeRedPenalty) + 2;
    const awayDef = activeAwayBase
      ? activeAwayBase.def * 0.65 + activeAwayBase.gk * 0.35 - awayRedPenalty
      : aiAvgAway - awayRedPenalty;

    const pHomeGoal = Math.max(0.004, Math.min(0.036, 0.0135 + (homeOvr - awayDef) * 0.00075));
    const pAwayGoal = Math.max(0.004, Math.min(0.034, 0.0115 + (awayOvr - homeDef) * 0.00075));

    const newEvents: MatchEvent[] = [];
    let homeDelta = 0;
    let awayDelta = 0;

    const pickScorer = (list: Player[]) => {
      const safeList = list.length > 0 ? list : homePool.length > 0 ? homePool : awayPool;
      const weights = safeList.map((p) => {
        const fin = p.attributes?.technical?.finishing ?? p.overall;
        const finFactor = Math.max(0.55, 0.75 + (fin - 65) * 0.025);
        const basePos =
          p.primaryPosition === 'ATA'
            ? 45
            : p.primaryPosition === 'PD' || p.primaryPosition === 'PE'
              ? 28
              : p.primaryPosition === 'MEI'
                ? 22
                : p.primaryPosition === 'GOL'
                  ? 0.05
                  : 7;
        return basePos * finFactor;
      });
      const tot = weights.reduce((a, b) => a + b, 0) || 1;
      let r = Math.random() * tot;
      let chosen = safeList[0];
      for (let i = 0; i < safeList.length; i++) {
        r -= weights[i];
        if (r <= 0) {
          chosen = safeList[i];
          break;
        }
      }
      const pool = safeList.filter((p) => p.id !== chosen?.id && p.primaryPosition !== 'GOL');
      let assist: Player | undefined;
      if (pool.length > 0 && Math.random() < 0.74) {
        const assistWeights = pool.map((p) => {
          const playmake =
            ((p.attributes?.technical?.passing ?? p.overall) +
              (p.attributes?.technical?.crossing ?? p.overall) +
              (p.attributes?.mental?.vision ?? p.overall)) /
            3;
          const posMult =
            p.primaryPosition === 'MEI' || p.primaryPosition === 'PD' || p.primaryPosition === 'PE'
              ? 1.5
              : p.primaryPosition === 'MC' || p.primaryPosition === 'LD' || p.primaryPosition === 'LE'
                ? 1.25
                : 0.7;
          return Math.max(1, playmake - 40) * posMult;
        });
        const aTot = assistWeights.reduce((a, b) => a + b, 0) || 1;
        let ar = Math.random() * aTot;
        for (let i = 0; i < pool.length; i++) {
          ar -= assistWeights[i];
          if (ar <= 0) {
            assist = pool[i];
            break;
          }
        }
      }
      return { scorer: chosen, assist };
    };

    if (Math.random() < pHomeGoal) {
      const { scorer, assist } = pickScorer(activeHomeLineup);
      if (scorer) {
        homeDelta += 1;
        newEvents.push({
          minute: nextMin,
          addedMinute: addedMin > 0 ? addedMin : undefined,
          type: 'goal',
          teamSide: 'home',
          clubId: homeClub.id,
          playerName: scorer.name,
          assistName: assist?.name,
          description: `GOL do ${homeClub.shortName}! ${scorer.name}${assist ? ` (assist. ${assist.name})` : ''}`,
        });
      }
    }

    if (Math.random() < pAwayGoal) {
      const { scorer, assist } = pickScorer(activeAwayLineup);
      if (scorer) {
        awayDelta += 1;
        newEvents.push({
          minute: nextMin,
          addedMinute: addedMin > 0 ? addedMin : undefined,
          type: 'goal',
          teamSide: 'away',
          clubId: awayClub.id,
          playerName: scorer.name,
          assistName: assist?.name,
          description: `GOL do ${awayClub.shortName}! ${scorer.name}${assist ? ` (assist. ${assist.name})` : ''}`,
        });
      }
    }

    const strictMult = 0.72 + referee.strictness * 0.055;
    if (newEvents.length === 0 && Math.random() < 0.036 * strictMult) {
      const side = Math.random() < 0.5 ? 'home' : 'away';
      const list = side === 'home' ? activeHomeLineup : activeAwayLineup;
      const targetClub = side === 'home' ? homeClub : awayClub;
      const p = list.length > 0 ? list[Math.floor(Math.random() * list.length)] : undefined;
      if (p) {
        const foulRoll = Math.random();
        if (foulRoll < 0.05 * strictMult) {
          // Vermelho direto
          markSentOff(p.id);
          if (allowInteractiveModal) handleGkRedCardCheck(side, p);
          const susp = Math.random() < 0.2 ? 2 : Math.max(1, cardRule.directRedBanMatches || 1);
          newEvents.push({
            minute: nextMin,
            addedMinute: addedMin > 0 ? addedMin : undefined,
            type: 'red',
            suspensionMatches: susp,
            teamSide: side,
            clubId: targetClub.id,
            playerName: p.name,
            description: `Cartão vermelho direto! ${referee.name} expulsa ${p.name} (${targetClub.shortName}).`,
          });
        } else if (foulRoll < 0.58) {
          if (yellowIdsRef.current.has(p.id) && cardRule.twoYellowsIsRed) {
            markSentOff(p.id);
            if (allowInteractiveModal) handleGkRedCardCheck(side, p);
            newEvents.push({
              minute: nextMin,
              addedMinute: addedMin > 0 ? addedMin : undefined,
              type: 'red',
              isSecondYellow: true,
              suspensionMatches: 1,
              teamSide: side,
              clubId: targetClub.id,
              playerName: p.name,
              description: `Segundo amarelo! ${referee.name} expulsa ${p.name} (${targetClub.shortName}).`,
            });
          } else {
            yellowIdsRef.current.add(p.id);
            newEvents.push({
              minute: nextMin,
              addedMinute: addedMin > 0 ? addedMin : undefined,
              type: 'yellow',
              teamSide: side,
              clubId: targetClub.id,
              playerName: p.name,
              description: `Cartão amarelo para ${p.name} (${targetClub.shortName}) — ${referee.name}.`,
            });
          }
        } else if (foulRoll < 0.62 && Math.random() < 0.05) {
          newEvents.push({
            minute: nextMin,
            addedMinute: addedMin > 0 ? addedMin : undefined,
            type: 'injury',
            teamSide: side,
            clubId: targetClub.id,
            playerName: p.name,
            description: `Atendimento médico em campo para ${p.name} (${targetClub.shortName}) após choque forte.`,
          });
        } else {
          newEvents.push({
            minute: nextMin,
            addedMinute: addedMin > 0 ? addedMin : undefined,
            type: 'chance',
            teamSide: side,
            clubId: targetClub.id,
            playerName: p.name,
            description: `Grande defesa! ${p.name} finaliza com perigo para o ${targetClub.shortName}.`,
          });
        }
      }
    }

    // Record tactical ball heatmap & pass links during 2D / quick simulation
    const possSide: 'home' | 'away' = Math.random() < homeOvr / Math.max(1, homeOvr + awayOvr) ? 'home' : 'away';
    const heatX = Math.max(5, Math.min(95, Math.round((possSide === 'home' ? 56 : 44) + (Math.random() - 0.5) * 48)));
    const heatY = Math.max(8, Math.min(92, Math.round(50 + (Math.random() - 0.5) * 66)));
    setHeatmapPoints((prev) => [...prev.slice(-239), { x: heatX, y: heatY, side: possSide }]);
    const sidePool = (possSide === 'home' ? activeHomeLineup : activeAwayLineup).filter((pl) => pl.primaryPosition !== 'GOL');
    if (sidePool.length >= 2) {
      const aIdx = Math.floor(Math.random() * sidePool.length);
      let bIdx = Math.floor(Math.random() * sidePool.length);
      if (bIdx === aIdx) bIdx = (aIdx + 1) % sidePool.length;
      const fromName = sidePool[aIdx].name;
      const toName = sidePool[bIdx].name;
      setPassLinks((prev) => {
        const idx = prev.findIndex((l) => l.side === possSide && l.fromName === fromName && l.toName === toName);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], count: next[idx].count + 1 };
          return next;
        }
        return [...prev.slice(-49), { fromName, toName, side: possSide, count: 1 }];
      });
    }

    return { homeDelta, awayDelta, newEvents };
  };

  const applySpeed = (nextSpeed: SimSpeed) => {
    if (nextSpeed !== 'paused') {
      lastActiveSpeedRef.current = nextSpeed;
    }
    setSpeed(nextSpeed);
  };

  const maybePerformAiSubstitution = (nextMin: number, addedMin = 0): MatchEvent | null => {
    if (
      hotseatActive ||
      (nextMin !== 60 && nextMin !== 71 && nextMin !== 81) ||
      aiSubsDoneRef.current >= 3
    ) {
      return null;
    }
    const currentAi = aiLineupOverride || aiLineup;
    const aiLineupIds = new Set(currentAi.map((p) => p.id));
    const benchCandidates = aiClubPlayers.filter(
      (p) =>
        !aiLineupIds.has(p.id) &&
        !aiSubbedIdsRef.current.has(p.id) &&
        p.primaryPosition !== 'GOL' &&
        p.injuryDaysLeft <= 0 &&
        !isPlayerSuspendedForCompetition(p, fixture.competitionId)
    );
    const outCandidates = currentAi.filter(
      (p) => p.primaryPosition !== 'GOL' && !aiSubbedIdsRef.current.has(p.id) && !redIdsRef.current.has(p.id)
    );
    const subIn = benchCandidates.sort((a, b) => b.overall - a.overall)[0];
    const getStam = (p: Player) => liveStaminaById[p.id] ?? p.fitness;
    const subOut = outCandidates.sort((a, b) => getStam(a) - getStam(b) || a.overall - b.overall)[0];
    if (!subIn || !subOut) return null;

    aiSubsDoneRef.current += 1;
    aiSubbedIdsRef.current.add(subIn.id);
    aiSubbedIdsRef.current.add(subOut.id);
    setAiLineupOverride(currentAi.map((p) => (p.id === subOut.id ? subIn : p)));
    return {
      minute: nextMin,
      addedMinute: addedMin > 0 ? addedMin : undefined,
      type: 'sub',
      teamSide: userIsHome ? 'away' : 'home',
      clubId: aiClub.id,
      playerName: subIn.name,
      description: `Substituição no ${aiClub.shortName}: entra ${subIn.name} no lugar de ${subOut.name}.`,
    };
  };

  const playLive2DAudioForTick = (newEvents: MatchEvent[]) => {
    if (matchViewMode !== '2d_tactical') return;
    if (newEvents.length > 0) {
      const primary = newEvents[0];
      const evClub = primary.teamSide === 'home' ? homeClub : awayClub;
      if (primary.type === 'goal') {
        soundEngine.playNetImpact(0.96);
        soundEngine.playGoalNarration(primary.playerName, evClub.shortName);
      } else if (primary.type === 'injury') {
        soundEngine.playInjuryAlert();
        soundEngine.playCrowdReaction('foul');
      } else if (primary.type === 'red' || primary.type === 'yellow') {
        soundEngine.playFoulImpact(primary.type === 'red');
        soundEngine.playWhistle('foul');
        soundEngine.playCrowdReaction('foul');
      } else if (primary.type === 'chance') {
        soundEngine.playKick(0.84);
        soundEngine.playCrowdReaction(
          primary.description.toLowerCase().includes('defesa') ? 'save' : 'chance'
        );
      }
      return;
    }

    // Subtle real-time 2D field rhythm at 1x/2x speeds without crowding 4x fast-forward
    if (speed === '4x') return;
    const roll = Math.random();
    if (roll < 0.24) {
      soundEngine.playKick(0.34);
    } else if (roll < 0.34) {
      soundEngine.playDuelImpact(0.45);
    } else if (roll < 0.40) {
      soundEngine.playWhistle(Math.random() < 0.3 ? 'offside' : 'out');
    }
  };

  const tickMatchRef = useRef<() => void>(() => {});
  tickMatchRef.current = () => {
    if (phase === 'H1') {
      const nextMin = minute + 1;
      const { homeDelta, awayDelta, newEvents } = simulateMinuteEvents(nextMin, 0);
      if (homeDelta > 0) setHomeGoals((g) => g + homeDelta);
      if (awayDelta > 0) setAwayGoals((g) => g + awayDelta);
      if (newEvents.length > 0) setEvents((prev) => [...newEvents, ...prev]);
      playLive2DAudioForTick(newEvents);
      setMinute(nextMin);
      if (nextMin >= 45) {
        const rolled = Math.max(
          1,
          Math.min(4, 1 + Math.floor(events.length / 4) + Math.floor(Math.random() * 3))
        );
        setFirstHalfAdded(rolled);
        setAddedMinute(0);
        setPhase('H1_ADDED');
      }
      return;
    }

    if (phase === 'H1_ADDED') {
      const nextAdd = addedMinute + 1;
      if (nextAdd <= firstHalfAdded) {
        const { homeDelta, awayDelta, newEvents } = simulateMinuteEvents(45, nextAdd);
        if (homeDelta > 0) setHomeGoals((g) => g + homeDelta);
        if (awayDelta > 0) setAwayGoals((g) => g + awayDelta);
        if (newEvents.length > 0) setEvents((prev) => [...newEvents, ...prev]);
        playLive2DAudioForTick(newEvents);
        setAddedMinute(nextAdd);
      } else {
        soundEngine.playWhistle('halftime');
        setAddedMinute(0);
        setSpeed('paused');
        setPhase('HT');
        setIsFullscreenPitch(false);
        setShowTacticsModal(true);
      }
      return;
    }

    if (phase === 'H2') {
      const nextMin = minute + 1;
      const { homeDelta, awayDelta, newEvents } = simulateMinuteEvents(nextMin, 0);

      // Realistic AI Opponent Substitution at 60', 71', 81' during Simulation
      const aiSubEv = maybePerformAiSubstitution(nextMin, 0);
      if (aiSubEv) newEvents.push(aiSubEv);

      if (homeDelta > 0) setHomeGoals((g) => g + homeDelta);
      if (awayDelta > 0) setAwayGoals((g) => g + awayDelta);
      if (newEvents.length > 0) setEvents((prev) => [...newEvents, ...prev]);
      playLive2DAudioForTick(newEvents);
      setMinute(nextMin);
      if (nextMin >= 90) {
        const rolled = Math.max(
          2,
          Math.min(6, 2 + Math.floor(events.length / 4) + Math.floor(Math.random() * 3))
        );
        setSecondHalfAdded(rolled);
        setAddedMinute(0);
        setPhase('H2_ADDED');
      }
      return;
    }

    if (phase === 'H2_ADDED') {
      const nextAdd = addedMinute + 1;
      if (nextAdd <= secondHalfAdded) {
        const { homeDelta, awayDelta, newEvents } = simulateMinuteEvents(90, nextAdd);
        if (homeDelta > 0) setHomeGoals((g) => g + homeDelta);
        if (awayDelta > 0) setAwayGoals((g) => g + awayDelta);
        if (newEvents.length > 0) setEvents((prev) => [...newEvents, ...prev]);
        playLive2DAudioForTick(newEvents);
        setAddedMinute(nextAdd);
      } else {
        setAddedMinute(0);
        setSpeed('paused');
        if (isAggregateTied(homeGoals, awayGoals)) {
          soundEngine.playWhistle('halftime');
          if (shouldPlayExtraTime) {
            setExtraTimePlayed(true);
            setPhase('ET_PRE');
            setEvents((prev) => [
              {
                minute: 90,
                type: 'chance',
                teamSide: 'home',
                clubId: homeClub.id,
                playerName: 'Arbitragem',
                description: `Fim do tempo normal (${homeGoals}x${awayGoals}). Final segue para a Prorrogação (2x 15 min) com +1 substituição liberada!`,
              },
              ...prev,
            ]);
          } else {
            setIsFullscreenPitch(false);
            setPhase('PENALTIES');
          }
        } else {
          soundEngine.playWhistle('fulltime');
          setPhase('FINISHED');
        }
      }
      return;
    }

    if (phase === 'ET1') {
      const nextMin = minute + 1;
      const { homeDelta, awayDelta, newEvents } = simulateMinuteEvents(nextMin, 0);
      if (homeDelta > 0) setHomeGoals((g) => g + homeDelta);
      if (awayDelta > 0) setAwayGoals((g) => g + awayDelta);
      if (newEvents.length > 0) setEvents((prev) => [...newEvents, ...prev]);
      playLive2DAudioForTick(newEvents);
      setMinute(nextMin);
      if (nextMin >= 105) {
        soundEngine.playWhistle('halftime');
        setSpeed('paused');
        setPhase('ET_HT');
      }
      return;
    }

    if (phase === 'ET2') {
      const nextMin = minute + 1;
      const { homeDelta, awayDelta, newEvents } = simulateMinuteEvents(nextMin, 0);
      if (homeDelta > 0) setHomeGoals((g) => g + homeDelta);
      if (awayDelta > 0) setAwayGoals((g) => g + awayDelta);
      if (newEvents.length > 0) setEvents((prev) => [...newEvents, ...prev]);
      playLive2DAudioForTick(newEvents);
      setMinute(nextMin);
      if (nextMin >= 120) {
        soundEngine.playWhistle('fulltime');
        setSpeed('paused');
        if (isAggregateTied(homeGoals, awayGoals)) {
          setIsFullscreenPitch(false);
          setPhase('PENALTIES');
        } else {
          setPhase('FINISHED');
        }
      }
    }
  };

  useEffect(() => {
    if (matchViewMode === '3d_playable') return;
    const isRunningPhase =
      phase === 'H1' ||
      phase === 'H1_ADDED' ||
      phase === 'H2' ||
      phase === 'H2_ADDED' ||
      phase === 'ET1' ||
      phase === 'ET2';
    if (!isRunningPhase || speed === 'paused') return;
    // Calmer 1x normal speed (550ms/min), smooth 2x (210ms/min), brisk 4x (75ms/min)
    const ms = speed === '4x' ? 75 : speed === '2x' ? 210 : 550;
    const timer = window.setInterval(() => {
      tickMatchRef.current();
    }, ms);
    return () => window.clearInterval(timer);
  }, [phase, speed, matchViewMode]);

  const handle3DMinuteAdvance = (nextMin: number, endOfPeriod?: 'H1' | 'H2' | 'ET1' | 'ET2') => {
    setMinute(nextMin);
    if (!endOfPeriod) {
      const aiSubEv = maybePerformAiSubstitution(nextMin, 0);
      if (aiSubEv) {
        setEvents((prev) => [aiSubEv, ...prev]);
      }
      return;
    }
    setAddedMinute(0);
    setSpeed('paused');
    if (endOfPeriod === 'H1') {
      setPhase('HT');
      setIsFullscreenPitch(false);
      setShowTacticsModal(true);
    } else if (endOfPeriod === 'H2') {
      if (isAggregateTied(homeGoals, awayGoals)) {
        if (shouldPlayExtraTime) {
          setExtraTimePlayed(true);
          setPhase('ET_PRE');
        } else {
          setIsFullscreenPitch(false);
          setPhase('PENALTIES');
        }
      } else {
        setPhase('FINISHED');
      }
    } else if (endOfPeriod === 'ET1') {
      setPhase('ET_HT');
    } else if (endOfPeriod === 'ET2') {
      if (isAggregateTied(homeGoals, awayGoals)) {
        setIsFullscreenPitch(false);
        setPhase('PENALTIES');
      } else {
        setPhase('FINISHED');
      }
    }
  };

  const handle3DEnterAddedTime = (half: 'H1' | 'H2', totalAddedMinutes: number) => {
    setAddedMinute(0);
    if (half === 'H1') {
      setFirstHalfAdded(totalAddedMinutes);
      setPhase('H1_ADDED');
    } else {
      setSecondHalfAdded(totalAddedMinutes);
      setPhase('H2_ADDED');
    }
  };

  const handle3DAddedMinuteTick = (addedMin: number, finishedAdded: boolean) => {
    setAddedMinute(addedMin);
    if (finishedAdded) {
      const isH1 = phase === 'H1_ADDED';
      handle3DMinuteAdvance(isH1 ? 45 : 90, isH1 ? 'H1' : 'H2');
    }
  };

  const handle3DEventTrigger = (ev: Live3DEventPayload) => {
    const clubId = ev.teamSide === 'home' ? homeClub.id : awayClub.id;
    if (ev.type === 'goal') {
      if (ev.teamSide === 'home') setHomeGoals((g) => g + 1);
      else setAwayGoals((g) => g + 1);
    } else if (ev.type === 'yellow' || ev.type === 'red') {
      const matched = players.find((p) => p.clubId === clubId && p.name === ev.playerName);
      if (matched) {
        if (ev.type === 'yellow') yellowIdsRef.current.add(matched.id);
        if (ev.type === 'red') {
          markSentOff(matched.id);
          handleGkRedCardCheck(ev.teamSide, matched);
        }
      }
    }
    setEvents((prev) => [
      {
        minute: ev.minute,
        addedMinute: ev.addedMinute,
        type: ev.type,
        teamSide: ev.teamSide,
        clubId,
        playerName: ev.playerName,
        assistName: ev.assistName,
        isSecondYellow: ev.isSecondYellow,
        suspensionMatches: ev.suspensionMatches,
        description: ev.description,
      },
      ...prev,
    ]);
  };

  const handle3DTelemetryDelta = (delta: Live3DTelemetryDelta) => {
    setStats3D((prev) => ({
      possHomeTicks: prev.possHomeTicks + (delta.possessionSide === 'home' ? 1 : 0),
      possAwayTicks: prev.possAwayTicks + (delta.possessionSide === 'away' ? 1 : 0),
      shotsHome: prev.shotsHome + (delta.shotSide === 'home' ? 1 : 0),
      shotsOnHome: prev.shotsOnHome + (delta.shotSide === 'home' && delta.onTarget ? 1 : 0),
      shotsAway: prev.shotsAway + (delta.shotSide === 'away' ? 1 : 0),
      shotsOnAway: prev.shotsOnAway + (delta.shotSide === 'away' && delta.onTarget ? 1 : 0),
      tacklesHome: prev.tacklesHome + (delta.tackleSide === 'home' ? 1 : 0),
      tacklesAway: prev.tacklesAway + (delta.tackleSide === 'away' ? 1 : 0),
      cornersHome: prev.cornersHome + (delta.cornerSide === 'home' ? 1 : 0),
      cornersAway: prev.cornersAway + (delta.cornerSide === 'away' ? 1 : 0),
    }));
    if (delta.ballHeat) {
      const nx = Math.max(0, Math.min(100, Math.round(((delta.ballHeat.x + 52.5) / 105) * 100)));
      const ny = Math.max(0, Math.min(100, Math.round(((delta.ballHeat.z + 34) / 68) * 100)));
      const side = delta.ballHeat.side;
      setHeatmapPoints((prev) => [...prev.slice(-239), { x: nx, y: ny, side }]);
    }
    if (delta.passEvent && delta.passEvent.toName) {
      const { side, fromName, toName } = delta.passEvent;
      setPassLinks((prev) => {
        const idx = prev.findIndex((l) => l.side === side && l.fromName === fromName && l.toName === toName);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], count: next[idx].count + 1 };
          return next;
        }
        return [...prev.slice(-49), { fromName, toName, side, count: 1 }];
      });
    }
  };

  const handleStartMatch = () => {
    if (finished) return;
    soundEngine.playWhistle('start');
    setPhase('H1');
    applySpeed('1x');
  };

  const handleChoosePlayMatch = () => {
    if (finished) return;
    soundEngine.playMenuConfirm();
    setMatchViewMode('3d_playable');
    setActiveDrawerTab(null);
    setSpeed('paused');
    setPhase('PRE_PRESENTATION');
  };

  const handleEnterFieldWait = () => {
    if (finished) return;
    soundEngine.playMenuConfirm();
    setMatchViewMode('3d_playable');
    setSpeed('paused');
    setPhase('WAIT_START');
  };

  const handleStartCoinToss = () => {
    if (finished) return;
    soundEngine.playMenuConfirm();
    setCoinTossState({
      stage: 'pick_face',
      pickedFace: 'CARA',
      coinFace: 'CARA',
      tossStartedAt: 0,
      landed: false,
      winnerSide: 'home',
      choiceIdx: 0,
      aiSummary: '',
    });
    setPhase('COIN_TOSS');
  };

  const launchCoinToss = (faceOverride?: 'CARA' | 'COROA') => {
    if (finished || phase !== 'COIN_TOSS') return;
    const chosenFace = faceOverride ?? coinTossState.pickedFace;
    soundEngine.playMenuConfirm();
    soundEngine.playCoinToss();
    const coinFace: 'CARA' | 'COROA' = Math.random() < 0.5 ? 'CARA' : 'COROA';
    const userSide: 'home' | 'away' = hotseatActive ? 'home' : controlledSide;
    const oppSide: 'home' | 'away' = userSide === 'home' ? 'away' : 'home';
    const userWon = chosenFace === coinFace;
    const winnerSide: 'home' | 'away' = userWon ? userSide : oppSide;
    setCoinTossState({
      stage: 'spinning',
      pickedFace: chosenFace,
      coinFace,
      tossStartedAt: performance.now(),
      landed: false,
      winnerSide,
      choiceIdx: 0,
      aiSummary: '',
    });
  };

  const finalizeCoinTossAndKickoff = (
    chosenHomeDir: 1 | -1,
    chosenKickoff: 'home' | 'away',
    winnerSide: 'home' | 'away',
    coinFace: 'CARA' | 'COROA',
    summaryText: string
  ) => {
    setHomeInitialDir(chosenHomeDir);
    setInitialKickoffTeam(chosenKickoff);
    const winnerClub = winnerSide === 'home' ? homeClub : awayClub;
    setEvents((prev) => [
      {
        minute: 0,
        type: 'chance',
        teamSide: chosenKickoff,
        clubId: winnerClub.id,
        playerName: referee.name,
        description: `Cara ou Coroa (${coinFace}): ${winnerClub.shortName} venceu o sorteio — ${summaryText}`,
      },
      ...prev,
    ]);
    soundEngine.playWhistle('start');
    setPhase('H1');
    applySpeed('1x');
  };

  const applyUserCoinTossChoice = (idx: number) => {
    const winnerSide = coinTossState.winnerSide;
    const humanSide: 'home' | 'away' = hotseatActive ? 'home' : controlledSide;
    const winnerClub = winnerSide === 'home' ? homeClub : awayClub;
    const humanClub = humanSide === 'home' ? homeClub : awayClub;

    if (idx === 0) {
      finalizeCoinTossAndKickoff(
        1,
        humanSide,
        winnerSide,
        coinTossState.coinFace,
        `${humanClub.shortName} começa com a saída de bola no círculo central.`
      );
    } else if (idx === 1) {
      const hDir: 1 | -1 = winnerSide === 'home' ? -1 : 1;
      finalizeCoinTossAndKickoff(
        hDir,
        humanSide,
        winnerSide,
        coinTossState.coinFace,
        `${winnerClub.shortName} escolheu o lado esquerdo; ${humanClub.shortName} dá o primeiro toque.`
      );
    } else {
      const hDir: 1 | -1 = winnerSide === 'home' ? 1 : -1;
      finalizeCoinTossAndKickoff(
        hDir,
        humanSide,
        winnerSide,
        coinTossState.coinFace,
        `${winnerClub.shortName} escolheu o lado direito; ${humanClub.shortName} dá o primeiro toque.`
      );
    }
  };

  // Detect connected PS4/USB controller via native browser events
  useEffect(() => {
    const syncPad = () => {
      const pads = getConnectedGamepads();
      if (pads.length === 0) {
        setConnectedPadLabel('');
        return;
      }
      const brand = detectGamepadBrand(pads[0].id);
      setConnectedPadLabel(
        brand === 'playstation'
          ? 'Controle PS4 Conectado'
          : brand === 'xbox'
            ? 'Controle Xbox Conectado'
            : 'Controle USB Conectado'
      );
    };
    syncPad();
    window.addEventListener('gamepadconnected', syncPad);
    window.addEventListener('gamepaddisconnected', syncPad);
    return () => {
      window.removeEventListener('gamepadconnected', syncPad);
      window.removeEventListener('gamepaddisconnected', syncPad);
    };
  }, []);

  // Pause menu soundtrack when match kicks off so whistles & stadium atmosphere shine; resume on career return
  useEffect(() => {
    if (matchStarted && !finished) {
      soundEngine.stopMenuMusic();
    }
  }, [matchStarted, finished]);

  useEffect(() => {
    return () => {
      soundEngine.unlockAndStartMusicIfEnabled();
    };
  }, []);

  // Coin toss spinner -> landed reveal -> winner choice or AI auto decision
  useEffect(() => {
    if (phase !== 'COIN_TOSS') return;

    if (coinTossState.stage === 'spinning') {
      const landTimer = window.setTimeout(() => {
        soundEngine.playTabSwitch();
        setCoinTossState((prev) =>
          prev.stage === 'spinning' ? { ...prev, landed: true } : prev
        );
      }, 1660);

      const nextTimer = window.setTimeout(() => {
        const humanWon = coinTossState.winnerSide === controlledSide || hotseatActive;
        if (humanWon) {
          soundEngine.playMenuConfirm();
          setCoinTossState((prev) => ({ ...prev, stage: 'choose', choiceIdx: 0 }));
        } else {
          const aiWonClub = coinTossState.winnerSide === 'home' ? homeClub : awayClub;
          const humanSide: 'home' | 'away' = hotseatActive ? 'home' : controlledSide;
          const humanClub = humanSide === 'home' ? homeClub : awayClub;
          const roll = Math.random();
          const chosenDir: 1 | -1 = roll >= 0.5 ? 1 : -1;
          const chosenKick: 'home' | 'away' = humanSide;
          const aiSideDir = coinTossState.winnerSide === 'home' ? chosenDir : -chosenDir;
          const summary = `${aiWonClub.shortName} escolheu atacar para a ${
            aiSideDir > 0 ? 'direita (➡)' : 'esquerda (⬅)'
          }; ${humanClub.shortName} dá o primeiro toque.`;
          setHomeInitialDir(chosenDir);
          setInitialKickoffTeam(chosenKick);
          soundEngine.playTabSwitch();
          setCoinTossState((prev) => ({
            ...prev,
            stage: 'ai_decided',
            aiSummary: summary,
            chosenHomeDir: chosenDir,
            chosenKickoff: chosenKick,
          }));
        }
      }, 2480);
      return () => {
        window.clearTimeout(landTimer);
        window.clearTimeout(nextTimer);
      };
    }

    if (coinTossState.stage === 'ai_decided') {
      const timer = window.setTimeout(() => {
        finalizeCoinTossAndKickoff(
          coinTossState.chosenHomeDir ?? homeInitialDir,
          coinTossState.chosenKickoff ?? initialKickoffTeam,
          coinTossState.winnerSide,
          coinTossState.coinFace,
          coinTossState.aiSummary
        );
      }, 1800);
      return () => window.clearTimeout(timer);
    }
  }, [phase, coinTossState.stage, coinTossState.winnerSide]);

  // Keyboard & Gamepad navigation for PRE_PRESENTATION and COIN_TOSS (pick_face + choose)
  useEffect(() => {
    const canNavCoin =
      phase === 'COIN_TOSS' &&
      (coinTossState.stage === 'pick_face' || coinTossState.stage === 'choose');
    if (phase !== 'PRE_PRESENTATION' && !canNavCoin) {
      return;
    }
    const mountedAt = performance.now();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        return;
      }
      if (performance.now() - mountedAt < 260) return;

      const lower = e.key.toLowerCase();

      if (phase === 'PRE_PRESENTATION') {
        if (e.key === ' ' || e.key === 'Enter' || lower === 'x') {
          e.preventDefault();
          handleEnterFieldWait();
        }
        return;
      }

      if (phase === 'COIN_TOSS' && coinTossState.stage === 'pick_face') {
        if (
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight' ||
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          lower === 'a' ||
          lower === 'd'
        ) {
          e.preventDefault();
          soundEngine.playMenuHover();
          setCoinTossState((prev) => ({
            ...prev,
            pickedFace:
              e.key === 'ArrowLeft' || lower === 'a'
                ? 'CARA'
                : e.key === 'ArrowRight' || lower === 'd'
                  ? 'COROA'
                  : prev.pickedFace === 'CARA'
                    ? 'COROA'
                    : 'CARA',
          }));
        } else if (lower === 'x' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          launchCoinToss();
        }
        return;
      }

      if (phase === 'COIN_TOSS' && coinTossState.stage === 'choose') {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || lower === 'a' || lower === 'w') {
          e.preventDefault();
          soundEngine.playMenuHover();
          setCoinTossState((prev) => ({ ...prev, choiceIdx: (prev.choiceIdx + 2) % 3 }));
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || lower === 'd' || lower === 's') {
          e.preventDefault();
          soundEngine.playMenuHover();
          setCoinTossState((prev) => ({ ...prev, choiceIdx: (prev.choiceIdx + 1) % 3 }));
        } else if (lower === 'x' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          soundEngine.playMenuConfirm();
          applyUserCoinTossChoice(coinTossState.choiceIdx);
        }
      }
    };

    let prevConfirm = true;
    let prevStart = true;
    let lastNav = 0;
    const padPoll = window.setInterval(() => {
      if (performance.now() - mountedAt < 300) return;
      const pads = getConnectedGamepads();
      const pad = pads[0];
      if (!pad) {
        prevConfirm = false;
        prevStart = false;
        return;
      }
      const confirmDown = isGamepadButtonPressed(pad, matchSettings.gamepadBindings.uiConfirm ?? 0);
      const startDown = isGamepadStartPressed(pad, matchSettings.gamepadBindings);
      const confirmEdge = (confirmDown && !prevConfirm) || (startDown && !prevStart);

      const { x, y } = readGamepadAxes(
        pad,
        matchSettings.gamepadBindings.deadzone,
        matchSettings.gamepadBindings.invertLeftY
      );
      const dpadLeft = isGamepadButtonPressed(pad, 14);
      const dpadRight = isGamepadButtonPressed(pad, 15);
      const dpadUp = isGamepadButtonPressed(pad, 12);
      const dpadDown = isGamepadButtonPressed(pad, 13);
      const navX = dpadRight ? 1 : dpadLeft ? -1 : x;
      const navY = dpadDown ? 1 : dpadUp ? -1 : y;
      const now = performance.now();

      if (phase === 'PRE_PRESENTATION') {
        if (confirmEdge) handleEnterFieldWait();
      } else if (phase === 'COIN_TOSS' && coinTossState.stage === 'pick_face') {
        if ((Math.abs(navX) > 0.55 || Math.abs(navY) > 0.55) && now - lastNav > 210) {
          lastNav = now;
          soundEngine.playMenuHover();
          setCoinTossState((prev) => ({
            ...prev,
            pickedFace:
              navX < -0.55 ? 'CARA' : navX > 0.55 ? 'COROA' : prev.pickedFace === 'CARA' ? 'COROA' : 'CARA',
          }));
        }
        if (confirmEdge) {
          launchCoinToss();
        }
      } else if (phase === 'COIN_TOSS' && coinTossState.stage === 'choose') {
        if ((Math.abs(navX) > 0.55 || Math.abs(navY) > 0.55) && now - lastNav > 210) {
          lastNav = now;
          const delta = navX > 0.55 || navY > 0.55 ? 1 : -1;
          soundEngine.playMenuHover();
          setCoinTossState((prev) => ({ ...prev, choiceIdx: (prev.choiceIdx + delta + 3) % 3 }));
        }
        if (confirmEdge) {
          soundEngine.playMenuConfirm();
          applyUserCoinTossChoice(coinTossState.choiceIdx);
        }
      }
      prevConfirm = confirmDown;
      prevStart = startDown;
    }, 50);

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearInterval(padPoll);
    };
  }, [
    phase,
    coinTossState.stage,
    coinTossState.pickedFace,
    coinTossState.choiceIdx,
    coinTossState.winnerSide,
    homeInitialDir,
  ]);

  const handleChooseSimulateMatch = () => {
    if (finished) return;
    soundEngine.playMenuConfirm();
    setMatchViewMode('2d_tactical');
    setActiveDrawerTab('events');
    soundEngine.playWhistle('start');
    setPhase('H1');
    applySpeed('1x');
  };

  const handleResumeFromPauseModal = () => {
    setShowTacticsModal(false);
    if (phase === 'HT') {
      soundEngine.playWhistle('start');
      setPhase('H2');
      applySpeed(lastActiveSpeedRef.current);
    } else if (phase === 'ET_PRE') {
      soundEngine.playWhistle('start');
      setPhase('ET1');
      applySpeed(lastActiveSpeedRef.current);
    } else if (phase === 'ET_HT') {
      soundEngine.playWhistle('start');
      setPhase('ET2');
      applySpeed(lastActiveSpeedRef.current);
    } else if (!finished && matchStarted && phase !== 'PENALTIES') {
      applySpeed(lastActiveSpeedRef.current);
    }
  };

  const handleSimulateRemaining = () => {
    if (finished || phase === 'PENALTIES') return;
    setShowTacticsModal(false);
    setSpeed('paused');

    let curHg = homeGoals;
    let curAg = awayGoals;
    const accEvents: MatchEvent[] = [];

    const runStep = (m: number, add = 0) => {
      const res = simulateMinuteEvents(m, add, false);
      curHg += res.homeDelta;
      curAg += res.awayDelta;
      if (res.newEvents.length > 0) accEvents.unshift(...res.newEvents);
    };

    if (
      phase === 'PRE' ||
      phase === 'PRE_PRESENTATION' ||
      phase === 'WAIT_START' ||
      phase === 'COIN_TOSS' ||
      phase === 'H1' ||
      phase === 'H1_ADDED' ||
      phase === 'HT' ||
      phase === 'H2' ||
      phase === 'H2_ADDED'
    ) {
      if (
        phase === 'PRE' ||
        phase === 'PRE_PRESENTATION' ||
        phase === 'WAIT_START' ||
        phase === 'COIN_TOSS' ||
        phase === 'H1'
      ) {
        for (let m = minute + 1; m <= 45; m++) runStep(m, 0);
        const h1Add = Math.max(2, firstHalfAdded || 2);
        for (let a = 1; a <= h1Add; a++) runStep(45, a);
        for (let m = 46; m <= 90; m++) runStep(m, 0);
        const h2Add = Math.max(3, secondHalfAdded || 4);
        for (let a = 1; a <= h2Add; a++) runStep(90, a);
      } else if (phase === 'H1_ADDED') {
        const h1Add = Math.max(2, firstHalfAdded || 2);
        for (let a = addedMinute + 1; a <= h1Add; a++) runStep(45, a);
        for (let m = 46; m <= 90; m++) runStep(m, 0);
        const h2Add = Math.max(3, secondHalfAdded || 4);
        for (let a = 1; a <= h2Add; a++) runStep(90, a);
      } else if (phase === 'HT' || phase === 'H2') {
        const startM = phase === 'HT' ? 46 : minute + 1;
        for (let m = startM; m <= 90; m++) runStep(m, 0);
        const h2Add = Math.max(3, secondHalfAdded || 4);
        for (let a = 1; a <= h2Add; a++) runStep(90, a);
      } else if (phase === 'H2_ADDED') {
        const h2Add = Math.max(3, secondHalfAdded || 4);
        for (let a = addedMinute + 1; a <= h2Add; a++) runStep(90, a);
      }

      setAddedMinute(0);
      setHomeGoals(curHg);
      setAwayGoals(curAg);

      if (isAggregateTied(curHg, curAg)) {
        if (shouldPlayExtraTime) {
          setExtraTimePlayed(true);
          for (let m = 91; m <= 120; m++) runStep(m, 0);
          setHomeGoals(curHg);
          setAwayGoals(curAg);
          setMinute(120);
          if (accEvents.length > 0) setEvents((prev) => [...accEvents, ...prev]);
          soundEngine.playWhistle('fulltime');
          if (isAggregateTied(curHg, curAg)) {
            setIsFullscreenPitch(false);
            setPhase('PENALTIES');
          } else {
            setPhase('FINISHED');
          }
        } else {
          setMinute(90);
          if (accEvents.length > 0) setEvents((prev) => [...accEvents, ...prev]);
          soundEngine.playWhistle('fulltime');
          setIsFullscreenPitch(false);
          setPhase('PENALTIES');
        }
      } else {
        setMinute(90);
        if (accEvents.length > 0) setEvents((prev) => [...accEvents, ...prev]);
        soundEngine.playWhistle('fulltime');
        setPhase('FINISHED');
      }
      return;
    }

    // Simulating remaining from Extra Time
    const startEt = phase === 'ET_PRE' ? 91 : phase === 'ET_HT' ? 106 : minute + 1;
    for (let m = startEt; m <= 120; m++) runStep(m, 0);
    setAddedMinute(0);
    setHomeGoals(curHg);
    setAwayGoals(curAg);
    setMinute(120);
    if (accEvents.length > 0) setEvents((prev) => [...accEvents, ...prev]);
    soundEngine.playWhistle('fulltime');
    if (isAggregateTied(curHg, curAg)) {
      setIsFullscreenPitch(false);
      setPhase('PENALTIES');
    } else {
      setPhase('FINISHED');
    }
  };

  const handleSubIn = (benchPlayer: Player, explicitOutId?: string) => {
    const targetOutId = explicitOutId || subOutId;
    if (
      !targetOutId ||
      subsUsed >= maxSubs ||
      finished ||
      phase === 'PENALTIES' ||
      subbedOutIds.includes(benchPlayer.id) ||
      redIdsRef.current.has(targetOutId)
    ) {
      return;
    }
    const outPlayer = playerMap.get(targetOutId);
    const nextStarters = liveTactics.starters.map((s) =>
      s.playerId === targetOutId ? { ...s, playerId: benchPlayer.id } : s
    );
    const nextBench = liveTactics.benchIds.map((id) =>
      id === benchPlayer.id ? targetOutId : id
    );
    setLiveTactics({
      ...liveTactics,
      starters: nextStarters,
      benchIds: nextBench,
    });
    if (controlledSide === 'home') {
      setHomeSubbedOutIds((prev) => (prev.includes(targetOutId) ? prev : [...prev, targetOutId]));
      setHomeSubsUsed((c) => c + 1);
    } else {
      setAwaySubbedOutIds((prev) => (prev.includes(targetOutId) ? prev : [...prev, targetOutId]));
      setAwaySubsUsed((c) => c + 1);
    }
    setSubOutId(null);
    setSelectedBenchId(null);
    setDragBenchId(null);
    setDragStarterId(null);
    setDragHoverStarterId(null);
    setDragHoverBenchId(null);
    setEvents((prev) => [
      {
        minute,
        addedMinute: addedMinute > 0 ? addedMinute : undefined,
        type: 'sub',
        teamSide: controlledSide,
        clubId: controlledClub.id,
        playerName: benchPlayer.name,
        description: `Substituição no ${controlledClub.shortName}: entra ${benchPlayer.name} no lugar de ${outPlayer?.name || 'atleta'}.`,
      },
      ...prev,
    ]);
  };

  const handleConfirmFinish = (openInterview = false) => {
    const homeSavedTactics: TacticsConfig = { ...homeLiveTactics, mentality: homeMentality };
    const awaySavedTactics: TacticsConfig = { ...awayLiveTactics, mentality: awayMentality };
    const extraTacticsByClubId: Record<string, TacticsConfig> = hotseatActive
      ? {
          [homeClub.id]: homeSavedTactics,
          [awayClub.id]: awaySavedTactics,
        }
      : {
          [userClubId]: userIsHome ? homeSavedTactics : awaySavedTactics,
        };

    const finalFinancials = computeMatchdayFinancials({
      fixture,
      homeClub,
      awayClub,
      homeGoals,
      awayGoals,
      penaltyWinnerClubId: penaltyResult?.penaltyWinnerClubId,
      fixedAttendance: attendance,
    });

    onFinishMatch(
      {
        ...fixture,
        played: true,
        homeGoals,
        awayGoals,
        homePenalties: penaltyResult?.homePenalties,
        awayPenalties: penaltyResult?.awayPenalties,
        penaltyWinnerClubId: penaltyResult?.penaltyWinnerClubId,
        wentToExtraTime: extraTimePlayed || undefined,
        attendance: finalFinancials.attendance,
        ticketRevenue: finalFinancials.ticketRevenue,
        homeMatchBonus: finalFinancials.homeMatchBonus,
        awayMatchBonus: finalFinancials.awayMatchBonus,
        refereeId: referee.id,
        refereeName: referee.name,
        refereeCountry: referee.nationality,
        refereeStrictness: referee.strictness,
        refereeStyle: referee.style,
        sentOffPlayerIds: Array.from(redIdsRef.current),
        heatmapPoints: heatmapPoints.length > 0 ? heatmapPoints : undefined,
        passLinks: passLinks.length > 0 ? passLinks : undefined,
        events: [...events].sort(
          (a, b) => a.minute - b.minute || (a.addedMinute ?? 0) - (b.addedMinute ?? 0)
        ),
      },
      extraTacticsByClubId[userClubId] || { ...liveTactics, mentality },
      openInterview,
      simultaneousMatches,
      extraTacticsByClubId
    );
  };

  // Group simultaneous matches (+ user's match) by competition & round for the live scoreboard
  const groupedLiveRound = useMemo(() => {
    const userLiveFixture: MatchFixture = {
      ...fixture,
      played: finished,
      homeGoals,
      awayGoals,
      attendance,
      events,
    };

    const allDayFixtures = [userLiveFixture, ...simultaneousMatches];
    const groupMap = new Map<
      string,
      {
        key: string;
        competitionId: string;
        competitionName: string;
        roundLabel: string;
        isUserCompetition: boolean;
        matches: MatchFixture[];
      }
    >();

    allDayFixtures.forEach((fx) => {
      const key = `${fx.competitionId}::${fx.roundLabel}`;
      let grp = groupMap.get(key);
      if (!grp) {
        grp = {
          key,
          competitionId: fx.competitionId,
          competitionName: fx.competitionName,
          roundLabel: fx.roundLabel,
          isUserCompetition: fx.competitionId === fixture.competitionId,
          matches: [],
        };
        groupMap.set(key, grp);
      }
      grp.matches.push(fx);
    });

    return Array.from(groupMap.values()).sort((a, b) => {
      if (a.isUserCompetition !== b.isUserCompetition) return a.isUserCompetition ? -1 : 1;
      return a.competitionName.localeCompare(b.competitionName, 'pt-BR');
    });
  }, [fixture, finished, homeGoals, awayGoals, attendance, events, simultaneousMatches]);

  const filteredGroups = useMemo(() => {
    if (boardCompFilter === 'ALL') return groupedLiveRound;
    return groupedLiveRound.filter((g) => g.competitionId === boardCompFilter);
  }, [groupedLiveRound, boardCompFilter]);

  const uClub = controlledClub;
  const oppClubObj = controlledOpponent;
  const controlledKitKey: 'home' | 'away' | 'third' =
    hotseatActive && controlledSide === 'away' && awaySelectedKit
      ? awaySelectedKit
      : selectedKit;
  const userActiveKit = uClub.kits[controlledKitKey] || uClub.kits.home;
  const oppActiveKit = resolveNonClashingOpponentKit(userActiveKit, oppClubObj.kits);
  const resolvedHomeKit = controlledSide === 'home' ? userActiveKit : oppActiveKit;
  const resolvedAwayKit = controlledSide === 'home' ? oppActiveKit : userActiveKit;

  const subbedOutSet = useMemo(() => new Set(subbedOutIds), [subbedOutIds]);

  const orderedBench = useMemo(() => {
    const active = userBench.filter((p) => !subbedOutSet.has(p.id));
    const exited = userBench.filter((p) => subbedOutSet.has(p.id));
    return [...active, ...exited];
  }, [userBench, subbedOutSet]);

  const getSuggestedOutStarter = (benchPlayer: Player): Player | null => {
    const sectorOf = (pos: string) =>
      pos === 'GOL'
        ? 'GK'
        : pos === 'ZAG' || pos === 'LD' || pos === 'LE'
          ? 'DEF'
          : pos === 'VOL' || pos === 'MC' || pos === 'MEI'
            ? 'MID'
            : 'ATT';
    const bSec = sectorOf(benchPlayer.primaryPosition);
    const getStam = (p: Player) => liveStaminaById[p.id] ?? p.fitness;
    const sameSector = userStarters
      .filter((x) => sectorOf(x.slot.assignedRole) === bSec)
      .sort((a, b) => getStam(a.player) - getStam(b.player) || a.player.overall - b.player.overall);
    if (sameSector.length > 0) return sameSector[0].player;
    const outfield = userStarters
      .filter((x) => x.slot.assignedRole !== 'GOL')
      .sort((a, b) => getStam(a.player) - getStam(b.player));
    return outfield[0]?.player || userStarters[0]?.player || null;
  };

  const renderSubstitutionsPanel = (maxHeightClass = 'max-h-[460px]') => {
    const subsDisabled = finished || phase === 'PENALTIES' || subsUsed >= maxSubs;
    const selectedBenchPlayer = selectedBenchId ? playerMap.get(selectedBenchId) : null;
    const selectedOutPlayer = subOutId ? playerMap.get(subOutId) : null;

    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pb-2 border-b border-white/10 shrink-0">
          <div>
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <ArrowLeftRight className="h-3.5 w-3.5 club-text-accent" />
              Substituição · {controlledClub.shortName} ({subsUsed}/{maxSubs})
            </h3>
            <p className="text-[11px] text-slate-400">
              {selectedBenchPlayer
                ? `Clique no titular para colocar ${selectedBenchPlayer.name}`
                : selectedOutPlayer
                  ? `Clique no reserva para entrar no lugar de ${selectedOutPlayer.name}`
                  : '1 clique no botão ⇄ ou arraste em qualquer direção.'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {hotseatActive && (
              <div className="inline-flex rounded border border-amber-400/50 club-card-header p-0.5 text-[10px] font-bold">
                {(['home', 'away'] as const).map((sideKey) => {
                  const sc = sideKey === 'home' ? homeClub : awayClub;
                  const active = controlledSide === sideKey;
                  return (
                    <button
                      key={sideKey}
                      type="button"
                      onClick={() => {
                        setActiveControlSide(sideKey);
                        setSubOutId(null);
                        setSelectedBenchId(null);
                      }}
                      className={`rounded px-1.5 py-0.5 cursor-pointer ${
                        active ? 'bg-amber-400 text-slate-950' : 'text-amber-200 hover:bg-amber-500/20'
                      }`}
                    >
                      {sc.shortName}
                    </button>
                  );
                })}
              </div>
            )}
            {!finished && phase !== 'PENALTIES' && (
              <button
                type="button"
                onClick={() => {
                  if (speed !== 'paused') setSpeed('paused');
                  setShowTacticsModal(true);
                }}
                className="inline-flex items-center gap-1 rounded border club-btn-soft px-2 py-0.5 text-[10px] font-bold cursor-pointer"
                title="Abrir tela completa de Escalação e Tática"
              >
                <LayoutGrid className="h-3 w-3" />
                Escalação
              </button>
            )}
            {(subOutId || selectedBenchId) && (
              <button
                type="button"
                onClick={() => {
                  setSubOutId(null);
                  setSelectedBenchId(null);
                }}
                className="text-[11px] font-semibold text-amber-400 hover:underline cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>
        </div>

        <div className={`mt-2.5 space-y-3 overflow-y-auto pr-1 ${maxHeightClass}`}>
          {/* Banco de Reservas first for rapid drag/click */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider club-text-accent px-1">
              Banco de Reservas ({orderedBench.filter((b) => !subbedOutSet.has(b.id)).length})
            </div>
            {orderedBench.length === 0 ? (
              <p className="text-[11px] text-slate-500 px-1 py-2">Sem atletas no banco.</p>
            ) : (
              orderedBench.map((bp) => {
                const isGk = bp.primaryPosition === 'GOL';
                const wasSubbedOut = subbedOutSet.has(bp.id);
                const rowDisabled = subsDisabled || wasSubbedOut;
                const canCompleteSubWithSelectedOut = Boolean(subOutId) && !rowDisabled;
                const isSelectedBench = selectedBenchId === bp.id;
                const isBenchDropTarget = dragHoverBenchId === bp.id && Boolean(dragStarterId);
                const suggestedTarget = !rowDisabled ? getSuggestedOutStarter(bp) : null;

                return (
                  <div
                    key={bp.id}
                    draggable={!rowDisabled}
                    onDragStart={(e) => {
                      if (rowDisabled) return;
                      e.dataTransfer.setData('text/plain', `bench:${bp.id}`);
                      e.dataTransfer.effectAllowed = 'move';
                      setDragBenchId(bp.id);
                    }}
                    onDragEnd={() => {
                      setDragBenchId(null);
                      setDragHoverStarterId(null);
                    }}
                    onDragOver={(e) => {
                      if (rowDisabled || !dragStarterId) return;
                      e.preventDefault();
                      if (dragHoverBenchId !== bp.id) setDragHoverBenchId(bp.id);
                    }}
                    onDragLeave={() => {
                      if (dragHoverBenchId === bp.id) setDragHoverBenchId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (rowDisabled) return;
                      const payload = e.dataTransfer.getData('text/plain');
                      const starterId = payload.startsWith('starter:')
                        ? payload.slice(8)
                        : dragStarterId;
                      setDragHoverBenchId(null);
                      setDragStarterId(null);
                      if (starterId) handleSubIn(bp, starterId);
                    }}
                    className={`w-full flex items-center justify-between gap-1 rounded-lg border px-2 py-1 text-xs transition-all ${
                      wasSubbedOut
                        ? 'border-white/5 club-workspace-bg opacity-40'
                        : isBenchDropTarget
                          ? 'club-ring-active club-bg-soft'
                          : canCompleteSubWithSelectedOut
                            ? 'club-border-accent club-bg-soft hover:brightness-110'
                            : isSelectedBench
                              ? 'club-ring-active club-bg-soft'
                              : rowDisabled
                                ? 'border-white/10 club-card opacity-50'
                                : 'border-white/10 club-card club-hover-border'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={rowDisabled}
                      onClick={() => {
                        if (rowDisabled) return;
                        if (subOutId) {
                          handleSubIn(bp, subOutId);
                        } else {
                          setSelectedBenchId((prev) => (prev === bp.id ? null : bp.id));
                        }
                      }}
                      className="flex flex-1 items-center gap-1.5 min-w-0 text-left cursor-pointer disabled:cursor-not-allowed"
                    >
                      <KitPreview
                        kit={userActiveKit}
                        hideLabel
                        size={20}
                        isGoalkeeper={isGk}
                        shirtNumber={bp.shirtNumber}
                      />
                      <span className="font-mono text-[10px] font-bold text-amber-400 w-7 text-left shrink-0">
                        {bp.primaryPosition}
                      </span>
                      <span className="truncate font-medium text-white">{bp.name}</span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {wasSubbedOut ? 'Saiu' : `${bp.overall}`}
                      </span>
                      {!rowDisabled && suggestedTarget && !subOutId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSubIn(bp, suggestedTarget.id);
                          }}
                          title={`Trocar rápido por ${suggestedTarget.name}`}
                          className="inline-flex items-center gap-0.5 rounded border club-btn-soft px-1.5 py-0.5 text-[10px] font-bold cursor-pointer"
                        >
                          <Zap className="h-2.5 w-2.5" />
                          {suggestedTarget.name.split(' ').slice(-1)[0]}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Titulares (Drop Targets & Quick Click) */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
              Em Campo (11)
            </div>
            {userStarters.map(({ slot, player }) => {
              const isSentOff = sentOffIds.includes(player.id);
              const starterBlocked = subsDisabled || isSentOff;
              const isSelectedOut = subOutId === player.id;
              const isDropTarget = !isSentOff && dragHoverStarterId === player.id;
              const isGk = slot.assignedRole === 'GOL' || player.primaryPosition === 'GOL';
              const liveStamina =
                liveStaminaById[player.id] !== undefined
                  ? liveStaminaById[player.id]
                  : computeMinuteStaminaPercent(
                      player.fitness,
                      minute,
                      isGk,
                      player.attributes?.physical?.stamina ?? 72
                    );
              const canCompleteWithBench = Boolean(selectedBenchId) && !starterBlocked;

              return (
                <button
                  key={player.id}
                  type="button"
                  draggable={!starterBlocked}
                  disabled={starterBlocked}
                  onDragStart={(e) => {
                    if (starterBlocked) return;
                    e.dataTransfer.setData('text/plain', `starter:${player.id}`);
                    e.dataTransfer.effectAllowed = 'move';
                    setDragStarterId(player.id);
                  }}
                  onDragEnd={() => {
                    setDragStarterId(null);
                    setDragHoverBenchId(null);
                  }}
                  onClick={() => {
                    if (starterBlocked) return;
                    if (selectedBenchId) {
                      const bp = playerMap.get(selectedBenchId);
                      if (bp) {
                        handleSubIn(bp, player.id);
                        return;
                      }
                    }
                    setSubOutId((prev) => (prev === player.id ? null : player.id));
                  }}
                  onDragOver={(e) => {
                    if (starterBlocked || !dragBenchId) return;
                    e.preventDefault();
                    if (dragHoverStarterId !== player.id) {
                      setDragHoverStarterId(player.id);
                    }
                  }}
                  onDragLeave={() => {
                    if (dragHoverStarterId === player.id) {
                      setDragHoverStarterId(null);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (starterBlocked) return;
                    const payload = e.dataTransfer.getData('text/plain');
                    const droppedBenchId = payload.startsWith('bench:')
                      ? payload.slice(6)
                      : dragBenchId;
                    setDragHoverStarterId(null);
                    setDragBenchId(null);
                    const benchPlayer = droppedBenchId ? playerMap.get(droppedBenchId) : null;
                    if (benchPlayer) {
                      handleSubIn(benchPlayer, player.id);
                    }
                  }}
                  className={`w-full flex items-center justify-between rounded-lg border px-2 py-1 text-xs transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isDropTarget
                      ? 'club-ring-active club-bg-soft'
                      : canCompleteWithBench
                        ? 'club-border-accent club-bg-soft hover:brightness-110'
                        : isSelectedOut
                          ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400'
                          : 'border-white/10 club-card club-hover-border'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <KitPreview
                      kit={userActiveKit}
                      hideLabel
                      size={20}
                      isGoalkeeper={isGk}
                      shirtNumber={player.shirtNumber}
                    />
                    <span className="font-mono text-[10px] font-bold club-text-accent w-7 text-left shrink-0">
                      {slot.assignedRole}
                    </span>
                    <span className="truncate font-medium text-white text-left">{player.name}</span>
                    {events.some((e) => e.clubId === controlledClub.id && e.playerName === player.name && e.type === 'red') ? (
                      <span title="Expulso" className="text-[11px]">🟥</span>
                    ) : events.some((e) => e.clubId === controlledClub.id && e.playerName === player.name && e.type === 'yellow') ? (
                      <span title="Cartão Amarelo" className="text-[11px]">🟨</span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums shrink-0 ml-1">
                    <span
                      className={
                        liveStamina >= 70
                          ? 'text-emerald-400'
                          : liveStamina >= 50
                            ? 'text-amber-300'
                            : 'text-red-400'
                      }
                    >
                      E:{liveStamina}%
                    </span>
                    <span className="text-slate-400">{player.overall}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderLiveBoard = (maxHeightClass = 'max-h-[260px]') => (
    <div className="rounded-xl border border-white/10 club-card overflow-hidden shadow-inner flex flex-col h-full min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 club-card-header border-b border-white/10 px-3 py-1.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ListChecks className="h-3.5 w-3.5 club-text-accent shrink-0" />
          <span className="text-xs font-bold text-white truncate">
            Outros Jogos da Rodada Ao Vivo ({simultaneousMatches.length + 1} jogos · {formatDateBR(fixture.date)})
          </span>
        </div>
        {groupedLiveRound.length > 1 && (
          <select
            value={boardCompFilter}
            onChange={(e) => setBoardCompFilter(e.target.value)}
            className="rounded border border-white/15 club-workspace-bg px-2 py-0.5 text-[11px] font-semibold text-slate-100"
          >
            <option value="ALL">Todas ({groupedLiveRound.length})</option>
            {groupedLiveRound.map((g) => (
              <option key={g.key} value={g.competitionId}>
                {g.competitionName} ({g.matches.length})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className={`overflow-y-auto divide-y divide-white/10 ${maxHeightClass}`}>
        {filteredGroups.map((group) => (
          <div key={group.key}>
            <div className="club-card-header px-3 py-1 text-[10px] font-bold text-amber-300 border-b border-white/10 flex items-center justify-between">
              <span className="truncate">
                {group.competitionName} - {group.roundLabel}
              </span>
              <span className="font-mono text-[10px] club-text-accent tabular-nums shrink-0 ml-2">
                {formatClockDisplay(minute, phase, addedMinute, Boolean(penaltyResult))}
              </span>
            </div>

            <div className="divide-y divide-white/5">
              {group.matches.map((fx) => {
                const isUserFx = fx.id === fixture.id;
                const h = clubsMap.get(fx.homeClubId);
                const a = clubsMap.get(fx.awayClubId);
                if (!h || !a) return null;

                const hBg = h.crest.primaryColor || '#1D4ED8';
                const hTxt = getContrastTextColor(hBg);
                const aBg = a.crest.primaryColor || '#DC2626';
                const aTxt = getContrastTextColor(aBg);

                const allEv = fx.events || [];
                let liveHg = 0;
                let liveAg = 0;
                if (isUserFx) {
                  liveHg = homeGoals;
                  liveAg = awayGoals;
                } else if (minute >= 90 || finished) {
                  liveHg = fx.homeGoals ?? 0;
                  liveAg = fx.awayGoals ?? 0;
                } else if (matchStarted && minute > 0) {
                  liveHg = allEv.filter((e) => e.type === 'goal' && e.teamSide === 'home' && e.minute <= minute).length;
                  liveAg = allEv.filter((e) => e.type === 'goal' && e.teamSide === 'away' && e.minute <= minute).length;
                }

                const visibleEvents = matchStarted
                  ? allEv
                      .filter((e) => e.minute <= minute && (e.type === 'goal' || e.type === 'yellow' || e.type === 'red'))
                      .sort((x, y) => y.minute - x.minute)
                  : [];
                const latestEv = visibleEvents[0];

                return (
                  <div
                    key={fx.id}
                    className={`grid grid-cols-1 sm:grid-cols-12 items-center gap-1.5 px-2.5 py-1 text-[11px] ${
                      isUserFx
                        ? 'club-bg-soft ring-1 ring-inset ring-amber-400/60'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    {/* Home Bar + Score + Away Bar */}
                    <div className="sm:col-span-8 grid grid-cols-11 items-center gap-1">
                      <div className="col-span-5 flex items-center gap-1 min-w-0">
                        <ClubBadge crest={h.crest} shortName={h.shortName} clubId={h.id} size={16} />
                        <div
                          className="flex-1 truncate px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] border border-black/25 text-right"
                          style={{ backgroundColor: hBg, color: hTxt }}
                        >
                          {h.shortName}
                        </div>
                      </div>

                      <div className="col-span-1 flex items-center justify-center gap-0.5 font-mono text-[11px] font-extrabold tabular-nums">
                        <span className="inline-flex min-w-[16px] justify-center rounded-[2px] club-workspace-bg border border-white/15 px-0.5 text-white">
                          {liveHg}
                        </span>
                        <span className="inline-flex min-w-[16px] justify-center rounded-[2px] club-workspace-bg border border-white/15 px-0.5 text-white">
                          {liveAg}
                        </span>
                      </div>

                      <div className="col-span-5 flex items-center gap-1 min-w-0">
                        <ClubBadge crest={a.crest} shortName={a.shortName} clubId={a.id} size={16} />
                        <div
                          className="flex-1 truncate px-1.5 py-0.5 text-[10px] font-bold rounded-[2px] border border-black/25"
                          style={{ backgroundColor: aBg, color: aTxt }}
                        >
                          {a.shortName}
                        </div>
                      </div>
                    </div>

                    {/* Latest Live Event Ticker */}
                    <div className="sm:col-span-4 text-[10px] truncate pl-1">
                      {latestEv ? (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            latestEv.type === 'goal'
                              ? 'text-white'
                              : latestEv.type === 'red'
                                ? 'text-red-300'
                                : 'text-amber-300'
                          }`}
                        >
                          <span>
                            {latestEv.type === 'goal' ? '⚽' : latestEv.type === 'red' ? '🟥' : '🟨'}
                          </span>
                          <span className="truncate">{formatShortEvent(latestEv)}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          {matchStarted ? 'Sem gols' : 'Aguardando'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const goalEvents = events.filter((e) => e.type === 'goal');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-1.5 sm:p-3 overflow-y-auto">
      <div className="w-full max-w-[1520px] h-[96vh] ps2-panel rounded-sm overflow-hidden flex flex-col">
        {/* CLEAN SINGLE-BAR MATCH HEADER */}
        <div className="ps2-header-bar px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          {/* Left: Competition + Compact Score + Clock */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <span className="font-display text-xs sm:text-sm font-extrabold uppercase tracking-wider text-amber-300 truncate max-w-[180px] sm:max-w-[260px]">
              {fixture.competitionName}
            </span>
            <div className="inline-flex items-center gap-1.5 rounded-sm border border-white/15 bg-black/40 px-2 py-1">
              <ClubBadge crest={homeClub.crest} shortName={homeClub.shortName} clubId={homeClub.id} size={20} />
              <span className="font-bold text-white">{homeClub.shortName}</span>
              <span className="font-mono text-sm font-black text-amber-300 tabular-nums px-1">
                {homeGoals} x {awayGoals}
              </span>
              {penaltyResult && (
                <span className="text-[10px] font-bold text-amber-200">
                  ({penaltyResult.homePenalties}x{penaltyResult.awayPenalties})
                </span>
              )}
              <span className="font-bold text-white">{awayClub.shortName}</span>
              <ClubBadge crest={awayClub.crest} shortName={awayClub.shortName} clubId={awayClub.id} size={20} />
            </div>
            <span className="font-mono font-bold text-slate-200 tabular-nums">
              {formatClockDisplay(minute, phase, addedMinute, Boolean(penaltyResult))}
            </span>
          </div>

          {/* Right: Essential Match Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            {!finished ? (
              !matchStarted ? (
                <>
                  <button
                    type="button"
                    onClick={handleChoosePlayMatch}
                    className="inline-flex items-center gap-1 rounded-sm club-btn-primary px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    Jogar (3D)
                  </button>
                  <button
                    type="button"
                    onClick={handleChooseSimulateMatch}
                    className="inline-flex items-center gap-1 rounded-sm border club-btn-soft px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Simular
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateRemaining}
                    className="rounded-sm border border-amber-400/50 bg-amber-950/40 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-950/70 cursor-pointer"
                  >
                    Resultado Rápido
                  </button>
                </>
              ) : (
                <>
                  {isHalftime || phase === 'ET_PRE' || phase === 'ET_HT' ? (
                    <button
                      type="button"
                      onClick={handleResumeFromPauseModal}
                      className="inline-flex items-center gap-1 rounded-sm club-btn-primary px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {isHalftime
                        ? 'Iniciar 2º Tempo'
                        : phase === 'ET_PRE'
                          ? 'Iniciar Prorrogação'
                          : 'Iniciar 2º T. Prorr.'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        applySpeed(speed === 'paused' ? lastActiveSpeedRef.current : 'paused')
                      }
                      className="inline-flex items-center gap-1 rounded-sm border border-white/15 club-card-header px-2 py-1 text-[11px] font-semibold text-white hover:brightness-125 cursor-pointer"
                    >
                      {speed === 'paused' ? (
                        <Play className="h-3 w-3 club-text-accent" />
                      ) : (
                        <Pause className="h-3 w-3 text-amber-400" />
                      )}
                      {speed === 'paused' ? 'Retomar' : 'Pausar'}
                    </button>
                  )}

                  {phase !== 'PENALTIES' && (
                    <button
                      type="button"
                      onClick={openQuickSubModal}
                      className="inline-flex items-center gap-1 rounded-sm border club-btn-soft px-2 py-1 text-[11px] font-bold cursor-pointer"
                      title="Pausar e realizar substituição rápida sobre o jogo"
                    >
                      <ArrowLeftRight className="h-3 w-3" />
                      Substituição ({subsUsed}/{maxSubs})
                    </button>
                  )}

                  {matchViewMode === '2d_tactical' && (['1x', '2x', '4x'] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => {
                        if (phase === 'HT' || phase === 'ET_PRE' || phase === 'ET_HT') {
                          lastActiveSpeedRef.current = sp;
                          handleResumeFromPauseModal();
                        } else {
                          applySpeed(sp);
                        }
                      }}
                      className={`inline-flex items-center gap-0.5 rounded-sm px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        speed === sp
                          ? 'club-pill-active font-bold'
                          : 'border border-white/15 club-card-header text-slate-200'
                      }`}
                    >
                      {sp === '4x' && <FastForward className="h-3 w-3" />}
                      {sp}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={handleSimulateRemaining}
                    className="rounded-sm border border-amber-400/50 bg-amber-950/40 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-950/70 cursor-pointer"
                    title="Simular o restante da partida"
                  >
                    Simular Fim
                  </button>
                </>
              )
            ) : (
              <>
                <button
                  type="button"
                  data-gp-start="true"
                  data-gp-default="true"
                  onClick={() => handleConfirmFinish(false)}
                  className="inline-flex items-center gap-1.5 rounded-sm club-btn-primary px-3 py-1 text-xs font-bold cursor-pointer"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  Encerrar e Atualizar Tabela
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmFinish(true)}
                  className="inline-flex items-center gap-1 rounded-sm border border-amber-400/60 bg-amber-950/45 px-2.5 py-1 text-xs font-bold text-amber-200 hover:bg-amber-950/70 cursor-pointer"
                >
                  <Mic className="h-3.5 w-3.5" />
                  Coletiva
                </button>
              </>
            )}

            {hotseatActive && (
              <div className="inline-flex items-center gap-0.5 rounded-sm border border-amber-400/60 club-card-header p-0.5">
                {(['home', 'away'] as const).map((sideKey) => {
                  const sc = sideKey === 'home' ? homeClub : awayClub;
                  const active = controlledSide === sideKey;
                  return (
                    <button
                      key={sideKey}
                      type="button"
                      onClick={() => {
                        setActiveControlSide(sideKey);
                        setSubOutId(null);
                        setSelectedBenchId(null);
                      }}
                      className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                        active ? 'bg-amber-400 text-slate-950' : 'text-amber-200 hover:bg-amber-500/20'
                      }`}
                    >
                      {sc.shortName}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Kit Selector (only shown pre-match when unlocked) */}
            {!kitLocked && (
              <div
                className="inline-flex items-center gap-1 rounded-sm border border-white/15 club-card-header px-1.5 py-0.5"
                title={`Escolha o uniforme de ${uClub.shortName} antes da partida`}
              >
                {(
                  [
                    ['home', '1º', uClub.kits.home],
                    ['away', '2º', uClub.kits.away],
                    ['third', '3º', uClub.kits.third],
                  ] as const
                ).map(([kKey, kLabel, kDesign]) => (
                  <button
                    key={kKey}
                    type="button"
                    onClick={() => onChangeKit(kKey, controlledClub.id)}
                    className={`rounded px-0.5 py-0.5 transition-all cursor-pointer ${
                      controlledKitKey === kKey
                        ? 'club-ring-active club-bg-soft'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <KitPreview kit={kDesign} label={kLabel} size={16} />
                  </button>
                ))}
              </div>
            )}

            {/* 3D / 2D Switcher */}
            {!finished && (
              <div className="inline-flex items-center rounded-sm border border-white/15 club-workspace-bg p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTabSwitch();
                    setMatchViewMode('3d_playable');
                    setActiveDrawerTab(null);
                  }}
                  className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-extrabold uppercase cursor-pointer ${
                    matchViewMode === '3d_playable' ? 'club-pill-active' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Gamepad2 className="h-3 w-3" />
                  3D
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTabSwitch();
                    setMatchViewMode('2d_tactical');
                    setActiveDrawerTab((prev) => prev || 'events');
                  }}
                  className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-extrabold uppercase cursor-pointer ${
                    matchViewMode === '2d_tactical' ? 'club-pill-active' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-3 w-3" />
                  2D
                </button>
              </div>
            )}

            {/* Mentality Quick Selector (live play) */}
            {matchStarted && !finished && (
              <div className="hidden md:inline-flex items-center rounded-sm border border-white/15 club-workspace-bg p-0.5">
                {(['Defensivo', 'Equilibrado', 'Ofensivo'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMentality(m)}
                    className={`rounded-sm px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                      mentality === m ? 'club-pill-active' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {m === 'Defensivo' ? 'Def' : m === 'Equilibrado' ? 'Equ' : 'Ofe'}
                  </button>
                ))}
              </div>
            )}

            {/* Optional Side Drawer Toggles */}
            {matchStarted && (
              <div className="inline-flex items-center rounded-sm border border-white/15 club-workspace-bg p-0.5">
                {!finished && (
                  <button
                    type="button"
                    onClick={() => setActiveDrawerTab((t) => (t === 'subs' ? null : 'subs'))}
                    className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                      activeDrawerTab === 'subs' ? 'club-pill-active font-bold' : 'text-slate-300 hover:text-white'
                    }`}
                    title="Substituições Rápidas"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    <span className="hidden sm:inline">Subs</span> ({subsUsed}/{maxSubs})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveDrawerTab((t) => (t === 'events' ? null : 'events'))}
                  className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                    activeDrawerTab === 'events' ? 'club-pill-active font-bold' : 'text-slate-300 hover:text-white'
                  }`}
                  title="Estatísticas & Lance a Lance"
                >
                  <BarChart3 className="h-3 w-3" />
                  <span className="hidden sm:inline">Stats</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDrawerTab((t) => (t === 'games' ? null : 'games'))}
                  className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                    activeDrawerTab === 'games' ? 'club-pill-active font-bold' : 'text-slate-300 hover:text-white'
                  }`}
                  title="Outros Jogos da Rodada"
                >
                  <ListChecks className="h-3 w-3" />
                  <span className="hidden sm:inline">Jogos</span>
                </button>
              </div>
            )}

            {!finished && phase !== 'PENALTIES' && (
              <button
                type="button"
                onClick={() => {
                  if (speed !== 'paused') setSpeed('paused');
                  setShowTacticsModal(true);
                }}
                className="inline-flex items-center gap-1 rounded-sm border club-btn-soft px-2 py-1 text-[11px] font-semibold cursor-pointer"
                title="Escalação e Tática"
              >
                <LayoutGrid className="h-3 w-3" />
                <span className="hidden sm:inline">Tática</span>
              </button>
            )}

            {!matchStarted && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSpeed('paused');
                    setShowScoutModal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-sm border club-btn-soft px-2 py-1 text-[11px] font-semibold cursor-pointer"
                >
                  <Crosshair className="h-3 w-3" />
                  Rival
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSpeed('paused');
                    setMatchSettings(loadGameSettings());
                    setMatchSettingsTab('gamepad');
                    setShowMatchSettings(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-sm border border-slate-500/50 bg-slate-900/70 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
                >
                  <Settings2 className="h-3 w-3 club-text-accent" />
                  Controle
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleMatchSfxMute}
              className="inline-flex items-center gap-1 rounded-sm border border-slate-500/50 bg-slate-900/70 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
              title={matchSettings.sfxEnabled ? 'Desativar efeitos sonoros e torcida' : 'Ativar efeitos sonoros e torcida'}
            >
              {matchSettings.sfxEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-rose-400" />
              )}
              <span className="hidden xl:inline">{matchSettings.sfxEnabled ? 'Som' : 'Mudo'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSpeed('paused');
                setMatchSettings(loadGameSettings());
                setMatchSettingsTab('audio');
                setShowMatchSettings(true);
              }}
              className="inline-flex items-center gap-1 rounded-sm border border-slate-500/50 bg-slate-900/70 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
              title="Ajustar volumes de Efeitos, Torcida e Narração"
            >
              <Settings2 className="h-3.5 w-3.5 club-text-accent" />
              <span className="hidden xl:inline">Áudio</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreenPitch(true)}
              className="inline-flex items-center gap-1 rounded-sm border club-btn-soft px-2 py-1 text-[11px] font-semibold cursor-pointer"
              title="Expandir Campo em Tela Cheia"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">Tela Cheia</span>
            </button>
          </div>
        </div>

        {/* Halftime / Extra Time Pause Banner */}
        {(isHalftime || phase === 'ET_PRE' || phase === 'ET_HT') && !finished && (
          <div className="mx-2.5 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-amber-400/50 bg-amber-950/40 px-3 py-1.5 text-xs shrink-0">
            <p className="font-bold text-amber-200">
              {isHalftime
                ? "Intervalo (45') — Faça suas substituições ou ajuste tático"
                : phase === 'ET_PRE'
                  ? "Empate! Prorrogação (2x 15 min) · +1 substituição liberada"
                  : "Intervalo da Prorrogação (105')"}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowTacticsModal(true)}
                className="inline-flex items-center gap-1 rounded-sm border border-amber-400/50 bg-[#1B1606] px-2.5 py-1 text-xs font-bold text-amber-200 hover:bg-amber-900/50 cursor-pointer"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Escalação
              </button>
              <button
                type="button"
                data-gp-start="true"
                data-gp-default="true"
                onClick={handleResumeFromPauseModal}
                className="inline-flex items-center gap-1 rounded-sm club-btn-primary px-3 py-1 text-xs font-bold shadow cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {isHalftime
                  ? 'Iniciar 2º Tempo'
                  : phase === 'ET_PRE'
                    ? 'Iniciar Prorrogação'
                    : 'Iniciar 2º T. Prorr.'}
              </button>
            </div>
          </div>
        )}

        {/* CLEAN SPACIOUS MATCH WORKSPACE: FULL-WIDTH PITCH + OPTIONAL RIGHT DRAWER */}
        <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-2.5 p-2.5 club-workspace-bg">
          {/* MAIN PITCH COLUMN */}
          <section className={`${activeDrawerTab ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col min-h-0`}>
            {/* SINGLE-MOUNT PITCH CONTAINER (switches inline <-> fullscreen without remounting WebGL!) */}
            <div
              className={
                isFullscreenPitch
                  ? 'fixed inset-0 z-[60] bg-neutral-950 flex flex-col p-3 sm:p-5 gap-3'
                  : 'ps2-panel-dark rounded-sm p-1.5 flex-1 min-h-0 flex flex-col relative'
              }
            >
              {isFullscreenPitch && (
                <div className="ps2-header-bar flex flex-wrap items-center justify-between gap-3 rounded-sm px-4 py-2 text-xs shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <ClubBadge crest={homeClub.crest} shortName={homeClub.shortName} clubId={homeClub.id} size={26} />
                      <span className="font-bold text-white">{homeClub.name}</span>
                    </div>
                    <span className="font-mono text-xl font-extrabold text-amber-300 tabular-nums">
                      {homeGoals} x {awayGoals}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white">{awayClub.name}</span>
                      <ClubBadge crest={awayClub.crest} shortName={awayClub.shortName} clubId={awayClub.id} size={26} />
                    </div>
                    <span className="rounded-sm bg-black/50 px-2 py-0.5 font-mono font-bold club-text-accent tabular-nums">
                      {formatClockDisplay(minute, phase, addedMinute, Boolean(penaltyResult))}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {!finished && matchStarted && (
                      <>
                        {isHalftime || phase === 'ET_PRE' || phase === 'ET_HT' ? (
                          <button
                            type="button"
                            onClick={handleResumeFromPauseModal}
                            className="ps2-action-primary inline-flex items-center gap-1 rounded-sm px-3 py-1 font-bold cursor-pointer"
                          >
                            <Play className="h-3.5 w-3.5 fill-current" />
                            {isHalftime
                              ? 'Iniciar 2º Tempo'
                              : phase === 'ET_PRE'
                                ? 'Iniciar Prorrogação'
                                : 'Iniciar 2º T. Prorr.'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              applySpeed(speed === 'paused' ? lastActiveSpeedRef.current : 'paused')
                            }
                            className="inline-flex items-center gap-1 rounded-sm border border-white/15 club-card-header px-2.5 py-1 font-semibold text-white cursor-pointer"
                          >
                            {speed === 'paused' ? 'Retomar' : 'Pausar'}
                          </button>
                        )}
                        {phase !== 'PENALTIES' && (
                          <button
                            type="button"
                            onClick={openQuickSubModal}
                            className="inline-flex items-center gap-1 rounded-sm border club-btn-soft px-2.5 py-1 font-bold cursor-pointer"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            Substituição ({subsUsed}/{maxSubs})
                          </button>
                        )}
                        {matchViewMode === '2d_tactical' && (['1x', '2x', '4x'] as const).map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            onClick={() => {
                              if (phase === 'HT' || phase === 'ET_PRE' || phase === 'ET_HT') {
                                lastActiveSpeedRef.current = sp;
                                handleResumeFromPauseModal();
                              } else {
                                applySpeed(sp);
                              }
                            }}
                            className={`rounded-sm px-2 py-1 font-semibold cursor-pointer ${
                              speed === sp
                                ? 'club-pill-active font-bold'
                                : 'border border-white/15 club-card-header text-slate-200'
                            }`}
                          >
                            {sp}
                          </button>
                        ))}
                      </>
                    )}
                    <button
                      type="button"
                      data-gp-back="true"
                      onClick={() => setIsFullscreenPitch(false)}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-slate-600 bg-slate-900 px-3 py-1 font-bold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Minimize2 className="h-3.5 w-3.5" />
                      Reduzir Campo (Esc)
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 min-h-0 flex flex-col justify-center">
                {matchViewMode === '3d_playable' ? (
                  <Match3DEngine
                    homeClub={homeClub}
                    awayClub={awayClub}
                    controlledSide={controlledSide}
                    homeKit={resolvedHomeKit}
                    awayKit={resolvedAwayKit}
                    homeLineup={homeLineup}
                    awayLineup={awayLineup}
                    homeTactics={hotseatActive || userIsHome ? homeLiveTactics : aiTactics}
                    awayTactics={hotseatActive || !userIsHome ? awayLiveTactics : aiTactics}
                    mentality={mentality}
                    phase={phase}
                    isPaused={speed === 'paused'}
                    minute={minute}
                    addedMinute={addedMinute}
                    homeGoals={homeGoals}
                    awayGoals={awayGoals}
                    isFullscreen={isFullscreenPitch}
                    hidePreMatchOverlay={true}
                    disableInput={
                      showTacticsModal ||
                      showQuickSubModal ||
                      Boolean(expelledGkModal) ||
                      showScoutModal ||
                      showMatchSettings ||
                      phase === 'PRE' ||
                      phase === 'PRE_PRESENTATION' ||
                      phase === 'COIN_TOSS'
                    }
                    homeInitialDir={homeInitialDir}
                    initialKickoffTeam={initialKickoffTeam}
                    refereeStrictness={referee.strictness}
                    sentOffPlayerIds={sentOffIds}
                    possessionHome={telemetry.possessionHome}
                    possessionAway={telemetry.possessionAway}
                    lastGoalSide={lastGoalSide}
                    subsUsed={subsUsed}
                    maxSubs={maxSubs}
                    onOpenQuickSub={openQuickSubModal}
                    coinTossInfo={
                      phase === 'COIN_TOSS'
                        ? {
                            stage: coinTossState.stage,
                            pickedFace: coinTossState.pickedFace,
                            coinFace: coinTossState.coinFace,
                            tossStartedAt: coinTossState.tossStartedAt,
                          }
                        : undefined
                    }
                    onToggleFullscreen={() => setIsFullscreenPitch((f) => !f)}
                    onStartMatch={handleStartMatch}
                    onPressStartFromWait={handleStartCoinToss}
                    onPauseToggle={() =>
                      applySpeed(speed === 'paused' ? lastActiveSpeedRef.current : 'paused')
                    }
                    onChangeMentality={setMentality}
                    onMinuteAdvance={handle3DMinuteAdvance}
                    onEnterAddedTime={handle3DEnterAddedTime}
                    onAddedMinuteTick={handle3DAddedMinuteTick}
                    onEventTrigger={handle3DEventTrigger}
                    onTelemetryDelta={handle3DTelemetryDelta}
                    onLiveStaminaUpdate={setLiveStaminaById}
                    onOpenGamepadSettings={() => {
                      setSpeed('paused');
                      setMatchSettings(loadGameSettings());
                      setMatchSettingsTab('gamepad');
                      setShowMatchSettings(true);
                    }}
                  />
                ) : (
                  <TopElevenPitch
                    homeClub={homeClub}
                    awayClub={awayClub}
                    userClubId={controlledClub.id}
                    selectedKit={controlledKitKey}
                    homeLineup={homeLineup}
                    awayLineup={awayLineup}
                    userTactics={{ ...liveTactics, mentality }}
                    awayTactics={
                      controlledSide === 'home'
                        ? hotseatActive
                          ? { ...awayLiveTactics, mentality: awayMentality }
                          : aiTactics
                        : hotseatActive
                          ? { ...homeLiveTactics, mentality: homeMentality }
                          : aiTactics
                    }
                    liveStaminaById={liveStaminaById}
                    lastGoalSide={lastGoalSide}
                    subsUsed={subsUsed}
                    maxSubs={maxSubs}
                    sentOffPlayerIds={sentOffIds}
                    minute={minute}
                    homeGoals={homeGoals}
                    awayGoals={awayGoals}
                    matchStarted={matchStarted}
                    finished={finished}
                    isPaused={speed === 'paused'}
                    speed={speed}
                    mentality={mentality}
                    events={events}
                    telemetry={telemetry}
                    compact={!isFullscreenPitch}
                    isFullscreen={isFullscreenPitch}
                    onToggleFullscreen={() => setIsFullscreenPitch((f) => !f)}
                    onOpenQuickSub={openQuickSubModal}
                    onStartMatch={handleStartMatch}
                  />
                )}
              </div>

              {/* STEP 0: PRE-MATCH TWO-OPTION MODE SELECTION */}
              {phase === 'PRE' && !isFullscreenPitch && (
                <div className="absolute inset-2 z-20 flex items-center justify-center club-workspace-bg opacity-95 p-3 sm:p-5 rounded-sm">
                  <div className="w-full max-w-2xl space-y-3">
                    <div className="text-center space-y-1">
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-300">
                        Dia de Jogo · {fixture.competitionName}
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-wider text-white">
                        Escolha Como Disputar a Partida
                      </h2>
                      <p className="text-xs text-slate-300">
                        Sua escalação e atributos reais são aplicados nos dois modos e atualizam toda a carreira.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        data-gp-default="true"
                        data-gp-start="true"
                        onClick={handleChoosePlayMatch}
                        className="group text-left rounded-sm border-2 club-border-accent club-card p-4 shadow-xl hover:border-amber-300 hover:scale-[1.01] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest club-text-accent">
                            <Gamepad2 className="h-4 w-4" />
                            Opção 1
                          </span>
                          <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                            Clássico PS2 · 3D
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-black uppercase tracking-wider text-white group-hover:text-amber-300">
                          1. Jogar Partida
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                          Apresentação clássica, entrada em campo aguardando START/ESPAÇO, sorteio de cara ou coroa e futebol 11x11 completo.
                        </p>
                        <div className="mt-3 inline-flex items-center gap-1.5 rounded-sm club-btn-primary px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider">
                          <Play className="h-3.5 w-3.5 fill-current" />
                          Entrar em Campo
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={handleChooseSimulateMatch}
                        className="group text-left rounded-sm border-2 club-border-accent club-card p-4 shadow-xl hover:border-amber-300 hover:scale-[1.01] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest club-text-secondary">
                            <BarChart3 className="h-4 w-4" />
                            Opção 2
                          </span>
                          <span className="font-mono text-[10px] font-bold uppercase text-amber-300">
                            IA x IA Ao Vivo
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-black uppercase tracking-wider text-white group-hover:text-amber-300">
                          2. Simular Partida
                        </h3>
                        <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                          O computador controla os dois times automaticamente. Acompanhe gols, assistências, cartões, substituições e estatísticas ao vivo.
                        </p>
                        <div className="mt-3 inline-flex items-center gap-1.5 rounded-sm border club-btn-soft px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider">
                          <FastForward className="h-3.5 w-3.5" />
                          Iniciar Simulação
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 1: PS2 CLASSIC BROADCAST PRESENTATION SCREEN */}
              {phase === 'PRE_PRESENTATION' && (
                <div data-gp-custom="active" className="absolute inset-2 z-20 flex flex-col justify-between bg-gradient-to-b from-[#040914]/80 via-[#040914]/20 to-[#040914]/88 border border-amber-400/50 rounded-sm p-3 sm:p-4 overflow-y-auto ps2-screen-enter">
                  {/* Top PS2 Broadcast Ribbon */}
                  <div className="ps2-pes-ribbon rounded-sm px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-xl">
                    <div className="flex items-center gap-2 min-w-0">
                      <Trophy className="h-4 w-4 text-amber-300 shrink-0" />
                      <span className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-white truncate">
                        {fixture.competitionName} · {fixture.roundLabel}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] font-bold club-text-accent shrink-0">
                      {formatDateBR(fixture.date)} · {homeClub.stadiumName}
                    </span>
                  </div>

                  {/* Center Matchup Showcase positioned low-center so lined-up 3D squads shine above */}
                  <div className="mt-auto mb-2 pt-8 grid grid-cols-11 items-center gap-2 sm:gap-4">
                    {/* HOME SIDE */}
                    <div
                      className="col-span-5 ps2-panel-dark rounded-sm p-3 border-t-2 space-y-2"
                      style={{ borderTopColor: homeClub.crest.primaryColor }}
                    >
                      <div className="flex items-center gap-2.5">
                        <ClubBadge crest={homeClub.crest} shortName={homeClub.shortName} clubId={homeClub.id} size={46} />
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-widest club-text-accent">
                            Mandante
                          </p>
                          <h3 className="font-display text-lg sm:text-2xl font-black uppercase text-white truncate leading-tight">
                            {homeClub.name}
                          </h3>
                          <p className="text-[11px] text-slate-300 truncate">
                            Téc: {homeManager.name}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
                        <div className="flex items-center gap-2">
                          <KitPreview kit={resolvedHomeKit} label="Uniforme" size={28} />
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">Esquema</p>
                            <p className="font-mono text-xs font-bold text-white">
                              {homeLiveTactics.name}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-slate-400 uppercase">Força XI</p>
                          <p className="font-mono text-base font-black text-amber-300 tabular-nums">
                            {Math.round(
                              homeLineup.reduce((s, p) => s + p.overall, 0) /
                                Math.max(1, homeLineup.length)
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* CENTER VS EMBLEM */}
                    <div className="col-span-1 flex flex-col items-center justify-center text-center">
                      <span className="font-display text-2xl sm:text-4xl font-black italic text-amber-400 drop-shadow">
                        VS
                      </span>
                      <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-slate-400 hidden sm:inline">
                        11x11
                      </span>
                    </div>

                    {/* AWAY SIDE */}
                    <div
                      className="col-span-5 ps2-panel-dark rounded-sm p-3 border-t-2 space-y-2"
                      style={{ borderTopColor: awayClub.crest.primaryColor }}
                    >
                      <div className="flex items-center justify-end gap-2.5 text-right">
                        <div className="min-w-0">
                          <p className="text-[10px] font-extrabold uppercase tracking-widest club-text-secondary">
                            Visitante
                          </p>
                          <h3 className="font-display text-lg sm:text-2xl font-black uppercase text-white truncate leading-tight">
                            {awayClub.name}
                          </h3>
                          <p className="text-[11px] text-slate-300 truncate">
                            Téc: {awayManager.name}
                          </p>
                        </div>
                        <ClubBadge crest={awayClub.crest} shortName={awayClub.shortName} clubId={awayClub.id} size={46} />
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2">
                        <div className="text-left">
                          <p className="text-[10px] text-slate-400 uppercase">Força XI</p>
                          <p className="font-mono text-base font-black text-amber-300 tabular-nums">
                            {Math.round(
                              awayLineup.reduce((s, p) => s + p.overall, 0) /
                                Math.max(1, awayLineup.length)
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-right">
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase">Esquema</p>
                            <p className="font-mono text-xs font-bold text-white">
                              {userIsHome && !hotseatActive ? 'Titular' : awayLiveTactics.name}
                            </p>
                          </div>
                          <KitPreview kit={resolvedAwayKit} label="Uniforme" size={28} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Broadcast Strip & Action */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-2.5">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <Shield className="h-3.5 w-3.5 text-amber-300" />
                        Árbitro: <strong className="text-white">{referee.name}</strong> ({referee.style})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 club-text-accent" />
                        Público: <strong className="text-white">{attendance.toLocaleString('pt-BR')}</strong>
                      </span>
                      {connectedPadLabel && (
                        <span className="inline-flex items-center gap-1 club-text-accent font-semibold">
                          <Gamepad2 className="h-3.5 w-3.5" />
                          {connectedPadLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playMenuBack();
                          setPhase('PRE');
                        }}
                        className="rounded-sm border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-bold uppercase text-slate-200 hover:bg-slate-800 cursor-pointer"
                      >
                        Voltar
                      </button>
                      <button
                        type="button"
                        onClick={handleEnterFieldWait}
                        className="ps2-action-primary inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs sm:text-sm font-extrabold uppercase tracking-wider cursor-pointer"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        Ir para o Campo (ESPAÇO / START)
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: ON-FIELD WAIT FOR START / ESPAÇO OVERLAY */}
              {phase === 'WAIT_START' && (
                <div
                  onContextMenu={(e) => {
                    e.preventDefault();
                    handleStartCoinToss();
                  }}
                  className="absolute inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-4 bg-gradient-to-b from-black/30 via-transparent to-black/75"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="ps2-pes-ribbon rounded-sm px-3 py-1.5 flex items-center gap-2.5 shadow-xl">
                      <ClubBadge crest={homeClub.crest} shortName={homeClub.shortName} clubId={homeClub.id} size={22} />
                      <span className="font-display text-sm sm:text-base font-black uppercase tracking-wider text-white">
                        {homeClub.shortName} x {awayClub.shortName}
                      </span>
                      <ClubBadge crest={awayClub.crest} shortName={awayClub.shortName} clubId={awayClub.id} size={22} />
                    </div>
                    <div className="rounded-sm border border-white/15 club-card-header px-3 py-1 text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                      <Gamepad2 className="h-3.5 w-3.5 club-text-accent" />
                      <span>
                        {connectedPadLabel || 'Controle PS4/USB, ESPAÇO ou Botão Direito'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto mb-1 flex flex-col items-center text-center gap-2.5">
                    <div className="rounded-sm border border-amber-300/60 bg-[#041022]/90 px-5 sm:px-8 py-3 shadow-2xl">
                      <p className="text-[11px] font-black uppercase tracking-[0.26em] text-emerald-400">
                        FUTEBOL MANAGER BRASIL
                      </p>
                      <p className="mt-0.5 ps2-start-pulse font-display text-xl sm:text-3xl font-black italic uppercase tracking-widest text-amber-300 drop-shadow">
                        APERTE START PARA COMEÇAR
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          data-gp-start="true"
                          data-gp-default="true"
                          onClick={handleStartCoinToss}
                          className="inline-flex items-center gap-2 rounded-sm border-2 border-amber-200 bg-gradient-to-b from-amber-300 via-amber-400 to-yellow-600 px-8 py-2.5 font-display text-base sm:text-lg font-black uppercase tracking-widest text-slate-950 shadow-[0_0_24px_rgba(250,204,21,0.5)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          INICIAR
                        </button>
                      </div>
                      <p className="mt-2 text-[11px] sm:text-xs font-semibold text-slate-200">
                        <span className="text-amber-300">START</span> no controle ·{' '}
                        <span className="text-amber-300">ESPAÇO</span> no teclado ·{' '}
                        <span className="text-amber-300">Botão Direito</span> ou clique em <strong className="text-white">INICIAR</strong>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: REFEREE COIN TOSS CEREMONY OVERLAY (CARA OU COROA) */}
              {phase === 'COIN_TOSS' && (
                <div
                  data-gp-custom="active"
                  className="absolute inset-2 z-20 flex flex-col justify-between bg-gradient-to-t from-black/88 via-black/15 to-black/75 p-3 sm:p-5 rounded-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="ps2-pes-ribbon rounded-sm px-3 py-1.5 flex items-center gap-2">
                      <Coins className="h-4 w-4 text-amber-300" />
                      <span className="font-display text-sm sm:text-base font-black uppercase tracking-wider text-white">
                        Sorteio Oficial · Cara ou Coroa
                      </span>
                    </div>
                    <span className="rounded-sm border border-white/15 club-card-header px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                      Árbitro: {referee.name}
                    </span>
                  </div>

                  {/* Step 1 & 2 & 3: Choose CARA or COROA, press X to launch referee toss */}
                  {coinTossState.stage === 'pick_face' && (
                    <div className="mt-auto mb-1 flex flex-col items-center text-center gap-2.5">
                      <div className="ps2-panel rounded-sm p-3.5 sm:p-4 max-w-xl w-full space-y-3 ps2-screen-enter">
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
                            {(hotseatActive ? homeClub : controlledClub).shortName} · Escolha sua face
                          </p>
                          <h3 className="font-display text-xl sm:text-2xl font-black uppercase text-white">
                            Cara ou Coroa?
                          </h3>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {(
                            [
                              {
                                id: 'CARA' as const,
                                title: 'CARA',
                                desc: 'Face do jogador / medalhão',
                                Icon: User,
                              },
                              {
                                id: 'COROA' as const,
                                title: 'COROA',
                                desc: 'Face da coroa real',
                                Icon: Crown,
                              },
                            ] as const
                          ).map(({ id, title, desc, Icon }) => {
                            const selected = coinTossState.pickedFace === id;
                            return (
                              <button
                                key={id}
                                type="button"
                                onMouseEnter={() =>
                                  setCoinTossState((prev) => ({ ...prev, pickedFace: id }))
                                }
                                onClick={() => {
                                  if (selected) {
                                    launchCoinToss(id);
                                  } else {
                                    soundEngine.playMenuHover();
                                    setCoinTossState((prev) => ({ ...prev, pickedFace: id }));
                                  }
                                }}
                                className={`flex items-center gap-3 rounded-sm border-2 p-3 text-left transition-all cursor-pointer ${
                                  selected
                                    ? 'border-amber-300 club-bg-soft shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                                    : 'border-white/15 club-card club-hover-border'
                                }`}
                              >
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 text-slate-950 shadow">
                                  <Icon className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-display text-lg font-black uppercase tracking-wider text-white leading-none">
                                    {title}
                                  </p>
                                  <p className="mt-1 text-[11px] text-slate-300 truncate">{desc}</p>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => launchCoinToss()}
                          className="ps2-action-gold w-full inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2.5 text-sm font-black uppercase tracking-wider cursor-pointer"
                        >
                          <Coins className="h-4 w-4" />
                          Lançar Moeda (Aperte X / ✕)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 4 & 5: Coin visibly airborne & landed reveal */}
                  {coinTossState.stage === 'spinning' && (
                    <div className="mt-auto mb-1 flex flex-col items-center text-center gap-2.5">
                      <div className="flex items-center gap-4 ps2-panel rounded-sm px-5 py-3 max-w-lg w-full">
                        <div
                          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-4 border-amber-200 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 shadow-[0_0_24px_rgba(251,191,36,0.6)] ${
                            coinTossState.landed ? '' : 'ps2-coin-flip'
                          }`}
                        >
                          <div className="flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-amber-100/80 bg-amber-500/45 text-slate-950">
                            {coinTossState.landed ? (
                              coinTossState.coinFace === 'CARA' ? (
                                <User className="h-5 w-5" />
                              ) : (
                                <Crown className="h-5 w-5" />
                              )
                            ) : (
                              <Coins className="h-5 w-5" />
                            )}
                          </div>
                        </div>

                        <div className="text-left min-w-0 flex-1">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                            Sua escolha: <strong className="text-amber-300">{coinTossState.pickedFace}</strong>
                          </p>
                          {coinTossState.landed ? (
                            <>
                              <p className="font-display text-2xl font-black uppercase tracking-wider text-amber-300 leading-tight">
                                Deu {coinTossState.coinFace}!
                              </p>
                              <p className="text-xs font-bold text-white">
                                {(coinTossState.winnerSide === 'home' ? homeClub : awayClub).shortName} venceu o sorteio!
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="font-display text-xl font-black uppercase text-amber-300 leading-tight">
                                Árbitro lançando a moeda...
                              </p>
                              <p className="text-xs text-slate-300">
                                {referee.name} observa o giro no círculo central.
                              </p>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 6 & 7: Winner chooses kickoff or pitch side */}
                  {coinTossState.stage === 'choose' && (
                    <div className="my-auto flex flex-col items-center text-center gap-3">
                      <div className="flex h-18 w-18 items-center justify-center rounded-full border-4 border-amber-200 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 shadow-[0_0_28px_rgba(251,191,36,0.55)]">
                        <div className="flex h-13 w-13 flex-col items-center justify-center rounded-full border-2 border-amber-100/80 bg-amber-500/40 text-slate-950">
                          {coinTossState.coinFace === 'CARA' ? (
                            <User className="h-5 w-5 mb-0.5" />
                          ) : (
                            <Crown className="h-5 w-5 mb-0.5" />
                          )}
                          <span className="font-display text-[11px] font-black tracking-wider leading-none">
                            {coinTossState.coinFace}
                          </span>
                        </div>
                      </div>

                      <div className="ps2-panel rounded-sm p-3.5 sm:p-4 max-w-xl w-full space-y-3 ps2-screen-enter">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                            Deu {coinTossState.coinFace}! · Você escolheu {coinTossState.pickedFace}
                          </p>
                          <h3 className="font-display text-xl sm:text-2xl font-black uppercase text-white">
                            {(coinTossState.winnerSide === 'home' ? homeClub : awayClub).name} venceu o sorteio!
                          </h3>
                          <p className="text-xs text-slate-300">
                            Escolha se sua equipe começa com a bola ou escolhe o lado do campo:
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {[
                            {
                              title: 'Saída de Bola',
                              desc: 'Começa dando o primeiro toque',
                              icon: Play,
                            },
                            {
                              title: 'Lado Esquerdo',
                              desc: 'Ataca para ⬅ e dá a saída',
                              icon: ArrowLeft,
                            },
                            {
                              title: 'Lado Direito',
                              desc: 'Ataca para ➡ e dá a saída',
                              icon: ArrowRight,
                            },
                          ].map((opt, idx) => {
                            const Icon = opt.icon;
                            const selected = coinTossState.choiceIdx === idx;
                            return (
                              <button
                                key={opt.title}
                                type="button"
                                onMouseEnter={() =>
                                  setCoinTossState((prev) => ({ ...prev, choiceIdx: idx }))
                                }
                                onClick={() => {
                                  soundEngine.playMenuConfirm();
                                  applyUserCoinTossChoice(idx);
                                }}
                                className={`rounded-sm border-2 p-2.5 text-left transition-all cursor-pointer ${
                                  selected
                                    ? 'border-amber-300 club-bg-soft shadow-lg'
                                    : 'border-white/10 club-card club-hover-border'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 font-display text-sm sm:text-base font-black uppercase text-white">
                                  <Icon className="h-4 w-4 text-amber-300 shrink-0" />
                                  {opt.title}
                                </div>
                                <p className="mt-0.5 text-[11px] text-slate-300">{opt.desc}</p>
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Setas / direcional para escolher e <strong className="text-white">X / ESPAÇO / Enter / ✕</strong> para confirmar.
                        </p>
                      </div>
                    </div>
                  )}

                  {coinTossState.stage === 'ai_decided' && (
                    <div className="mt-auto mb-2 flex flex-col items-center text-center gap-3">
                      <div className="ps2-panel rounded-sm p-4 max-w-md w-full space-y-2 ps2-screen-enter">
                        <p className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
                          Deu {coinTossState.coinFace}! · Você escolheu {coinTossState.pickedFace}
                        </p>
                        <h3 className="font-display text-xl font-black uppercase text-white">
                          {coinTossState.aiSummary}
                        </h3>
                        <p className="text-xs club-text-accent font-semibold">
                          Preparando o pontapé inicial...
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="text-center text-[11px] text-slate-400">
                    {homeClub.shortName} vs {awayClub.shortName} · {homeClub.stadiumName}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* SINGLE OPTIONAL COLLAPSIBLE RIGHT DRAWER (Subs / Stats & Lances / Outros Jogos) */}
          {activeDrawerTab && !isFullscreenPitch && (
            <aside className="lg:col-span-4 flex flex-col min-h-0 ps2-panel-dark rounded-sm overflow-hidden">
              <div className="ps2-header-bar px-2.5 py-1.5 flex items-center justify-between gap-1.5 shrink-0">
                <div className="flex items-center gap-1">
                  {!finished && (
                    <button
                      type="button"
                      onClick={() => setActiveDrawerTab('subs')}
                      className={`rounded-sm px-2 py-1 text-[11px] font-bold cursor-pointer ${
                        activeDrawerTab === 'subs' ? 'club-pill-active' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Subs ({subsUsed}/{maxSubs})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveDrawerTab('events')}
                    className={`rounded-sm px-2 py-1 text-[11px] font-bold cursor-pointer ${
                      activeDrawerTab === 'events' ? 'club-pill-active' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Lances &amp; Stats
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDrawerTab('games')}
                    className={`rounded-sm px-2 py-1 text-[11px] font-bold cursor-pointer ${
                      activeDrawerTab === 'games' ? 'club-pill-active' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Jogos ({simultaneousMatches.length + 1})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDrawerTab(null)}
                  className="rounded-sm p-1 text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  title="Fechar Painel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 min-h-0 p-2.5 flex flex-col overflow-hidden">
                {activeDrawerTab === 'subs' && !finished && renderSubstitutionsPanel('flex-1 min-h-0')}

                {activeDrawerTab === 'events' && (
                  <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1">
                    <div className="rounded-lg border border-white/10 club-card-header p-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider club-text-accent">
                          Gols &amp; Cartões
                        </p>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300">
                          <span>🟨 {events.filter((e) => e.type === 'yellow').length}</span>
                          <span>🟥 {events.filter((e) => e.type === 'red').length}</span>
                          <span>🔄 {events.filter((e) => e.type === 'sub').length}</span>
                        </div>
                      </div>
                      {goalEvents.length === 0 ? (
                        <p className="text-[11px] text-slate-400">Nenhum gol marcado até o momento.</p>
                      ) : (
                        <div className="space-y-1">
                          {goalEvents.map((g, idx) => (
                            <div
                              key={`goal_${g.minute}_${g.addedMinute ?? 0}_${idx}`}
                              className="flex items-center justify-between gap-2 rounded club-bg-soft border club-border-accent px-2 py-1 text-[11px]"
                            >
                              <div className="min-w-0">
                                <span className="truncate font-semibold text-white block">
                                  ⚽ {g.playerName}{' '}
                                  <span className="club-text-accent font-normal">
                                    ({g.teamSide === 'home' ? homeClub.shortName : awayClub.shortName})
                                  </span>
                                </span>
                                {g.assistName && (
                                  <span className="text-[10px] club-text-secondary block truncate">
                                    Assistência: {g.assistName}
                                  </span>
                                )}
                              </div>
                              <span className="font-mono font-bold text-amber-300 shrink-0">
                                {formatEventMinute(g)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-lg border border-white/10 club-workspace-bg p-2.5 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between border-b border-white/10 pb-1">
                        <span className="font-bold text-slate-200 flex items-center gap-1">
                          <BarChart3 className="h-3.5 w-3.5 club-text-accent" />
                          Estatísticas Ao Vivo
                        </span>
                      </div>
                      {(
                        [
                          [`${telemetry.possessionHome}%`, 'Posse de Bola', `${telemetry.possessionAway}%`],
                          [String(telemetry.shotsHome), 'Finalizações', String(telemetry.shotsAway)],
                          [
                            `${telemetry.shotsOnTargetHome}/${telemetry.shotsOffTargetHome}`,
                            'No Gol / Fora',
                            `${telemetry.shotsOnTargetAway}/${telemetry.shotsOffTargetAway}`,
                          ],
                          [String(telemetry.tacklesHome), 'Desarmes', String(telemetry.tacklesAway)],
                          [String(telemetry.cornersHome), 'Escanteios', String(telemetry.cornersAway)],
                        ] as const
                      ).map(([l, label, r]) => (
                        <div key={label} className="grid grid-cols-12 items-center font-mono tabular-nums">
                          <span className="col-span-3 font-bold club-text-accent">{l}</span>
                          <span className="col-span-6 text-center font-sans text-[10px] text-slate-400">{label}</span>
                          <span className="col-span-3 text-right font-bold club-text-secondary">{r}</span>
                        </div>
                      ))}
                    </div>

                    {(heatmapPoints.length > 0 || passLinks.length > 0) && (
                      <div className="rounded-lg border border-white/10 club-workspace-bg p-2.5 space-y-2 text-[11px]">
                        <p className="font-bold text-slate-200 flex items-center justify-between">
                          <span>Mapa de Calor &amp; Conexões de Passe</span>
                          <span className="font-mono text-[10px] text-slate-400">{heatmapPoints.length} ações</span>
                        </p>
                        {heatmapPoints.length > 0 && (() => {
                          const totalH = Math.max(1, heatmapPoints.length);
                          const defPct = Math.round((heatmapPoints.filter((pt) => pt.x < 34).length / totalH) * 100);
                          const midPct = Math.round((heatmapPoints.filter((pt) => pt.x >= 34 && pt.x <= 66).length / totalH) * 100);
                          const attPct = Math.max(0, 100 - defPct - midPct);
                          return (
                            <div className="grid grid-cols-3 gap-1.5 text-center font-mono text-[10px]">
                              <div className="rounded border border-white/10 bg-black/30 py-1">
                                <span className="block text-[9px] font-sans text-slate-400">Terço Esq.</span>
                                <strong className="text-sky-300">{defPct}%</strong>
                              </div>
                              <div className="rounded border border-white/10 bg-black/30 py-1">
                                <span className="block text-[9px] font-sans text-slate-400">Meio-Campo</span>
                                <strong className="text-emerald-300">{midPct}%</strong>
                              </div>
                              <div className="rounded border border-white/10 bg-black/30 py-1">
                                <span className="block text-[9px] font-sans text-slate-400">Terço Dir.</span>
                                <strong className="text-amber-300">{attPct}%</strong>
                              </div>
                            </div>
                          );
                        })()}
                        {passLinks.length > 0 && (
                          <div className="space-y-1">
                            {[...passLinks]
                              .sort((a, b) => b.count - a.count)
                              .slice(0, 4)
                              .map((lk, idx) => (
                                <div key={`${lk.side}_${idx}`} className="flex items-center justify-between text-[10px] text-slate-300">
                                  <span className="truncate">
                                    <span className={lk.side === 'home' ? 'text-sky-300 font-bold' : 'text-rose-300 font-bold'}>
                                      {lk.side === 'home' ? homeClub.shortName : awayClub.shortName}
                                    </span>{' '}
                                    · {lk.fromName.split(' ').slice(-1)[0]} → {lk.toName.split(' ').slice(-1)[0]}
                                  </span>
                                  <span className="font-mono font-bold text-amber-300 shrink-0 ml-2">{lk.count}x</span>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                        Lance a Lance
                      </p>
                      {events.length === 0 ? (
                        <p className="text-xs text-slate-500 py-3 text-center">
                          Bola rolando em {homeClub.stadiumName}...
                        </p>
                      ) : (
                        events.map((ev, i) => (
                          <div
                            key={`${ev.minute}-${ev.addedMinute ?? 0}-${i}`}
                            className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                              ev.type === 'goal'
                                ? 'club-border-accent club-bg-soft text-white'
                                : ev.type === 'red'
                                  ? 'border-rose-500/50 bg-rose-950/35 text-rose-200'
                                  : ev.type === 'yellow'
                                    ? 'border-amber-500/30 bg-amber-950/20 text-amber-200'
                                    : 'border-white/10 club-card text-slate-300'
                            }`}
                          >
                            <span className="font-mono font-bold text-white tabular-nums min-w-[34px] shrink-0">
                              {formatEventMinute(ev)}
                            </span>
                            <span className="flex-1 font-medium leading-snug">{ev.description}</span>
                            {ev.type === 'goal' && <Sparkles className="h-3.5 w-3.5 club-text-accent shrink-0" />}
                            {ev.type === 'yellow' && <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                            {ev.type === 'red' && <span className="text-xs shrink-0">🟥</span>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeDrawerTab === 'games' && renderLiveBoard('flex-1 min-h-0')}
              </div>
            </aside>
          )}
        </div>
      </div>

      {showTacticsModal && !finished && phase !== 'PENALTIES' && (
        <HalftimeTacticsModal
          homeClub={homeClub}
          awayClub={awayClub}
          userClubId={controlledClub.id}
          homeGoals={homeGoals}
          awayGoals={awayGoals}
          phaseTitle={
            phase === 'HT'
              ? `Intervalo (45') · ${fixture.competitionName}${hotseatActive ? ` · ${controlledClub.shortName}` : ''}`
              : phase === 'ET_PRE'
                ? `Prorrogação (90') · ${fixture.competitionName}`
                : phase === 'ET_HT'
                  ? `Intervalo da Prorrogação (105') · ${fixture.competitionName}`
                  : `Ajuste Tático (${minute}') · ${controlledClub.shortName}`
          }
          resumeButtonLabel={
            phase === 'HT'
              ? 'Confirmar & Iniciar 2º Tempo'
              : phase === 'ET_PRE'
                ? 'Confirmar & Iniciar Prorrogação'
                : phase === 'ET_HT'
                  ? 'Confirmar & Iniciar 2º T. Prorr.'
                  : 'Confirmar & Retomar Partida'
          }
          tactics={{ ...liveTactics, mentality }}
          selectedKit={controlledKitKey}
          players={players}
          subsUsed={subsUsed}
          maxSubs={maxSubs}
          subbedOutIds={subbedOutIds}
          sentOffIds={sentOffIds}
          onMakeSubstitution={(bp, outId) => handleSubIn(bp, outId)}
          onUpdateTactics={(next) => {
            setLiveTactics(next);
            setMentality(next.mentality);
          }}
          onResumeMatch={handleResumeFromPauseModal}
        />
      )}

      {phase === 'PENALTIES' && (
        <PenaltyShootoutModal
          homeClub={homeClub}
          awayClub={awayClub}
          userClubId={controlledClub.id}
          homeGoals={homeGoals}
          awayGoals={awayGoals}
          competitionName={fixture.competitionName}
          roundLabel={fixture.roundLabel}
          userLineup={controlledSide === 'home' ? homeLineup : awayLineup}
          aiLineup={controlledSide === 'home' ? awayLineup : homeLineup}
          preferredPenaltyTakerId={liveTactics.penaltyTakerId}
          userKit={userActiveKit}
          aiKit={oppActiveKit}
          onComplete={({
            homePenalties,
            awayPenalties,
            penaltyWinnerClubId,
            shootoutEvents,
          }) => {
            setPenaltyResult({
              homePenalties,
              awayPenalties,
              penaltyWinnerClubId,
            });
            setEvents((prev) => [...shootoutEvents, ...prev]);
            setPhase('FINISHED');
          }}
        />
      )}

      {showScoutModal && (
        <OpponentScoutModal
          userClub={controlledClub}
          opponentClub={controlledOpponent}
          userPlayers={userClubPlayers}
          opponentPlayers={aiClubPlayers}
          userTactics={{ ...liveTactics, mentality }}
          seasonState={seasonState}
          fixture={fixture}
          currencySymbol={currencySymbol}
          onApplyTacticalPlan={(patch) => {
            setLiveTactics((prev) => ({ ...prev, ...patch }));
            if (patch.mentality) setMentality(patch.mentality);
            setShowScoutModal(false);
          }}
          onClose={() => setShowScoutModal(false)}
        />
      )}
      {showMatchSettings && (
        <SettingsModal
          settings={matchSettings}
          initialTab={matchSettingsTab}
          onChangeSettings={(next) => {
            setMatchSettings(next);
          }}
          onClose={() => setShowMatchSettings(false)}
        />
      )}

      {/* QUICK FLOATING SUBSTITUTION OVERLAY (directly over 2D/3D pitch) */}
      {showQuickSubModal && !finished && phase !== 'PENALTIES' && (() => {
        const subsDisabled = subsUsed >= maxSubs;
        const pickedOut = subOutId ? playerMap.get(subOutId) : null;
        const pickedIn = selectedBenchId ? playerMap.get(selectedBenchId) : null;
        const canConfirm = Boolean(pickedOut && pickedIn && !subsDisabled && !sentOffIds.includes(pickedOut.id) && !subbedOutSet.has(pickedIn.id));

        return (
          <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-3">
            <div className="w-full max-w-3xl ps2-panel rounded-sm border border-amber-400/50 overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
              <div className="ps2-header-bar px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <ArrowLeftRight className="h-4 w-4 text-amber-300 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-white truncate">
                      Substituição Rápida · {controlledClub.shortName} ({subsUsed}/{maxSubs})
                    </h3>
                    <p className="text-[11px] text-slate-300 truncate">
                      Selecione quem sai e quem entra. Ao confirmar, a partida é retomada na hora.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {hotseatActive && (
                    <div className="inline-flex rounded border border-amber-400/50 club-card-header p-0.5 text-[10px] font-bold">
                      {(['home', 'away'] as const).map((sideKey) => {
                        const sc = sideKey === 'home' ? homeClub : awayClub;
                        const active = controlledSide === sideKey;
                        return (
                          <button
                            key={sideKey}
                            type="button"
                            onClick={() => {
                              setActiveControlSide(sideKey);
                              setSubOutId(null);
                              setSelectedBenchId(null);
                            }}
                            className={`rounded px-2 py-0.5 cursor-pointer ${
                              active ? 'bg-amber-400 text-slate-950' : 'text-amber-200 hover:bg-amber-500/20'
                            }`}
                          >
                            {sc.shortName}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={closeQuickSubModalAndResume}
                    className="rounded-sm p-1 text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                    title="Voltar ao Jogo"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 overflow-y-auto min-h-0">
                {/* Em Campo */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300 px-1">
                    1. Quem Sai · Em Campo (11)
                  </div>
                  <div className="space-y-1 max-h-[48vh] overflow-y-auto pr-1">
                    {userStarters.map(({ slot, player }) => {
                      const isSentOff = sentOffIds.includes(player.id);
                      const isGk = slot.assignedRole === 'GOL' || player.primaryPosition === 'GOL';
                      const liveStam =
                        liveStaminaById[player.id] !== undefined
                          ? liveStaminaById[player.id]
                          : computeMinuteStaminaPercent(
                              player.fitness,
                              minute,
                              isGk,
                              player.attributes?.physical?.stamina ?? 72
                            );
                      const isSelected = subOutId === player.id;
                      const hasRed = isSentOff || events.some((e) => e.clubId === controlledClub.id && e.playerName === player.name && e.type === 'red');
                      const hasYellow = !hasRed && events.some((e) => e.clubId === controlledClub.id && e.playerName === player.name && e.type === 'yellow');
                      return (
                        <button
                          key={player.id}
                          type="button"
                          disabled={subsDisabled || isSentOff}
                          onClick={() => setSubOutId((prev) => (prev === player.id ? null : player.id))}
                          className={`w-full flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-xs transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                            isSelected
                              ? 'border-amber-400 bg-amber-500/20 ring-1 ring-amber-400'
                              : 'border-white/10 club-card club-hover-border'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <KitPreview
                              kit={userActiveKit}
                              hideLabel
                              size={18}
                              isGoalkeeper={isGk}
                              shirtNumber={player.shirtNumber}
                            />
                            <span className="font-mono text-[10px] font-bold club-text-accent w-7 text-left shrink-0">
                              {slot.assignedRole}
                            </span>
                            <span className="truncate font-semibold text-white text-left">{player.name}</span>
                            {hasRed && <span className="text-[10px] font-bold text-rose-400 shrink-0">EXPULSO</span>}
                            {hasYellow && <span title="Cartão Amarelo" className="text-[10px] shrink-0">🟨</span>}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums shrink-0">
                            <div className="w-10 h-1.5 rounded-full bg-slate-800 overflow-hidden hidden sm:block">
                              <div
                                className={`h-full ${
                                  liveStam >= 70 ? 'bg-emerald-400' : liveStam >= 50 ? 'bg-amber-400' : 'bg-rose-500'
                                }`}
                                style={{ width: `${liveStam}%` }}
                              />
                            </div>
                            <span className={liveStam >= 70 ? 'text-emerald-400' : liveStam >= 50 ? 'text-amber-300' : 'text-rose-400'}>
                              {liveStam}%
                            </span>
                            <span className="text-slate-400">{player.overall}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Banco */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider club-text-accent px-1">
                    2. Quem Entra · Banco de Reservas
                  </div>
                  <div className="space-y-1 max-h-[48vh] overflow-y-auto pr-1">
                    {orderedBench.length === 0 ? (
                      <p className="text-xs text-slate-400 px-2 py-4">Sem atletas relacionados no banco.</p>
                    ) : (
                      orderedBench.map((bp) => {
                        const wasSubbedOut = subbedOutSet.has(bp.id);
                        const isInjured = bp.injuryDaysLeft > 0;
                        const isSuspended = isPlayerSuspendedForCompetition(bp, fixture.competitionId);
                        const rowDisabled = subsDisabled || wasSubbedOut || isInjured || isSuspended;
                        const isSelected = selectedBenchId === bp.id;
                        return (
                          <button
                            key={bp.id}
                            type="button"
                            disabled={rowDisabled}
                            onClick={() => setSelectedBenchId((prev) => (prev === bp.id ? null : bp.id))}
                            className={`w-full flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              isSelected
                                ? 'club-border-accent club-bg-soft ring-1 ring-emerald-400'
                                : 'border-white/10 club-card club-hover-border'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <KitPreview
                                kit={userActiveKit}
                                hideLabel
                                size={18}
                                isGoalkeeper={bp.primaryPosition === 'GOL'}
                                shirtNumber={bp.shirtNumber}
                              />
                              <span className="font-mono text-[10px] font-bold text-amber-400 w-7 text-left shrink-0">
                                {bp.primaryPosition}
                              </span>
                              <span className="truncate font-semibold text-white text-left">{bp.name}</span>
                            </div>
                            <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums shrink-0">
                              <span className="text-emerald-300">{bp.fitness}%</span>
                              <span className="text-slate-300 font-bold">
                                {wasSubbedOut ? 'Saiu' : isInjured ? 'Les.' : isSuspended ? 'Susp.' : bp.overall}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 club-card-header px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="text-xs text-slate-300">
                  {subsDisabled ? (
                    <span className="text-amber-300 font-semibold">
                      Limite de {maxSubs} substituições atingido.
                    </span>
                  ) : pickedOut && pickedIn ? (
                    <span>
                      Troca: <strong className="text-rose-300">{pickedOut.name}</strong> →{' '}
                      <strong className="text-emerald-300">{pickedIn.name}</strong>
                    </span>
                  ) : (
                    <span>Escolha 1 titular e 1 reserva para confirmar.</span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowQuickSubModal(false);
                      setShowTacticsModal(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-sm border border-white/15 club-card px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    Tática Completa
                  </button>
                  <button
                    type="button"
                    onClick={closeQuickSubModalAndResume}
                    className="rounded-sm border border-white/15 club-card px-3 py-1.5 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
                  >
                    Voltar ao Jogo
                  </button>
                  <button
                    type="button"
                    disabled={!canConfirm}
                    onClick={() => {
                      if (!pickedIn || !pickedOut) return;
                      handleSubIn(pickedIn, pickedOut.id);
                      closeQuickSubModalAndResume();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-sm club-btn-primary px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    Confirmar &amp; Retomar
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* EXPELLED GOALKEEPER EMERGENCY ORGANIZER MODAL */}
      {expelledGkModal && !finished && (() => {
        const expSide = expelledGkModal.side;
        const sideTactics = expSide === 'home' ? homeLiveTactics : awayLiveTactics;
        const sideSubsUsed = expSide === 'home' ? homeSubsUsed : awaySubsUsed;
        const sideSubbedOutSet = new Set(expSide === 'home' ? homeSubbedOutIds : awaySubbedOutIds);
        const sideKit = expSide === 'home' ? resolvedHomeKit : resolvedAwayKit;

        const activeOutfielders = sideTactics.starters
          .filter((s) => s.playerId !== expelledGkModal.expelledPlayer.id && !redIdsRef.current.has(s.playerId))
          .map((s) => ({ slot: s, player: playerMap.get(s.playerId) }))
          .filter((x): x is { slot: typeof sideTactics.starters[number]; player: Player } => Boolean(x.player));

        const benchReserveGks = sideTactics.benchIds
          .map((id) => playerMap.get(id))
          .filter(
            (p): p is Player =>
              Boolean(p) &&
              p!.primaryPosition === 'GOL' &&
              !sideSubbedOutSet.has(p!.id) &&
              !redIdsRef.current.has(p!.id) &&
              p!.injuryDaysLeft <= 0 &&
              !isPlayerSuspendedForCompetition(p!, fixture.competitionId)
          );

        const canUseSubGk = benchReserveGks.length > 0 && sideSubsUsed < maxSubs;
        const chosenReserveGk =
          benchReserveGks.find((g) => g.id === gkBenchPickId) || benchReserveGks[0] || null;
        const chosenOutfieldId =
          gkOutfieldPickId && activeOutfielders.some((x) => x.player.id === gkOutfieldPickId)
            ? gkOutfieldPickId
            : activeOutfielders[activeOutfielders.length - 1]?.player.id || activeOutfielders[0]?.player.id || '';

        const resumeAfterGkFix = () => {
          setExpelledGkModal(null);
          if (
            !wasPausedBeforeQuickModalRef.current &&
            matchStarted &&
            !finished &&
            phase !== 'HT' &&
            phase !== 'ET_PRE' &&
            phase !== 'ET_HT' &&
            phase !== 'PENALTIES'
          ) {
            applySpeed(lastActiveSpeedRef.current);
          }
        };

        const applyReserveGkSub = () => {
          if (!chosenReserveGk || !chosenOutfieldId || !canUseSubGk) return;
          const outPlayer = playerMap.get(chosenOutfieldId);
          const nextStarters = sideTactics.starters.map((s) => {
            if (s.playerId === chosenOutfieldId) {
              return { ...s, playerId: chosenReserveGk.id, assignedRole: 'GOL' as const };
            }
            if (s.playerId === expelledGkModal.expelledPlayer.id && s.assignedRole === 'GOL') {
              return { ...s, assignedRole: 'MC' as const };
            }
            return s;
          });
          const nextBench = sideTactics.benchIds.map((id) =>
            id === chosenReserveGk.id ? chosenOutfieldId : id
          );
          const updatedTactics: TacticsConfig = {
            ...sideTactics,
            starters: nextStarters,
            benchIds: nextBench,
          };
          if (expSide === 'home') {
            setHomeLiveTactics(updatedTactics);
            setHomeSubbedOutIds((prev) => (prev.includes(chosenOutfieldId) ? prev : [...prev, chosenOutfieldId]));
            setHomeSubsUsed((c) => c + 1);
          } else {
            setAwayLiveTactics(updatedTactics);
            setAwaySubbedOutIds((prev) => (prev.includes(chosenOutfieldId) ? prev : [...prev, chosenOutfieldId]));
            setAwaySubsUsed((c) => c + 1);
          }
          setEvents((prev) => [
            {
              minute,
              addedMinute: addedMinute > 0 ? addedMinute : undefined,
              type: 'sub',
              teamSide: expSide,
              clubId: expelledGkModal.club.id,
              playerName: chosenReserveGk.name,
              description: `Goleiro reserva entra! ${chosenReserveGk.name} assume a meta do ${expelledGkModal.club.shortName} no lugar de ${outPlayer?.name || 'atleta de linha'}.`,
            },
            ...prev,
          ]);
          resumeAfterGkFix();
        };

        const applyOutfieldImprovise = () => {
          if (!chosenOutfieldId) return;
          const improvised = playerMap.get(chosenOutfieldId);
          const nextStarters = sideTactics.starters.map((s) => {
            if (s.playerId === chosenOutfieldId) {
              return { ...s, assignedRole: 'GOL' as const };
            }
            if (s.playerId === expelledGkModal.expelledPlayer.id && s.assignedRole === 'GOL') {
              return { ...s, assignedRole: 'MC' as const };
            }
            return s;
          });
          const updatedTactics: TacticsConfig = { ...sideTactics, starters: nextStarters };
          if (expSide === 'home') setHomeLiveTactics(updatedTactics);
          else setAwayLiveTactics(updatedTactics);
          setEvents((prev) => [
            {
              minute,
              addedMinute: addedMinute > 0 ? addedMinute : undefined,
              type: 'sub',
              teamSide: expSide,
              clubId: expelledGkModal.club.id,
              playerName: improvised?.name || 'Atleta de Linha',
              description: `Improvisação no gol! ${improvised?.name || 'Jogador de linha'} veste as luvas pelo ${expelledGkModal.club.shortName}.`,
            },
            ...prev,
          ]);
          resumeAfterGkFix();
        };

        return (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-3">
            <div className="w-full max-w-2xl ps2-panel rounded-sm border-2 border-rose-500 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
              <div className="bg-rose-950/90 border-b border-rose-500/60 px-4 py-3 flex items-center gap-3 shrink-0">
                <ShieldAlert className="h-6 w-6 text-rose-400 shrink-0" />
                <div>
                  <h3 className="font-display text-base sm:text-lg font-black uppercase tracking-wider text-white">
                    Goleiro Expulso · {expelledGkModal.club.shortName}
                  </h3>
                  <p className="text-xs text-rose-200">
                    {expelledGkModal.expelledPlayer.name} recebeu cartão vermelho! Escolha quem vai assumir a baliza imediatamente:
                  </p>
                </div>
              </div>

              <div className="p-4 space-y-4 overflow-y-auto min-h-0 text-xs">
                {canUseSubGk && chosenReserveGk && (
                  <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-emerald-300 uppercase tracking-wider text-[11px]">
                        Opção 1 · Colocar Goleiro Reserva ({sideSubsUsed}/{maxSubs} subs)
                      </p>
                      <span className="font-mono text-[10px] text-slate-300">
                        Sacrifica 1 atleta de linha em campo
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="block text-[10px] text-slate-300">Goleiro que entra:</span>
                        <select
                          value={chosenReserveGk.id}
                          onChange={(e) => setGkBenchPickId(e.target.value)}
                          className="w-full rounded border border-white/15 club-workspace-bg px-2 py-1.5 text-white font-semibold"
                        >
                          {benchReserveGks.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name} (GOL · OVR {g.overall} · {g.fitness}%)
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[10px] text-slate-300">Quem sai de campo:</span>
                        <select
                          value={chosenOutfieldId}
                          onChange={(e) => setGkOutfieldPickId(e.target.value)}
                          className="w-full rounded border border-white/15 club-workspace-bg px-2 py-1.5 text-white font-semibold"
                        >
                          {activeOutfielders.map(({ slot, player }) => (
                            <option key={player.id} value={player.id}>
                              {slot.assignedRole} · {player.name} (OVR {player.overall})
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <button
                      type="button"
                      disabled={!chosenOutfieldId}
                      onClick={applyReserveGkSub}
                      className="w-full rounded-sm club-btn-primary py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-45"
                    >
                      Entrar {chosenReserveGk.name} no Gol &amp; Retomar Partida
                    </button>
                  </div>
                )}

                <div className="rounded-lg border border-amber-400/40 bg-amber-950/20 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                      {canUseSubGk
                        ? 'Opção 2 · Improvisar Jogador de Linha no Gol (Sem gastar substituição)'
                        : 'Sem substituição/goleiro no banco · Escolha um jogador de campo para ir para o Gol'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                    {activeOutfielders.map(({ slot, player }) => {
                      const picked = chosenOutfieldId === player.id;
                      return (
                        <button
                          key={player.id}
                          type="button"
                          onClick={() => setGkOutfieldPickId(player.id)}
                          className={`flex items-center justify-between rounded border px-2 py-1.5 text-left cursor-pointer ${
                            picked
                              ? 'border-amber-400 bg-amber-500/20 text-white ring-1 ring-amber-400'
                              : 'border-white/10 club-card text-slate-200 hover:border-amber-300/50'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <KitPreview
                              kit={sideKit}
                              hideLabel
                              size={16}
                              shirtNumber={player.shirtNumber}
                            />
                            <span className="font-mono text-[10px] font-bold text-amber-300 w-7 shrink-0">
                              {slot.assignedRole}
                            </span>
                            <span className="truncate font-semibold">{player.name}</span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0 ml-1">
                            GOL:{player.attributes?.technical?.goalkeeping ?? 35}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={!chosenOutfieldId}
                    onClick={applyOutfieldImprovise}
                    className="w-full rounded-sm border border-amber-400 bg-amber-500/25 hover:bg-amber-500/35 py-2 text-xs font-extrabold uppercase tracking-wider text-amber-200 cursor-pointer disabled:opacity-45"
                  >
                    Mover Jogador Selecionado para o Gol &amp; Retomar
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
