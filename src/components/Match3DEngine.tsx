import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowLeftRight,
  Camera,
  Gamepad2,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Club, KitDesign, Player, TacticsConfig } from '../types/game';
import { DIVISIONS } from '../data/countriesAndLeagues';
import {
  DEFAULT_KEYBOARD_BINDINGS,
  formatKeyboardKeyLabel,
  loadGameSettings,
  MatchCameraMode,
  MatchDifficulty,
  saveGameSettings,
} from '../utils/gameSettings';
import { soundEngine } from '../utils/soundEngine';
import {
  getConnectedGamepads,
  getGamepadButtonValue,
  isGamepadButtonPressed,
  isGamepadStartPressed,
  readGamepadAnalogMove,
  readRightStickAxes,
  setMatchGameplayActive,
} from '../utils/gamepadInput';
import {
  computeMatchStaminaDrainFactor,
  computePesShotTrajectory,
  computeShotAimPreview,
  PES_AIR_RETENTION,
  PES_GRAVITY,
  PES_GROUND_RETENTION,
  resolvePesSkillMove,
  shouldHoldEndPeriodWhistle,
  SkillMoveKind,
  solvePassLaunchSpeed,
} from '../engine/pesGameplayPhysics';
import { ClubBadge } from './ClubBadge';
import {
  applyStudioEnvironment,
  ArticulatedPlayerMesh,
  buildArticulatedPlayer,
  buildFootballStadium,
  buildJerseyMaterialKey,
  buildStadiumLighting,
  createCoinTossMesh,
  createConsoleRenderer,
  createPlayerAssetPool,
  createSoccerBallTexture,
  detectSoftwareWebGL,
  JerseyTextureExtras,
  setPlayerNameTag,
  setRefereeCard,
} from '../three/stadiumBuilder';
import {
  GOAL_NET_DEPTH,
  NetContainmentStepResult,
  stepBallInsideGoalNet,
} from '../three/goalNetPhysics';

export type PlayableMatchPhase =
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

export interface Live3DEventPayload {
  type: 'goal' | 'chance' | 'yellow' | 'red' | 'injury';
  teamSide: 'home' | 'away';
  playerName: string;
  assistName?: string;
  description: string;
  minute: number;
  addedMinute?: number;
  isSecondYellow?: boolean;
  suspensionMatches?: number;
}

export interface Live3DTelemetryDelta {
  possessionSide?: 'home' | 'away';
  shotSide?: 'home' | 'away';
  onTarget?: boolean;
  tackleSide?: 'home' | 'away';
  cornerSide?: 'home' | 'away';
  passErrorSide?: 'home' | 'away';
  passEvent?: {
    side: 'home' | 'away';
    fromName: string;
    toName: string;
    x: number;
    z: number;
  };
  ballHeat?: {
    side: 'home' | 'away';
    x: number;
    z: number;
  };
}

export interface CoinTossSyncInfo {
  stage: 'pick_face' | 'spinning' | 'choose' | 'ai_decided';
  pickedFace: 'CARA' | 'COROA';
  coinFace: 'CARA' | 'COROA';
  tossStartedAt: number;
}

interface Match3DEngineProps {
  homeClub: Club;
  awayClub: Club;
  controlledSide: 'home' | 'away';
  homeKit: KitDesign;
  awayKit: KitDesign;
  homeLineup: Player[];
  awayLineup: Player[];
  homeTactics?: TacticsConfig;
  awayTactics?: TacticsConfig;
  mentality: 'Defensivo' | 'Equilibrado' | 'Ofensivo';
  phase: PlayableMatchPhase;
  isPaused: boolean;
  minute: number;
  addedMinute?: number;
  homeGoals: number;
  awayGoals: number;
  isFullscreen: boolean;
  hidePreMatchOverlay?: boolean;
  disableInput?: boolean;
  homeInitialDir?: 1 | -1;
  initialKickoffTeam?: 'home' | 'away';
  refereeStrictness?: number;
  sentOffPlayerIds?: string[];
  possessionHome?: number;
  possessionAway?: number;
  lastGoalSide?: 'home' | 'away' | null;
  subsUsed?: number;
  maxSubs?: number;
  coinTossInfo?: CoinTossSyncInfo;
  onToggleFullscreen: () => void;
  onOpenQuickSub?: () => void;
  onStartMatch: () => void;
  onPressStartFromWait?: () => void;
  onPauseToggle: () => void;
  onChangeMentality: (m: 'Defensivo' | 'Equilibrado' | 'Ofensivo') => void;
  onMinuteAdvance: (nextMinute: number, endOfPeriod?: 'H1' | 'H2' | 'ET1' | 'ET2') => void;
  onEnterAddedTime?: (half: 'H1' | 'H2', totalAddedMinutes: number) => void;
  onAddedMinuteTick?: (addedMin: number, finishedAdded: boolean) => void;
  onEventTrigger: (ev: Live3DEventPayload) => void;
  onTelemetryDelta: (delta: Live3DTelemetryDelta) => void;
  onLiveStaminaUpdate?: (staminaById: Record<string, number>) => void;
  onOpenGamepadSettings?: () => void;
}

interface CachedAttrs {
  pace: number;
  stamina: number;
  strength: number;
  agility: number;
  passing: number;
  crossing: number;
  finishing: number;
  dribbling: number;
  marking: number;
  goalkeeping: number;
  vision: number;
  positioning: number;
  composure: number;
}

interface ActorState {
  team: 'home' | 'away';
  index: number;
  player: Player;
  attrs: CachedAttrs;
  mesh: ArticulatedPlayerMesh;
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  baseFx: number;
  baseFz: number;
  homeX: number;
  homeZ: number;
  isGk: boolean;
  stamina: number;
  maxStamina: number;
  tackleCooldown: number;
  stumbleTimer: number;
  turnLean: number;
  slideTimer: number;
  slideDirX: number;
  slideDirZ: number;
  slideResolved: boolean;
  dribbleTimer: number;
  dribbleCooldown: number;
  skillKind: SkillMoveKind | null;
  isShielding: boolean;
  oneTwoRunTimer: number;
  touchPhase: number;
  diveTimer: number;
  diveDirZ: number;
  diveHeight: number;
  celebrateTimer: number;
  frustrateTimer: number;
  stridePhase: number;
  kickAnimTimer: number;
  kickAnimKind: 'pass' | 'shoot' | 'cross' | 'throw';
  kickFoot: 1 | -1;
  celebrationKind: number;
  yellowCards: number;
  sentOff: boolean;
  walkOffTimer: number;
}

interface PlayerPlateHud {
  posLabel: 'GK' | 'DF' | 'MF' | 'FW';
  shortName: string;
  number: number;
  ovr: number;
  stamina: number;
  hasBall: boolean;
}

interface RuleBannerState {
  title: string;
  subtitle: string;
  tone: 'info' | 'warning' | 'danger' | 'penalty';
}

type EnginePlayMode = 'LIVE' | 'GOAL_CELEBRATION' | 'SET_PIECE';
type SetPieceKind = 'kickoff' | 'throw_in' | 'corner' | 'goal_kick' | 'free_kick' | 'penalty';

const PITCH_HALF_X = 52.5;
const PITCH_HALF_Z = 34.0;
const GOAL_HALF_Z = 3.66;
const GOAL_HEIGHT = 2.44;
const PEN_BOX_X = PITCH_HALF_X - 16.5;
const PEN_BOX_Z = 20.16;
const PEN_SPOT_OFFSET = 11.0;

const FORMATION_OFFSETS: [number, number][] = [
  [-49.5, 0], // 0: GK
  [-36, -19], // 1: LB
  [-39, -7.5], // 2: LCB
  [-39, 7.5], // 3: RCB
  [-36, 19], // 4: RB
  [-21, -14], // 5: LCM
  [-24, 0], // 6: CDM
  [-21, 14], // 7: RCM
  [-8, -19], // 8: LW
  [-4.5, 0], // 9: ST
  [-8, 19], // 10: RW
];

const CAMERA_LABELS: { id: MatchCameraMode; label: string }[] = [
  { id: 'broadcast', label: 'TV Inteligente' },
  { id: 'wide', label: 'Campo Inteiro' },
  { id: 'dynamic', label: 'Dinâmica' },
  { id: 'end_to_end', label: 'Gol-a-Gol' },
];

const DIFFICULTY_SPEED: Record<MatchDifficulty, number> = {
  facil: 0.90,
  normal: 0.99,
  dificil: 1.02,
  profissional: 1.05,
  lenda: 1.07,
};

interface TeamAiProfile {
  speedMult: number;
  smart: number; // 0.18 .. 1.0 (positioning, marking, decision quality)
  pressIntensity: number; // 0.18 .. 1.0 (pressing triggers, closing spaces)
  compactness: number; // 0.25 .. 1.0 (defensive unit shifting)
  counterAggression: number; // 0.16 .. 1.0 (fast transitions & vertical balls)
  leadProtectBias: number; // 0.0 .. 1.0 (managing result late in game)
  shotDiscipline: number; // 0.2 .. 1.0 (quality shots vs rushed strikes)
  errorPunish: number; // 0.12 .. 1.0 (reading heavy touches & bad passes)
  passErrScale: number;
  passMistakeChance: number;
  passRateScale: number;
  shotTimingRate: number;
  shotFinishingShift: number;
  shotCornerAimScale: number;
  markTightnessBase: number;
  allowDoublePress: boolean;
  duelBias: number;
  reactionAccel: number;
  tackleSlideRate: number;
  pressRate: number;
  gkReactMult: number;
  gkLevel: number;
}

const DIFFICULTY_TACTICAL_TIERS: Record<
  MatchDifficulty,
  {
    smartBase: number;
    pressIntensity: number;
    compactness: number;
    counterAggression: number;
    leadProtectBias: number;
    shotDiscipline: number;
    errorPunish: number;
    passErrScale: number;
    passMistakeChance: number;
    passRateScale: number;
    shotFinishingShift: number;
    shotCornerAimScale: number;
    markTightnessBase: number;
    allowDoublePress: boolean;
    duelBias: number;
    reactionAccel: number;
    tackleSlideRate: number;
  }
> = {
  facil: {
    smartBase: 0.20,
    pressIntensity: 0.18,
    compactness: 0.25,
    counterAggression: 0.16,
    leadProtectBias: 0.10,
    shotDiscipline: 0.20,
    errorPunish: 0.12,
    passErrScale: 1.48,
    passMistakeChance: 0.26,
    passRateScale: 0.56,
    shotFinishingShift: -13,
    shotCornerAimScale: 0.34,
    markTightnessBase: 0.28,
    allowDoublePress: false,
    duelBias: -0.14,
    reactionAccel: 5.4,
    tackleSlideRate: 0.14,
  },
  normal: {
    smartBase: 0.50,
    pressIntensity: 0.50,
    compactness: 0.55,
    counterAggression: 0.48,
    leadProtectBias: 0.40,
    shotDiscipline: 0.52,
    errorPunish: 0.45,
    passErrScale: 0.80,
    passMistakeChance: 0.06,
    passRateScale: 1.0,
    shotFinishingShift: 0,
    shotCornerAimScale: 0.70,
    markTightnessBase: 0.68,
    allowDoublePress: true,
    duelBias: 0.0,
    reactionAccel: 7.9,
    tackleSlideRate: 0.88,
  },
  dificil: {
    smartBase: 0.78,
    pressIntensity: 0.78,
    compactness: 0.80,
    counterAggression: 0.76,
    leadProtectBias: 0.74,
    shotDiscipline: 0.78,
    errorPunish: 0.76,
    passErrScale: 0.52,
    passMistakeChance: 0.015,
    passRateScale: 1.35,
    shotFinishingShift: 5,
    shotCornerAimScale: 0.84,
    markTightnessBase: 0.84,
    allowDoublePress: true,
    duelBias: 0.08,
    reactionAccel: 9.0,
    tackleSlideRate: 1.15,
  },
  profissional: {
    smartBase: 0.90,
    pressIntensity: 0.90,
    compactness: 0.92,
    counterAggression: 0.88,
    leadProtectBias: 0.90,
    shotDiscipline: 0.88,
    errorPunish: 0.90,
    passErrScale: 0.38,
    passMistakeChance: 0.0,
    passRateScale: 1.56,
    shotFinishingShift: 8,
    shotCornerAimScale: 0.90,
    markTightnessBase: 0.92,
    allowDoublePress: true,
    duelBias: 0.13,
    reactionAccel: 9.6,
    tackleSlideRate: 1.30,
  },
  lenda: {
    smartBase: 0.98,
    pressIntensity: 0.97,
    compactness: 0.97,
    counterAggression: 0.95,
    leadProtectBias: 0.96,
    shotDiscipline: 0.96,
    errorPunish: 0.97,
    passErrScale: 0.28,
    passMistakeChance: 0.0,
    passRateScale: 1.75,
    shotFinishingShift: 11,
    shotCornerAimScale: 0.94,
    markTightnessBase: 0.96,
    allowDoublePress: true,
    duelBias: 0.17,
    reactionAccel: 10.2,
    tackleSlideRate: 1.40,
  },
};

const DIFFICULTY_GK_LEVEL: Record<MatchDifficulty, number> = {
  facil: 0.14,
  normal: 0.50,
  dificil: 0.70,
  profissional: 0.82,
  lenda: 0.90,
};

function computeTeamAiProfile(
  club: Club,
  lineup: Player[],
  userDifficulty: MatchDifficulty
): TeamAiProfile {
  const divTier = DIVISIONS.find((d) => d.id === club.divisionId)?.tier ?? 2;
  const tierAdj =
    divTier >= 4 ? -0.06 : divTier === 3 ? -0.025 : divTier === 2 ? 0.015 : 0.05;

  const avgOvr =
    lineup.length > 0
      ? lineup.reduce((acc, p) => acc + (p.overall || 70), 0) / lineup.length
      : 70;
  const ovrAdj = Math.max(-0.04, Math.min(0.06, (avgOvr - 68) * 0.0038));
  const repAdj = Math.max(-0.015, Math.min(0.025, ((club.reputation || 65) - 62) * 0.001));
  const diffSpeed = DIFFICULTY_SPEED[userDifficulty] || 0.99;
  const tier = DIFFICULTY_TACTICAL_TIERS[userDifficulty] || DIFFICULTY_TACTICAL_TIERS.normal;

  // Modest physical speed scaling so higher difficulty challenges via tactics, not speed hacks
  const speedMult = Math.max(0.88, Math.min(1.11, diffSpeed + tierAdj * 0.42 + ovrAdj * 0.45));
  const smartBoost = tierAdj * 0.6 + ovrAdj * 0.85 + repAdj;
  const smart = Math.max(0.16, Math.min(1.0, tier.smartBase + smartBoost));

  const baseGkLevel = DIFFICULTY_GK_LEVEL[userDifficulty] ?? 0.5;
  const gkSkill = lineup[0]?.attributes?.technical?.goalkeeping ?? avgOvr;
  const gkSkillAdj = Math.max(-0.08, Math.min(0.08, (gkSkill - 70) * 0.004));
  const gkLevel = Math.max(
    0.12,
    Math.min(0.95, baseGkLevel + tierAdj * 0.25 + ovrAdj * 0.3 + gkSkillAdj)
  );
  const gkReactMult =
    gkLevel <= 0.5
      ? 0.82 + (gkLevel / 0.5) * (1.11 - 0.82)
      : 1.11 + ((gkLevel - 0.5) / 0.44) * (1.45 - 1.11);

  return {
    speedMult,
    smart,
    pressIntensity: Math.max(0.16, Math.min(1.0, tier.pressIntensity + smartBoost * 0.45)),
    compactness: Math.max(0.22, Math.min(1.0, tier.compactness + smartBoost * 0.4)),
    counterAggression: Math.max(0.15, Math.min(1.0, tier.counterAggression + ovrAdj)),
    leadProtectBias: Math.max(0.1, Math.min(1.0, tier.leadProtectBias)),
    shotDiscipline: Math.max(0.18, Math.min(1.0, tier.shotDiscipline + smartBoost * 0.45)),
    errorPunish: Math.max(0.12, Math.min(1.0, tier.errorPunish + smartBoost * 0.45)),
    passErrScale: Math.max(0.25, tier.passErrScale * (1 - ovrAdj * 0.8)),
    passMistakeChance: tier.passMistakeChance,
    passRateScale: tier.passRateScale,
    shotTimingRate: 1.85 + smart * 2.95,
    shotFinishingShift: tier.shotFinishingShift,
    shotCornerAimScale: tier.shotCornerAimScale,
    markTightnessBase: Math.max(0.24, Math.min(0.98, tier.markTightnessBase + smartBoost * 0.25)),
    allowDoublePress: tier.allowDoublePress,
    duelBias: tier.duelBias,
    reactionAccel: tier.reactionAccel,
    tackleSlideRate: tier.tackleSlideRate,
    pressRate: 1.8 + tier.pressIntensity * 4.5,
    gkReactMult,
    gkLevel,
  };
}

// Module-level reusable math objects (zero GC inside animation loop)
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camSmoothLook = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _netStepResult: NetContainmentStepResult = {
  hitSurface: 'none',
  impactSpeed: 0,
  impactX: 0,
  impactY: 0,
  impactZ: 0,
  preVx: 0,
  preVy: 0,
  preVz: 0,
};

function shortestAngleDiff(current: number, target: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

function lerpAngle(current: number, target: number, alpha: number): number {
  return current + shortestAngleDiff(current, target) * alpha;
}

function toRetroPosLabel(pos: Player['primaryPosition']): 'GK' | 'DF' | 'MF' | 'FW' {
  if (pos === 'GOL') return 'GK';
  if (pos === 'ZAG' || pos === 'LD' || pos === 'LE') return 'DF';
  if (pos === 'VOL' || pos === 'MC' || pos === 'MEI') return 'MF';
  return 'FW';
}

function toShortPlayerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 12);
  const last = parts[parts.length - 1];
  if (last.length >= 4) return last.slice(0, 12);
  return `${parts[0][0]}. ${last}`.slice(0, 13);
}

function readAttr(p: Player): CachedAttrs {
  const ovr = p.overall || 70;
  return {
    pace: p.attributes?.physical?.pace ?? ovr,
    stamina: p.attributes?.physical?.stamina ?? ovr,
    strength: p.attributes?.physical?.strength ?? ovr,
    agility: p.attributes?.physical?.agility ?? ovr,
    passing: p.attributes?.technical?.passing ?? ovr,
    crossing: p.attributes?.technical?.crossing ?? ovr,
    finishing: p.attributes?.technical?.finishing ?? ovr,
    dribbling: p.attributes?.technical?.dribbling ?? ovr,
    marking: p.attributes?.technical?.marking ?? ovr,
    goalkeeping: p.attributes?.technical?.goalkeeping ?? ovr,
    vision: p.attributes?.mental?.vision ?? ovr,
    positioning: p.attributes?.mental?.positioning ?? ovr,
    composure: p.attributes?.mental?.composure ?? ovr,
  };
}

const SKIN_TONES = ['#f2c49e', '#dea378', '#bd7d55', '#925c3a', '#643d25'];

function pickSkinTone(playerId: string): string {
  let hash = 0;
  for (let i = 0; i < playerId.length; i++) {
    hash = (hash * 31 + playerId.charCodeAt(i)) | 0;
  }
  return SKIN_TONES[Math.abs(hash) % SKIN_TONES.length];
}

function getFormationOffset(
  index: number,
  player: Player,
  tactics?: TacticsConfig
): [number, number] {
  if (index === 0) {
    return [-49.5, 0];
  }
  const slot = tactics?.starters?.find((s) => s.playerId === player.id);
  if (slot) {
    // Outfield players stay between -4.5 and -43.5 so nobody sits in goal
    const clampedFx = Math.max(-43.5, Math.min(-4.5, -4.5 - ((slot.y - 12) / 80) * 40));
    const clampedFz = Math.max(-29.5, Math.min(29.5, (slot.x - 50) * 0.58));
    return [clampedFx, clampedFz];
  }
  return FORMATION_OFFSETS[index] || [-15, 0];
}

function formatRetroHalfClock(
  phase: PlayableMatchPhase,
  minute: number,
  addedMin: number,
  elapsedHalfSec: number
): string {
  const prefix =
    phase === 'H2' || phase === 'H2_ADDED' || phase === 'HT'
      ? '2ºT'
      : phase === 'ET1' || phase === 'ET_PRE'
        ? 'PR1'
        : phase === 'ET2' || phase === 'ET_HT'
          ? 'PR2'
          : '1ºT';

  const baseMin =
    phase === 'H2' || phase === 'H2_ADDED'
      ? 45
      : phase === 'ET1'
        ? 90
        : phase === 'ET2'
          ? 105
          : 0;
  const displayMin = Math.max(baseMin, minute);
  const secs = Math.floor(elapsedHalfSec % 60);
  const addedTag =
    (phase === 'H1_ADDED' || phase === 'H2_ADDED') && addedMin > 0 ? `+${addedMin}` : '';
  return `${prefix} ${displayMin}${addedTag}:${secs.toString().padStart(2, '0')}`;
}

export const Match3DEngine: React.FC<Match3DEngineProps> = React.memo(({
  homeClub,
  awayClub,
  controlledSide,
  homeKit,
  awayKit,
  homeLineup,
  awayLineup,
  homeTactics,
  awayTactics,
  mentality,
  phase,
  isPaused,
  minute,
  addedMinute = 0,
  homeGoals,
  awayGoals,
  isFullscreen,
  hidePreMatchOverlay = false,
  disableInput = false,
  homeInitialDir = 1,
  initialKickoffTeam = 'home',
  refereeStrictness = 5,
  sentOffPlayerIds,
  possessionHome = 50,
  possessionAway = 50,
  lastGoalSide = null,
  subsUsed = 0,
  maxSubs = 5,
  coinTossInfo,
  onToggleFullscreen,
  onOpenQuickSub,
  onStartMatch,
  onPressStartFromWait,
  onPauseToggle,
  onChangeMentality,
  onMinuteAdvance,
  onEnterAddedTime,
  onAddedMinuteTick,
  onEventTrigger,
  onTelemetryDelta,
  onLiveStaminaUpdate,
  onOpenGamepadSettings,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement>(null);
  const initialSettings = useRef(loadGameSettings());

  const [cameraMode, setCameraMode] = useState<MatchCameraMode>(initialSettings.current.matchCamera);
  const [goalBanner, setGoalBanner] = useState<{
    clubName: string;
    scorer: string;
    assist?: string;
    minute: number;
    color: string;
  } | null>(null);
  const [ruleBanner, setRuleBanner] = useState<RuleBannerState | null>(null);
  const [homePlate, setHomePlate] = useState<PlayerPlateHud | null>(null);
  const [awayPlate, setAwayPlate] = useState<PlayerPlateHud | null>(null);
  const [retroClock, setRetroClock] = useState<string>('1ºT 0:00');
  const [shotCharge, setShotCharge] = useState(0);
  const [freeKickAimHud, setFreeKickAimHud] = useState<{
    sideLabel: string;
    heightLabel: string;
  } | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(!initialSettings.current.sfxEnabled);
  const [musicMuted, setMusicMuted] = useState(!initialSettings.current.musicEnabled);
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [gamepadName, setGamepadName] = useState('');
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    homeClub,
    awayClub,
    controlledSide,
    homeLineup,
    awayLineup,
    homeTactics,
    awayTactics,
    mentality,
    phase,
    isPaused,
    disableInput,
    homeInitialDir,
    initialKickoffTeam,
    minute,
    addedMinute,
    homeGoals,
    awayGoals,
    cameraMode,
    refereeStrictness,
    sentOffPlayerIds,
    coinTossInfo,
    onPressStartFromWait,
    onPauseToggle,
    onChangeMentality,
    onMinuteAdvance,
    onEnterAddedTime,
    onAddedMinuteTick,
    onEventTrigger,
    onTelemetryDelta,
    onLiveStaminaUpdate,
  });
  propsRef.current = {
    homeClub,
    awayClub,
    controlledSide,
    homeLineup,
    awayLineup,
    homeTactics,
    awayTactics,
    mentality,
    phase,
    isPaused,
    disableInput,
    homeInitialDir,
    initialKickoffTeam,
    minute,
    addedMinute,
    homeGoals,
    awayGoals,
    cameraMode,
    refereeStrictness,
    sentOffPlayerIds,
    coinTossInfo,
    onPressStartFromWait,
    onPauseToggle,
    onChangeMentality,
    onMinuteAdvance,
    onEnterAddedTime,
    onAddedMinuteTick,
    onEventTrigger,
    onTelemetryDelta,
    onLiveStaminaUpdate,
  };

  // Virtual touch/click & keyboard & gamepad discrete action triggers
  const actionTriggerRef = useRef<{
    pass: boolean;
    cross: boolean;
    through: boolean;
    shoot: boolean;
    slideTackle: boolean;
    dribble: boolean;
    switchPlayer: boolean;
    gkRush: boolean;
    sprint: boolean;
    protect: boolean;
    finesse: boolean;
    supportMod: boolean;
    moveX: number;
    moveZ: number;
  }>({
    pass: false,
    cross: false,
    through: false,
    shoot: false,
    slideTackle: false,
    dribble: false,
    switchPlayer: false,
    gkRush: false,
    sprint: false,
    protect: false,
    finesse: false,
    supportMod: false,
    moveX: 0,
    moveZ: 0,
  });

  useEffect(() => {
    if (!goalBanner) return;
    const t = window.setTimeout(() => setGoalBanner(null), 3200);
    return () => window.clearTimeout(t);
  }, [goalBanner]);

  useEffect(() => {
    if (!ruleBanner) return;
    const t = window.setTimeout(() => setRuleBanner(null), 2200);
    return () => window.clearTimeout(t);
  }, [ruleBanner]);

  useEffect(() => {
    const checkPads = () => {
      if (!navigator.getGamepads) return;
      const pads = Array.from(navigator.getGamepads() || []);
      const first = pads.find((p) => Boolean(p && p.connected));
      setGamepadConnected(Boolean(first));
      setGamepadName(first ? first.id : '');
    };
    checkPads();
    window.addEventListener('gamepadconnected', checkPads);
    window.addEventListener('gamepaddisconnected', checkPads);
    return () => {
      window.removeEventListener('gamepadconnected', checkPads);
      window.removeEventListener('gamepaddisconnected', checkPads);
    };
  }, []);

  const lastKnownCamRef = useRef<MatchCameraMode>(initialSettings.current.matchCamera);

  const handleCycleCamera = (next?: MatchCameraMode) => {
    soundEngine.playTabSwitch();
    const order: MatchCameraMode[] = ['broadcast', 'wide', 'dynamic', 'end_to_end'];
    const chosen = next || order[(order.indexOf(cameraMode) + 1) % order.length];
    lastKnownCamRef.current = chosen;
    setCameraMode(chosen);
    const cur = loadGameSettings();
    saveGameSettings({ ...cur, matchCamera: chosen });
  };

  const handleToggleSfx = () => {
    const next = !sfxMuted;
    setSfxMuted(next);
    const cur = loadGameSettings();
    saveGameSettings({ ...cur, sfxEnabled: !next });
    soundEngine.refreshSettings();
  };

  const handleToggleMusic = () => {
    const nextMuted = !musicMuted;
    setMusicMuted(nextMuted);
    const cur = loadGameSettings();
    const updated = { ...cur, musicEnabled: !nextMuted };
    saveGameSettings(updated);
    soundEngine.syncSettings(updated);
    const curPhase = propsRef.current.phase;
    const isMenuOrBreak =
      curPhase === 'PRE' ||
      curPhase === 'PRE_PRESENTATION' ||
      curPhase === 'WAIT_START' ||
      curPhase === 'COIN_TOSS' ||
      curPhase === 'HT' ||
      curPhase === 'ET_PRE' ||
      curPhase === 'ET_HT' ||
      curPhase === 'FINISHED';
    if (!nextMuted && isMenuOrBreak) {
      soundEngine.unlockAndStartMusicIfEnabled();
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let settings = loadGameSettings();
    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = createConsoleRenderer(container, isSoftwareGl, settings.graphicsQuality);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b172c);
    scene.fog = new THREE.FogExp2(0x0b172c, 0.0011);

    const envTex = applyStudioEnvironment(renderer, scene);
    buildStadiumLighting(scene, isSoftwareGl, 'modern', settings.graphicsQuality);

    const stadium = buildFootballStadium({
      renderer,
      homePrimaryHex: homeKit.primaryColor,
      homeSecondaryHex: homeKit.secondaryColor,
      awayPrimaryHex: awayKit.primaryColor,
      homeShortName: homeClub.shortName,
      awayShortName: awayClub.shortName,
      stadiumLabel: homeClub.stadiumName || homeClub.name,
      quality: settings.graphicsQuality,
      isSoftwareGl,
      styleMode: 'modern',
    });
    scene.add(stadium.stadiumGroup);

    // Match Soccer Ball
    const ballTex = createSoccerBallTexture(renderer);
    const ballGeo = new THREE.SphereGeometry(0.25, 14, 10);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.45,
      metalness: 0.05,
    });
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.castShadow = !isSoftwareGl && settings.graphicsQuality === 'alta';
    ballMesh.position.set(0, 0.25, 0);
    scene.add(ballMesh);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 12),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.025;
    scene.add(ballShadow);

    // 3D PES-Style Shot & Free-Kick Directional Aiming Arrows (zero per-frame allocations)
    const createAimArrowRig = (colorHex: number, shaftWidth: number, headSize: number) => {
      const group = new THREE.Group();
      group.visible = false;
      const shaftGeo = new THREE.PlaneGeometry(shaftWidth, 1);
      shaftGeo.translate(0, -0.5, 0);
      shaftGeo.rotateX(-Math.PI / 2);
      const shaftMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const shaft = new THREE.Mesh(shaftGeo, shaftMat);
      group.add(shaft);

      const headShape = new THREE.Shape();
      headShape.moveTo(0, -headSize);
      headShape.lineTo(-headSize * 0.56, 0);
      headShape.lineTo(headSize * 0.56, 0);
      headShape.closePath();
      const headGeo = new THREE.ShapeGeometry(headShape);
      headGeo.rotateX(-Math.PI / 2);
      const headMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const head = new THREE.Mesh(headGeo, headMat);
      group.add(head);

      scene.add(group);
      return { group, shaft, head, shaftMat, headMat };
    };

    const shotAimRig = createAimArrowRig(0xfacc15, 0.22, 0.72);
    const fkAimRig = createAimArrowRig(0x38bdf8, 0.28, 0.92);

    const fkTargetGroup = new THREE.Group();
    fkTargetGroup.visible = false;
    const fkTargetRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const fkTargetRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.52, 22), fkTargetRingMat);
    fkTargetRing.rotation.y = Math.PI / 2;
    fkTargetGroup.add(fkTargetRing);
    const fkTargetDot = new THREE.Mesh(new THREE.CircleGeometry(0.16, 14), fkTargetRingMat);
    fkTargetDot.rotation.y = Math.PI / 2;
    fkTargetGroup.add(fkTargetDot);
    scene.add(fkTargetGroup);

    const fkArcPips: THREE.Mesh[] = [];
    for (let pIdx = 0; pIdx < 4; pIdx++) {
      const pip = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      );
      pip.visible = false;
      scene.add(pip);
      fkArcPips.push(pip);
    }

    // Shared Geometry/Material Pool for all 22 players (huge GPU/memory win!)
    const playerPool = createPlayerAssetPool(true);
    const actors: ActorState[] = [];

    const createFallbackPlayer = (team: 'home' | 'away', i: number): Player => ({
      id: `${team}_${i}`,
      name: `${team === 'home' ? homeClub.shortName : awayClub.shortName} ${i + 1}`,
      clubId: team === 'home' ? homeClub.id : awayClub.id,
      nationality: 'Brasil',
      age: 24,
      birthDate: '2002-01-01',
      heightCm: 179,
      preferredFoot: 'Direito',
      primaryPosition: i === 0 ? 'GOL' : 'MC',
      secondaryPositions: [],
      overall: 72,
      potential: 78,
      marketValue: 1000000,
      weeklySalary: 10000,
      contractEndYear: 2029,
      shirtNumber: i + 1,
      fitness: 95,
      morale: 80,
      injuryDaysLeft: 0,
      suspendedMatches: 0,
      squadRole: 'Titular',
      attributes: {
        technical: {
          passing: 72,
          finishing: 70,
          dribbling: 72,
          marking: 70,
          crossing: 70,
          goalkeeping: i === 0 ? 74 : 25,
        },
        physical: { pace: 74, stamina: 75, strength: 72, agility: 74 },
        mental: { vision: 72, positioning: 72, composure: 72, workRate: 74 },
      },
      personality: {
        leadership: 65,
        professionalism: 70,
        discipline: 70,
        ambition: 70,
        loyalty: 70,
        temperament: 70,
      },
      isGenerated: true,
    });

    const normalizeTeamEleven = (team: 'home' | 'away', rawLineup: Player[]): Player[] => {
      const unique: Player[] = [];
      const seen = new Set<string>();
      for (let i = 0; i < rawLineup.length; i++) {
        const pl = rawLineup[i];
        if (pl && !seen.has(pl.id)) {
          seen.add(pl.id);
          unique.push(pl);
        }
      }
      const gk = unique.find((p) => p.primaryPosition === 'GOL') || unique[0] || createFallbackPlayer(team, 0);
      const outfield = unique.filter((p) => p.id !== gk.id && p.primaryPosition !== 'GOL');
      const extraGks = unique.filter((p) => p.id !== gk.id && p.primaryPosition === 'GOL');
      const result: Player[] = [gk, ...outfield, ...extraGks].slice(0, 11);
      while (result.length < 11) {
        result.push(createFallbackPlayer(team, result.length));
      }
      return result;
    };

    const colorDist = (hexA: string, hexB: string): number => {
      const a = hexA.replace('#', '');
      const b = hexB.replace('#', '');
      if (a.length !== 6 || b.length !== 6) return 999;
      return (
        Math.abs(parseInt(a.slice(0, 2), 16) - parseInt(b.slice(0, 2), 16)) +
        Math.abs(parseInt(a.slice(2, 4), 16) - parseInt(b.slice(2, 4), 16)) +
        Math.abs(parseInt(a.slice(4, 6), 16) - parseInt(b.slice(4, 6), 16))
      );
    };

    const pickNonClashingColor = (candidates: string[], avoid: string[]): string => {
      let best = candidates[0];
      let bestMin = -1;
      for (const cand of candidates) {
        const minDist = avoid.reduce((acc, av) => Math.min(acc, colorDist(cand, av)), 999);
        if (minDist >= 180) return cand;
        if (minDist > bestMin) {
          bestMin = minDist;
          best = cand;
        }
      }
      return best;
    };

    const homeGkColor = pickNonClashingColor(
      ['#f59e0b', '#10b981', '#a855f7', '#38bdf8', '#ec4899'],
      [homeKit.primaryColor, homeKit.secondaryColor, awayKit.primaryColor, awayKit.secondaryColor]
    );
    const awayGkColor = pickNonClashingColor(
      ['#38bdf8', '#a855f7', '#f97316', '#10b981', '#f59e0b'],
      [
        homeKit.primaryColor,
        homeKit.secondaryColor,
        awayKit.primaryColor,
        awayKit.secondaryColor,
        homeGkColor,
      ]
    );
    const refereeShirtColor = pickNonClashingColor(
      ['#111827', '#facc15', '#38bdf8', '#f43f5e'],
      [homeKit.primaryColor, awayKit.primaryColor, homeGkColor, awayGkColor]
    );

    const spawnTeam = (
      team: 'home' | 'away',
      lineup: Player[],
      kit: KitDesign,
      tactics?: TacticsConfig
    ) => {
      const sign = team === 'home' ? 1 : -1;
      const eleven = normalizeTeamEleven(team, lineup);
      const gkColor = team === 'home' ? homeGkColor : awayGkColor;
      const gkTrim = '#0f172a';
      for (let i = 0; i < 11; i++) {
        const player = eleven[i];
        // Strictly ONE goalkeeper per team (always slot 0!)
        const isGk = i === 0;
        const defaultShorts =
          kit.primaryColor.toLowerCase() === '#ffffff' || kit.primaryColor.toLowerCase() === '#f8fafc'
            ? kit.secondaryColor
            : '#f8fafc';
        const mesh = buildArticulatedPlayer({
          primaryColor: isGk ? gkColor : kit.primaryColor,
          secondaryColor: isGk ? gkTrim : kit.secondaryColor,
          accentColor: isGk ? '#f8fafc' : kit.accentColor || kit.secondaryColor,
          kitPattern: isGk ? 'solid' : kit.pattern,
          shirtNumber: player.shirtNumber ?? i + 1,
          playerId: player.id,
          clubId: kit.clubId,
          shortsColor: isGk ? '#1f2937' : kit.shortsColor || defaultShorts,
          shortsTrimColor: isGk ? '#e2e8f0' : kit.shortsTrimColor,
          socksColor: isGk ? '#111827' : kit.socksColor || kit.primaryColor,
          socksTrimColor: isGk ? gkColor : kit.socksTrimColor || kit.secondaryColor,
          collarColor: isGk ? '#0f172a' : kit.collarColor,
          collarStyle: isGk ? 'crew' : kit.collarStyle,
          sleeveColor: isGk ? gkColor : kit.sleeveColor,
          cuffColor: isGk ? '#f8fafc' : kit.cuffColor,
          sponsorText: isGk ? undefined : kit.sponsorText,
          sponsorColor: isGk ? undefined : kit.sponsorColor,
          skinTone: pickSkinTone(player.id),
          isGoalkeeper: isGk,
          scale: 1.04,
          castShadow: !isSoftwareGl && settings.graphicsQuality === 'alta',
          retroPs1: true,
          pool: playerPool,
        });
        const [bx, bz] = getFormationOffset(i, player, tactics);
        const homeX = bx * sign;
        const homeZ = bz * sign;
        mesh.group.position.set(homeX, 0, homeZ);
        mesh.group.rotation.y = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(mesh.group);
        actors.push({
          team,
          index: i,
          player,
          attrs: readAttr(player),
          mesh,
          x: homeX,
          z: homeZ,
          vx: 0,
          vz: 0,
          facing: sign > 0 ? Math.PI / 2 : -Math.PI / 2,
          baseFx: bx,
          baseFz: bz,
          homeX,
          homeZ,
          isGk,
          stamina: Math.max(0.55, Math.min(1, (player.fitness || 92) / 100)),
          maxStamina: Math.max(0.55, Math.min(1, (player.fitness || 92) / 100)),
          tackleCooldown: 0,
          stumbleTimer: 0,
          turnLean: 0,
          slideTimer: 0,
          slideDirX: 0,
          slideDirZ: 0,
          slideResolved: false,
          dribbleTimer: 0,
          dribbleCooldown: 0,
          skillKind: null,
          isShielding: false,
          oneTwoRunTimer: 0,
          touchPhase: Math.random() * Math.PI * 2,
          diveTimer: 0,
          diveDirZ: 0,
          diveHeight: 0,
          celebrateTimer: 0,
          frustrateTimer: 0,
          stridePhase: Math.random() * Math.PI * 2,
          kickAnimTimer: 0,
          kickAnimKind: 'pass',
          kickFoot: player.preferredFoot === 'Esquerdo' ? -1 : 1,
          celebrationKind: (player.id.charCodeAt(0) + i) % 4,
          yellowCards: 0,
          sentOff: false,
          walkOffTimer: 0,
        });
      }
    };

    spawnTeam('home', homeLineup, homeKit, homeTactics);
    spawnTeam('away', awayLineup, awayKit, awayTactics);

    // 3D Match Referee Mesh (visible during wait, coin toss, and live play with whistle & cards)
    const refereeTrim = refereeShirtColor === '#111827' ? '#facc15' : '#0f172a';
    const refereeMesh = buildArticulatedPlayer({
      primaryColor: refereeShirtColor,
      secondaryColor: refereeTrim,
      accentColor: refereeTrim,
      collarColor: refereeTrim,
      collarStyle: 'polo',
      sleeveColor: refereeShirtColor,
      cuffColor: refereeTrim,
      kitPattern: 'solid',
      playerId: 'match_referee',
      shortsColor: '#0f172a',
      socksColor: '#0f172a',
      socksTrimColor: refereeTrim,
      isGoalkeeper: false,
      isReferee: true,
      scale: 1.03,
      castShadow: !isSoftwareGl && settings.graphicsQuality === 'alta',
      retroPs1: true,
      pool: playerPool,
    });
    refereeMesh.ringIndicator.visible = false;
    refereeMesh.headMarker.visible = false;
    refereeMesh.group.position.set(0, 0, -2.8);
    scene.add(refereeMesh.group);
    const refereeState = {
      x: 0,
      z: -2.8,
      stride: 0,
      actionTimer: 0,
      actionKind: 'none' as 'none' | 'whistle' | 'yellow' | 'red',
      focusX: 0,
      focusZ: 0,
    };

    const coinMesh = createCoinTossMesh(renderer);
    coinMesh.visible = false;
    scene.add(coinMesh);

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 960) / (container.clientHeight || 540),
      0.5,
      500
    );
    camera.position.set(0, 26, 42);
    _camSmoothLook.set(0, 0.8, 0);
    camera.lookAt(_camSmoothLook);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Offscreen static pitch cache for classic PES 2 translucent radar
    const radarBgCanvas = document.createElement('canvas');
    radarBgCanvas.width = 136;
    radarBgCanvas.height = 88;
    {
      const rctx = radarBgCanvas.getContext('2d');
      if (rctx) {
        const w = radarBgCanvas.width;
        const h = radarBgCanvas.height;
        const pad = 4;
        const pw = w - pad * 2;
        const ph = h - pad * 2;
        rctx.fillStyle = 'rgba(5, 16, 14, 0.64)';
        rctx.fillRect(0, 0, w, h);
        rctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
        rctx.lineWidth = 1.25;
        rctx.strokeRect(pad, pad, pw, ph);
        rctx.beginPath();
        rctx.moveTo(w / 2, pad);
        rctx.lineTo(w / 2, h - pad);
        rctx.stroke();
        rctx.beginPath();
        rctx.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
        rctx.stroke();
        const boxW = pw * (16.5 / 105);
        const boxH = ph * (40.3 / 68);
        rctx.strokeRect(pad, h / 2 - boxH / 2, boxW, boxH);
        rctx.strokeRect(w - pad - boxW, h / 2 - boxH / 2, boxW, boxH);
      }
    }

    const ball = {
      x: 0,
      y: 0.25,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spinAccelPerp: 0,
      owner: null as ActorState | null,
      lastTouchTeam: 'home' as 'home' | 'away',
      lastTouchPlayer: homeLineup[9]?.name || homeClub.shortName,
      assistPlayer: undefined as string | undefined,
      pickupLock: 0,
      isShotFlight: false,
      intendedReceiverId: null as string | null,
      passTargetX: 0,
      passTargetZ: 0,
      passKind: null as 'ground' | 'lofted' | 'through' | 'cross' | 'shot' | null,
      offsideTeam: null as 'home' | 'away' | null,
      offsideFlaggedIds: new Set<string>(),
      offsideSpotX: 0,
      offsideSpotZ: 0,
    };

    let playMode: EnginePlayMode = 'LIVE';
    let setPieceState: {
      kind: SetPieceKind;
      team: 'home' | 'away';
      taker: ActorState | null;
      spotX: number;
      spotZ: number;
      timer: number;
      autoAiDelay: number;
    } = {
      kind: 'kickoff',
      team: 'home',
      taker: null,
      spotX: 0,
      spotZ: 0,
      timer: 0,
      autoAiDelay: 0.85,
    };

    let celebrationState: {
      timer: number;
      scorer: ActorState | null;
      scoringSide: 'home' | 'away';
      goalSideSign: -1 | 1;
      spotX: number;
      spotZ: number;
    } = {
      timer: 0,
      scorer: null,
      scoringSide: 'home',
      goalSideSign: 1,
      spotX: 0,
      spotZ: 0,
    };

    let userControlledIdx = 9;
    let shotCharging = false;
    let shotChargeVal = 0;
    let lastShownShotCharge = 0;
    let shotChargeFinesse = false;
    let fkAimZNorm = 0;
    let fkLoftBias = 0;
    let lastFkHudKey = '';
    let elapsedHalfSec = 0;
    let addedElapsedSec = 0;
    let addedTotalMins = 2;
    let lastAddedMinEmitted = 0;
    let extraStoppageHoldSec = 0;
    let periodEndPending = false;
    let stoppageCount = 0;
    let lastSimMinuteEmitted = 0;
    let telemetryAccumulator = 0;
    let hudAccumulator = 0;
    let staminaSyncAccumulator = 0;
    let radarAccumulator = 0;
    let settingsAccumulator = 0;
    let prevPhase = propsRef.current.phase;
    let whistlePlayed = false;
    let lastClockStr = '';
    let lastHomePlateKey = '';
    let lastAwayPlateKey = '';
    let aiCounterTimer = 0;
    let prevPossessionTeam: 'home' | 'away' | null = null;
    const pendingInputBuffer: {
      action: 'pass' | 'cross' | 'through' | 'shoot' | null;
      finesse?: boolean;
      supportMod?: boolean;
      expiresAt: number;
    } = { action: null, expiresAt: 0 };

    // Gamepad edge-detection, right-stick PES skill trigger & keyboard ramp state
    const prevPadButtons: boolean[] = [];
    let padShotHeld = false;
    let prevStartBtnDown = false;
    let prevWaitConfirmDown = false;
    let rightStickSkillCooldown = 0;
    let kbSprintHoldRamp = 0;
    let waitEnterTime = performance.now();

    const halfDurationRealSec = (settings.matchDurationMinutes * 60) / 2;
    const emitLiveStamina = () => {
      if (!propsRef.current.onLiveStaminaUpdate) return;
      const map: Record<string, number> = {};
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        map[a.player.id] = Math.round(a.stamina * 100);
      }
      propsRef.current.onLiveStaminaUpdate(map);
    };
    let homeAiProfile = computeTeamAiProfile(
      homeClub,
      homeLineup,
      propsRef.current.controlledSide === 'home' ? 'normal' : settings.matchDifficulty
    );
    let awayAiProfile = computeTeamAiProfile(
      awayClub,
      awayLineup,
      propsRef.current.controlledSide === 'away' ? 'normal' : settings.matchDifficulty
    );
    let lastDiffSetting = settings.matchDifficulty;
    let lastControlledSide = propsRef.current.controlledSide;

    const computeActorFatigue = (actor: ActorState, matchMin: number): number => {
      if (matchMin <= 20 && actor.stamina >= 0.52) return 0;
      const timeGate = matchMin <= 20 ? 0.12 : Math.min(1, (matchMin - 20) / 52);
      const stamDeficit = Math.max(0, 0.88 - actor.stamina) / 0.88;
      return Math.max(0, Math.min(0.85, stamDeficit * (0.28 + 0.72 * timeGate)));
    };

    const triggerRefereeAction = (
      kind: 'whistle' | 'yellow' | 'red',
      fx: number,
      fz: number,
      dur = 1.8
    ) => {
      refereeState.actionKind = kind;
      refereeState.actionTimer = dur;
      refereeState.focusX = fx;
      refereeState.focusZ = fz;
      setRefereeCard(refereeMesh, kind === 'yellow' ? 'yellow' : kind === 'red' ? 'red' : 'none');
    };

    const updateRefereeVisual = (dt: number, trackPlay: boolean) => {
      if (refereeState.actionTimer > 0) {
        refereeState.actionTimer = Math.max(0, refereeState.actionTimer - dt);
        const fdx = refereeState.focusX - refereeState.x;
        const fdz = refereeState.focusZ - refereeState.z;
        const fd = Math.hypot(fdx, fdz);
        if (fd > 4.2 && trackPlay) {
          const rSpd = Math.min(7.2, fd * 2.4);
          refereeState.x += (fdx / fd) * rSpd * dt;
          refereeState.z += (fdz / fd) * rSpd * dt;
          refereeState.stride += dt * rSpd * 2.1;
          const rSin = Math.sin(refereeState.stride);
          refereeMesh.leftLeg.rotation.x = rSin * 0.45;
          refereeMesh.rightLeg.rotation.x = -rSin * 0.45;
          refereeMesh.leftKnee.rotation.x = Math.max(0.08, -rSin * 0.5 + 0.15);
          refereeMesh.rightKnee.rotation.x = Math.max(0.08, rSin * 0.5 + 0.15);
        } else {
          refereeMesh.leftLeg.rotation.x *= 0.8;
          refereeMesh.rightLeg.rotation.x *= 0.8;
          refereeMesh.leftKnee.rotation.x = 0.08;
          refereeMesh.rightKnee.rotation.x = 0.08;
        }
        refereeMesh.group.rotation.y = Math.atan2(fdx, fdz);
        if (refereeState.actionKind === 'yellow' || refereeState.actionKind === 'red') {
          refereeMesh.rightArm.rotation.set(-2.9, 0, -0.18);
          refereeMesh.leftArm.rotation.set(-0.35, 0, 0.15);
          refereeMesh.rightElbow.rotation.x = -0.12;
          refereeMesh.leftElbow.rotation.x = -0.45;
        } else {
          refereeMesh.rightArm.rotation.set(-1.55, 0, 0.25);
          refereeMesh.leftArm.rotation.set(-1.2, 0, -0.2);
          refereeMesh.rightElbow.rotation.x = -0.75;
          refereeMesh.leftElbow.rotation.x = -0.55;
        }
        if (refereeState.actionTimer <= 0) {
          refereeState.actionKind = 'none';
          setRefereeCard(refereeMesh, 'none');
          refereeMesh.rightArm.rotation.set(0, 0, 0);
          refereeMesh.leftArm.rotation.set(0, 0, 0);
          refereeMesh.rightElbow.rotation.x = -0.2;
          refereeMesh.leftElbow.rotation.x = -0.2;
        }
      } else if (trackPlay) {
        let targetRefX = Math.max(-44, Math.min(44, ball.x * 0.8 - 5.2));
        let targetRefZ = Math.max(-29, Math.min(29, ball.z * 0.65 - 9.2));
        const distBallRef = Math.hypot(ball.x - refereeState.x, ball.z - refereeState.z);
        if (distBallRef < 2.6) {
          const awayX = (refereeState.x - ball.x) / (distBallRef || 1);
          const awayZ = (refereeState.z - ball.z) / (distBallRef || 1);
          targetRefX = refereeState.x + awayX * 4.0;
          targetRefZ = refereeState.z + awayZ * 4.0;
        }
        const rdx = targetRefX - refereeState.x;
        const rdz = targetRefZ - refereeState.z;
        const rd = Math.hypot(rdx, rdz);
        if (rd > 0.6) {
          const rSpd = Math.min(6.6, rd * 2.2);
          refereeState.x += (rdx / rd) * rSpd * dt;
          refereeState.z += (rdz / rd) * rSpd * dt;
          refereeState.stride += dt * rSpd * 2.0;
          const rSin = Math.sin(refereeState.stride);
          const rSwing = rSin * 0.55;
          refereeMesh.leftLeg.rotation.x = rSwing;
          refereeMesh.rightLeg.rotation.x = -rSwing;
          refereeMesh.leftKnee.rotation.x = Math.max(0.08, -rSin * 0.6 + 0.16);
          refereeMesh.rightKnee.rotation.x = Math.max(0.08, rSin * 0.6 + 0.16);
          refereeMesh.leftArm.rotation.set(-rSwing * 0.6, 0, 0);
          refereeMesh.rightArm.rotation.set(rSwing * 0.6, 0, 0);
          refereeMesh.leftElbow.rotation.x = -0.5;
          refereeMesh.rightElbow.rotation.x = -0.5;
          refereeMesh.group.rotation.y = Math.atan2(ball.x - refereeState.x, ball.z - refereeState.z);
        } else {
          refereeMesh.leftLeg.rotation.x *= 0.85;
          refereeMesh.rightLeg.rotation.x *= 0.85;
          refereeMesh.leftKnee.rotation.x = 0.08;
          refereeMesh.rightKnee.rotation.x = 0.08;
          refereeMesh.leftArm.rotation.x *= 0.85;
          refereeMesh.rightArm.rotation.x *= 0.85;
          refereeMesh.leftElbow.rotation.x = -0.22;
          refereeMesh.rightElbow.rotation.x = -0.22;
          refereeMesh.group.rotation.y = Math.atan2(ball.x - refereeState.x, ball.z - refereeState.z);
        }
      }
      refereeMesh.group.position.set(refereeState.x, 0, refereeState.z);
    };

    const keys = new Set<string>();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
      ) {
        return;
      }
      const curPhase = propsRef.current.phase;
      const k = e.key === ' ' ? ' ' : e.key.toLowerCase();
      const kb = settings.keyboardBindings || DEFAULT_KEYBOARD_BINDINGS;

      if (curPhase === 'WAIT_START') {
        if (k === ' ' || k === 'enter' || k === 'x') {
          e.preventDefault();
          if (!e.repeat && performance.now() - waitEnterTime > 320) {
            propsRef.current.onPressStartFromWait?.();
          }
        }
        return;
      }

      if (propsRef.current.disableInput) return;

      keys.add(k);
      if (k === 'v') {
        handleCycleCamera();
      } else if (k === kb.pause.toLowerCase() && !e.repeat) {
        propsRef.current.onPauseToggle();
      } else if (k === '1') {
        propsRef.current.onChangeMentality('Defensivo');
      } else if (k === '2') {
        propsRef.current.onChangeMentality('Equilibrado');
      } else if (k === '3') {
        propsRef.current.onChangeMentality('Ofensivo');
      } else if (settings.preferredInput !== 'gamepad') {
        if (k === kb.shoot.toLowerCase() && !e.repeat) {
          if (
            (ball.owner && ball.owner.team === propsRef.current.controlledSide) ||
            (playMode === 'SET_PIECE' &&
              setPieceState.team === propsRef.current.controlledSide &&
              (setPieceState.kind === 'penalty' || setPieceState.kind === 'free_kick'))
          ) {
            shotCharging = true;
            shotChargeVal = 0.06;
            shotChargeFinesse = keys.has(kb.finesse.toLowerCase());
          } else {
            actionTriggerRef.current.shoot = true;
          }
        } else if (k === kb.pass.toLowerCase() && !e.repeat) {
          actionTriggerRef.current.pass = true;
          actionTriggerRef.current.supportMod = keys.has(kb.switchPlayer.toLowerCase());
        } else if (k === kb.cross.toLowerCase() && !e.repeat) {
          actionTriggerRef.current.cross = true;
          actionTriggerRef.current.finesse = keys.has(kb.finesse.toLowerCase());
        } else if (k === kb.through.toLowerCase() && !e.repeat) {
          actionTriggerRef.current.through = true;
          actionTriggerRef.current.supportMod = keys.has(kb.switchPlayer.toLowerCase());
        } else if (k === kb.slideTackle.toLowerCase() && !e.repeat) {
          actionTriggerRef.current.slideTackle = true;
        } else if (k === kb.dribble.toLowerCase() && !e.repeat) {
          actionTriggerRef.current.dribble = true;
        } else if (k === kb.switchPlayer.toLowerCase() && !e.repeat) {
          actionTriggerRef.current.switchPlayer = true;
        } else if (
          k === 'enter' &&
          !e.repeat &&
          playMode === 'SET_PIECE' &&
          setPieceState.kind === 'kickoff' &&
          setPieceState.team === propsRef.current.controlledSide
        ) {
          actionTriggerRef.current.pass = true;
        }
      }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) {
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key === ' ' ? ' ' : e.key.toLowerCase();
      keys.delete(k);
      const kb = settings.keyboardBindings || DEFAULT_KEYBOARD_BINDINGS;
      if (k === kb.shoot.toLowerCase()) {
        if (shotCharging) {
          shotChargeFinesse = shotChargeFinesse || keys.has(kb.finesse.toLowerCase());
          actionTriggerRef.current.shoot = true;
          shotCharging = false;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const applyActorGkMaterial = (a: ActorState, asGk: boolean) => {
      const kit = a.team === 'home' ? homeKit : awayKit;
      const gkCol = a.team === 'home' ? homeGkColor : awayGkColor;
      const num = a.player.shirtNumber ?? a.index + 1;
      const pCol = asGk ? gkCol : kit.primaryColor;
      const sCol = asGk ? '#0f172a' : kit.secondaryColor;
      const aCol = asGk ? '#f8fafc' : kit.accentColor || kit.secondaryColor;
      const pat = asGk ? 'solid' : kit.pattern;
      const texExtras: JerseyTextureExtras = {
        clubId: asGk ? undefined : kit.clubId,
        collarColor: asGk ? '#0f172a' : kit.collarColor || aCol,
        collarStyle: asGk ? 'crew' : kit.collarStyle,
        sponsorText: asGk ? undefined : kit.sponsorText,
        sponsorColor: asGk ? undefined : kit.sponsorColor,
      };
      const jTex = playerPool.getJerseyTexture(
        pat,
        pCol,
        sCol,
        aCol,
        num,
        asGk,
        false,
        texExtras
      );
      const jKey = buildJerseyMaterialKey(
        pat,
        pCol,
        sCol,
        aCol,
        num,
        asGk,
        false,
        texExtras
      );
      a.mesh.torso.material = playerPool.getStdMat(
        jKey,
        () =>
          new THREE.MeshStandardMaterial({
            map: jTex,
            roughness: 0.72,
            metalness: 0.04,
          })
      );
    };

    const reassignGkOnExpulsion = (expelled: ActorState) => {
      if (!expelled.isGk) return;
      expelled.isGk = false;
      const candidate =
        actors.find((tm) => tm.team === expelled.team && !tm.sentOff && tm.player.primaryPosition === 'GOL') ||
        actors.find((tm) => tm.team === expelled.team && !tm.sentOff && (tm.index === 2 || tm.index === 3)) ||
        actors.find((tm) => tm.team === expelled.team && !tm.sentOff && !tm.isGk);
      if (candidate) {
        candidate.isGk = true;
        candidate.baseFx = -49.5;
        candidate.baseFz = 0;
        applyActorGkMaterial(candidate, true);
      }
    };

    const syncLiveSubstitutions = () => {
      const hList = propsRef.current.homeLineup;
      const aList = propsRef.current.awayLineup;
      const hTact = propsRef.current.homeTactics;
      const aTact = propsRef.current.awayTactics;
      const extSentOff = new Set(propsRef.current.sentOffPlayerIds || []);
      const homeTactGkId = hTact?.starters.find(
        (s) => s.assignedRole === 'GOL' && !extSentOff.has(s.playerId)
      )?.playerId;
      const awayTactGkId = aTact?.starters.find(
        (s) => s.assignedRole === 'GOL' && !extSentOff.has(s.playerId)
      )?.playerId;

      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const latest = a.team === 'home' ? hList[a.index] : aList[a.index];
        const teamTact = a.team === 'home' ? hTact : aTact;
        const tactGkId = a.team === 'home' ? homeTactGkId : awayTactGkId;

        if (latest && latest.id !== a.player.id && !a.sentOff) {
          a.player = latest;
          a.attrs = readAttr(latest);
          a.stamina = Math.max(0.75, Math.min(1, (latest.fitness || 92) / 100));
          a.maxStamina = a.stamina;
          a.stumbleTimer = 0;
          a.turnLean = 0;
          a.yellowCards = 0;
          a.sentOff = extSentOff.has(latest.id);
          a.walkOffTimer = 0;
          a.kickFoot = latest.preferredFoot === 'Esquerdo' ? -1 : 1;
          a.mesh.group.visible = !a.sentOff;
          const shouldBeGk = tactGkId ? latest.id === tactGkId : a.isGk;
          a.isGk = shouldBeGk;
          if (shouldBeGk) {
            a.baseFx = -49.5;
            a.baseFz = 0;
          } else {
            const [bx, bz] = getFormationOffset(a.index, latest, teamTact);
            a.baseFx = bx;
            a.baseFz = bz;
          }
          applyActorGkMaterial(a, shouldBeGk);
        } else if (extSentOff.has(a.player.id) && !a.sentOff) {
          a.sentOff = true;
          a.walkOffTimer = 0;
          a.mesh.group.visible = false;
          reassignGkOnExpulsion(a);
        }
      }

      // Sync explicit tactical 'GOL' role changes (e.g. outfielder improvised in goal after red card)
      for (const sideKey of ['home', 'away'] as const) {
        const tactGkId = sideKey === 'home' ? homeTactGkId : awayTactGkId;
        if (!tactGkId) continue;
        const teamTact = sideKey === 'home' ? hTact : aTact;
        const hasDesignated = actors.some(
          (ac) => ac.team === sideKey && !ac.sentOff && ac.player.id === tactGkId
        );
        if (!hasDesignated) continue;
        for (let i = 0; i < actors.length; i++) {
          const ac = actors[i];
          if (ac.team !== sideKey || ac.sentOff) continue;
          const shouldBeGk = ac.player.id === tactGkId;
          if (ac.isGk !== shouldBeGk) {
            ac.isGk = shouldBeGk;
            if (shouldBeGk) {
              ac.baseFx = -49.5;
              ac.baseFz = 0;
            } else {
              const [bx, bz] = getFormationOffset(ac.index, ac.player, teamTact);
              ac.baseFx = bx;
              ac.baseFz = bz;
            }
            applyActorGkMaterial(ac, shouldBeGk);
          }
        }
      }
    };

    const attackDirectionFor = (team: 'home' | 'away'): 1 | -1 => {
      const baseHomeDir = propsRef.current.homeInitialDir || 1;
      const p = propsRef.current.phase;
      const isSecondHalf = p === 'H2' || p === 'H2_ADDED' || p === 'ET2';
      const homeDir = isSecondHalf ? -baseHomeDir : baseHomeDir;
      return (team === 'home' ? homeDir : -homeDir) as 1 | -1;
    };

    const pickActiveTeamPlayer = (
      team: 'home' | 'away',
      nearX: number,
      nearZ: number,
      allowGk = false
    ): ActorState | null => {
      let best: ActorState | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.team !== team || a.sentOff) continue;
        if (!allowGk && a.isGk) continue;
        const d = Math.hypot(a.x - nearX, a.z - nearZ);
        if (d < bestDist) {
          bestDist = d;
          best = a;
        }
      }
      return best;
    };

    const resetBodyPose = (a: ActorState) => {
      a.mesh.bodyGroup.rotation.set(0, 0, 0);
      a.mesh.bodyGroup.position.set(0, 0, 0);
      a.mesh.headGroup.rotation.set(0, 0, 0);
      a.mesh.torso.rotation.set(0, 0, 0);
      a.mesh.torso.position.y = 1.13;
      a.mesh.leftArm.rotation.set(0, 0, 0);
      a.mesh.rightArm.rotation.set(0, 0, 0);
      a.mesh.leftElbow.rotation.set(0, 0, 0);
      a.mesh.rightElbow.rotation.set(0, 0, 0);
      a.mesh.leftLeg.rotation.set(0, 0, 0);
      a.mesh.rightLeg.rotation.set(0, 0, 0);
      a.mesh.leftKnee.rotation.set(0, 0, 0);
      a.mesh.rightKnee.rotation.set(0, 0, 0);
    };

    const setupWaitFormation = () => {
      const homeDir = attackDirectionFor('home');
      ball.owner = null;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      ball.x = 0;
      ball.y = 0.25;
      ball.z = 0;
      ballMesh.position.set(0, 0.25, 0);
      ballShadow.position.set(0, 0.025, 0);
      ballShadow.scale.setScalar(1);
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.sentOff) continue;
        resetBodyPose(a);
        const sign = a.team === 'home' ? homeDir : -homeDir;
        const tactics =
          a.team === 'home' ? propsRef.current.homeTactics : propsRef.current.awayTactics;
        const [bx, bz] = getFormationOffset(a.index, a.player, tactics);
        a.baseFx = bx;
        a.baseFz = bz;
        a.homeX = bx * sign;
        a.homeZ = bz * sign;
        a.x = a.homeX * 0.9;
        a.z = a.homeZ * 0.9;
        if (a.team === 'home') {
          a.x = homeDir > 0 ? Math.min(-1.6, a.x) : Math.max(1.6, a.x);
        } else {
          a.x = homeDir > 0 ? Math.max(1.6, a.x) : Math.min(-1.6, a.x);
        }
        a.vx = 0;
        a.vz = 0;
        a.facing = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
        a.mesh.group.position.set(a.x, 0, a.z);
        a.mesh.group.rotation.y = a.facing;
        a.mesh.ringIndicator.visible = false;
        a.mesh.headMarker.visible = false;
        setPlayerNameTag(a.mesh, '', false);
      }
      refereeState.x = 0;
      refereeState.z = -3.0;
      refereeState.actionTimer = 0;
      refereeState.actionKind = 'none';
      setRefereeCard(refereeMesh, 'none');
      refereeMesh.group.position.set(0, 0, -3.0);
      refereeMesh.group.rotation.y = 0;
    };

    const setupSetPiece = (
      kind: SetPieceKind,
      team: 'home' | 'away',
      spotX: number,
      spotZ: number,
      banner?: RuleBannerState
    ) => {
      const homeDir = attackDirectionFor('home');
      const attDir = attackDirectionFor(team);
      const cSide = propsRef.current.controlledSide;

      stoppageCount += 1;
      ball.owner = null;
      ball.vx = 0;
      ball.vy = 0;
      ball.vz = 0;
      ball.spinAccelPerp = 0;
      ball.isShotFlight = false;
      ball.intendedReceiverId = null;
      ball.passKind = null;
      ball.offsideTeam = null;
      ball.offsideFlaggedIds.clear();
      shotCharging = false;
      shotChargeVal = 0;
      shotChargeFinesse = false;

      if (banner) setRuleBanner(banner);

      if (kind === 'kickoff') {
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          resetBodyPose(a);
          const sign = a.team === 'home' ? homeDir : -homeDir;
          const tactics =
            a.team === 'home' ? propsRef.current.homeTactics : propsRef.current.awayTactics;
          const [bx, bz] = getFormationOffset(a.index, a.player, tactics);
          a.baseFx = bx;
          a.baseFz = bz;
          a.homeX = bx * sign;
          a.homeZ = bz * sign;
          a.x = a.homeX * 0.9;
          a.z = a.homeZ * 0.9;
          // Ensure every player starts in their own half
          if (a.team === 'home') {
            a.x = homeDir > 0 ? Math.min(-1.2, a.x) : Math.max(1.2, a.x);
          } else {
            a.x = homeDir > 0 ? Math.max(1.2, a.x) : Math.min(-1.2, a.x);
          }
          a.vx = 0;
          a.vz = 0;
          a.facing = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        const taker =
          actors.find((a) => a.team === team && a.index === 9 && !a.sentOff) ||
          pickActiveTeamPlayer(team, 0, 0, false);
        if (taker) {
          taker.x = -attDir * 0.55;
          taker.z = 0;
          taker.facing = attDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          ball.owner = taker;
          if (team === cSide) userControlledIdx = taker.index;
        }
        ball.x = 0;
        ball.y = 0.25;
        ball.z = 0;
        playMode = 'SET_PIECE';
        if (team === cSide && !banner) {
          setRuleBanner({
            title: 'SAÍDA DE BOLA',
            subtitle: 'Aperte Passe (✕ / J) para iniciar a jogada',
            tone: 'info',
          });
        }
        setPieceState = {
          kind: 'kickoff',
          team,
          taker,
          spotX: 0,
          spotZ: 0,
          timer: 0,
          autoAiDelay: 0.8,
        };
        return;
      }

      if (kind === 'penalty') {
        const goalX = attDir * PITCH_HALF_X;
        const penX = goalX - attDir * PEN_SPOT_OFFSET;
        const defTeam = team === 'home' ? 'away' : 'home';
        const taker =
          actors.find((a) => a.team === team && a.index === 9 && !a.sentOff) ||
          pickActiveTeamPlayer(team, penX, 0, false);
        const defGk = actors.find((a) => a.team === defTeam && a.isGk && !a.sentOff) || null;

        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          resetBodyPose(a);
          a.vx = 0;
          a.vz = 0;
          if (a === taker) {
            a.x = penX - attDir * 1.9;
            a.z = 0;
            a.facing = attDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          } else if (a === defGk) {
            a.x = goalX - attDir * 0.65;
            a.z = 0;
            a.facing = attDir > 0 ? -Math.PI / 2 : Math.PI / 2;
          } else if (a.isGk) {
            a.x = -attDir * (PITCH_HALF_X - 3);
            a.z = 0;
          } else {
            // Place everyone outside penalty box and arc
            a.x = penX - attDir * (10.5 + (a.index % 4) * 2.2);
            a.z = ((a.index % 5) - 2) * 5.2;
            a.facing = attDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          }
        }
        ball.x = penX;
        ball.y = 0.25;
        ball.z = 0;
        ball.owner = taker;
        if (team === cSide && taker) userControlledIdx = taker.index;
        playMode = 'SET_PIECE';
        setPieceState = {
          kind: 'penalty',
          team,
          taker,
          spotX: penX,
          spotZ: 0,
          timer: 0,
          autoAiDelay: team === cSide ? 8.0 : 1.5,
        };
        return;
      }

      if (kind === 'goal_kick') {
        const gk = actors.find((a) => a.team === team && a.isGk && !a.sentOff);
        const taker = gk || pickActiveTeamPlayer(team, spotX, spotZ, true);
        const clampedZ = Math.sign(spotZ || 1) * 4.2;
        const gkSpotX = -attDir * (PITCH_HALF_X - 5.4);

        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          resetBodyPose(a);
          a.vx = 0;
          a.vz = 0;
          if (a === taker) {
            a.x = gkSpotX - attDir * 0.9;
            a.z = clampedZ;
            a.facing = attDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          } else if (a.team !== team && Math.abs(a.x - -attDir * PITCH_HALF_X) < 18) {
            // Opponents must leave the penalty box on goal kick
            a.x = -attDir * (PITCH_HALF_X - 20.5);
          }
        }
        ball.x = gkSpotX;
        ball.y = 0.25;
        ball.z = clampedZ;
        ball.owner = taker;
        if (team === cSide && taker) userControlledIdx = taker.index;
        playMode = 'SET_PIECE';
        setPieceState = {
          kind: 'goal_kick',
          team,
          taker,
          spotX: gkSpotX,
          spotZ: clampedZ,
          timer: 0,
          autoAiDelay: team === cSide ? 2.6 : 1.0,
        };
        return;
      }

      if (kind === 'corner') {
        const cornerX = attDir * (PITCH_HALF_X - 0.55);
        const cornerZ = Math.sign(spotZ || 1) * (PITCH_HALF_Z - 0.55);
        const taker = pickActiveTeamPlayer(team, cornerX, cornerZ, false);
        const boxTargetX = attDir * (PITCH_HALF_X - 9.5);
        const defTeam = team === 'home' ? 'away' : 'home';

        let attIdx = 0;
        let defIdx = 0;
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          resetBodyPose(a);
          a.vx = 0;
          a.vz = 0;
          if (a === taker) {
            a.x = cornerX + attDir * 0.55;
            a.z = cornerZ + Math.sign(cornerZ) * 0.55;
            a.facing = Math.atan2(boxTargetX - a.x, 0 - a.z);
          } else if (a.team === team && !a.isGk) {
            if (a.index >= 2) {
              a.x = boxTargetX - attDir * ((attIdx % 3) * 3.2);
              a.z = ((attIdx % 4) - 1.5) * 4.2;
              a.facing = attDir > 0 ? Math.PI / 2 : -Math.PI / 2;
              attIdx++;
            }
          } else if (a.team === defTeam && !a.isGk) {
            a.x = attDir * (PITCH_HALF_X - 4.5 - (defIdx % 3) * 3.0);
            a.z = ((defIdx % 4) - 1.5) * 4.0;
            a.facing = attDir > 0 ? -Math.PI / 2 : Math.PI / 2;
            defIdx++;
          }
        }
        ball.x = cornerX;
        ball.y = 0.25;
        ball.z = cornerZ;
        ball.owner = taker;
        if (team === cSide && taker) userControlledIdx = taker.index;
        playMode = 'SET_PIECE';
        setPieceState = {
          kind: 'corner',
          team,
          taker,
          spotX: cornerX,
          spotZ: cornerZ,
          timer: 0,
          autoAiDelay: team === cSide ? 3.5 : 1.25,
        };
        return;
      }

      if (kind === 'throw_in') {
        const throwX = Math.max(-PITCH_HALF_X + 1.5, Math.min(PITCH_HALF_X - 1.5, spotX));
        const throwZ = Math.sign(spotZ || 1) * (PITCH_HALF_Z + 0.15);
        const taker = pickActiveTeamPlayer(team, throwX, throwZ, false);

        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          resetBodyPose(a);
          a.vx = 0;
          a.vz = 0;
          if (a === taker) {
            a.x = throwX;
            a.z = throwZ + Math.sign(throwZ) * 0.45;
            a.facing = throwZ > 0 ? Math.PI : 0;
          } else if (Math.hypot(a.x - throwX, a.z - throwZ) < 4.5 && a.team !== team) {
            a.z -= Math.sign(throwZ) * 4.0;
          }
        }
        ball.x = throwX;
        ball.y = 1.85;
        ball.z = throwZ;
        ball.owner = taker;
        if (team === cSide && taker) userControlledIdx = taker.index;
        playMode = 'SET_PIECE';
        setPieceState = {
          kind: 'throw_in',
          team,
          taker,
          spotX: throwX,
          spotZ: throwZ,
          timer: 0,
          autoAiDelay: team === cSide ? 3.0 : 1.05,
        };
        return;
      }

      // Free kick
      const fkX = Math.max(-PITCH_HALF_X + 3, Math.min(PITCH_HALF_X - 3, spotX));
      const fkZ = Math.max(-PITCH_HALF_Z + 2, Math.min(PITCH_HALF_Z - 2, spotZ));
      const taker = pickActiveTeamPlayer(team, fkX, fkZ, false);
      const wallDist = 9.5;
      let wallIdx = 0;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.sentOff) continue;
        resetBodyPose(a);
        a.vx = 0;
        a.vz = 0;
        if (a === taker) {
          a.x = fkX - attDir * 0.9;
          a.z = fkZ;
          a.facing = attDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else if (a.team !== team && !a.isGk) {
          const d = Math.hypot(a.x - fkX, a.z - fkZ);
          if (d < wallDist) {
            a.x = Math.max(
              -PITCH_HALF_X + 2,
              Math.min(PITCH_HALF_X - 2, fkX + attDir * wallDist)
            );
            a.z = Math.max(
              -PITCH_HALF_Z + 2,
              Math.min(PITCH_HALF_Z - 2, fkZ + (wallIdx - 1) * 1.1)
            );
            wallIdx++;
          }
        }
      }
      ball.x = fkX;
      ball.y = 0.25;
      ball.z = fkZ;
      ball.owner = taker;
      if (team === cSide && taker) userControlledIdx = taker.index;
      fkAimZNorm = Math.max(-0.82, Math.min(0.82, -Math.sign(fkZ || 1) * 0.42));
      fkLoftBias = 0;
      playMode = 'SET_PIECE';
      setPieceState = {
        kind: 'free_kick',
        team,
        taker,
        spotX: fkX,
        spotZ: fkZ,
        timer: 0,
        autoAiDelay: team === cSide ? 18.0 : 1.25,
      };
    };

    const kickBall = (
      shooter: ActorState,
      targetX: number,
      targetZ: number,
      speed: number,
      loft = 0,
      isShot = false,
      allowOffsideCheck = true,
      options?: {
        spinAccelPerp?: number;
        intendedReceiver?: ActorState | null;
        passKind?: 'ground' | 'lofted' | 'through' | 'cross' | 'shot';
      }
    ) => {
      const dx = targetX - ball.x;
      const dz = targetZ - ball.z;
      const dist = Math.hypot(dx, dz) || 1;
      const nx = dx / dist;
      const nz = dz / dist;

      // Offside snapshot at exact kick instant for forward passes/through balls/crosses
      ball.offsideFlaggedIds.clear();
      ball.offsideTeam = null;
      if (allowOffsideCheck && !isShot) {
        const attDir = attackDirectionFor(shooter.team);
        const oppTeam = shooter.team === 'home' ? 'away' : 'home';
        let furthestOpp = -Infinity;
        let secondOpp = -Infinity;
        for (let i = 0; i < actors.length; i++) {
          const opp = actors[i];
          if (opp.team !== oppTeam || opp.sentOff) continue;
          const proj = opp.x * attDir;
          if (proj > furthestOpp) {
            secondOpp = furthestOpp;
            furthestOpp = proj;
          } else if (proj > secondOpp) {
            secondOpp = proj;
          }
        }
        const ballProj = ball.x * attDir;
        const offsideLine = Math.max(0, Math.max(ballProj, secondOpp));
        for (let i = 0; i < actors.length; i++) {
          const tm = actors[i];
          if (tm.team !== shooter.team || tm.index === shooter.index || tm.sentOff || tm.isGk) {
            continue;
          }
          if (tm.x * attDir > offsideLine + 0.45) {
            ball.offsideFlaggedIds.add(tm.player.id);
          }
        }
        if (ball.offsideFlaggedIds.size > 0) {
          ball.offsideTeam = shooter.team;
        }
      }

      ball.owner = null;
      ball.pickupLock = isShot ? 0.16 : 0.18;
      ball.vx = nx * speed;
      ball.vz = nz * speed;
      ball.vy = loft;
      ball.spinAccelPerp = options?.spinAccelPerp ?? 0;
      ball.isShotFlight = isShot;
      ball.intendedReceiverId = !isShot && options?.intendedReceiver ? options.intendedReceiver.player.id : null;
      ball.passTargetX = targetX;
      ball.passTargetZ = targetZ;
      ball.passKind = isShot ? 'shot' : (options?.passKind ?? 'ground');
      ball.assistPlayer =
        ball.lastTouchTeam === shooter.team && ball.lastTouchPlayer !== shooter.player.name
          ? ball.lastTouchPlayer
          : undefined;
      ball.lastTouchTeam = shooter.team;
      ball.lastTouchPlayer = shooter.player.name;
      shooter.facing = Math.atan2(nx, nz);
      shooter.kickAnimTimer = isShot ? 0.36 : 0.26;
      shooter.kickAnimKind = isShot ? 'shoot' : options?.passKind === 'cross' ? 'cross' : 'pass';

      soundEngine.playKick(isShot ? 0.95 : 0.55);

      if (isShot) {
        const goalTargetX = attackDirectionFor(shooter.team) * PITCH_HALF_X;
        const projectedZ =
          ball.z +
          (nz / (Math.abs(nx) > 0.05 ? Math.abs(nx) : 0.05)) *
            Math.abs(goalTargetX - ball.x) *
            Math.sign(nx);
        const onTarget = Math.abs(projectedZ) <= GOAL_HALF_Z + 0.65;
        if (onTarget && Math.abs(goalTargetX - ball.x) < 32) {
          soundEngine.playCrowdReaction('anticipation');
        }
        propsRef.current.onTelemetryDelta({
          shotSide: shooter.team,
          onTarget,
        });
      } else if (options?.intendedReceiver) {
        propsRef.current.onTelemetryDelta({
          passEvent: {
            side: shooter.team,
            fromName: shooter.player.name,
            toName: options.intendedReceiver.player.name,
            x: targetX,
            z: targetZ,
          },
        });
      }
    };

    const findBestPassTarget = (
      passer: ActorState,
      inputX: number,
      inputZ: number,
      leadFactor: number
    ) => {
      const hasInput = Math.abs(inputX) > 0.12 || Math.abs(inputZ) > 0.12;
      const aimX = hasInput ? inputX : Math.sin(passer.facing);
      const aimZ = hasInput ? inputZ : Math.cos(passer.facing);
      const aimLen = Math.hypot(aimX, aimZ) || 1;
      const ax = aimX / aimLen;
      const az = aimZ / aimLen;

      let best: ActorState | null = null;
      let bestScore = -Infinity;
      for (let i = 0; i < actors.length; i++) {
        const tm = actors[i];
        if (tm.team !== passer.team || tm.index === passer.index || tm.isGk || tm.sentOff) {
          continue;
        }
        const dx = tm.x - passer.x;
        const dz = tm.z - passer.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.3 || d > 52) continue;
        const dot = (dx / d) * ax + (dz / d) * az;
        const score = dot * 3.15 - d * 0.036;
        if (score > bestScore) {
          bestScore = score;
          best = tm;
        }
      }
      if (!best) return null;
      const attDir = attackDirectionFor(passer.team);
      return {
        target: best,
        tx: best.x + best.vx * 0.42 + attDir * leadFactor,
        tz: best.z + best.vz * 0.42,
      };
    };

    const findCrossTarget = (crosser: ActorState) => {
      const attDir = attackDirectionFor(crosser.team);
      const boxCenterX = attDir * (PITCH_HALF_X - 10.5);
      let best: ActorState | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < actors.length; i++) {
        const tm = actors[i];
        if (tm.team !== crosser.team || tm.index === crosser.index || tm.isGk || tm.sentOff) {
          continue;
        }
        const d = Math.hypot(tm.x - boxCenterX, tm.z);
        if (d < bestDist) {
          bestDist = d;
          best = tm;
        }
      }
      if (!best) return { target: null, tx: boxCenterX, tz: 0 };
      return {
        target: best,
        tx: Math.max(-PITCH_HALF_X + 4, Math.min(PITCH_HALF_X - 4, best.x * 0.45 + boxCenterX * 0.55)),
        tz: Math.max(-9, Math.min(9, best.z * 0.5 + best.vz * 0.25)),
      };
    };

    const findBestAiPass = (
      passer: ActorState,
      attDir: 1 | -1,
      smart: number,
      oppOffsideLineProj: number,
      isCounter = false,
      mistakeChance = 0
    ) => {
      let best: ActorState | null = null;
      let bestScore = -Infinity;
      let bestIsThrough = false;
      let secondBest: ActorState | null = null;
      let secondScore = -Infinity;

      for (let i = 0; i < actors.length; i++) {
        const tm = actors[i];
        if (tm.team !== passer.team || tm.index === passer.index || tm.isGk || tm.sentOff) {
          continue;
        }
        const dx = tm.x - passer.x;
        const dz = tm.z - passer.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 4.0 || dist > 46) continue;

        // Avoid passing into obvious offside positions (on lower smartness AI can occasionally mistime)
        const tmProj = tm.x * attDir;
        if (tmProj > oppOffsideLineProj + (smart < 0.35 ? 1.2 : 0.12)) continue;

        // Check passing lane clearance & openness around receiver
        let laneMinDist = Infinity;
        let receiverPressure = Infinity;
        const segLenSq = dx * dx + dz * dz;
        for (let j = 0; j < actors.length; j++) {
          const opp = actors[j];
          if (opp.team === passer.team || opp.sentOff) continue;
          const dRec = Math.hypot(opp.x - tm.x, opp.z - tm.z);
          if (dRec < receiverPressure) receiverPressure = dRec;

          const t = Math.max(0.08, Math.min(0.95, ((opp.x - passer.x) * dx + (opp.z - passer.z) * dz) / segLenSq));
          const px = passer.x + dx * t;
          const pz = passer.z + dz * t;
          const dLane = Math.hypot(opp.x - px, opp.z - pz);
          if (dLane < laneMinDist) laneMinDist = dLane;
        }

        const forwardGain = dx * attDir;
        const canThrough =
          forwardGain > (isCounter ? 2.5 : 3.5) &&
          tm.index >= 5 &&
          tmProj > -8 &&
          tmProj < PITCH_HALF_X - 9 &&
          laneMinDist > 2.05 &&
          receiverPressure > 2.6;

        let score = 0;
        score += forwardGain * ((isCounter ? 0.44 : 0.28) + smart * 0.16);
        score += Math.min(7.5, receiverPressure) * (0.58 + smart * 0.68);
        score += laneMinDist < 1.55 ? (smart > 0.6 ? -12.0 : -4.5) : Math.min(4.2, laneMinDist) * (0.4 + smart * 0.55);
        score -= Math.abs(dist - (isCounter ? 22 : 15.5)) * 0.085;
        if (tm.index >= 8 && forwardGain > 2) score += isCounter ? 4.2 : 2.6;
        if (Math.abs(tm.z) < 17 && tmProj > 18) score += 2.2;
        if (canThrough) score += (isCounter ? 4.4 : 2.8) * smart;
        // Switch flanks when switching play into wide space on higher difficulties
        if (smart > 0.65 && Math.abs(tm.z - passer.z) > 14 && receiverPressure > 4.2) {
          score += 2.2 * smart;
        }

        if (score > bestScore) {
          secondBest = best;
          secondScore = bestScore;
          bestScore = score;
          best = tm;
          bestIsThrough = canThrough && Math.random() < (isCounter ? 0.55 : 0.30) + smart * 0.42;
        } else if (score > secondScore) {
          secondScore = score;
          secondBest = tm;
        }
      }

      if (mistakeChance > 0 && secondBest && secondScore > -3.5 && Math.random() < mistakeChance) {
        best = secondBest;
        bestIsThrough = false;
      }

      if (!best || bestScore < -2.5) return null;
      const lead = bestIsThrough ? 5.2 + smart * 4.2 : 1.4 + smart * 0.6;
      return {
        target: best,
        isThrough: bestIsThrough,
        tx: Math.max(-PITCH_HALF_X + 3, Math.min(PITCH_HALF_X - 3, best.x + best.vx * 0.38 + attDir * lead)),
        tz: Math.max(-PITCH_HALF_Z + 2.5, Math.min(PITCH_HALF_Z - 2.5, best.z + best.vz * 0.38)),
      };
    };

    const switchToNearestDefender = (side: 'home' | 'away') => {
      let bestIdx = userControlledIdx;
      let bestDist = Infinity;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.team !== side || a.isGk || a.sentOff || a.index === userControlledIdx) continue;
        const d = Math.hypot(a.x - ball.x, a.z - ball.z);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = a.index;
        }
      }
      userControlledIdx = bestIdx;
    };

    const handleFoulOrHandball = (
      offender: ActorState,
      victimTeam: 'home' | 'away',
      spotX: number,
      spotZ: number,
      reason: 'foul_slide' | 'foul_from_behind' | 'handball'
    ) => {
      const { homeClub: hClub, awayClub: aClub, minute: curMin, refereeStrictness: strict } =
        propsRef.current;
      const offClub = offender.team === 'home' ? hClub : aClub;
      const defGoalX = -attackDirectionFor(offender.team) * PITCH_HALF_X;
      const insidePenBox =
        Math.abs(spotX - defGoalX) <= 16.5 && Math.abs(spotZ) <= PEN_BOX_Z;

      soundEngine.playFoulImpact(reason === 'foul_from_behind');
      soundEngine.playWhistle(insidePenBox ? 'penalty' : 'foul');
      soundEngine.playCrowdReaction('foul');

      // Evaluate cards fairly based on severity, DOGSO, and referee strictness
      const strictNorm = Math.max(1, Math.min(10, strict)) / 10;
      let cardType: 'none' | 'yellow' | 'second_yellow' | 'red' = 'none';

      if (reason === 'foul_from_behind') {
        const dogso = Math.abs(spotX - defGoalX) < 26 && Math.abs(spotZ) < 14;
        if (dogso && Math.random() < 0.38 + strictNorm * 0.34) {
          cardType = 'red';
        } else if (Math.random() < 0.48 + strictNorm * 0.28) {
          cardType = offender.yellowCards >= 1 ? 'second_yellow' : 'yellow';
        }
      } else if (reason === 'foul_slide') {
        if (Math.random() < 0.2 + strictNorm * 0.24) {
          cardType = offender.yellowCards >= 1 ? 'second_yellow' : 'yellow';
        }
      } else if (reason === 'handball') {
        if (insidePenBox || Math.random() < 0.25 + strictNorm * 0.22) {
          cardType = offender.yellowCards >= 1 ? 'second_yellow' : 'yellow';
        }
      }

      triggerRefereeAction(
        cardType === 'red' || cardType === 'second_yellow'
          ? 'red'
          : cardType === 'yellow'
            ? 'yellow'
            : 'whistle',
        spotX,
        spotZ,
        cardType === 'none' ? 1.3 : 1.95
      );

      const curAddMin = propsRef.current.addedMinute || 0;
      const addField = curAddMin > 0 ? curAddMin : undefined;

      if (cardType === 'yellow') {
        offender.yellowCards += 1;
        propsRef.current.onEventTrigger({
          type: 'yellow',
          teamSide: offender.team,
          playerName: offender.player.name,
          minute: curMin,
          addedMinute: addField,
          description: `Cartão amarelo para ${offender.player.name} (${offClub.shortName}) — ${
            reason === 'handball' ? 'Toque de mão' : 'Falta dura'
          }.`,
        });
      } else if (cardType === 'second_yellow' || cardType === 'red') {
        offender.sentOff = true;
        offender.walkOffTimer = 2.8;
        offender.vx = 0;
        offender.vz = 0;
        offender.mesh.ringIndicator.visible = false;
        offender.mesh.headMarker.visible = false;
        setPlayerNameTag(offender.mesh, '', false);
        reassignGkOnExpulsion(offender);
        if (offender.team === propsRef.current.controlledSide && offender.index === userControlledIdx) {
          switchToNearestDefender(offender.team);
        }
        propsRef.current.onEventTrigger({
          type: 'red',
          teamSide: offender.team,
          playerName: offender.player.name,
          minute: curMin,
          addedMinute: addField,
          isSecondYellow: cardType === 'second_yellow',
          suspensionMatches: cardType === 'red' ? 2 : 1,
          description:
            cardType === 'second_yellow'
              ? `Segundo amarelo e expulsão! ${offender.player.name} (${offClub.shortName}) está fora do jogo!`
              : `CARTÃO VERMELHO DIRETO! ${offender.player.name} (${offClub.shortName}) foi expulso!`,
        });
      } else {
        propsRef.current.onEventTrigger({
          type: 'chance',
          teamSide: victimTeam,
          playerName: offender.player.name,
          minute: curMin,
          addedMinute: addField,
          description:
            reason === 'handball'
              ? `Falta marcada: toque de mão de ${offender.player.name} (${offClub.shortName}).`
              : `Falta marcada sobre o ${victimTeam === 'home' ? hClub.shortName : aClub.shortName}!`,
        });
      }

      const cardTag =
        cardType === 'red'
          ? ' · CARTÃO VERMELHO!'
          : cardType === 'second_yellow'
            ? ' · 2º AMARELO (EXPULSO!)'
            : cardType === 'yellow'
              ? ' · CARTÃO AMARELO'
              : '';

      if (reason === 'foul_from_behind' && Math.random() < 0.08) {
        const victimClub = victimTeam === 'home' ? hClub : aClub;
        const victimActor = actors.find((v) => v.team === victimTeam && !v.sentOff && Math.hypot(v.x - spotX, v.z - spotZ) < 2.2);
        if (victimActor) {
          victimActor.stumbleTimer = 1.4;
          soundEngine.playInjuryAlert();
          propsRef.current.onEventTrigger({
            type: 'injury',
            teamSide: victimTeam,
            playerName: victimActor.player.name,
            minute: curMin,
            addedMinute: addField,
            description: `Atendimento médico em campo para ${victimActor.player.name} (${victimClub.shortName}) após entrada dura.`,
          });
        }
      }

      if (insidePenBox) {
        propsRef.current.onEventTrigger({
          type: 'chance',
          teamSide: victimTeam,
          playerName: offender.player.name,
          minute: curMin,
          addedMinute: addField,
          description: `PÊNALTI para o ${victimTeam === 'home' ? hClub.shortName : aClub.shortName}!`,
        });
        setupSetPiece('penalty', victimTeam, spotX, spotZ, {
          title: 'PÊNALTI MARCADO!',
          subtitle: `${reason === 'handball' ? 'Bola na mão' : 'Falta'} de ${offender.player.name} na área${cardTag}`,
          tone: 'penalty',
        });
      } else {
        setupSetPiece('free_kick', victimTeam, spotX, spotZ, {
          title: reason === 'handball' ? 'MÃO NA BOLA · FALTA' : 'FALTA MARCADA',
          subtitle: `${offender.player.name} (${offClub.shortName})${cardTag}`,
          tone: cardType === 'red' || cardType === 'second_yellow' ? 'danger' : 'warning',
        });
      }
    };

    const drawRadarMinimap = (cSide: 'home' | 'away') => {
      const canvas = radarCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;
      const pad = 4;
      const pw = w - pad * 2;
      const ph = h - pad * 2;

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(radarBgCanvas, 0, 0);

      const invW = pw / (PITCH_HALF_X * 2);
      const invH = ph / (PITCH_HALF_Z * 2);

      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.sentOff) continue;
        const rx = pad + (a.x + PITCH_HALF_X) * invW;
        const rz = pad + (a.z + PITCH_HALF_Z) * invH;
        const isControlled = a.team === cSide && a.index === userControlledIdx;

        if (isControlled) {
          ctx.beginPath();
          ctx.arc(rx, rz, 5.0, 0, Math.PI * 2);
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(rx, rz, a.isGk ? 2.6 : 3.0, 0, Math.PI * 2);
        ctx.fillStyle = a.team === 'home' ? homeKit.primaryColor : awayKit.primaryColor;
        ctx.fill();
        ctx.strokeStyle = a.team === 'home' ? '#ffffff' : '#0f172a';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }

      const bx = pad + (ball.x + PITCH_HALF_X) * invW;
      const bz = pad + (ball.z + PITCH_HALF_Z) * invH;
      ctx.beginPath();
      ctx.arc(bx, bz, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();
    let disposed = false;

    const executeSetPieceKick = (
      taker: ActorState,
      inX: number,
      inZ: number,
      kind: SetPieceKind,
      actionType: 'pass' | 'cross' | 'through' | 'shoot'
    ) => {
      const attDir = attackDirectionFor(taker.team);
      if (kind === 'kickoff') {
        const hasKickDir = Math.abs(inX) > 0.15 || Math.abs(inZ) > 0.15;
        const aimX = hasKickDir ? inX : -attDir;
        const found = findBestPassTarget(taker, aimX, inZ, 0.0);
        if (found) {
          const tx = found.target.x;
          const tz = found.target.z;
          const dist = Math.hypot(tx - ball.x, tz - ball.z);
          const spd = solvePassLaunchSpeed(dist, 0.2, 5.2);
          kickBall(taker, tx, tz, spd, 0.2, false, false, {
            intendedReceiver: found.target,
            passKind: 'ground',
          });
          if (taker.team === propsRef.current.controlledSide) {
            userControlledIdx = found.target.index;
          }
        } else {
          kickBall(taker, taker.x - attDir * 8, 2, solvePassLaunchSpeed(8.5, 0.2, 4.6), 0.2, false, false);
        }
        playMode = 'LIVE';
        return;
      }

      if (kind === 'throw_in') {
        const found = findBestPassTarget(taker, inX, inZ || -Math.sign(taker.z), 1.2);
        if (found) {
          const dist = Math.hypot(found.tx - ball.x, found.tz - ball.z);
          const spd = solvePassLaunchSpeed(dist, 2.8, 4.2);
          kickBall(taker, found.tx, found.tz, spd, 2.8, false, false, {
            intendedReceiver: found.target,
            passKind: 'lofted',
          });
          if (taker.team === propsRef.current.controlledSide) {
            userControlledIdx = found.target.index;
          }
        } else {
          const tx = taker.x + attDir * 8;
          const tz = taker.z - Math.sign(taker.z) * 10;
          const dist = Math.hypot(tx - ball.x, tz - ball.z);
          kickBall(taker, tx, tz, solvePassLaunchSpeed(dist, 2.6, 4.0), 2.6, false, false);
        }
        playMode = 'LIVE';
        return;
      }

      if (kind === 'corner') {
        const cross = findCrossTarget(taker);
        const dist = Math.hypot(cross.tx - ball.x, cross.tz - ball.z);
        const spd = solvePassLaunchSpeed(dist, 7.6, 4.2);
        kickBall(taker, cross.tx, cross.tz, spd, 7.6, false, false, {
          spinAccelPerp: Math.sign(ball.z || 1) * 3.4,
          intendedReceiver: cross.target,
          passKind: 'cross',
        });
        if (cross.target && taker.team === propsRef.current.controlledSide) {
          userControlledIdx = cross.target.index;
        }
        playMode = 'LIVE';
        return;
      }

      if (kind === 'goal_kick') {
        const found = findBestPassTarget(taker, attDir, inZ, 2.6);
        if (found && actionType === 'pass') {
          const dist = Math.hypot(found.tx - ball.x, found.tz - ball.z);
          const loft = dist > 20 ? 3.8 : 0.4;
          kickBall(taker, found.tx, found.tz, solvePassLaunchSpeed(dist, loft, 5.2), loft, false, false, {
            intendedReceiver: found.target,
            passKind: loft > 1 ? 'lofted' : 'ground',
          });
          if (taker.team === propsRef.current.controlledSide) {
            userControlledIdx = found.target.index;
          }
        } else {
          const tx = taker.x + attDir * 38;
          const tz = (inZ || 0) * 14;
          const dist = Math.hypot(tx - ball.x, tz - ball.z);
          kickBall(taker, tx, tz, solvePassLaunchSpeed(dist, 7.4, 5.5), 7.4, false, false, {
            passKind: 'lofted',
          });
        }
        playMode = 'LIVE';
        return;
      }

      if (kind === 'penalty') {
        const pwr = Math.max(0.25, shotChargeVal || 0.72);
        const useFin = shotChargeFinesse;
        shotChargeVal = 0;
        shotChargeFinesse = false;
        const goalX = attDir * PITCH_HALF_X;
        const isUserTaker = taker.team === propsRef.current.controlledSide;
        const aimZNorm = isUserTaker
          ? Math.max(-1, Math.min(1, inZ))
          : (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.45);
        const penShot = computePesShotTrajectory({
          charge: pwr,
          shooterX: taker.x,
          shooterZ: taker.z,
          goalX,
          attDir,
          aimX: attDir * 0.2,
          aimZ: aimZNorm,
          shooterFacing: taker.facing,
          finishing: taker.attrs.finishing,
          strength: taker.attrs.strength,
          agility: taker.attrs.agility,
          composure: taker.attrs.composure,
          preferredFoot: taker.player.preferredFoot,
          stamina: taker.stamina,
          underPressure: false,
          finesse: useFin,
          firstTime: false,
        });
        const defTeam = taker.team === 'home' ? 'away' : 'home';
        const defGk = actors.find((a) => a.team === defTeam && a.isGk && !a.sentOff);
        if (defGk) {
          defGk.diveTimer = 0.65;
          defGk.diveHeight = penShot.expectedGoalY;
          if (defTeam === propsRef.current.controlledSide && Math.abs(inZ) > 0.15) {
            defGk.diveDirZ = Math.sign(inZ);
          } else {
            defGk.diveDirZ = Math.random() < 0.5 ? -1 : 1;
          }
        }
        soundEngine.playWhistle('penalty');
        kickBall(taker, penShot.targetX, penShot.targetZ, penShot.speed, penShot.loft, true, false, {
          spinAccelPerp: penShot.spinAccelPerp,
          passKind: 'shot',
        });
        playMode = 'LIVE';
        return;
      }

      // Free kick
      const goalX = attDir * PITCH_HALF_X;
      const distToGoal = Math.hypot(goalX - ball.x, 0 - ball.z);
      const isUserFkTaker = taker.team === propsRef.current.controlledSide;
      const shouldShootFk =
        actionType === 'shoot' || (!isUserFkTaker && distToGoal < 29 && actionType !== 'pass');
      if (shouldShootFk) {
        const pwr = Math.max(0.24, shotChargeVal || 0.58);
        const useFin = shotChargeFinesse;
        shotChargeVal = 0;
        shotChargeFinesse = false;
        const fkShot = computePesShotTrajectory({
          charge: pwr,
          shooterX: taker.x,
          shooterZ: taker.z,
          goalX,
          attDir,
          aimX: isUserFkTaker ? fkLoftBias * attDir : inX,
          aimZ: isUserFkTaker ? fkAimZNorm : inZ,
          shooterFacing: taker.facing,
          finishing: taker.attrs.finishing,
          strength: taker.attrs.strength,
          agility: taker.attrs.agility,
          composure: taker.attrs.composure,
          preferredFoot: taker.player.preferredFoot,
          stamina: taker.stamina,
          underPressure: false,
          finesse: useFin,
          firstTime: false,
          isFreeKick: true,
        });
        kickBall(taker, fkShot.targetX, fkShot.targetZ, fkShot.speed, fkShot.loft, true, true, {
          spinAccelPerp: fkShot.spinAccelPerp,
          passKind: 'shot',
        });
      } else {
        // Free-kick pass behaves identically to normal open-play pass: crisp ground ball directly to teammate's feet!
        const leadAmt = actionType === 'through' ? 5.2 : actionType === 'cross' ? 1.8 : 0.0;
        const found = findBestPassTarget(taker, inX, inZ, leadAmt);
        if (found) {
          const tx = actionType === 'pass' ? found.target.x : found.tx;
          const tz = actionType === 'pass' ? found.target.z : found.tz;
          const dist = Math.hypot(tx - ball.x, tz - ball.z);
          const loft = actionType === 'cross' ? 6.2 : actionType === 'through' ? 0.65 : 0.25;
          const arrivalSpd =
            actionType === 'cross'
              ? 4.4
              : actionType === 'through'
                ? 6.2
                : 5.4 + Math.max(0, taker.attrs.passing - 70) * 0.05;
          kickBall(taker, tx, tz, solvePassLaunchSpeed(dist, loft, arrivalSpd), loft, false, true, {
            intendedReceiver: found.target,
            passKind: actionType === 'cross' ? 'cross' : actionType === 'through' ? 'through' : 'ground',
          });
          if (actionType === 'through') {
            found.target.oneTwoRunTimer = 1.65;
          }
          if (taker.team === propsRef.current.controlledSide) {
            userControlledIdx = found.target.index;
          }
        } else {
          const tx = taker.x + attDir * 14;
          const tz = taker.z + inZ * 6;
          kickBall(taker, tx, tz, solvePassLaunchSpeed(15, 0.25, 5.2), 0.25, false, true, {
            passKind: 'ground',
          });
        }
      }
      fkAimRig.group.visible = false;
      fkTargetGroup.visible = false;
      for (let pIdx = 0; pIdx < fkArcPips.length; pIdx++) fkArcPips[pIdx].visible = false;
      if (lastFkHudKey !== '') {
        lastFkHudKey = '';
        setFreeKickAimHud(null);
      }
      playMode = 'LIVE';
    };

    const stepSimulation = (dt: number, nowMs: number) => {
      syncLiveSubstitutions();

      // Periodically refresh settings in case user remapped gamepad buttons or camera or difficulty in modal
      settingsAccumulator += dt;
      if (settingsAccumulator >= 0.75) {
        settingsAccumulator = 0;
        settings = loadGameSettings();
        if (settings.matchCamera !== lastKnownCamRef.current) {
          lastKnownCamRef.current = settings.matchCamera;
          setCameraMode(settings.matchCamera);
        }
        if (settings.matchDifficulty !== lastDiffSetting || propsRef.current.controlledSide !== lastControlledSide) {
          lastDiffSetting = settings.matchDifficulty;
          lastControlledSide = propsRef.current.controlledSide;
          homeAiProfile = computeTeamAiProfile(
            propsRef.current.homeClub,
            propsRef.current.homeLineup,
            lastControlledSide === 'home' ? 'normal' : settings.matchDifficulty
          );
          awayAiProfile = computeTeamAiProfile(
            propsRef.current.awayClub,
            propsRef.current.awayLineup,
            lastControlledSide === 'away' ? 'normal' : settings.matchDifficulty
          );
        }
      }

      const {
        controlledSide: cSide,
        mentality: curMentality,
        phase: curPhase,
        isPaused: paused,
        homeClub: hClub,
        awayClub: aClub,
      } = propsRef.current;

      const isPlayingPhaseForPad =
        curPhase === 'H1' ||
        curPhase === 'H1_ADDED' ||
        curPhase === 'H2' ||
        curPhase === 'H2_ADDED' ||
        curPhase === 'ET1' ||
        curPhase === 'ET2';
      setMatchGameplayActive(
        curPhase === 'WAIT_START' ||
          (isPlayingPhaseForPad && !paused && !propsRef.current.disableInput)
      );

      if (curPhase !== prevPhase) {
        prevPhase = curPhase;
        pendingInputBuffer.action = null;
        shotAimRig.group.visible = false;
        fkAimRig.group.visible = false;
        fkTargetGroup.visible = false;
        for (let pIdx = 0; pIdx < fkArcPips.length; pIdx++) fkArcPips[pIdx].visible = false;
        if (lastFkHudKey !== '') {
          lastFkHudKey = '';
          setFreeKickAimHud(null);
        }
        if (curPhase === 'WAIT_START') {
          waitEnterTime = nowMs;
          whistlePlayed = false;
          setupWaitFormation();
        } else if (curPhase === 'COIN_TOSS') {
          setupWaitFormation();
        } else if (curPhase === 'H1' || curPhase === 'H2' || curPhase === 'ET1' || curPhase === 'ET2') {
          // Halftime & Extra-Time partial stamina recovery
          if (curPhase === 'H2') {
            for (let i = 0; i < actors.length; i++) {
              const a = actors[i];
              if (a.sentOff) continue;
              const htRec = 0.14 + Math.max(0, (a.attrs.stamina - 60) * 0.0022);
              a.stamina = Math.min(Math.min(0.92, a.maxStamina), a.stamina + htRec);
            }
            emitLiveStamina();
          } else if (curPhase === 'ET1' || curPhase === 'ET2') {
            for (let i = 0; i < actors.length; i++) {
              const a = actors[i];
              if (a.sentOff) continue;
              a.stamina = Math.min(Math.min(0.86, a.maxStamina), a.stamina + 0.10);
            }
            emitLiveStamina();
          }
          elapsedHalfSec = 0;
          addedElapsedSec = 0;
          lastAddedMinEmitted = 0;
          extraStoppageHoldSec = 0;
          periodEndPending = false;
          stoppageCount = 0;
          aiCounterTimer = 0;
          prevPossessionTeam = null;
          lastSimMinuteEmitted =
            curPhase === 'H1' ? 0 : curPhase === 'H2' ? 45 : curPhase === 'ET1' ? 90 : 105;
          const initKick = propsRef.current.initialKickoffTeam || cSide;
          const kickoffSide =
            curPhase === 'H1'
              ? cSide
              : curPhase === 'H2' || curPhase === 'ET2'
                ? initKick === 'home'
                  ? 'away'
                  : 'home'
                : initKick;
          setupSetPiece('kickoff', kickoffSide, 0, 0);
          soundEngine.playWhistle('start');
          whistlePlayed = true;
        } else if (curPhase === 'H1_ADDED' || curPhase === 'H2_ADDED') {
          extraStoppageHoldSec = 0;
          periodEndPending = false;
        }
      }

      // Poll Gamepad API (PES PlayStation controls: □ Shoot, ✕ Pass, ○ Cross/Slide, △ Through, R2 Analog Sprint, L1 Support/Switch, L2 Shield, R1 Finesse, Right Stick Dribbles!)
      const activePads = getConnectedGamepads();
      const activePad = activePads[0] || null;
      const gp = settings.gamepadBindings;
      const kb = settings.keyboardBindings || DEFAULT_KEYBOARD_BINDINGS;
      const allowPad = settings.preferredInput !== 'keyboard';
      const allowKb = settings.preferredInput !== 'gamepad';

      let padMoveX = 0;
      let padMoveZ = 0;
      let padSprintVal = 0;
      let padGkRush = false;
      let padProtect = false;
      let padFinesse = false;
      let padRightStickX = 0;
      let padRightStickZ = 0;
      if (rightStickSkillCooldown > 0) rightStickSkillCooldown = Math.max(0, rightStickSkillCooldown - dt);

      if (activePad) {
        if (!gamepadConnected) {
          setGamepadConnected(true);
          setGamepadName(activePad.id);
        }
        const startDownNow = isGamepadStartPressed(activePad, gp);

        if (curPhase === 'WAIT_START') {
          const waitConfirmNow = isGamepadButtonPressed(activePad, gp.uiConfirm ?? 0);
          if (
            ((startDownNow && !prevStartBtnDown) || (waitConfirmNow && !prevWaitConfirmDown)) &&
            nowMs - waitEnterTime > 320
          ) {
            propsRef.current.onPressStartFromWait?.();
          }
          prevStartBtnDown = startDownNow;
          prevWaitConfirmDown = waitConfirmNow;
        } else if (!propsRef.current.disableInput && allowPad) {
          const axes = readGamepadAnalogMove(activePad, gp.deadzone || 0.18, gp.invertLeftY);
          padMoveX = axes.x;
          padMoveZ = axes.y;
          const rStick = readRightStickAxes(activePad, gp.deadzone || 0.22);
          padRightStickX = rStick.x;
          padRightStickZ = rStick.y;

          const isDown = (btnIdx: number) => isGamepadButtonPressed(activePad, btnIdx);
          const edge = (btnIdx: number) => isDown(btnIdx) && !prevPadButtons[btnIdx];

          // R2 = Progressive analog accelerator trigger (0..1); R1 is NEVER sprint!
          padSprintVal = getGamepadButtonValue(activePad, gp.sprint);
          padGkRush = isDown(gp.gkRush);
          padProtect = isDown(gp.protect ?? 6);
          padFinesse = isDown(gp.finesse ?? 5);
          const supportHeld = isDown(gp.switchPlayer);

          if (startDownNow && !prevStartBtnDown) propsRef.current.onPauseToggle();
          prevStartBtnDown = startDownNow;

          const teamHasBall = Boolean(ball.owner && ball.owner.team === cSide);
          const cSideAttDir = attackDirectionFor(cSide);
          const ballInOwnHalf = ball.x * cSideAttDir < 8.0;
          const teamDefending = !ball.owner || ball.owner.team !== cSide;

          if (edge(gp.pass)) {
            actionTriggerRef.current.pass = true;
            actionTriggerRef.current.supportMod = supportHeld;
          }

          // ○ = Cruzamento & Passe Alto on offense / loose ball; Carrinho (slide tackle) when defending!
          if (edge(gp.cross)) {
            if (!teamHasBall && teamDefending && gp.cross === gp.slideTackle) {
              actionTriggerRef.current.slideTackle = true;
            } else {
              actionTriggerRef.current.cross = true;
              actionTriggerRef.current.finesse = padFinesse;
            }
          } else if (gp.slideTackle !== gp.cross && edge(gp.slideTackle)) {
            actionTriggerRef.current.slideTackle = true;
          }

          // △ = Through ball on offense/loose ball, GK rush when defending in own half
          if (edge(gp.through) && !(gp.through === gp.gkRush && teamDefending && ballInOwnHalf)) {
            actionTriggerRef.current.through = true;
            actionTriggerRef.current.supportMod = supportHeld;
          }
          if (edge(gp.switchPlayer)) actionTriggerRef.current.switchPlayer = true;

          // PES Dribbles via Right Analog Stick flick OR R3 press
          const rMag = Math.hypot(padRightStickX, padRightStickZ);
          if ((rMag > 0.58 && rightStickSkillCooldown <= 0) || edge(gp.dribble)) {
            rightStickSkillCooldown = 0.34;
            actionTriggerRef.current.dribble = true;
          }

          const sqPressed = isDown(gp.shoot);
          if (sqPressed && !prevPadButtons[gp.shoot]) {
            if (
              teamHasBall ||
              (playMode === 'SET_PIECE' &&
                setPieceState.team === cSide &&
                (setPieceState.kind === 'penalty' || setPieceState.kind === 'free_kick'))
            ) {
              shotCharging = true;
              shotChargeVal = 0.06;
              shotChargeFinesse = padFinesse;
              padShotHeld = true;
            } else {
              actionTriggerRef.current.shoot = true;
            }
          } else if (!sqPressed && prevPadButtons[gp.shoot] && padShotHeld) {
            padShotHeld = false;
            if (shotCharging) {
              shotChargeFinesse = shotChargeFinesse || padFinesse;
              actionTriggerRef.current.shoot = true;
              shotCharging = false;
            }
          }

          for (let bIdx = 0; bIdx < activePad.buttons.length; bIdx++) {
            prevPadButtons[bIdx] = isDown(bIdx);
          }
        } else {
          if (startDownNow && !prevStartBtnDown && !propsRef.current.disableInput) {
            propsRef.current.onPauseToggle();
          }
          prevStartBtnDown = startDownNow;
        }
      } else {
        prevStartBtnDown = false;
      }

      // Classic PES 2 Pre-Match Entrance Lineup & Kickoff Warmup
      if (curPhase === 'WAIT_START' || curPhase === 'PRE_PRESENTATION' || curPhase === 'PRE') {
        coinMesh.visible = false;
        const t = nowMs * 0.001;
        const isLineup = curPhase === 'PRE_PRESENTATION';
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          a.mesh.ringIndicator.visible = false;
          a.mesh.headMarker.visible = false;

          if (isLineup) {
            // Classic PES 2 pre-match lineup facing broadcast camera at center strip
            const lineZ = -2.2;
            const slotOffset = (a.index - 5) * 1.45;
            const lineX = (a.team === 'home' ? -9.5 : 9.5) + slotOffset * 0.88;
            const breathe = Math.sin(t * 2.1 + a.index * 0.4) * 0.025;
            a.mesh.group.position.set(lineX, 0, lineZ + (a.team === 'home' ? -1.4 : 1.4));
            a.mesh.group.rotation.y = 0;
            a.mesh.bodyGroup.rotation.set(breathe, 0, 0);
            a.mesh.headGroup.rotation.y = Math.sin(t * 0.9 + a.index * 0.6) * 0.16;
            a.mesh.leftLeg.rotation.x = 0;
            a.mesh.rightLeg.rotation.x = 0;
            a.mesh.leftKnee.rotation.x = 0.04;
            a.mesh.rightKnee.rotation.x = 0.04;
            a.mesh.leftArm.rotation.set(0.08, 0, -0.08);
            a.mesh.rightArm.rotation.set(0.08, 0, 0.08);
            a.mesh.leftElbow.rotation.x = -0.22;
            a.mesh.rightElbow.rotation.x = -0.22;
          } else {
            const ph = t * 3.1 + a.stridePhase;
            const bounce = Math.abs(Math.sin(ph)) * 0.035;
            const sway = Math.sin(t * 1.4 + a.index) * 0.06;
            a.mesh.group.position.set(a.x, bounce, a.z);
            a.mesh.group.rotation.y = a.facing + sway;
            a.mesh.headGroup.rotation.y = Math.sin(t * 1.1 + a.index * 0.7) * 0.22;
            a.mesh.leftLeg.rotation.x = Math.sin(ph) * 0.16;
            a.mesh.rightLeg.rotation.x = -Math.sin(ph) * 0.16;
            a.mesh.leftKnee.rotation.x = 0.22 + Math.max(0, -Math.sin(ph)) * 0.35;
            a.mesh.rightKnee.rotation.x = 0.22 + Math.max(0, Math.sin(ph)) * 0.35;
            if (a.isGk) {
              a.mesh.bodyGroup.rotation.x = 0.12;
              a.mesh.leftArm.rotation.set(-0.48 + Math.sin(ph) * 0.08, 0, -0.18);
              a.mesh.rightArm.rotation.set(-0.48 - Math.sin(ph) * 0.08, 0, 0.18);
              a.mesh.leftElbow.rotation.x = -0.68;
              a.mesh.rightElbow.rotation.x = -0.68;
            } else {
              a.mesh.bodyGroup.rotation.x = 0.04;
              a.mesh.leftArm.rotation.set(-Math.sin(ph) * 0.14, 0, -0.06);
              a.mesh.rightArm.rotation.set(Math.sin(ph) * 0.14, 0, 0.06);
              a.mesh.leftElbow.rotation.x = -0.32;
              a.mesh.rightElbow.rotation.x = -0.32;
            }
          }
        }
        refereeMesh.group.position.set(0, Math.abs(Math.sin(t * 2.5)) * 0.02, isLineup ? -0.4 : -3.0);
        refereeMesh.group.rotation.y = isLineup ? 0 : Math.sin(t * 0.8) * 0.18;
        refereeMesh.headGroup.rotation.y = Math.sin(t * 1.2) * 0.22;
        refereeMesh.headGroup.rotation.x = 0;
        return;
      }

      if (curPhase === 'COIN_TOSS') {
        const t = nowMs * 0.001;
        const info = propsRef.current.coinTossInfo;
        const homeCaptain =
          actors.find((a) => a.team === 'home' && a.index === 9 && !a.sentOff) ||
          actors.find((a) => a.team === 'home' && !a.isGk && !a.sentOff);
        const awayCaptain =
          actors.find((a) => a.team === 'away' && a.index === 9 && !a.sentOff) ||
          actors.find((a) => a.team === 'away' && !a.isGk && !a.sentOff);
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          a.mesh.ringIndicator.visible = false;
          a.mesh.headMarker.visible = false;
          if (a === homeCaptain) {
            a.mesh.group.position.set(-1.45, Math.abs(Math.sin(t * 2.4)) * 0.02, 0.58);
            a.mesh.group.rotation.y = Math.atan2(1.45, -1.75);
            a.mesh.headGroup.rotation.x = info?.stage === 'spinning' ? -0.22 : Math.sin(t * 2.2) * 0.07;
            a.mesh.leftArm.rotation.x = -0.15;
            a.mesh.rightArm.rotation.x = -0.15;
          } else if (a === awayCaptain) {
            a.mesh.group.position.set(1.45, Math.abs(Math.sin(t * 2.4 + 1)) * 0.02, 0.58);
            a.mesh.group.rotation.y = Math.atan2(-1.45, -1.75);
            a.mesh.headGroup.rotation.x = info?.stage === 'spinning' ? -0.22 : Math.sin(t * 2.2 + 0.8) * 0.07;
            a.mesh.leftArm.rotation.x = -0.15;
            a.mesh.rightArm.rotation.x = -0.15;
          } else {
            const bounce = Math.abs(Math.sin(t * 2.6 + a.stridePhase)) * 0.03;
            a.mesh.group.position.set(a.x, bounce, a.z);
            a.mesh.group.rotation.y = a.facing;
          }
        }
        refereeMesh.group.position.set(0, 0, -1.15);
        refereeMesh.group.rotation.y = 0;
        refereeMesh.leftArm.rotation.x = -0.16;
        coinMesh.visible = true;

        if (!info || info.stage === 'pick_face') {
          refereeMesh.rightArm.rotation.x = -0.95 + Math.sin(t * 2.6) * 0.08;
          refereeMesh.headGroup.rotation.x = 0.08;
          const previewFaceX = info?.pickedFace === 'COROA' ? Math.PI : 0;
          coinMesh.position.set(0.36, 1.28 + Math.sin(t * 2.6) * 0.025, -0.56);
          coinMesh.rotation.set(previewFaceX - 0.14, Math.sin(t * 1.4) * 0.14, 0);
          coinMesh.scale.setScalar(1.0);
        } else if (info.stage === 'spinning') {
          const elapsed = Math.max(0, (nowMs - info.tossStartedAt) / 1000);
          if (elapsed < 0.28) {
            const flick = elapsed / 0.28;
            refereeMesh.rightArm.rotation.x = THREE.MathUtils.lerp(-0.95, -2.45, flick);
          } else {
            refereeMesh.rightArm.rotation.x = THREE.MathUtils.lerp(
              -2.45,
              -1.15,
              Math.min(1, (elapsed - 0.28) / 0.6)
            );
          }

          if (elapsed < 1.65) {
            const p = Math.max(0, Math.min(1, (elapsed - 0.06) / 1.59));
            refereeMesh.headGroup.rotation.x = -0.45 * Math.sin(p * Math.PI);
            const arcY = 1.32 + Math.sin(p * Math.PI) * 2.55;
            const arcX = 0.36 * (1 - p);
            const arcZ = -0.56 + p * 0.28;
            const targetAngle = info.coinFace === 'CARA' ? Math.PI * 12 : Math.PI * 13;
            const easeSpin = 1 - Math.pow(1 - p, 1.35);
            coinMesh.position.set(arcX, arcY, arcZ);
            coinMesh.rotation.set(
              targetAngle * easeSpin,
              Math.sin(p * Math.PI * 2) * 0.16,
              Math.sin(p * Math.PI * 3) * 0.12
            );
            coinMesh.scale.setScalar(1.05 + Math.sin(p * Math.PI) * 0.24);
          } else {
            refereeMesh.headGroup.rotation.x = 0.08;
            const landBaseX = info.coinFace === 'CARA' ? 0 : Math.PI;
            coinMesh.position.set(0, 1.48, -0.28);
            coinMesh.rotation.set(landBaseX - 0.12, Math.sin(t * 1.4) * 0.08, 0);
            coinMesh.scale.setScalar(1.18);
          }
        } else {
          refereeMesh.rightArm.rotation.x = -1.15;
          refereeMesh.headGroup.rotation.x = 0.05;
          const landBaseX = info.coinFace === 'CARA' ? 0 : Math.PI;
          coinMesh.position.set(0, 1.48, -0.28);
          coinMesh.rotation.set(landBaseX - 0.12, Math.sin(t * 1.2) * 0.08, 0);
          coinMesh.scale.setScalar(1.15);
        }
        return;
      }
      coinMesh.visible = false;
      refereeMesh.headGroup.rotation.x = 0;

      const isPlayingPhase =
        curPhase === 'H1' ||
        curPhase === 'H1_ADDED' ||
        curPhase === 'H2' ||
        curPhase === 'H2_ADDED' ||
        curPhase === 'ET1' ||
        curPhase === 'ET2';

      if (!isPlayingPhase || paused) {
        return;
      }

      if (!whistlePlayed) {
        soundEngine.playWhistle('start');
        whistlePlayed = true;
      }

      // Match Clock & Smart Referee Stoppage Time Termination (never whistles mid-clear attack!)
      const checkSmartPeriodEnd = (whistleMode: 'halftime' | 'fulltime'): boolean => {
        const ownerDir: 1 | -1 | 0 = ball.owner ? attackDirectionFor(ball.owner.team) : 0;
        const hold = shouldHoldEndPeriodWhistle({
          playMode,
          setPieceKind: setPieceState.kind,
          ballX: ball.x,
          ballZ: ball.z,
          ballVx: ball.vx,
          isShotFlight: ball.isShotFlight,
          ownerTeam: ball.owner ? ball.owner.team : null,
          ownerAttackDir: ownerDir,
          extraHoldSec: extraStoppageHoldSec,
          maxExtraHoldSec: 13.5,
        });
        if (hold) {
          periodEndPending = true;
          extraStoppageHoldSec += dt;
          return false;
        }
        soundEngine.playWhistle(whistleMode);
        triggerRefereeAction('whistle', ball.x, ball.z, 1.5);
        return true;
      };

      const isEtPeriod = curPhase === 'ET1' || curPhase === 'ET2';
      const matchMinsPerRealSec = isEtPeriod
        ? 15 / Math.max(10, halfDurationRealSec * 0.34)
        : 45 / Math.max(30, halfDurationRealSec);
      const dtMatchMin = dt * matchMinsPerRealSec;

      const waitingUserKickoff =
        playMode === 'SET_PIECE' &&
        setPieceState.kind === 'kickoff' &&
        setPieceState.team === cSide;

      if ((curPhase === 'H1' || curPhase === 'H2' || curPhase === 'ET1' || curPhase === 'ET2') && !waitingUserKickoff) {
        const periodDuration = isEtPeriod ? halfDurationRealSec * 0.34 : halfDurationRealSec;
        const periodMinutes = isEtPeriod ? 15 : 45;
        const baseMinute =
          curPhase === 'H1' ? 0 : curPhase === 'H2' ? 45 : curPhase === 'ET1' ? 90 : 105;

        elapsedHalfSec += dt;
        const calcMin = Math.min(
          baseMinute + periodMinutes,
          baseMinute + Math.floor((elapsedHalfSec / periodDuration) * periodMinutes)
        );
        if (calcMin > lastSimMinuteEmitted || periodEndPending) {
          if (calcMin > lastSimMinuteEmitted) lastSimMinuteEmitted = calcMin;
          const reachedEnd = calcMin >= baseMinute + periodMinutes;
          if (reachedEnd && (curPhase === 'H1' || curPhase === 'H2') && propsRef.current.onEnterAddedTime) {
            addedTotalMins = Math.min(5, Math.max(1, Math.round(1 + stoppageCount * 0.28)));
            addedElapsedSec = 0;
            lastAddedMinEmitted = 0;
            extraStoppageHoldSec = 0;
            periodEndPending = false;
            propsRef.current.onMinuteAdvance(calcMin);
            propsRef.current.onEnterAddedTime(curPhase, addedTotalMins);
          } else if (reachedEnd) {
            const wMode = curPhase === 'H2' || curPhase === 'ET2' ? 'fulltime' : 'halftime';
            if (checkSmartPeriodEnd(wMode)) {
              propsRef.current.onMinuteAdvance(calcMin, curPhase as 'H1' | 'H2' | 'ET1' | 'ET2');
            } else {
              propsRef.current.onMinuteAdvance(calcMin);
            }
          } else {
            propsRef.current.onMinuteAdvance(calcMin);
          }
        }
      } else if ((curPhase === 'H1_ADDED' || curPhase === 'H2_ADDED') && !waitingUserKickoff) {
        const oneAddedMinSec = halfDurationRealSec / 45;
        addedElapsedSec += dt;
        const calcAdded = Math.min(addedTotalMins, Math.ceil(addedElapsedSec / oneAddedMinSec));
        const reachedAddedTarget = addedElapsedSec >= addedTotalMins * oneAddedMinSec;
        const wMode = curPhase === 'H2_ADDED' ? 'fulltime' : 'halftime';

        if (reachedAddedTarget || periodEndPending) {
          if (checkSmartPeriodEnd(wMode)) {
            propsRef.current.onAddedMinuteTick?.(addedTotalMins, true);
          } else if (calcAdded > lastAddedMinEmitted) {
            lastAddedMinEmitted = calcAdded;
            propsRef.current.onAddedMinuteTick?.(calcAdded, false);
          }
        } else if (calcAdded > lastAddedMinEmitted && addedElapsedSec >= oneAddedMinSec * 0.65) {
          lastAddedMinEmitted = calcAdded;
          propsRef.current.onAddedMinuteTick?.(calcAdded, false);
        }
      }

      if (ball.pickupLock > 0) ball.pickupLock = Math.max(0, ball.pickupLock - dt);

      // Read Player Directional Input (Gamepad Analog + Customizable Keyboard)
      let inX = actionTriggerRef.current.moveX + (allowPad ? padMoveX : 0);
      let inZ = actionTriggerRef.current.moveZ + (allowPad ? padMoveZ : 0);
      if (allowKb) {
        if (keys.has(kb.moveUp.toLowerCase()) || keys.has('arrowup')) inZ -= 1;
        if (keys.has(kb.moveDown.toLowerCase()) || keys.has('arrowdown')) inZ += 1;
        if (keys.has(kb.moveLeft.toLowerCase()) || keys.has('arrowleft')) inX -= 1;
        if (keys.has(kb.moveRight.toLowerCase()) || keys.has('arrowright')) inX += 1;
      }
      const inLen = Math.hypot(inX, inZ);
      if (inLen > 1) {
        inX /= inLen;
        inZ /= inLen;
      }

      const kbSprinting = allowKb && keys.has(kb.sprint.toLowerCase());
      if (kbSprinting) {
        kbSprintHoldRamp = Math.min(1, kbSprintHoldRamp + dt * 2.8);
      } else {
        kbSprintHoldRamp = Math.max(0, kbSprintHoldRamp - dt * 4.2);
      }
      const sprintIntensity = Math.max(
        allowPad ? padSprintVal : 0,
        actionTriggerRef.current.sprint ? 1 : kbSprintHoldRamp
      );
      const sprinting = sprintIntensity > 0.12;
      const shieldingActive =
        (allowKb && keys.has(kb.protect.toLowerCase())) ||
        (allowPad && padProtect) ||
        actionTriggerRef.current.protect;
      const finesseHeld =
        (allowKb && keys.has(kb.finesse.toLowerCase())) ||
        (allowPad && padFinesse) ||
        actionTriggerRef.current.finesse;
      const gkRushing =
        (allowKb && keys.has(kb.gkRush.toLowerCase())) ||
        actionTriggerRef.current.gkRush ||
        (allowPad && padGkRush);

      // Expelled player realistic walk-off toward tunnel before hiding mesh
      for (let i = 0; i < actors.length; i++) {
        const exp = actors[i];
        if (!exp.sentOff || !exp.mesh.group.visible) continue;
        if (exp.walkOffTimer > 0) {
          exp.walkOffTimer = Math.max(0, exp.walkOffTimer - dt);
          const tunnelX = 0;
          const tunnelZ = -PITCH_HALF_Z - 3.6;
          const wdx = tunnelX - exp.x;
          const wdz = tunnelZ - exp.z;
          const wd = Math.hypot(wdx, wdz) || 1;
          const walkSpd = 3.2;
          exp.x += (wdx / wd) * walkSpd * dt;
          exp.z += (wdz / wd) * walkSpd * dt;
          exp.stridePhase += dt * walkSpd * 1.9;
          const wSin = Math.sin(exp.stridePhase);
          exp.mesh.group.position.set(exp.x, 0, exp.z);
          exp.mesh.group.rotation.y = Math.atan2(wdx, wdz);
          exp.mesh.bodyGroup.rotation.set(0.22, 0, 0);
          exp.mesh.headGroup.rotation.set(0.32, 0, 0);
          exp.mesh.leftLeg.rotation.x = wSin * 0.36;
          exp.mesh.rightLeg.rotation.x = -wSin * 0.36;
          exp.mesh.leftArm.rotation.set(-wSin * 0.25, 0, -0.08);
          exp.mesh.rightArm.rotation.set(wSin * 0.25, 0, 0.08);
          if (exp.walkOffTimer <= 0 || wd < 1.2) {
            exp.walkOffTimer = 0;
            exp.mesh.group.visible = false;
          }
        } else {
          exp.mesh.group.visible = false;
        }
      }

      // ============================================================
      // GOAL CELEBRATION MODE: Classic PES 2 Scorer Celebrations + Team Rush!
      // ============================================================
      if (playMode === 'GOAL_CELEBRATION') {
        celebrationState.timer = Math.max(0, celebrationState.timer - dt);
        const scorer = celebrationState.scorer;
        const cTime = 3.1 - celebrationState.timer;

        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          a.mesh.ringIndicator.visible = false;
          a.mesh.headMarker.visible = false;

          if (a === scorer) {
            setPlayerNameTag(
              a.mesh,
              toShortPlayerName(a.player.name),
              true,
              a.team === 'home' ? '#38bdf8' : '#fb7185'
            );
            const targetX = Math.max(-PITCH_HALF_X + 3, Math.min(PITCH_HALF_X - 3, celebrationState.spotX * 0.85));
            const targetZ = Math.sign(celebrationState.spotZ || 1) * (PITCH_HALF_Z - 4.5);
            const dx = targetX - a.x;
            const dz = targetZ - a.z;
            const d = Math.hypot(dx, dz);
            const isKneeSlide = a.celebrationKind === 2 && cTime > 1.35;

            if (d > 1.2 && !isKneeSlide) {
              a.vx = (dx / d) * 7.2;
              a.vz = (dz / d) * 7.2;
              a.x += a.vx * dt;
              a.z += a.vz * dt;
              a.facing = Math.atan2(a.vx, a.vz);
            } else if (isKneeSlide) {
              a.vx *= Math.exp(-2.8 * dt);
              a.vz *= Math.exp(-2.8 * dt);
              a.x += a.vx * dt;
              a.z += a.vz * dt;
            } else {
              a.vx = 0;
              a.vz = 0;
              a.facing += dt * 1.4;
            }

            if (isKneeSlide) {
              a.mesh.group.position.set(a.x, 0, a.z);
              a.mesh.group.rotation.y = a.facing;
              a.mesh.bodyGroup.position.set(0, -0.34, 0);
              a.mesh.bodyGroup.rotation.set(-0.22, 0, 0);
              a.mesh.leftLeg.rotation.x = -0.35;
              a.mesh.rightLeg.rotation.x = -0.35;
              a.mesh.leftKnee.rotation.x = 1.65;
              a.mesh.rightKnee.rotation.x = 1.65;
              a.mesh.leftArm.rotation.set(-1.1, 0, -1.25);
              a.mesh.rightArm.rotation.set(-1.1, 0, 1.25);
              a.mesh.leftElbow.rotation.x = -0.35;
              a.mesh.rightElbow.rotation.x = -0.35;
            } else if (a.celebrationKind === 0) {
              // Classic PES 2 Airplane celebration
              const wingTilt = Math.sin(cTime * 5.2) * 0.24;
              const legSwing = Math.sin(cTime * 11) * 0.62;
              a.mesh.group.position.set(a.x, Math.abs(Math.sin(cTime * 6)) * 0.14, a.z);
              a.mesh.group.rotation.y = a.facing;
              a.mesh.bodyGroup.position.set(0, 0, 0);
              a.mesh.bodyGroup.rotation.set(0.22, 0, wingTilt);
              a.mesh.leftArm.rotation.set(0, 0, -1.48);
              a.mesh.rightArm.rotation.set(0, 0, 1.48);
              a.mesh.leftElbow.rotation.x = -0.1;
              a.mesh.rightElbow.rotation.x = -0.1;
              a.mesh.leftLeg.rotation.x = legSwing;
              a.mesh.rightLeg.rotation.x = -legSwing;
              a.mesh.leftKnee.rotation.x = Math.max(0.1, -legSwing * 1.1);
              a.mesh.rightKnee.rotation.x = Math.max(0.1, legSwing * 1.1);
            } else {
              // Fist-pump sprint & celebratory jump
              const hop = Math.abs(Math.sin(cTime * 7.5)) * 0.42;
              const legSwing = Math.sin(cTime * 11) * 0.55;
              a.mesh.group.position.set(a.x, hop, a.z);
              a.mesh.group.rotation.y = a.facing;
              a.mesh.bodyGroup.position.set(0, 0, 0);
              a.mesh.bodyGroup.rotation.set(-0.12, 0, 0);
              a.mesh.leftArm.rotation.set(-2.5 + Math.sin(cTime * 10) * 0.45, 0, -0.3);
              a.mesh.rightArm.rotation.set(-2.5 - Math.sin(cTime * 10) * 0.45, 0, 0.3);
              a.mesh.leftElbow.rotation.x = -0.55;
              a.mesh.rightElbow.rotation.x = -0.55;
              a.mesh.leftLeg.rotation.x = legSwing;
              a.mesh.rightLeg.rotation.x = -legSwing;
              a.mesh.leftKnee.rotation.x = Math.max(0.1, -legSwing * 1.05);
              a.mesh.rightKnee.rotation.x = Math.max(0.1, legSwing * 1.05);
            }
          } else if (a.team === celebrationState.scoringSide && scorer && !a.isGk) {
            setPlayerNameTag(a.mesh, '', false);
            const dx = scorer.x - a.x;
            const dz = scorer.z - a.z;
            const d = Math.hypot(dx, dz);
            if (d > 1.85 && d < 36) {
              a.vx = (dx / d) * 6.2;
              a.vz = (dz / d) * 6.2;
              a.x += a.vx * dt;
              a.z += a.vz * dt;
              a.facing = Math.atan2(a.vx, a.vz);
              a.stridePhase += dt * 12;
              const legSwing = Math.sin(a.stridePhase) * 0.65;
              a.mesh.leftLeg.rotation.x = legSwing;
              a.mesh.rightLeg.rotation.x = -legSwing;
              a.mesh.leftKnee.rotation.x = Math.max(0.1, -legSwing * 1.1);
              a.mesh.rightKnee.rotation.x = Math.max(0.1, legSwing * 1.1);
            } else {
              a.vx = 0;
              a.vz = 0;
              a.facing = Math.atan2(dx, dz);
              a.mesh.leftLeg.rotation.x *= 0.8;
              a.mesh.rightLeg.rotation.x *= 0.8;
              a.mesh.leftKnee.rotation.x *= 0.8;
              a.mesh.rightKnee.rotation.x *= 0.8;
            }
            const cheerHop = d < 3.5 ? Math.abs(Math.sin(cTime * 6 + a.index)) * 0.25 : 0;
            a.mesh.group.position.set(a.x, cheerHop, a.z);
            a.mesh.group.rotation.y = a.facing;
            a.mesh.bodyGroup.position.set(0, 0, 0);
            a.mesh.bodyGroup.rotation.set(0.08, 0, 0);
            a.mesh.leftArm.rotation.set(-2.55, 0, -0.22);
            a.mesh.rightArm.rotation.set(-2.55, 0, 0.22);
            a.mesh.leftElbow.rotation.x = -0.35;
            a.mesh.rightElbow.rotation.x = -0.35;
          } else {
            setPlayerNameTag(a.mesh, '', false);
            // Opponents show frustration (slump torso & bowed head)
            a.vx = 0;
            a.vz = 0;
            a.mesh.group.position.set(a.x, 0, a.z);
            a.mesh.bodyGroup.position.set(0, 0, 0);
            a.mesh.bodyGroup.rotation.set(0.3, 0, 0);
            a.mesh.headGroup.rotation.set(0.36, 0, 0);
            a.mesh.leftArm.rotation.set(0.24, 0, 0.14);
            a.mesh.rightArm.rotation.set(0.24, 0, -0.14);
            a.mesh.leftElbow.rotation.x = -0.45;
            a.mesh.rightElbow.rotation.x = -0.45;
            a.mesh.leftLeg.rotation.x = 0;
            a.mesh.rightLeg.rotation.x = 0;
            a.mesh.leftKnee.rotation.x = 0.08;
            a.mesh.rightKnee.rotation.x = 0.08;
          }
        }

        // Physical ball flight & containment inside the 3D goal net during goal celebration
        const netStep = stepBallInsideGoalNet(
          ball,
          celebrationState.goalSideSign,
          dt,
          _netStepResult,
          PITCH_HALF_X,
          GOAL_HALF_Z,
          GOAL_HEIGHT,
          GOAL_NET_DEPTH,
          0.25
        );
        if (netStep.hitSurface !== 'none') {
          stadium.triggerGoalNetRipple(
            celebrationState.goalSideSign,
            netStep.impactZ,
            netStep.impactY,
            netStep.preVx,
            netStep.preVy,
            netStep.preVz,
            netStep.impactX
          );
          soundEngine.playNetImpact(Math.min(1.3, Math.max(0.4, netStep.impactSpeed / 17)));
        }
        ballMesh.rotation.x += ball.vz * dt * 2.2;
        ballMesh.rotation.z -= ball.vx * dt * 2.2;
        ballMesh.position.set(ball.x, ball.y, ball.z);
        ballShadow.position.set(ball.x, 0.025, ball.z);
        const goalShadowScale = Math.max(0.45, 1 - (ball.y - 0.25) * 0.14);
        ballShadow.scale.setScalar(goalShadowScale);
        updateRefereeVisual(dt, false);

        if (celebrationState.timer <= 0) {
          setupSetPiece(
            'kickoff',
            celebrationState.scoringSide === 'home' ? 'away' : 'home',
            0,
            0
          );
          soundEngine.playWhistle('start');
          triggerRefereeAction('whistle', 0, 0, 1.1);
        }
        return;
      }

      // ============================================================
      // SET PIECE MODE (Kickoff / Throw-In / Corner / Goal Kick / Free Kick / Penalty)
      // ============================================================
      if (playMode === 'SET_PIECE') {
        const taker = setPieceState.taker;
        const isUserTaking = setPieceState.team === cSide;
        const isSteeringFk =
          setPieceState.kind === 'free_kick' &&
          isUserTaking &&
          (shotCharging || Math.abs(inX) > 0.1 || Math.abs(inZ) > 0.1 || Math.abs(padRightStickX) > 0.15 || Math.abs(padRightStickZ) > 0.15);

        if (!isSteeringFk) {
          setPieceState.timer += dt;
        }
        shotAimRig.group.visible = false;

        if (shotCharging) {
          shotChargeVal = Math.min(1, shotChargeVal + dt * 1.15);
          const rounded = Math.round(shotChargeVal * 100);
          if (rounded !== lastShownShotCharge) {
            lastShownShotCharge = rounded;
            setShotCharge(rounded);
          }
        } else if (lastShownShotCharge > 0) {
          lastShownShotCharge = 0;
          setShotCharge(0);
        }

        // Interactive PES-style directional arrow & target ring on Free Kicks
        if (setPieceState.kind === 'free_kick' && isUserTaking && taker) {
          const attDir = attackDirectionFor(taker.team);
          const goalX = attDir * PITCH_HALF_X;
          const steerZ = Math.abs(inZ) > 0.1 ? inZ : Math.abs(padRightStickX) > 0.15 ? padRightStickX : 0;
          const steerLoft = Math.abs(inX) > 0.1 ? inX * attDir : Math.abs(padRightStickZ) > 0.15 ? -padRightStickZ : 0;

          fkAimZNorm = Math.max(-1.12, Math.min(1.12, fkAimZNorm + steerZ * dt * 1.35));
          fkLoftBias = Math.max(-1, Math.min(1, fkLoftBias + steerLoft * dt * 1.25));

          const previewCharge = shotCharging ? Math.max(0.18, shotChargeVal) : 0.45;
          const fkPrev = computeShotAimPreview({
            charge: previewCharge,
            shooterX: ball.x,
            shooterZ: ball.z,
            goalX,
            attDir,
            aimX: fkLoftBias * attDir,
            aimZ: fkAimZNorm,
            shooterFacing: taker.facing,
            composure: taker.attrs.composure,
            finishing: taker.attrs.finishing,
            isFreeKick: true,
          });

          taker.facing = Math.atan2(fkPrev.dirX, fkPrev.dirZ);

          const fkArrowLen = Math.min(11.5, 4.4 + previewCharge * 6.4);
          fkAimRig.group.visible = true;
          fkAimRig.group.position.set(ball.x, 0.06, ball.z);
          fkAimRig.group.rotation.y = Math.atan2(fkPrev.dirX, fkPrev.dirZ);
          fkAimRig.shaft.scale.set(1, 1, fkArrowLen);
          fkAimRig.head.position.set(0, 0, fkArrowLen);
          const fkColor =
            fkPrev.powerTier === 'overcharged'
              ? 0xf43f5e
              : fkPrev.powerTier === 'high'
                ? 0xfacc15
                : fkPrev.powerTier === 'medium'
                  ? 0x38bdf8
                  : 0x34d399;
          fkAimRig.shaftMat.color.setHex(fkColor);
          fkAimRig.headMat.color.setHex(fkColor);
          fkTargetRingMat.color.setHex(fkColor);

          const clampedGoalY = Math.max(0.28, Math.min(GOAL_HEIGHT + 0.65, fkPrev.expectedGoalY));
          fkTargetGroup.visible = true;
          fkTargetGroup.position.set(goalX - attDir * 0.2, clampedGoalY, fkPrev.targetZ);

          const arcSpan = Math.min(fkPrev.distance * 0.52, 16.0);
          for (let pIdx = 0; pIdx < fkArcPips.length; pIdx++) {
            const tFrac = (pIdx + 1) / (fkArcPips.length + 0.5);
            const px = ball.x + fkPrev.dirX * arcSpan * tFrac;
            const pz = ball.z + fkPrev.dirZ * arcSpan * tFrac;
            const py = 0.28 + Math.sin(tFrac * Math.PI * 0.85) * Math.max(0.32, clampedGoalY * 0.85);
            fkArcPips[pIdx].position.set(px, py, pz);
            fkArcPips[pIdx].visible = true;
          }

          const cornerSide: string =
            fkPrev.targetCornerNorm < -0.26
              ? 'Canto Esquerdo'
              : fkPrev.targetCornerNorm > 0.26
                ? 'Canto Direito'
                : 'Centro do Gol';
          const heightTxt: string =
            fkPrev.expectedGoalY < 0.78
              ? 'Rasteira'
              : fkPrev.expectedGoalY < 1.62
                ? 'Meia Altura'
                : fkPrev.expectedGoalY <= GOAL_HEIGHT + 0.08
                  ? 'Alta (Gaveta)'
                  : 'Muito Alta!';
          const hudKey = `${cornerSide}|${heightTxt}`;
          if (hudKey !== lastFkHudKey) {
            lastFkHudKey = hudKey;
            setFreeKickAimHud({ sideLabel: cornerSide, heightLabel: heightTxt });
          }
        } else {
          fkAimRig.group.visible = false;
          fkTargetGroup.visible = false;
          for (let pIdx = 0; pIdx < fkArcPips.length; pIdx++) fkArcPips[pIdx].visible = false;
          if (lastFkHudKey !== '') {
            lastFkHudKey = '';
            setFreeKickAimHud(null);
          }
        }

        // Allow defending GK to shift along line during penalty!
        if (setPieceState.kind === 'penalty' && !isUserTaking) {
          const defGk = actors.find((a) => a.team === cSide && a.isGk && !a.sentOff);
          if (defGk && Math.abs(inZ) > 0.1) {
            defGk.z = Math.max(-GOAL_HALF_Z * 0.85, Math.min(GOAL_HALF_Z * 0.85, defGk.z + inZ * dt * 4.5));
          }
        }

        // Update visual positions during set piece
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          a.mesh.group.position.set(a.x, 0, a.z);
          a.mesh.group.rotation.y = a.facing;
          const isTaker = a === taker;
          a.mesh.ringIndicator.visible = isTaker;
          a.mesh.headMarker.visible = false;
          setPlayerNameTag(
            a.mesh,
            toShortPlayerName(a.player.name),
            isTaker,
            a.team === 'home' ? '#38bdf8' : '#fb7185'
          );
          if (isTaker && setPieceState.kind === 'throw_in') {
            a.mesh.leftArm.rotation.set(-2.95, 0, -0.1);
            a.mesh.rightArm.rotation.set(-2.95, 0, 0.1);
          }
        }
        ballMesh.position.set(ball.x, ball.y, ball.z);
        ballShadow.position.set(ball.x, 0.025, ball.z);
        updateRefereeVisual(dt, true);

        pendingInputBuffer.action = null;
        let triggeredAction: 'pass' | 'cross' | 'through' | 'shoot' | null = null;
        if (isUserTaking) {
          if (actionTriggerRef.current.pass) {
            actionTriggerRef.current.pass = false;
            triggeredAction = 'pass';
          } else if (actionTriggerRef.current.cross) {
            actionTriggerRef.current.cross = false;
            triggeredAction = 'cross';
          } else if (actionTriggerRef.current.through) {
            actionTriggerRef.current.through = false;
            triggeredAction = 'through';
          } else if (actionTriggerRef.current.shoot) {
            actionTriggerRef.current.shoot = false;
            triggeredAction = 'shoot';
          } else if (actionTriggerRef.current.slideTackle) {
            actionTriggerRef.current.slideTackle = false;
            if (setPieceState.kind === 'kickoff') {
              triggeredAction = 'pass';
            }
          }
        } else {
          actionTriggerRef.current.pass = false;
          actionTriggerRef.current.cross = false;
          actionTriggerRef.current.through = false;
          actionTriggerRef.current.shoot = false;
          actionTriggerRef.current.slideTackle = false;
        }

        if (triggeredAction && taker) {
          resetBodyPose(taker);
          executeSetPieceKick(taker, inX, inZ, setPieceState.kind, triggeredAction);
        } else if (!isUserTaking && setPieceState.timer >= setPieceState.autoAiDelay) {
          if (taker) {
            resetBodyPose(taker);
            const aiChoice =
              setPieceState.kind === 'penalty'
                ? 'shoot'
                : setPieceState.kind === 'corner'
                  ? 'cross'
                  : 'pass';
            executeSetPieceKick(taker, 0, 0, setPieceState.kind, aiChoice);
          } else {
            playMode = 'LIVE';
          }
        }

        radarAccumulator += dt;
        if (radarAccumulator >= 0.06) {
          radarAccumulator = 0;
          drawRadarMinimap(cSide);
        }
        return;
      }

      // Hide free-kick aiming rigs during open play
      fkAimRig.group.visible = false;
      fkTargetGroup.visible = false;
      for (let pIdx = 0; pIdx < fkArcPips.length; pIdx++) fkArcPips[pIdx].visible = false;
      if (lastFkHudKey !== '') {
        lastFkHudKey = '';
        setFreeKickAimHud(null);
      }

      // ============================================================
      // LIVE OPEN PLAY SIMULATION
      // ============================================================
      if (shotCharging) {
        shotChargeVal = Math.min(1, shotChargeVal + dt * 1.15);
        const rounded = Math.round(shotChargeVal * 100);
        if (rounded !== lastShownShotCharge) {
          lastShownShotCharge = rounded;
          setShotCharge(rounded);
        }
      } else if (lastShownShotCharge > 0) {
        lastShownShotCharge = 0;
        setShotCharge(0);
      }

      const activeActor =
        actors.find((a) => a.team === cSide && a.index === userControlledIdx && !a.sentOff) ||
        actors.find((a) => a.team === cSide && !a.isGk && !a.sentOff) ||
        actors.find((a) => a.team === cSide && !a.sentOff)!;

      if (ball.owner && ball.owner.team === cSide && !ball.owner.isGk && !ball.owner.sentOff) {
        userControlledIdx = ball.owner.index;
      }

      // Track AI counter-attack window on possession change
      const curOwnerTeam = ball.owner ? ball.owner.team : null;
      if (curOwnerTeam && curOwnerTeam !== prevPossessionTeam) {
        if (curOwnerTeam !== cSide) {
          aiCounterTimer = 5.5;
        }
        prevPossessionTeam = curOwnerTeam;
      }
      if (aiCounterTimer > 0) aiCounterTimer = Math.max(0, aiCounterTimer - dt);

      // Consume buffered 0.30s one-touch input once user controls the ball
      let consumedBufferAction = false;
      if (pendingInputBuffer.action && nowMs <= pendingInputBuffer.expiresAt) {
        if (ball.owner && ball.owner.team === cSide) {
          actionTriggerRef.current[pendingInputBuffer.action] = true;
          if (pendingInputBuffer.finesse) actionTriggerRef.current.finesse = true;
          if (pendingInputBuffer.supportMod) actionTriggerRef.current.supportMod = true;
          pendingInputBuffer.action = null;
          consumedBufferAction = true;
        }
      } else if (pendingInputBuffer.action && nowMs > pendingInputBuffer.expiresAt) {
        pendingInputBuffer.action = null;
      }

      // Explicit Switch Player (L1 / Q)
      if (actionTriggerRef.current.switchPlayer) {
        actionTriggerRef.current.switchPlayer = false;
        if (!ball.owner || ball.owner.team !== cSide) {
          switchToNearestDefender(cSide);
        }
      }

      // PES Dribble & Skill Moves (Right Analog Stick / C)
      if (actionTriggerRef.current.dribble) {
        actionTriggerRef.current.dribble = false;
        if (activeActor && !activeActor.sentOff && activeActor.dribbleCooldown <= 0) {
          const attrs = activeActor.attrs;
          const skillRes = resolvePesSkillMove({
            moveX: inX,
            moveZ: inZ,
            rightStickX: padRightStickX,
            rightStickZ: padRightStickZ,
            facing: activeActor.facing,
            dribbling: attrs.dribbling,
            agility: attrs.agility,
            stamina: activeActor.stamina,
          });
          const len = Math.hypot(skillRes.dirX, skillRes.dirZ) || 1;
          activeActor.vx = (skillRes.dirX / len) * skillRes.burstSpeed;
          activeActor.vz = (skillRes.dirZ / len) * skillRes.burstSpeed;
          activeActor.skillKind = skillRes.kind;
          activeActor.dribbleTimer = skillRes.duration;
          activeActor.dribbleCooldown = skillRes.cooldown;
          activeActor.stamina = Math.max(0.06, activeActor.stamina - Math.min(0.014, skillRes.staminaCost * 0.35));
          soundEngine.playKick(0.28);
        }
      }

      const distActiveToBall = activeActor
        ? Math.hypot(ball.x - activeActor.x, ball.z - activeActor.z)
        : 99;

      // Ground Pass & 1-2 Tabelinha (✕ / J, + L1/Q for 1-2 run)
      if (actionTriggerRef.current.pass) {
        actionTriggerRef.current.pass = false;
        const oneTwoMod = actionTriggerRef.current.supportMod;
        actionTriggerRef.current.supportMod = false;
        if (ball.owner && ball.owner.team === cSide) {
          const passer = ball.owner;
          const attrs = passer.attrs;
          const found = findBestPassTarget(passer, inX, inZ, 0.75);
          const pFatigue = computeActorFatigue(passer, propsRef.current.minute);
          const fatiguePen = 1 + pFatigue * 0.95;
          const precisionErr = Math.max(0.18, (95 - attrs.passing) * 0.052) * fatiguePen;
          if (found) {
            const dxP = found.tx - ball.x;
            const dzP = found.tz - ball.z;
            const dist = Math.hypot(dxP, dzP) || 1;
            const facingDot =
              Math.sin(passer.facing) * (dxP / dist) +
              Math.cos(passer.facing) * (dzP / dist);
            const balanceMult = facingDot < 0.25 ? 1.8 : facingDot < 0.65 ? 1.2 : 1.0;
            const finalErr = precisionErr * balanceMult;
            const tx = found.tx + (Math.random() - 0.5) * finalErr;
            const tz = found.tz + (Math.random() - 0.5) * finalErr;
            const passDist = Math.hypot(tx - ball.x, tz - ball.z);
            const arrivalSpd = 6.0 + Math.max(0, attrs.passing - 70) * 0.055;
            const passSpd = solvePassLaunchSpeed(passDist, 0.25, arrivalSpd);
            kickBall(passer, tx, tz, passSpd, 0.25, false, true, {
              intendedReceiver: found.target,
              passKind: 'ground',
            });
            if (oneTwoMod) {
              passer.oneTwoRunTimer = 2.6;
            }
            userControlledIdx = found.target.index;
          } else {
            const dir = attackDirectionFor(cSide);
            const tx = ball.x + dir * 16;
            const tz = ball.z + inZ * 7;
            const dist = Math.hypot(tx - ball.x, tz - ball.z);
            kickBall(passer, tx, tz, solvePassLaunchSpeed(dist, 0.35, 5.2), 0.35, false, true);
          }
        } else if (!ball.owner && distActiveToBall < 3.4) {
          pendingInputBuffer.action = 'pass';
          pendingInputBuffer.supportMod = oneTwoMod;
          pendingInputBuffer.expiresAt = nowMs + 320;
        } else {
          switchToNearestDefender(cSide);
        }
      }

      // Cross & Lofted Pass (○ / I, + R1/R for driven low whip)
      if (actionTriggerRef.current.cross) {
        actionTriggerRef.current.cross = false;
        const lowCrossMod = actionTriggerRef.current.finesse || finesseHeld;
        actionTriggerRef.current.finesse = false;
        if (ball.owner && ball.owner.team === cSide) {
          const crosser = ball.owner;
          const attrs = crosser.attrs;
          const attDir = attackDirectionFor(cSide);
          const inCrossZone = crosser.x * attDir > 16 && Math.abs(crosser.z) > 10;
          const cross = inCrossZone
            ? findCrossTarget(crosser)
            : (() => {
                const longPass = findBestPassTarget(crosser, inX, inZ, 3.2);
                return longPass || findCrossTarget(crosser);
              })();
          const fatiguePen = 1 + computeActorFatigue(crosser, propsRef.current.minute) * 0.95;
          const dxC = cross.tx - ball.x;
          const dzC = cross.tz - ball.z;
          const distC = Math.hypot(dxC, dzC) || 1;
          const facingDot =
            Math.sin(crosser.facing) * (dxC / distC) +
            Math.cos(crosser.facing) * (dzC / distC);
          const balanceMult = facingDot < 0.25 ? 1.7 : facingDot < 0.65 ? 1.22 : 1.0;
          const err = Math.max(0.4, (93 - attrs.crossing) * 0.08) * fatiguePen * balanceMult;
          const tx = cross.tx + (Math.random() - 0.5) * err;
          const tz = cross.tz + (Math.random() - 0.5) * err;
          const dist = Math.hypot(tx - ball.x, tz - ball.z);
          const loft = lowCrossMod ? 2.5 : Math.min(8.4, 6.2 + dist * 0.065);
          const arrival = lowCrossMod ? 6.2 : 4.4;
          const spd = solvePassLaunchSpeed(dist, loft, arrival);
          const spinAccel = inCrossZone ? Math.sign(ball.z || 1) * 3.4 : 0;
          kickBall(crosser, tx, tz, spd, loft, false, true, {
            spinAccelPerp: spinAccel,
            intendedReceiver: cross.target,
            passKind: inCrossZone ? 'cross' : 'lofted',
          });
          if (cross.target) userControlledIdx = cross.target.index;
        } else if (!ball.owner && distActiveToBall < 3.4) {
          pendingInputBuffer.action = 'cross';
          pendingInputBuffer.finesse = lowCrossMod;
          pendingInputBuffer.expiresAt = nowMs + 320;
        } else {
          switchToNearestDefender(cSide);
        }
      }

      // Through Ball & Chipped High Through (△ / L, + L1/Q for lofted chip)
      if (actionTriggerRef.current.through) {
        actionTriggerRef.current.through = false;
        const chippedThrough = actionTriggerRef.current.supportMod;
        actionTriggerRef.current.supportMod = false;
        if (ball.owner && ball.owner.team === cSide) {
          const passer = ball.owner;
          const attrs = passer.attrs;
          const found = findBestPassTarget(passer, inX, inZ, 8.8);
          if (found) {
            const fatiguePen = 1 + computeActorFatigue(passer, propsRef.current.minute) * 0.95;
            const dxT = found.tx - ball.x;
            const dzT = found.tz - ball.z;
            const dist = Math.hypot(dxT, dzT) || 1;
            const facingDot =
              Math.sin(passer.facing) * (dxT / dist) +
              Math.cos(passer.facing) * (dzT / dist);
            const balanceMult = facingDot < 0.25 ? 1.72 : facingDot < 0.65 ? 1.24 : 1.0;
            const err = Math.max(0.28, (94 - attrs.vision) * 0.062) * fatiguePen * balanceMult;
            const tx = found.tx + (Math.random() - 0.5) * err;
            const tz = found.tz + (Math.random() - 0.5) * err;
            const passDist = Math.hypot(tx - ball.x, tz - ball.z);
            const loft = chippedThrough ? 6.4 : 0.75;
            const arrival = chippedThrough ? 4.4 : 6.4;
            const passSpd = solvePassLaunchSpeed(passDist, loft, arrival);
            kickBall(passer, tx, tz, passSpd, loft, false, true, {
              intendedReceiver: found.target,
              passKind: chippedThrough ? 'lofted' : 'through',
            });
            found.target.oneTwoRunTimer = 1.85;
            userControlledIdx = found.target.index;
          }
        } else if (!ball.owner && distActiveToBall < 3.4) {
          pendingInputBuffer.action = 'through';
          pendingInputBuffer.supportMod = chippedThrough;
          pendingInputBuffer.expiresAt = nowMs + 320;
        } else {
          switchToNearestDefender(cSide);
        }
      }

      // Dedicated Slide Tackle (○ Def / Space)
      if (actionTriggerRef.current.slideTackle) {
        actionTriggerRef.current.slideTackle = false;
        if (activeActor && !activeActor.sentOff && (!ball.owner || ball.owner.team !== cSide) && activeActor.tackleCooldown <= 0) {
          const attrs = activeActor.attrs;
          const toBallX = ball.x - activeActor.x;
          const toBallZ = ball.z - activeActor.z;
          const toBallLen = Math.hypot(toBallX, toBallZ) || 1;
          const hasDir = Math.abs(inX) > 0.15 || Math.abs(inZ) > 0.15;
          const rawX = hasDir ? (inX * 0.45 + (toBallX / toBallLen) * 0.55) : (toBallX / toBallLen);
          const rawZ = hasDir ? (inZ * 0.45 + (toBallZ / toBallLen) * 0.55) : (toBallZ / toBallLen);
          const normLen = Math.hypot(rawX, rawZ) || 1;
          const sdx = rawX / normLen;
          const sdz = rawZ / normLen;

          const slideSpd = (15.4 + (attrs.pace - 65) * 0.09) * (0.78 + activeActor.stamina * 0.22);
          activeActor.vx = sdx * slideSpd;
          activeActor.vz = sdz * slideSpd;
          activeActor.slideDirX = sdx;
          activeActor.slideDirZ = sdz;
          activeActor.slideResolved = false;
          activeActor.facing = Math.atan2(sdx, sdz);
          activeActor.slideTimer = 0.44;
          activeActor.tackleCooldown = 0.92;
          activeActor.stamina = Math.max(0.06, activeActor.stamina - 0.015);
        }
      }

      // PES Progressive Shot (□ / K) & Standing Tackle
      if (actionTriggerRef.current.shoot) {
        actionTriggerRef.current.shoot = false;
        if (ball.owner && ball.owner.team === cSide) {
          const shooter = ball.owner;
          const attrs = shooter.attrs;
          const pwr = Math.max(0.08, shotChargeVal || 0.42);
          const useFin = shotChargeFinesse || finesseHeld;
          shotChargeVal = 0;
          shotChargeFinesse = false;
          actionTriggerRef.current.finesse = false;
          const attDir = attackDirectionFor(cSide);
          const goalX = attDir * PITCH_HALF_X;

          let underPressure = false;
          for (let j = 0; j < actors.length; j++) {
            const opp = actors[j];
            if (opp.team !== cSide && !opp.sentOff && !opp.isGk) {
              if (Math.hypot(opp.x - shooter.x, opp.z - shooter.z) < 2.35) {
                underPressure = true;
                break;
              }
            }
          }

          const shooterFatigue = computeActorFatigue(shooter, propsRef.current.minute);
          const effectiveShotStam = Math.max(0.12, 1.0 - shooterFatigue * 1.05);
          const shotRes = computePesShotTrajectory({
            charge: pwr,
            shooterX: shooter.x,
            shooterZ: shooter.z,
            goalX,
            attDir,
            aimX: inX,
            aimZ: inZ,
            shooterFacing: shooter.facing,
            finishing: attrs.finishing,
            strength: attrs.strength,
            agility: attrs.agility,
            composure: attrs.composure,
            preferredFoot: shooter.player.preferredFoot,
            stamina: effectiveShotStam,
            underPressure,
            finesse: useFin,
            firstTime: consumedBufferAction,
          });
          kickBall(shooter, shotRes.targetX, shotRes.targetZ, shotRes.speed, shotRes.loft, true, true, {
            spinAccelPerp: shotRes.spinAccelPerp,
            passKind: 'shot',
          });
        } else if (!ball.owner && distActiveToBall < 3.4) {
          pendingInputBuffer.action = 'shoot';
          pendingInputBuffer.finesse = finesseHeld;
          pendingInputBuffer.expiresAt = nowMs + 320;
        } else if (activeActor && !activeActor.sentOff && activeActor.tackleCooldown <= 0) {
          const attrs = activeActor.attrs;
          const dx = ball.x - activeActor.x;
          const dz = ball.z - activeActor.z;
          const d = Math.hypot(dx, dz) || 1;
          const lungeSpd = (13.2 + (attrs.pace - 65) * 0.08) * (0.78 + activeActor.stamina * 0.22);
          activeActor.vx = (dx / d) * lungeSpd;
          activeActor.vz = (dz / d) * lungeSpd;
          activeActor.tackleCooldown = 0.68;
          const tackleReach = 1.95 + (attrs.marking - 65) * 0.014;
          if (d < tackleReach) {
            const carrier = ball.owner;
            const carrierDribble = carrier
              ? carrier.attrs.dribbling * (carrier.isShielding ? 1.24 : 1.0)
              : 50;
            const carrierStam = carrier ? carrier.stamina : 0.8;
            const winOdds = carrier
              ? carrier.dribbleTimer > 0 || carrier.isShielding
                ? Math.max(
                    0.2,
                    0.46 + ((attrs.marking * activeActor.stamina) - (carrierDribble * carrierStam)) * 0.011
                  )
                : Math.max(
                    0.42,
                    0.75 + ((attrs.marking * activeActor.stamina) - (carrierDribble * carrierStam)) * 0.01
                  )
              : 0.9;
            if (Math.random() < winOdds) {
              if (carrier && carrier.team !== cSide) {
                propsRef.current.onTelemetryDelta({ tackleSide: cSide });
                if (Math.random() < (carrier.isShielding ? 0.14 : 0.065)) {
                  handleFoulOrHandball(activeActor, carrier.team, carrier.x, carrier.z, 'foul_slide');
                  return;
                }
              }
              if (carrier) carrier.stumbleTimer = 0.24;
              ball.owner = activeActor;
              ball.pickupLock = 0.25;
              soundEngine.playKick(0.4);
            }
          }
        }
      }

      // Open-play directional shot aiming arrow anchored at controlled ball carrier
      if (ball.owner && ball.owner.team === cSide && !ball.owner.isGk) {
        const carrier = ball.owner;
        const attDir = attackDirectionFor(cSide);
        const goalX = attDir * PITCH_HALF_X;
        const distToGoal = Math.hypot(goalX - carrier.x, -carrier.z);
        const aimingLateral = Math.abs(inZ) > 0.14;
        if (shotCharging || (distToGoal < 33 && (aimingLateral || carrier.x * attDir > 10))) {
          const prevCharge = shotCharging ? Math.max(0.1, shotChargeVal) : 0.42;
          const aimPrev = computeShotAimPreview({
            charge: prevCharge,
            shooterX: carrier.x,
            shooterZ: carrier.z,
            goalX,
            attDir,
            aimX: inX,
            aimZ: inZ,
            shooterFacing: carrier.facing,
            composure: carrier.attrs.composure,
            finishing: carrier.attrs.finishing,
            isFreeKick: false,
          });
          const arrowLen = shotCharging ? 2.4 + prevCharge * 4.4 : 2.35;
          shotAimRig.group.visible = true;
          shotAimRig.group.position.set(carrier.x, 0.055, carrier.z);
          shotAimRig.group.rotation.y = Math.atan2(aimPrev.dirX, aimPrev.dirZ);
          shotAimRig.shaft.scale.set(1, 1, arrowLen);
          shotAimRig.head.position.set(0, 0, arrowLen);
          const arrowColor = !shotCharging
            ? 0xfef08a
            : aimPrev.powerTier === 'overcharged'
              ? 0xf43f5e
              : aimPrev.powerTier === 'high'
                ? 0xfacc15
                : aimPrev.powerTier === 'medium'
                  ? 0x38bdf8
                  : 0x34d399;
          shotAimRig.shaftMat.color.setHex(arrowColor);
          shotAimRig.headMat.color.setHex(arrowColor);
          const op = shotCharging ? 0.92 : 0.42;
          shotAimRig.shaftMat.opacity = op * 0.85;
          shotAimRig.headMat.opacity = op;
        } else {
          shotAimRig.group.visible = false;
        }
      } else {
        shotAimRig.group.visible = false;
      }

      const mentalityShift =
        curMentality === 'Ofensivo' ? 8.5 : curMentality === 'Defensivo' ? -8.5 : 0;

      // Find 1st and 2nd nearest defenders per team (zero allocations)
      let nearestHome: ActorState | null = null;
      let secondNearestHome: ActorState | null = null;
      let nearestAway: ActorState | null = null;
      let secondNearestAway: ActorState | null = null;
      let bestHomeD = Infinity;
      let secondHomeD = Infinity;
      let bestAwayD = Infinity;
      let secondAwayD = Infinity;
      let secondOppXHome = -PITCH_HALF_X;
      let firstOppXHome = -PITCH_HALF_X;
      let secondOppXAway = PITCH_HALF_X;
      let firstOppXAway = PITCH_HALF_X;
      let homeGk: ActorState | null = null;
      let awayGk: ActorState | null = null;

      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.sentOff) continue;
        if (a.isGk) {
          if (a.team === 'home') homeGk = a;
          else awayGk = a;
        } else {
          const d = Math.hypot(a.x - ball.x, a.z - ball.z);
          if (a.team === 'home') {
            if (d < bestHomeD) {
              secondHomeD = bestHomeD;
              secondNearestHome = nearestHome;
              bestHomeD = d;
              nearestHome = a;
            } else if (d < secondHomeD) {
              secondHomeD = d;
              secondNearestHome = a;
            }
          } else {
            if (d < bestAwayD) {
              secondAwayD = bestAwayD;
              secondNearestAway = nearestAway;
              bestAwayD = d;
              nearestAway = a;
            } else if (d < secondAwayD) {
              secondAwayD = d;
              secondNearestAway = a;
            }
          }
        }
        const attDirAway = attackDirectionFor('away');
        if (a.team === 'home') {
          const p = a.x * attDirAway;
          if (p > firstOppXHome) {
            secondOppXHome = firstOppXHome;
            firstOppXHome = p;
          } else if (p > secondOppXHome) {
            secondOppXHome = p;
          }
        } else {
          const attDirHome = attackDirectionFor('home');
          const p = a.x * attDirHome;
          if (p > firstOppXAway) {
            secondOppXAway = firstOppXAway;
            firstOppXAway = p;
          } else if (p > secondOppXAway) {
            secondOppXAway = p;
          }
        }
      }

      const homeDir = attackDirectionFor('home');
      const { homeGoals: curHomeGoals, awayGoals: curAwayGoals, minute: curMatchMin } = propsRef.current;
      const minuteDrainFactor = computeMatchStaminaDrainFactor(curMatchMin);
      let homeSentOffCount = 0;
      let awaySentOffCount = 0;
      for (let i = 0; i < actors.length; i++) {
        const ac = actors[i];
        if (ac.sentOff) {
          if (ac.team === 'home') homeSentOffCount += 1;
          else awaySentOffCount += 1;
        }
      }

      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.sentOff) continue;

        if (a.tackleCooldown > 0) a.tackleCooldown = Math.max(0, a.tackleCooldown - dt);
        if (a.stumbleTimer > 0) a.stumbleTimer = Math.max(0, a.stumbleTimer - dt);
        if (a.slideTimer > 0) a.slideTimer = Math.max(0, a.slideTimer - dt);
        if (a.dribbleTimer > 0) a.dribbleTimer = Math.max(0, a.dribbleTimer - dt);
        if (a.dribbleCooldown > 0) a.dribbleCooldown = Math.max(0, a.dribbleCooldown - dt);
        if (a.oneTwoRunTimer > 0) a.oneTwoRunTimer = Math.max(0, a.oneTwoRunTimer - dt);
        if (a.diveTimer > 0) a.diveTimer = Math.max(0, a.diveTimer - dt);
        if (a.celebrateTimer > 0) a.celebrateTimer = Math.max(0, a.celebrateTimer - dt);
        if (a.frustrateTimer > 0) a.frustrateTimer = Math.max(0, a.frustrateTimer - dt);

        const attrs = a.attrs;
        const isUserControlled = a.team === cSide && a.index === userControlledIdx && !a.isGk;
        a.isShielding = Boolean(isUserControlled && ball.owner === a && shieldingActive);
        const attDir = attackDirectionFor(a.team);
        const sign = a.team === 'home' ? homeDir : -homeDir;
        const isOpponentAi = a.team !== cSide;
        const teamAi = a.team === 'home' ? homeAiProfile : awayAiProfile;
        const teamHasSentOff = (a.team === 'home' ? homeSentOffCount : awaySentOffCount) > 0;

        const aiScoreDiff =
          a.team === 'home' ? curHomeGoals - curAwayGoals : curAwayGoals - curHomeGoals;
        const protectingLead =
          isOpponentAi && aiScoreDiff > 0 && curMatchMin >= 62 && teamAi.leadProtectBias > 0.45;
        const chasingGame = isOpponentAi && aiScoreDiff < 0 && curMatchMin >= 68;
        const isCountering = isOpponentAi && aiCounterTimer > 0 && !protectingLead;

        const teamHasBall =
          ball.owner?.team === a.team || (!ball.owner && ball.lastTouchTeam === a.team);
        const pushShift =
          (teamHasBall ? (isCountering ? 15.5 : 12.0) : isOpponentAi ? -3.0 : -5.0) +
          (a.team === cSide ? mentalityShift : 0) +
          (protectingLead ? -5.0 * teamAi.leadProtectBias : 0) +
          (chasingGame ? 5.5 : 0) +
          (teamHasSentOff && !teamHasBall ? -4.5 : 0);

        let anchorX = Math.max(
          -PITCH_HALF_X + 3,
          Math.min(PITCH_HALF_X - 3, a.baseFx * sign + attDir * pushShift + ball.x * 0.34)
        );
        let anchorZ = Math.max(
          -PITCH_HALF_Z + 2.5,
          Math.min(
            PITCH_HALF_Z - 2.5,
            a.baseFz * sign * (teamHasSentOff ? 0.84 : 1.0) +
              ball.z * (0.34 + teamAi.compactness * 0.08)
          )
        );

        const oppLineProj = a.team === 'home' ? secondOppXAway : secondOppXHome;

        // Tactical 11v11 off-ball intelligence: positional zoning, compact block, 1-2 runs, triangles & overlap
        if (!a.isGk && !isUserControlled) {
          if (!teamHasBall) {
            const latShift = ball.z * (0.35 + teamAi.compactness * 0.14);
            if (a.index >= 1 && a.index <= 4) {
              const ballDefThreat = ball.x * attDir < -2;
              const defLineBase = ballDefThreat
                ? Math.max(-PITCH_HALF_X + 7.5, ball.x - attDir * 9.5)
                : -attDir * (18 + (protectingLead ? 6 : 0) - (chasingGame ? 5 : 0));
              anchorX = Math.max(
                -PITCH_HALF_X + 6.5,
                Math.min(PITCH_HALF_X - 9, defLineBase + (a.index === 2 || a.index === 3 ? -attDir * 1.4 : attDir * 0.8))
              );
              const laneBaseZ = a.baseFz * sign * (0.86 - teamAi.compactness * 0.18);
              anchorZ = Math.max(-24, Math.min(24, laneBaseZ + latShift * 0.55));
              if (a.index === 1 || a.index === 4) {
                anchorZ = Math.sign(a.baseFz * sign) * Math.max(9.5, Math.abs(anchorZ));
              } else {
                anchorZ = Math.max(-11.5, Math.min(11.5, anchorZ));
              }
            } else if (a.index >= 5 && a.index <= 7) {
              const screenOffset = a.index === 6 ? -attDir * 11.5 : -attDir * 7.2;
              anchorX = Math.max(
                -PITCH_HALF_X + 12,
                Math.min(PITCH_HALF_X - 10, ball.x + screenOffset + (protectingLead ? -attDir * 3.5 : 0))
              );
              const wingBias = a.index === 5 ? -9.5 : a.index === 7 ? 9.5 : 0;
              anchorZ = Math.max(-23, Math.min(23, ball.z * 0.52 + wingBias * (1 - teamAi.compactness * 0.2)));
            } else {
              anchorX = Math.max(
                -PITCH_HALF_X + 18,
                Math.min(PITCH_HALF_X - 10, ball.x + attDir * (protectingLead ? -1.5 : 8.5))
              );
              anchorZ = Math.max(-22, Math.min(22, a.baseFz * sign * 0.72 + ball.z * 0.32));
            }

            // Active Zonal/Goal-Side Marking
            if (isOpponentAi && a.index <= 7) {
              let markTarget: ActorState | null = null;
              let bestMarkDist = 12.2;
              for (let j = 0; j < actors.length; j++) {
                const opp = actors[j];
                if (opp.team === a.team || opp.isGk || opp.sentOff || opp === ball.owner) continue;
                const dToAnchor = Math.hypot(opp.x - anchorX, opp.z - anchorZ);
                const threatBoost = opp.x * attDir < 6 ? 2.8 : 0;
                if (dToAnchor - threatBoost < bestMarkDist) {
                  bestMarkDist = dToAnchor - threatBoost;
                  markTarget = opp;
                }
              }
              if (markTarget) {
                const markTightness = teamAi.markTightnessBase;
                const goalSideX = markTarget.x - attDir * (1.85 - teamAi.smart * 0.95);
                const goalSideZ = markTarget.z + (0 - markTarget.z) * (0.08 + teamAi.smart * 0.08);
                anchorX = THREE.MathUtils.lerp(anchorX, goalSideX, markTightness);
                anchorZ = THREE.MathUtils.lerp(anchorZ, goalSideZ, markTightness);
              }
            }
          } else {
            // Attacking Phase: 1-2 bursts, passing triangles, fullback overlap & channel runs
            if (a.oneTwoRunTimer > 0 && ball.owner !== a) {
              anchorX = Math.max(-PITCH_HALF_X + 12, Math.min(PITCH_HALF_X - 5, a.x + attDir * 14.0));
              anchorZ = a.z + (0 - a.z) * 0.12;
            } else if (a.index >= 1 && a.index <= 4) {
              const overlapSide =
                (a.index === 1 || a.index === 4) &&
                !protectingLead &&
                ball.owner &&
                Math.sign(ball.owner.z) === Math.sign(a.baseFz * sign) &&
                Math.abs(ball.owner.z) < 16 &&
                ball.owner.x * attDir > 4;
              const capX = overlapSide
                ? Math.min(PITCH_HALF_X - 10, ball.owner!.x * attDir + 9)
                : Math.min(PITCH_HALF_X - 18, (ball.owner ? ball.owner.x : ball.x) * attDir - 6);
              if (anchorX * attDir > capX || overlapSide) {
                anchorX = attDir * capX;
              }
              if ((a.index === 1 || a.index === 4) && !protectingLead) {
                anchorZ = Math.sign(a.baseFz * sign) * Math.max(overlapSide ? 22 : 15, Math.abs(a.baseFz * sign));
              }
            } else if (a.index >= 5 && a.index <= 7 && ball.owner && ball.owner !== a) {
              anchorX = Math.max(
                -PITCH_HALF_X + 8,
                Math.min(
                  PITCH_HALF_X - 7,
                  ball.owner.x + attDir * (a.index === 6 ? -6.5 : isCountering ? 14 : 9.5)
                )
              );
              // Shift into open passing lanes away from nearby opponents
              let crowdZ = 0;
              for (let j = 0; j < actors.length; j++) {
                const opp = actors[j];
                if (opp.team === a.team || opp.sentOff) continue;
                if (Math.hypot(opp.x - anchorX, opp.z - anchorZ) < 6.0) {
                  crowdZ += opp.z >= anchorZ ? -2.2 : 2.2;
                }
              }
              anchorZ = Math.max(
                -PITCH_HALF_Z + 4,
                Math.min(PITCH_HALF_Z - 4, ball.owner.z + (a.index === 5 ? -10.5 : a.index === 7 ? 10.5 : 0) + crowdZ)
              );
            } else if (a.index >= 8 && ball.owner !== a) {
              const carrierWide = Boolean(
                ball.owner && Math.abs(ball.owner.z) > 15 && ball.owner.x * attDir > 22
              );
              if (carrierWide) {
                anchorX = attDir * (PITCH_HALF_X - (a.index === 9 ? 8.2 : 11.0));
                anchorZ =
                  a.index === 9
                    ? Math.sign(ball.owner?.z || 1) * 2.2
                    : -Math.sign(ball.owner?.z || 1) * 7.0;
              } else {
                const counterBonus = isCountering ? 7.5 + teamAi.counterAggression * 4.5 : 0;
                anchorX += attDir * (7.5 + teamAi.smart * 4.0 + counterBonus);
                const nearFinalThird = (ball.x * attDir) > 18;
                const widthScale = nearFinalThird ? 0.72 : 1.05;
                anchorZ = Math.max(
                  -PITCH_HALF_Z + 3.5,
                  Math.min(
                    PITCH_HALF_Z - 3.5,
                    a.baseFz * sign * widthScale + Math.sin(nowMs * 0.001 + a.index) * 2.5
                  )
                );
              }
            }

            // Respect opposing offside line intelligently
            const maxSafeProj = Math.max(0, oppLineProj - 0.35);
            if (anchorX * attDir > maxSafeProj) {
              anchorX = attDir * maxSafeProj;
            }
          }
        }

        const actorFatigue = computeActorFatigue(a, curMatchMin);
        const effectiveStam = Math.max(0.14, 1.0 - actorFatigue * 0.96);
        const paceFactor = (attrs.pace - 55) / 45;
        const staminaBonus = 1.0 - actorFatigue * 0.25;
        const fatigueSprintScale =
          actorFatigue < 0.30 ? 1.0 : Math.max(0.42, 1.0 - (actorFatigue - 0.30) * 1.12);
        const baseSpeed = (5.7 + paceFactor * 2.65) * staminaBonus;
        const maxSpeed = isUserControlled
          ? a.isShielding
            ? baseSpeed * 0.68
            : baseSpeed * (1.03 + sprintIntensity * 0.36 * fatigueSprintScale)
          : baseSpeed * (isOpponentAi ? teamAi.speedMult : 1.01) * (a.oneTwoRunTimer > 0 ? 1.14 : 1.0);
        const stamAttrScale = Math.max(0.76, Math.min(1.24, 1 - (attrs.stamina - 70) * 0.0065));

        if (a.slideTimer > 0) {
          a.vx *= Math.pow(0.22, dt);
          a.vz *= Math.pow(0.22, dt);

          // Real-time Ball-First vs Opponent-First Slide Tackle Resolution
          if (!a.slideResolved) {
            const bootX = a.x + a.slideDirX * 0.72;
            const bootZ = a.z + a.slideDirZ * 0.72;
            const distBall = Math.hypot(ball.x - bootX, ball.z - bootZ);

            let closestOpp: ActorState | null = null;
            let distOpp = Infinity;
            for (let j = 0; j < actors.length; j++) {
              const o = actors[j];
              if (o.team === a.team || o.sentOff) continue;
              const dBoot = Math.hypot(o.x - bootX, o.z - bootZ);
              const dBody = Math.hypot(o.x - a.x, o.z - a.z);
              const dEff = Math.min(dBoot, dBody * 0.94);
              if (dEff < 1.55 && dEff < distOpp) {
                distOpp = dEff;
                closestOpp = o;
              }
            }

            let fromBehindDot = 0;
            if (closestOpp) {
              const cDirX = Math.sin(closestOpp.facing);
              const cDirZ = Math.cos(closestOpp.facing);
              const dxO = closestOpp.x - a.x;
              const dzO = closestOpp.z - a.z;
              const dOLen = Math.hypot(dxO, dzO) || 1;
              fromBehindDot = cDirX * (dxO / dOLen) + cDirZ * (dzO / dOLen);
            }

            const ballFirstReach = 1.28 + (attrs.marking - 68) * 0.006;
            if (distBall <= ballFirstReach && (!closestOpp || distBall <= distOpp + 0.16)) {
              a.slideResolved = true;
              const recklessFromBehind =
                Boolean(closestOpp) && fromBehindDot > 0.78 && distOpp < 0.85 && Math.random() < 0.12;
              if (recklessFromBehind && closestOpp) {
                handleFoulOrHandball(a, closestOpp.team, closestOpp.x, closestOpp.z, 'foul_from_behind');
                return;
              }
              if (ball.owner && ball.owner.team !== a.team) {
                propsRef.current.onTelemetryDelta({ tackleSide: a.team });
              }
              ball.owner = null;
              ball.vx = a.slideDirX * 10.5 + (Math.random() - 0.5) * 2.4;
              ball.vz = a.slideDirZ * 10.5 + (Math.random() - 0.5) * 2.4;
              ball.vy = 0.6;
              ball.pickupLock = 0.18;
              ball.lastTouchTeam = a.team;
              ball.lastTouchPlayer = a.player.name;
              soundEngine.playDuelImpact(0.75);
              soundEngine.playKick(0.54);
            } else if (closestOpp && distOpp < 0.94) {
              a.slideResolved = true;
              const isFromBehind = fromBehindDot > 0.4;
              const markSkill = (attrs.marking - 65) * 0.008;
              const foulProb = isFromBehind
                ? Math.max(0.68, 0.88 - markSkill)
                : Math.max(0.28, 0.56 - markSkill);
              if (Math.random() < foulProb) {
                handleFoulOrHandball(
                  a,
                  closestOpp.team,
                  closestOpp.x,
                  closestOpp.z,
                  isFromBehind ? 'foul_from_behind' : 'foul_slide'
                );
                return;
              }
              if (ball.owner === closestOpp) {
                ball.owner = null;
                ball.vx = a.slideDirX * 8.0;
                ball.vz = a.slideDirZ * 8.0;
                ball.pickupLock = 0.2;
                propsRef.current.onTelemetryDelta({ tackleSide: a.team });
                soundEngine.playDuelImpact(0.7);
              }
            }
          }
        } else if (a.stumbleTimer > 0) {
          a.vx *= Math.pow(0.18, dt);
          a.vz *= Math.pow(0.18, dt);
          a.turnLean = THREE.MathUtils.lerp(a.turnLean, 0, Math.min(1, dt * 10));
        } else if (isUserControlled) {
          if (Math.abs(inX) > 0.05 || Math.abs(inZ) > 0.05) {
            const targetVx = inX * maxSpeed;
            const targetVz = inZ * maxSpeed;
            const accel = (9.8 + (attrs.agility - 65) * 0.09) * (1 - actorFatigue * 0.22);
            a.vx += (targetVx - a.vx) * Math.min(1, dt * accel);
            a.vz += (targetVz - a.vz) * Math.min(1, dt * accel);
            const targetFacing = a.isShielding
              ? Math.atan2(inX, inZ)
              : Math.atan2(a.vx, a.vz);
            const turnDiff = shortestAngleDiff(a.facing, targetFacing);
            const turnAlpha = Math.min(1, dt * (11.5 + (attrs.agility - 60) * 0.14) * (1 - actorFatigue * 0.20));
            a.facing = lerpAngle(a.facing, targetFacing, turnAlpha);
            const spdRatio = Math.min(1, Math.hypot(a.vx, a.vz) / Math.max(1, baseSpeed));
            a.turnLean = THREE.MathUtils.lerp(
              a.turnLean,
              Math.max(-0.2, Math.min(0.2, -turnDiff * 0.24 * spdRatio)),
              Math.min(1, dt * 10)
            );
            if (sprinting && !a.isShielding) {
              const sprintCostPerMin = (0.0038 + 0.0096 * sprintIntensity) * stamAttrScale * minuteDrainFactor;
              a.stamina = Math.max(0.06, a.stamina - dtMatchMin * sprintCostPerMin);
            } else {
              const jogCostPerMin = 0.0034 * stamAttrScale * minuteDrainFactor;
              a.stamina = Math.max(0.08, a.stamina - dtMatchMin * jogCostPerMin);
            }
          } else {
            const isUserReceiver =
              !ball.owner &&
              ball.intendedReceiverId === a.player.id &&
              ball.passKind !== 'shot' &&
              ball.lastTouchTeam === a.team;
            if (isUserReceiver) {
              const rdx = ball.passTargetX - a.x;
              const rdz = ball.passTargetZ - a.z;
              const rd = Math.hypot(rdx, rdz);
              if (rd > 0.35) {
                const pullSpd = Math.min(maxSpeed * 0.96, rd * 3.8);
                a.vx = THREE.MathUtils.lerp(a.vx, (rdx / rd) * pullSpd, Math.min(1, dt * 8.5));
                a.vz = THREE.MathUtils.lerp(a.vz, (rdz / rd) * pullSpd, Math.min(1, dt * 8.5));
                a.facing = lerpAngle(a.facing, Math.atan2(rdx, rdz), Math.min(1, dt * 9));
              } else {
                a.vx *= Math.pow(0.001, dt);
                a.vz *= Math.pow(0.001, dt);
              }
            } else {
              a.vx *= Math.pow(0.001, dt);
              a.vz *= Math.pow(0.001, dt);
            }
            a.turnLean = THREE.MathUtils.lerp(a.turnLean, 0, Math.min(1, dt * 10));
            a.stamina = Math.min(a.maxStamina * 0.95, a.stamina + dtMatchMin * 0.0038);
          }
        } else if (a.isGk) {
          const ownGoalX = -attDir * PITCH_HALF_X;
          const gkLineX = -attDir * (PITCH_HALF_X - 2.0);
          const boxMinX = attDir > 0 ? -PITCH_HALF_X + 0.65 : PEN_BOX_X - 1.5;
          const boxMaxX = attDir > 0 ? -PEN_BOX_X + 1.5 : PITCH_HALF_X - 0.65;
          const distToBall = Math.hypot(ball.x - a.x, ball.z - a.z);
          const distBallGoal = Math.abs(ball.x - ownGoalX);
          const ballInOwnHalf = ball.x * attDir < 6.0;
          const userWantsGkRush =
            a.team === cSide &&
            gkRushing &&
            ballInOwnHalf &&
            (!ball.owner || ball.owner.team !== cSide);

          const gkLvl = teamAi.gkLevel;
          const gkFatigue = actorFatigue;
          // Natural gradual GK match wear (very slight baseline drain + dive/rush effort)
          a.stamina = Math.max(
            0.28,
            a.stamina - dtMatchMin * (userWantsGkRush ? 0.0062 : 0.0022) * stamAttrScale * Math.min(1.3, minuteDrainFactor)
          );

          // Step off line to cut shooting angle on 1v1s!
          let tx = gkLineX;
          let tz = Math.max(-GOAL_HALF_Z * 0.92, Math.min(GOAL_HALF_Z * 0.92, ball.z * (0.36 + gkLvl * 0.34)));
          if (ball.owner && ball.owner.team !== a.team && distBallGoal < 23 && Math.abs(ball.z) < 16) {
            const narrowDepth = Math.min(7.2, 2.2 + (23 - distBallGoal) * 0.25) * (0.42 + gkLvl * 0.74);
            tx = -attDir * (PITCH_HALF_X - 2.0 - narrowDepth);
            tz = Math.max(-GOAL_HALF_Z * 0.88, Math.min(GOAL_HALF_Z * 0.88, ball.z * 0.48));
          }

          // Predictive GK positioning & height-aware dive when shot is heading toward goal!
          const shotHeadingToMyGoal =
            !ball.owner &&
            ball.isShotFlight &&
            ball.vx * -attDir > 4.0 &&
            Math.abs(ball.x - ownGoalX) < 36;

          if (shotHeadingToMyGoal) {
            const tGoal = Math.min(0.7, Math.abs(gkLineX - ball.x) / Math.max(4, Math.abs(ball.vx)));
            const curveShiftZ = 0.5 * ball.spinAccelPerp * tGoal * tGoal;
            const predZ = Math.max(
              -GOAL_HALF_Z * 0.98,
              Math.min(GOAL_HALF_Z * 0.98, ball.z + ball.vz * tGoal + curveShiftZ)
            );
            const predY = Math.max(
              0.25,
              ball.y + ball.vy * tGoal - 0.5 * PES_GRAVITY * tGoal * tGoal
            );
            tz = predZ;
            const tGoalWindow = (0.26 + gkLvl * 0.36) * (1 - gkFatigue * 0.14);
            const reactThresh = Math.max(
              0.28,
              1.12 - gkLvl * 0.4 - (attrs.goalkeeping - 65) * 0.008 + gkFatigue * 0.18
            );
            if (tGoal < tGoalWindow && Math.abs(predZ - a.z) > reactThresh && a.diveTimer <= 0) {
              a.diveTimer = gkLvl > 0.70 ? 0.52 : 0.45;
              a.diveDirZ = Math.sign(predZ - a.z);
              a.diveHeight = predY;
              a.stamina = Math.max(0.28, a.stamina - 0.015);
            }
          } else if (userWantsGkRush) {
            tx = Math.max(boxMinX, Math.min(boxMaxX, ball.x));
            tz = Math.max(-13.5, Math.min(13.5, ball.z));
          } else if (distToBall < 13.0 && distBallGoal < 16.0) {
            tx = Math.max(boxMinX, Math.min(boxMaxX, ball.x));
            tz = Math.max(-12.5, Math.min(12.5, ball.z));
          }

          if (a.diveTimer > 0 && Math.abs(a.diveDirZ) > 0.1) {
            a.vx = 0;
            a.vz =
              a.diveDirZ *
              (5.0 + gkLvl * 6.2 + Math.max(0, attrs.goalkeeping - 70) * 0.06) *
              (1 - gkFatigue * 0.14);
          } else {
            const dx = tx - a.x;
            const dz = tz - a.z;
            const d = Math.hypot(dx, dz);
            const gkReact =
              ((userWantsGkRush ? 1.28 : 1.04) + (attrs.goalkeeping - 65) * 0.009) *
              teamAi.gkReactMult *
              (1 - gkFatigue * 0.16);
            if (d > 0.16) {
              const spd = Math.min(maxSpeed * gkReact, d * (4.8 + gkLvl * 3.4));
              a.vx = (dx / d) * spd;
              a.vz = (dz / d) * spd;
            } else {
              a.vx *= 0.8;
              a.vz *= 0.8;
            }
            a.facing = Math.atan2(ball.x - a.x, ball.z - a.z);
          }

          if (ball.owner === a && a.diveTimer <= 0.05) {
            const found = findBestAiPass(
              a,
              attDir,
              teamAi.smart,
              oppLineProj,
              isCountering,
              teamAi.passMistakeChance
            );
            if (found) {
              const dist = Math.hypot(found.tx - a.x, found.tz - a.z);
              const loft = dist > 20 ? 3.2 : 0.4;
              kickBall(a, found.tx, found.tz, solvePassLaunchSpeed(dist, loft, 5.2), loft, false, false, {
                intendedReceiver: found.target,
                passKind: loft > 1 ? 'lofted' : 'ground',
              });
              if (a.team === cSide) userControlledIdx = found.target.index;
            } else {
              kickBall(a, a.x + attDir * 28, (Math.random() - 0.5) * 18, solvePassLaunchSpeed(30, 4.8, 5.5), 4.8, false, false);
            }
          }
        } else {
          let tx = anchorX;
          let tz = anchorZ;
          const isChaser = (a.team === 'home' ? nearestHome : nearestAway) === a;
          const isSecondChaser = (a.team === 'home' ? secondNearestHome : secondNearestAway) === a;

          // Active pass receiver runs onto incoming pass trajectory!
          const isIntendedReceiver =
            !ball.owner &&
            ball.intendedReceiverId === a.player.id &&
            ball.passKind !== 'shot' &&
            ball.lastTouchTeam === a.team;

          if (isIntendedReceiver) {
            tx = ball.passTargetX;
            tz = ball.passTargetZ;
          } else if (ball.owner === a) {
            const goalX = attDir * PITCH_HALF_X;
            const distToGoal = Math.hypot(goalX - a.x, 0 - a.z);

            let nearestFrontOpp: ActorState | null = null;
            let nearestOppDist = Infinity;
            let shotBlocked = false;

            for (let j = 0; j < actors.length; j++) {
              const o = actors[j];
              if (o.team === a.team || o.sentOff || o.isGk) continue;
              const d = Math.hypot(o.x - a.x, o.z - a.z);
              if (d < nearestOppDist) {
                nearestOppDist = d;
                nearestFrontOpp = o;
              }
              if ((o.x - a.x) * attDir > 0 && d < 3.6 && Math.abs(o.z - a.z) < 1.45) {
                shotBlocked = true;
              }
            }

            tx = protectingLead && a.x * attDir < 10
              ? a.x + attDir * 3.5
              : attDir * (PITCH_HALF_X - 7.5);
            tz = a.z * (0.62 - teamAi.smart * 0.14);

            if (nearestFrontOpp && nearestOppDist < 6.5 && (nearestFrontOpp.x - a.x) * attDir > -0.5) {
              const evadeDirZ = a.z >= nearestFrontOpp.z ? 1 : -1;
              tz = Math.max(-PITCH_HALF_Z + 4, Math.min(PITCH_HALF_Z - 4, a.z + evadeDirZ * 6.5));
              if (
                !protectingLead &&
                nearestOppDist < 3.4 &&
                nearestOppDist > 1.7 &&
                a.dribbleCooldown <= 0 &&
                a.stamina > 0.35 &&
                Math.random() < dt * (1.5 + teamAi.smart * 2.2)
              ) {
                const dDirX = attDir;
                const dDirZ = evadeDirZ * 0.55;
                const dLen = Math.hypot(dDirX, dDirZ);
                const dStam = 0.78 + a.stamina * 0.22;
                a.vx = (dDirX / dLen) * ((11.2 + teamAi.smart * 1.2) * dStam);
                a.vz = (dDirZ / dLen) * ((11.2 + teamAi.smart * 1.2) * dStam);
                a.skillKind = 'feint';
                a.dribbleTimer = 0.42;
                a.dribbleCooldown = 1.65;
                a.stamina = Math.max(0.1, a.stamina - 0.03);
              }
            }

            const isWingCrossZone =
              a.x * attDir > PITCH_HALF_X - 22 && Math.abs(a.z) > 16.5;

            const oppGk = a.team === 'home' ? awayGk : homeGk;
            const maxShotRange = chasingGame ? 28 : 25.5 - (1 - teamAi.shotDiscipline) * 3;
            const smartBlockSkip = teamAi.smart > 0.65 && shotBlocked && distToGoal > 10.5;
            const clearShotWindow =
              !smartBlockSkip &&
              ((distToGoal < 16.5 && Math.abs(a.z) < 14) ||
                (distToGoal < maxShotRange && !shotBlocked && Math.abs(a.z) < 15.5));

            if (clearShotWindow && Math.random() < dt * teamAi.shotTimingRate) {
              const gkOffsetZ = oppGk ? oppGk.z : 0;
              const openCornerSign = gkOffsetZ >= 0 ? -1 : 1;
              const cornerAimMag =
                teamAi.shotCornerAimScale * (0.72 + Math.random() * 0.28);
              const aiShotCharge = Math.min(0.86, 0.36 + teamAi.smart * 0.30 + Math.random() * 0.16);
              const aiFin = Math.max(48, Math.min(98, attrs.finishing + teamAi.shotFinishingShift));
              const aiComp = Math.max(48, Math.min(98, attrs.composure + teamAi.shotFinishingShift * 0.7));
              const aiShot = computePesShotTrajectory({
                charge: aiShotCharge,
                shooterX: a.x,
                shooterZ: a.z,
                goalX,
                attDir,
                aimX: attDir * (teamAi.smart > 0.7 ? 0.25 : 0.05),
                aimZ: openCornerSign * cornerAimMag,
                shooterFacing: a.facing,
                finishing: aiFin,
                strength: attrs.strength,
                agility: attrs.agility,
                composure: aiComp,
                preferredFoot: a.player.preferredFoot,
                stamina: effectiveStam,
                underPressure: nearestOppDist < 2.6,
                finesse: teamAi.smart >= 0.48 && attrs.finishing >= 76 && Math.random() < (0.25 + teamAi.smart * 0.38),
                firstTime: false,
              });
              kickBall(a, aiShot.targetX, aiShot.targetZ, aiShot.speed, aiShot.loft, true, true, {
                spinAccelPerp: aiShot.spinAccelPerp,
                passKind: 'shot',
              });
            } else if (isWingCrossZone && Math.random() < dt * (1.8 + teamAi.smart * 2.4)) {
              const cross = findCrossTarget(a);
              const cErr = teamAi.passErrScale * 0.75 * (1 + actorFatigue * 0.85);
              const txCross = cross.tx + (Math.random() - 0.5) * cErr;
              const tzCross = cross.tz + (Math.random() - 0.5) * cErr;
              const distC = Math.hypot(txCross - a.x, tzCross - a.z);
              kickBall(
                a,
                txCross,
                tzCross,
                solvePassLaunchSpeed(distC, 7.2, 4.4),
                7.2,
                false,
                true,
                {
                  spinAccelPerp: Math.sign(a.z || 1) * 3.2,
                  intendedReceiver: cross.target,
                  passKind: 'cross',
                }
              );
            } else {
              const passTrigger =
                (nearestOppDist < (protectingLead ? 4.8 : 3.9) &&
                  Math.random() < dt * (3.2 + teamAi.smart * 3.8) * teamAi.passRateScale) ||
                (isCountering && Math.random() < dt * (2.2 + teamAi.counterAggression * 2.8) * teamAi.passRateScale) ||
                Math.random() < dt * (0.95 + teamAi.smart * 1.1) * teamAi.passRateScale;
              if (passTrigger) {
                const found = findBestAiPass(
                  a,
                  attDir,
                  Math.min(1, teamAi.smart + (isCountering ? teamAi.counterAggression * 0.2 : 0)),
                  oppLineProj,
                  isCountering,
                  teamAi.passMistakeChance
                );
                if (found) {
                  const fatiguePen = 1 + actorFatigue * 0.95;
                  const pErr =
                    Math.max(0.14, (94 - attrs.passing) * 0.036) * teamAi.passErrScale * fatiguePen;
                  const txP = found.tx + (Math.random() - 0.5) * pErr;
                  const tzP = found.tz + (Math.random() - 0.5) * pErr;
                  const dist = Math.hypot(txP - a.x, tzP - a.z);
                  const loft = found.isThrough ? 1.85 : 0.3;
                  const passSpd = solvePassLaunchSpeed(dist, loft, found.isThrough ? 6.2 : 5.2);
                  kickBall(a, txP, tzP, passSpd, loft, false, true, {
                    intendedReceiver: found.target,
                    passKind: found.isThrough ? 'through' : 'ground',
                  });
                  if (found.isThrough) found.target.oneTwoRunTimer = 1.65;
                  if (teamAi.smart > 0.72 && Math.random() < 0.38) a.oneTwoRunTimer = 1.8;
                } else if (protectingLead && nearestOppDist < 3.4 && a.x * attDir < -12) {
                  const txClr = a.x + attDir * 32;
                  const tzClr = Math.sign(a.z || 1) * 16;
                  kickBall(a, txClr, tzClr, solvePassLaunchSpeed(34, 5.2, 6.0), 5.2, false, false);
                }
              }
            }
          } else {
            // Pressing Triggers & Error Exploitation: flank traps, loose touches, double-press
            const ballLoose = !ball.owner;
            const userMistake =
              ballLoose || (ball.owner && ball.owner.team === cSide && ball.owner.stamina < 0.48);
            const triggerPress =
              isOpponentAi &&
              teamAi.allowDoublePress &&
              teamAi.pressIntensity > 0.45 &&
              (ball.x * attDir < 12 || Math.abs(ball.z) > 18 || userMistake || chasingGame);

            if (
              (isChaser ||
                (isSecondChaser &&
                  (triggerPress || (isOpponentAi && teamAi.allowDoublePress && bestAwayD > 3.0)))) &&
              (!ball.owner || ball.owner.team !== a.team)
            ) {
              const interceptLead = ball.owner ? (0.08 + teamAi.smart * 0.10) : (0.14 + teamAi.smart * 0.16);
              const laneCutOffsetX = isSecondChaser ? -attDir * (2.6 + teamAi.smart * 1.4) : isChaser && ball.owner ? -attDir * 0.45 : 0;
              const laneCutOffsetZ = isSecondChaser ? Math.sign(-ball.z || 1) * (1.8 + teamAi.smart * 1.0) : 0;
              tx = Math.max(
                -PITCH_HALF_X + 2,
                Math.min(PITCH_HALF_X - 2, ball.x + ball.vx * interceptLead + laneCutOffsetX)
              );
              tz = Math.max(
                -PITCH_HALF_Z + 2,
                Math.min(PITCH_HALF_Z - 2, ball.z + ball.vz * interceptLead + laneCutOffsetZ)
              );

              const distBall = Math.hypot(ball.x - a.x, ball.z - a.z);
              if (isChaser && ball.owner && ball.owner.team !== a.team && a.tackleCooldown <= 0) {
                if (distBall < 1.48) {
                  const markBonus = (0.9 + (attrs.marking - 65) * 0.016) * (0.72 + effectiveStam * 0.28);
                  const dribbleResist = ball.owner.dribbleTimer > 0 ? 0.48 : 1;
                  const punishMult = 1 + (ball.owner.stamina < 0.5 ? teamAi.errorPunish * 0.35 : 0);
                  if (Math.random() < dt * (teamAi.pressRate * markBonus * dribbleResist * punishMult)) {
                    a.tackleCooldown = Math.max(0.46, 0.86 - teamAi.smart * 0.34);
                    if (Math.random() < 0.065) {
                      handleFoulOrHandball(a, ball.owner.team, ball.owner.x, ball.owner.z, 'foul_slide');
                      return;
                    }
                    ball.owner = a;
                    ball.pickupLock = 0.25;
                    propsRef.current.onTelemetryDelta({ tackleSide: a.team });
                    soundEngine.playDuelImpact(0.62);
                  }
                } else if (
                  distBall < 2.7 &&
                  distBall > 1.58 &&
                  Math.random() < dt * teamAi.tackleSlideRate
                ) {
                  const dxS = ball.x + ball.vx * 0.08 - a.x;
                  const dzS = ball.z + ball.vz * 0.08 - a.z;
                  const dSLen = Math.hypot(dxS, dzS) || 1;
                  a.slideDirX = dxS / dSLen;
                  a.slideDirZ = dzS / dSLen;
                  a.vx = a.slideDirX * 15.2;
                  a.vz = a.slideDirZ * 15.2;
                  a.facing = Math.atan2(a.slideDirX, a.slideDirZ);
                  a.slideResolved = false;
                  a.slideTimer = 0.4;
                  a.tackleCooldown = 1.18;
                  a.stamina = Math.max(0.06, a.stamina - 0.014);
                }
              }
            }
          }

          const dx = tx - a.x;
          const dz = tz - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.45) {
            const punishPace = !ball.owner && isChaser ? 1 + teamAi.errorPunish * 0.08 : 1;
            const speedBoost =
              (ball.owner === a
                ? 1.01 + teamAi.smart * 0.08
                : isChaser
                  ? (1.0 + teamAi.pressIntensity * 0.10) * punishPace
                  : isSecondChaser
                    ? 0.94 + teamAi.pressIntensity * 0.08
                    : isCountering
                      ? 1.04
                      : 0.86 + teamAi.smart * 0.08);
            const spd = Math.min(maxSpeed * speedBoost, d * 3.1);
            const accelRate = (isOpponentAi ? teamAi.reactionAccel : 7.8) * (1 - actorFatigue * 0.22);
            a.vx += ((dx / d) * spd - a.vx) * Math.min(1, dt * accelRate);
            a.vz += ((dz / d) * spd - a.vz) * Math.min(1, dt * accelRate);
            const targetFacing = Math.atan2(a.vx, a.vz);
            const turnDiff = shortestAngleDiff(a.facing, targetFacing);
            a.facing = lerpAngle(a.facing, targetFacing, Math.min(1, dt * 11.2 * (1 - actorFatigue * 0.20)));
            const spdRatio = Math.min(1, spd / Math.max(1, baseSpeed));
            a.turnLean = THREE.MathUtils.lerp(
              a.turnLean,
              Math.max(-0.18, Math.min(0.18, -turnDiff * 0.22 * spdRatio)),
              Math.min(1, dt * 10)
            );

            // Calibrated 90-minute match-time stamina consumption (with 70'-80' drop curve)
            if (spd > baseSpeed * 0.94 && a.stamina > 0.08) {
              a.stamina = Math.max(0.08, a.stamina - dtMatchMin * 0.0108 * stamAttrScale * minuteDrainFactor);
            } else {
              a.stamina = Math.max(0.10, a.stamina - dtMatchMin * 0.0033 * stamAttrScale * minuteDrainFactor);
            }
          } else {
            a.vx *= 0.85;
            a.vz *= 0.85;
            a.turnLean = THREE.MathUtils.lerp(a.turnLean, 0, Math.min(1, dt * 10));
            a.stamina = Math.min(a.maxStamina * 0.95, a.stamina + dtMatchMin * 0.0038);
          }
        }

        a.x = Math.max(-PITCH_HALF_X - 1.2, Math.min(PITCH_HALF_X + 1.2, a.x + a.vx * dt));
        a.z = Math.max(-PITCH_HALF_Z - 1.2, Math.min(PITCH_HALF_Z + 1.2, a.z + a.vz * dt));
        if (a.isGk) {
          // Final hard clamp guaranteeing GK stays exclusively inside own penalty box
          const boxMinX = attDir > 0 ? -PITCH_HALF_X + 0.55 : PEN_BOX_X - 1.5;
          const boxMaxX = attDir > 0 ? -PEN_BOX_X + 1.5 : PITCH_HALF_X - 0.55;
          a.x = Math.max(boxMinX, Math.min(boxMaxX, a.x));
          a.z = Math.max(-14.5, Math.min(14.5, a.z));
        }
      }

      // Solid 2-Pass Player-Player Collision & Velocity Projection (no ghosting/phasing!)
      const minSep = 0.9;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < actors.length; i++) {
          const a = actors[i];
          if (a.sentOff) continue;
          for (let j = i + 1; j < actors.length; j++) {
            const b = actors[j];
            if (b.sentOff) continue;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const dSq = dx * dx + dz * dz;
            if (dSq > 0.0001 && dSq < minSep * minSep) {
              const d = Math.sqrt(dSq);
              const push = (minSep - d) * 0.5;
              const nx = dx / d;
              const nz = dz / d;
              a.x -= nx * push;
              a.z -= nz * push;
              b.x += nx * push;
              b.z += nz * push;
              if (pass === 0) {
                const vRelDot = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
                if (vRelDot < 0) {
                  const impulse = vRelDot * 0.5;
                  a.vx += nx * impulse;
                  a.vz += nz * impulse;
                  b.vx -= nx * impulse;
                  b.vz -= nz * impulse;
                }
              }
            }
          }
        }
      }

      // Update 3D Articulated PS2-Era Player Meshes & Overhead Player Nameplates
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.sentOff) continue;
        if (a.kickAnimTimer > 0) a.kickAnimTimer = Math.max(0, a.kickAnimTimer - dt);

        const isUserControlled = a.team === cSide && a.index === userControlledIdx && !a.isGk;
        const isBallOwner = ball.owner === a;
        const speedMag = Math.hypot(a.vx, a.vz);

        a.mesh.group.position.set(a.x, 0, a.z);
        a.mesh.group.rotation.y = a.facing;
        a.mesh.ringIndicator.visible = isUserControlled || isBallOwner;
        a.mesh.headMarker.visible = isUserControlled;
        const showNameTag = isUserControlled || isBallOwner;
        setPlayerNameTag(
          a.mesh,
          showNameTag ? toShortPlayerName(a.player.name) : '',
          showNameTag,
          a.team === 'home' ? '#38bdf8' : '#fb7185'
        );
        if (a.mesh.ringIndicator.material instanceof THREE.MeshBasicMaterial) {
          a.mesh.ringIndicator.material.color.setHex(
            isUserControlled ? 0xfacc15 : isBallOwner ? 0x38bdf8 : 0x10b981
          );
        }

        if (a.slideTimer > 0) {
          a.mesh.bodyGroup.rotation.set(-1.12, 0, 0);
          a.mesh.bodyGroup.position.set(0, -0.52, 0);
          a.mesh.torso.rotation.set(0, 0, 0);
          a.mesh.leftLeg.rotation.x = -0.35;
          a.mesh.rightLeg.rotation.x = 0.25;
          a.mesh.leftKnee.rotation.x = 0.15;
          a.mesh.rightKnee.rotation.x = 0.85;
          a.mesh.leftArm.rotation.set(-0.5, 0, -0.5);
          a.mesh.rightArm.rotation.set(0.3, 0, 0.5);
          a.mesh.leftElbow.rotation.x = -0.4;
          a.mesh.rightElbow.rotation.x = -0.4;
        } else if (a.diveTimer > 0 && a.isGk) {
          a.mesh.bodyGroup.rotation.set(0, 0, a.diveDirZ >= 0 ? -1.08 : 1.08);
          a.mesh.bodyGroup.position.set(0, a.diveHeight > 1.55 ? 0.54 : 0.22, 0);
          a.mesh.torso.rotation.set(0, 0, 0);
          a.mesh.leftArm.rotation.set(-2.35, 0, -0.15);
          a.mesh.rightArm.rotation.set(-2.35, 0, 0.15);
          a.mesh.leftElbow.rotation.x = -0.15;
          a.mesh.rightElbow.rotation.x = -0.15;
          a.mesh.leftLeg.rotation.x = 0.18;
          a.mesh.rightLeg.rotation.x = -0.18;
          a.mesh.leftKnee.rotation.x = 0.38;
          a.mesh.rightKnee.rotation.x = 0.22;
        } else if (a.celebrateTimer > 0) {
          a.mesh.bodyGroup.rotation.set(-0.08, 0, 0);
          a.mesh.bodyGroup.position.set(0, Math.abs(Math.sin(nowMs * 0.012)) * 0.14, 0);
          a.mesh.leftArm.rotation.set(-2.5, 0, -0.25);
          a.mesh.rightArm.rotation.set(-2.5, 0, 0.25);
          a.mesh.leftElbow.rotation.x = -0.45;
          a.mesh.rightElbow.rotation.x = -0.45;
        } else if (a.frustrateTimer > 0) {
          a.mesh.bodyGroup.rotation.set(0.24, 0, 0);
          a.mesh.headGroup.rotation.set(0.28, 0, 0);
          a.mesh.leftArm.rotation.set(-2.2, 0, 0.4);
          a.mesh.rightArm.rotation.set(-2.2, 0, -0.4);
          a.mesh.leftElbow.rotation.x = -0.6;
          a.mesh.rightElbow.rotation.x = -0.6;
        } else if (a.kickAnimTimer > 0) {
          const totalDur = a.kickAnimKind === 'shoot' ? 0.36 : 0.26;
          const pKick = 1 - a.kickAnimTimer / totalDur;
          // Backswing (0..0.32) -> crisp forward strike (0.32..1.0)
          const swingArc =
            pKick < 0.32
              ? THREE.MathUtils.lerp(0.1, 0.85, pKick / 0.32)
              : THREE.MathUtils.lerp(0.85, -1.18, Math.min(1, (pKick - 0.32) / 0.42));
          const strikePower = a.kickAnimKind === 'shoot' ? 1.15 : a.kickAnimKind === 'cross' ? 1.0 : 0.78;
          const kickHip = swingArc * strikePower;
          const kickKnee = pKick < 0.32 ? 1.1 : 0.12;
          const isRightFoot = a.kickFoot >= 0;

          a.mesh.bodyGroup.position.set(0, 0, 0);
          a.mesh.bodyGroup.rotation.set(pKick < 0.32 ? 0.14 : -0.1, 0, isRightFoot ? -0.1 : 0.1);
          a.mesh.torso.rotation.set(0, isRightFoot ? -0.25 : 0.25, 0);
          a.mesh.headGroup.rotation.set(0.08, 0, 0);

          if (isRightFoot) {
            a.mesh.rightLeg.rotation.x = kickHip;
            a.mesh.rightKnee.rotation.x = kickKnee;
            a.mesh.leftLeg.rotation.x = -0.22;
            a.mesh.leftKnee.rotation.x = 0.36;
            a.mesh.leftArm.rotation.set(-0.65, 0, -0.65);
            a.mesh.rightArm.rotation.set(0.45, 0, 0.25);
          } else {
            a.mesh.leftLeg.rotation.x = kickHip;
            a.mesh.leftKnee.rotation.x = kickKnee;
            a.mesh.rightLeg.rotation.x = -0.22;
            a.mesh.rightKnee.rotation.x = 0.36;
            a.mesh.rightArm.rotation.set(-0.65, 0, 0.65);
            a.mesh.leftArm.rotation.set(0.45, 0, -0.25);
          }
          a.mesh.leftElbow.rotation.x = -0.45;
          a.mesh.rightElbow.rotation.x = -0.45;
        } else if (a.dribbleTimer > 0) {
          const pSkill = 1 - a.dribbleTimer / 0.5;
          if (a.skillKind === 'roulette') {
            a.mesh.bodyGroup.rotation.set(0.12, pSkill * Math.PI * 2, 0);
            a.mesh.bodyGroup.position.set(0, 0.04, 0);
            a.mesh.leftKnee.rotation.x = 0.45;
            a.mesh.rightKnee.rotation.x = 0.45;
          } else if (a.skillKind === 'stepover' || a.skillKind === 'feint') {
            a.mesh.bodyGroup.rotation.set(0.14, 0, Math.sin(pSkill * Math.PI * 4) * 0.24);
            const fSwing = Math.sin(pSkill * Math.PI * 4) * 0.65;
            a.mesh.leftLeg.rotation.x = fSwing;
            a.mesh.rightLeg.rotation.x = -fSwing;
            a.mesh.leftKnee.rotation.x = 0.35 + Math.abs(fSwing) * 0.6;
            a.mesh.rightKnee.rotation.x = 0.35 + Math.abs(fSwing) * 0.6;
          } else {
            a.mesh.bodyGroup.rotation.set(0.16, 0, Math.sin(pSkill * Math.PI) * 0.28);
            a.mesh.leftKnee.rotation.x = 0.4;
            a.mesh.rightKnee.rotation.x = 0.4;
          }
          a.mesh.leftArm.rotation.set(-0.45, 0, -0.48);
          a.mesh.rightArm.rotation.set(-0.45, 0, 0.48);
          a.mesh.leftElbow.rotation.x = -0.65;
          a.mesh.rightElbow.rotation.x = -0.65;
        } else if (a.stumbleTimer > 0) {
          a.mesh.bodyGroup.position.set(0, -0.04, 0);
          a.mesh.bodyGroup.rotation.set(0.36, 0, Math.sin(nowMs * 0.025) * 0.14);
          a.mesh.torso.rotation.set(0, 0, 0);
          a.mesh.leftLeg.rotation.x = 0.25;
          a.mesh.rightLeg.rotation.x = -0.35;
          a.mesh.leftKnee.rotation.x = 0.45;
          a.mesh.rightKnee.rotation.x = 0.55;
          a.mesh.leftArm.rotation.set(-0.6, 0, -0.55);
          a.mesh.rightArm.rotation.set(-0.6, 0, 0.55);
          a.mesh.leftElbow.rotation.x = -0.45;
          a.mesh.rightElbow.rotation.x = -0.45;
        } else if (a.isGk && speedMag < 2.6) {
          // Classic PES 5/6 Goalkeeper ready crouch & lateral shuffle footwork
          if (speedMag >= 0.35) {
            a.stridePhase += dt * speedMag * 3.1;
          }
          const gkStep = speedMag >= 0.35 ? Math.sin(a.stridePhase) * 0.22 : Math.sin(nowMs * 0.004 + a.stridePhase) * 0.04;
          a.mesh.bodyGroup.position.set(0, -0.05 + (speedMag >= 0.35 ? Math.abs(gkStep) * 0.14 : 0), 0);
          a.mesh.bodyGroup.rotation.set(0.18, 0, speedMag >= 0.35 ? -gkStep * 0.28 : 0);
          a.mesh.torso.rotation.set(0, 0, 0);
          a.mesh.headGroup.rotation.set(-0.12, 0, 0);
          a.mesh.leftLeg.rotation.x = -0.22 + gkStep;
          a.mesh.rightLeg.rotation.x = -0.22 - gkStep;
          a.mesh.leftKnee.rotation.x = 0.44 + (speedMag >= 0.35 ? Math.max(0, -gkStep) * 0.6 : 0);
          a.mesh.rightKnee.rotation.x = 0.44 + (speedMag >= 0.35 ? Math.max(0, gkStep) * 0.6 : 0);
          a.mesh.leftArm.rotation.set(-0.56, 0, -0.38);
          a.mesh.rightArm.rotation.set(-0.56, 0, 0.38);
          a.mesh.leftElbow.rotation.x = -0.78;
          a.mesh.rightElbow.rotation.x = -0.78;
        } else {
          const sprintLean = speedMag > 0.4 ? Math.min(0.26, speedMag * 0.025) : 0;
          a.mesh.bodyGroup.rotation.set(a.isShielding ? 0.2 : sprintLean, 0, a.turnLean);
          a.mesh.bodyGroup.position.set(0, 0, 0);
          a.mesh.headGroup.rotation.set(-sprintLean * 0.55, 0, 0);
          a.mesh.leftArm.rotation.z = a.isShielding ? -0.52 : -0.1;
          a.mesh.rightArm.rotation.z = a.isShielding ? 0.52 : 0.1;
          if (speedMag > 0.36) {
            a.stridePhase += dt * speedMag * 1.94;
            const sSin = Math.sin(a.stridePhase);
            const swing = sSin * Math.min(0.95, speedMag * 0.118);
            a.mesh.leftLeg.rotation.x = swing;
            a.mesh.rightLeg.rotation.x = -swing;
            // Realistic knee drive during sprint vs jog
            a.mesh.leftKnee.rotation.x = Math.max(0.08, -sSin * 0.88 + 0.2);
            a.mesh.rightKnee.rotation.x = Math.max(0.08, sSin * 0.88 + 0.2);
            a.mesh.leftArm.rotation.x = -swing * 0.82;
            a.mesh.rightArm.rotation.x = swing * 0.82;
            a.mesh.leftElbow.rotation.x = -0.58 - Math.max(0, -sSin) * 0.46;
            a.mesh.rightElbow.rotation.x = -0.58 - Math.max(0, sSin) * 0.46;
            a.mesh.torso.rotation.y = sSin * 0.11;
            a.mesh.torso.position.y = 1.13 + Math.abs(sSin) * 0.042;
          } else {
            a.mesh.leftLeg.rotation.x *= 0.82;
            a.mesh.rightLeg.rotation.x *= 0.82;
            a.mesh.leftKnee.rotation.x = THREE.MathUtils.lerp(a.mesh.leftKnee.rotation.x, 0.08, 0.2);
            a.mesh.rightKnee.rotation.x = THREE.MathUtils.lerp(a.mesh.rightKnee.rotation.x, 0.08, 0.2);
            a.mesh.leftArm.rotation.x *= 0.82;
            a.mesh.rightArm.rotation.x *= 0.82;
            a.mesh.leftElbow.rotation.x = THREE.MathUtils.lerp(a.mesh.leftElbow.rotation.x, -0.22, 0.2);
            a.mesh.rightElbow.rotation.x = THREE.MathUtils.lerp(a.mesh.rightElbow.rotation.x, -0.22, 0.2);
            a.mesh.torso.rotation.y *= 0.82;
            a.mesh.torso.position.y = 1.13;
          }
        }
      }

      // Move 3D Referee dynamically keeping clean sightline of play + whistle/card animations
      updateRefereeVisual(dt, true);

      // Natural Ball Physics, Sprint Separation, Shielding Duels, First Touch, Magnus Curve & Parries
      if (ball.owner) {
        const o = ball.owner;
        const speedMag = Math.hypot(o.vx, o.vz);
        const sprintRatio = Math.min(1, speedMag / 9.8);
        const turnDelta =
          speedMag > 1.5
            ? Math.abs(Math.atan2(Math.sin(Math.atan2(o.vx, o.vz) - o.facing), Math.cos(Math.atan2(o.vx, o.vz) - o.facing)))
            : 0;
        const oFatigue = computeActorFatigue(o, curMatchMin);
        const oEffectiveStam = Math.max(0.14, 1.0 - oFatigue * 0.96);
        const controlSkill = (o.attrs.dribbling * 0.7 + o.attrs.agility * 0.3) * (0.65 + oEffectiveStam * 0.35);
        o.touchPhase += dt * (2.4 + speedMag * 1.35);
        const touchPulse = Math.sin(o.touchPhase) * 0.11;
        const leadDist = o.isShielding
          ? 0.5
          : (o.dribbleTimer > 0 ? 0.86 : 0.62) +
            sprintRatio * 0.28 +
            touchPulse +
            (100 - Math.min(95, controlSkill)) * 0.004;

        ball.x = o.x + Math.sin(o.facing) * leadDist;
        ball.z = o.z + Math.cos(o.facing) * leadDist;
        ball.y = 0.25;
        ball.vx = o.vx;
        ball.vz = o.vz;
        ball.vy = 0;
        ball.spinAccelPerp = 0;
        ballMesh.rotation.x += speedMag * dt * 2.5;

        // Heavy-touch knock-on risk when sprinting hard into a sharp turn with low dribbling/fatigue
        if (!o.isGk && !o.isShielding && sprintRatio > 0.86 && turnDelta > 0.82) {
          const knockRisk = Math.max(0, (78 - controlSkill) * 0.024);
          if (Math.random() < dt * knockRisk) {
            ball.owner = null;
            ball.pickupLock = 0.14;
            ball.vx = Math.sin(o.facing) * (speedMag * 1.24);
            ball.vz = Math.cos(o.facing) * (speedMag * 1.24);
            ball.vy = 0.3;
          }
        }

        // Fair 50/50 Physical Duel & Shielding Protection
        if (ball.owner === o && !o.isGk) {
          for (let j = 0; j < actors.length; j++) {
            const def = actors[j];
            if (def.team === o.team || def.sentOff || def.isGk || def.tackleCooldown > 0) continue;
            const dToBall = Math.hypot(def.x - ball.x, def.z - ball.z);
            const dToCarrier = Math.hypot(def.x - o.x, def.z - o.z);
            if (dToBall < 0.96 || dToCarrier < 0.86) {
              def.tackleCooldown = 0.42;
              const defFatigue = computeActorFatigue(def, curMatchMin);
              const defEffStam = Math.max(0.14, 1.0 - defFatigue * 0.96);
              const defTeamAi = def.team === 'home' ? homeAiProfile : awayAiProfile;
              const defScore =
                (def.attrs.strength * 0.38 + def.attrs.marking * 0.42 + def.attrs.agility * 0.2) *
                (0.65 + 0.35 * defEffStam);
              const attScore =
                (o.attrs.dribbling * 0.45 + o.attrs.strength * 0.3 + o.attrs.composure * 0.25) *
                (0.65 + 0.35 * oEffectiveStam) *
                (o.isShielding ? 1.35 : o.dribbleTimer > 0 ? 1.25 : 1.0);
              const duelMod = def.team !== cSide ? defTeamAi.duelBias : 0;
              const stealProb = Math.max(0.16, Math.min(0.82, 0.5 + duelMod + (defScore - attScore) * 0.011));
              if (Math.random() < stealProb) {
                if (o.isShielding && Math.random() < 0.16) {
                  handleFoulOrHandball(def, o.team, o.x, o.z, 'foul_from_behind');
                  return;
                }
                propsRef.current.onTelemetryDelta({ tackleSide: def.team });
                o.stumbleTimer = 0.26;
                if (Math.random() < 0.62) {
                  ball.owner = def;
                  ball.pickupLock = 0.22;
                  ball.lastTouchTeam = def.team;
                  ball.lastTouchPlayer = def.player.name;
                  if (def.team === cSide) userControlledIdx = def.index;
                } else {
                  ball.owner = null;
                  ball.pickupLock = 0.18;
                  ball.vx = Math.sin(def.facing) * 6.5 + (Math.random() - 0.5) * 3.0;
                  ball.vz = Math.cos(def.facing) * 6.5 + (Math.random() - 0.5) * 3.0;
                  ball.vy = 0.45;
                }
                soundEngine.playDuelImpact(0.58);
                break;
              }
            }
          }
        }
      } else {
        // Lateral Magnus curve spin acceleration for finesse shots & whipped crosses
        const hSpd = Math.hypot(ball.vx, ball.vz);
        if (Math.abs(ball.spinAccelPerp) > 0.05 && hSpd > 4.0) {
          const perpX = -ball.vz / hSpd;
          const perpZ = ball.vx / hSpd;
          ball.vx += perpX * ball.spinAccelPerp * dt;
          ball.vz += perpZ * ball.spinAccelPerp * dt;
        }

        ball.x += ball.vx * dt;
        ball.z += ball.vz * dt;
        ball.vy -= PES_GRAVITY * dt;
        ball.y += ball.vy * dt;
        if (ball.y <= 0.25) {
          ball.y = 0.25;
          if (Math.abs(ball.vy) > 2.2) {
            ball.vy = -ball.vy * 0.52;
          } else {
            ball.vy = 0;
          }
          ball.vx *= Math.pow(PES_GROUND_RETENTION, dt);
          ball.vz *= Math.pow(PES_GROUND_RETENTION, dt);
          ball.spinAccelPerp *= Math.pow(0.32, dt);
        } else {
          ball.vx *= Math.pow(PES_AIR_RETENTION, dt);
          ball.vz *= Math.pow(PES_AIR_RETENTION, dt);
          ball.spinAccelPerp *= Math.pow(0.86, dt);
        }
        ballMesh.rotation.x += ball.vz * dt * 3;
        ballMesh.rotation.z -= ball.vx * dt * 3;

        // Goalpost & Crossbar Solid Collision Bounce
        if (Math.abs(Math.abs(ball.x) - PITCH_HALF_X) < 0.45) {
          const nearPostZ = Math.abs(Math.abs(ball.z) - GOAL_HALF_Z) < 0.34 && ball.y <= GOAL_HEIGHT + 0.18;
          const nearCrossbar = Math.abs(ball.z) <= GOAL_HALF_Z + 0.2 && Math.abs(ball.y - GOAL_HEIGHT) < 0.32;
          if (nearPostZ || nearCrossbar) {
            ball.vx = -ball.vx * 0.68;
            ball.vz = nearPostZ ? (ball.z > 0 ? 1 : -1) * 5.2 + ball.vz * 0.4 : ball.vz;
            ball.vy = nearCrossbar ? Math.abs(ball.vy) * 0.5 + 2.8 : ball.vy;
            ball.spinAccelPerp = 0;
            ball.x = Math.sign(ball.x) * (PITCH_HALF_X - 0.5);
            soundEngine.playPostHit();
            soundEngine.playCrowdReaction('miss');
            const shooterActor = actors.find((a) => a.player.name === ball.lastTouchPlayer);
            if (shooterActor) shooterActor.frustrateTimer = 1.0;
          }
        }

        // Solid Player-Ball Body Block / Directional First-Touch Control / GK Tip & Parry
        if (ball.y < 2.46) {
          for (let i = 0; i < actors.length; i++) {
            const a = actors[i];
            if (a.sentOff) continue;
            const aTeamAi = a.team === 'home' ? homeAiProfile : awayAiProfile;
            const gkLvl = aTeamAi.gkLevel;
            const aFatigue = computeActorFatigue(a, curMatchMin);
            if (!a.isGk && ball.y >= 2.22) continue;
            if (a.isGk && ball.y > 1.98 + gkLvl * 0.48) continue;
            const gkAttr = a.attrs.goalkeeping;
            const reach = a.isGk
              ? (0.96 + gkLvl * 0.58 + Math.max(0, gkAttr - 65) * 0.010) * (1 - aFatigue * 0.11)
              : 0.98;
            const d = Math.hypot(a.x - ball.x, a.z - ball.z);

            if (d < 0.68 && ball.pickupLock > 0 && a.player.name !== ball.lastTouchPlayer) {
              const nx = (ball.x - a.x) / (d || 1);
              const nz = (ball.z - a.z) / (d || 1);
              ball.x = a.x + nx * 0.72;
              ball.z = a.z + nz * 0.72;
              ball.vx = ball.vx * -0.42 + nx * 4.2;
              ball.vz = ball.vz * -0.42 + nz * 4.2;
              ball.spinAccelPerp = 0;
              soundEngine.playKick(0.35);
              break;
            }

            if (ball.pickupLock <= 0 && d < reach) {
              const incomingSpd = Math.hypot(ball.vx, ball.vz);

              // Handball check on fast mid-height shots/crosses hitting non-GK body
              if (
                !a.isGk &&
                a.team !== ball.lastTouchTeam &&
                ball.y > 0.78 &&
                ball.y < 1.62 &&
                incomingSpd > 12.5
              ) {
                const hbProb = Math.max(0.01, 0.042 - (a.attrs.composure - 65) * 0.0008);
                if (Math.random() < hbProb) {
                  handleFoulOrHandball(
                    a,
                    a.team === 'home' ? 'away' : 'home',
                    a.x,
                    a.z,
                    'handball'
                  );
                  return;
                }
              }

              // Offside check when flagged teammate receives ball
              if (
                ball.offsideTeam === a.team &&
                ball.offsideFlaggedIds.has(a.player.id)
              ) {
                const defTeam = a.team === 'home' ? 'away' : 'home';
                const offClub = a.team === 'home' ? hClub : aClub;
                soundEngine.playWhistle('offside');
                soundEngine.playCrowdReaction('foul');
                triggerRefereeAction('whistle', a.x, a.z, 1.35);
                propsRef.current.onEventTrigger({
                  type: 'chance',
                  teamSide: defTeam,
                  playerName: a.player.name,
                  minute: propsRef.current.minute,
                  addedMinute: propsRef.current.addedMinute || undefined,
                  description: `Impedimento marcado! ${a.player.name} (${offClub.shortName}) estava em posição irregular.`,
                });
                setupSetPiece('free_kick', defTeam, a.x, a.z, {
                  title: 'IMPEDIMENTO!',
                  subtitle: `${a.player.name} (${offClub.shortName}) em posição irregular`,
                  tone: 'info',
                });
                return;
              }

              // Directional First-Touch Control (domínio orientado) on fast/lofted balls
              if (!a.isGk && (incomingSpd > 14.5 || ball.y > 0.72)) {
                const effControlStam = Math.max(0.14, 1.0 - aFatigue * 0.96);
                const controlRating =
                  (a.attrs.dribbling * 0.52 + a.attrs.agility * 0.26 + a.attrs.composure * 0.22) *
                  (0.66 + 0.34 * effControlStam);
                const bounceDifficulty = (incomingSpd - 13) * 0.85 + (ball.y > 0.7 ? 11 : 0);
                const cleanTrapProb = Math.max(
                  0.38,
                  Math.min(0.95, (controlRating - bounceDifficulty) / 72)
                );
                if (Math.random() > cleanTrapProb) {
                  ball.owner = null;
                  ball.pickupLock = 0.15;
                  ball.intendedReceiverId = null;
                  ball.spinAccelPerp = 0;
                  ball.vx = Math.sin(a.facing) * 4.8 + ball.vx * 0.22 + (Math.random() - 0.5) * 2.2;
                  ball.vz = Math.cos(a.facing) * 4.8 + ball.vz * 0.22 + (Math.random() - 0.5) * 2.2;
                  ball.vy = Math.max(0.5, ball.y * 1.35);
                  ball.offsideFlaggedIds.clear();
                  ball.offsideTeam = null;
                  ball.lastTouchTeam = a.team;
                  ball.lastTouchPlayer = a.player.name;
                  if (a.team === cSide) userControlledIdx = a.index;
                  soundEngine.playKick(0.32);
                  break;
                }
              }

              // Top-corner curler / close-range thunderbolt / natural late-match GK fatigue slip
              const topCornerBullet =
                a.isGk &&
                ball.isShotFlight &&
                ball.y > 1.96 - (1 - gkLvl) * 0.38 &&
                Math.abs(ball.z) > GOAL_HALF_Z - (1.05 + (1 - gkLvl) * 0.68) &&
                incomingSpd > 23.5 + gkLvl * 7.2 &&
                gkAttr < 84 + gkLvl * 12;
              const topCornerLeakProb = Math.max(0.14, 0.76 - gkLvl * 0.64 + aFatigue * 0.14);
              const tiredGkSlip =
                a.isGk &&
                aFatigue > 0.16 &&
                ball.isShotFlight &&
                incomingSpd > 17.5 &&
                Math.random() < aFatigue * 0.16;
              if ((topCornerBullet && Math.random() < topCornerLeakProb) || tiredGkSlip) {
                ball.pickupLock = 0.22;
                ball.vx *= tiredGkSlip ? 0.88 : 0.92;
                ball.vz += Math.sign(ball.z || 1) * 0.8;
                a.diveTimer = 0.45;
                a.diveDirZ = Math.sign(ball.z - a.z);
                a.diveHeight = ball.y;
                break;
              }

              const parryOdds = a.isGk
                ? Math.min(
                    0.86,
                    Math.max(
                      0.18,
                      0.64 - gkLvl * 0.16 - (gkAttr - 65) * 0.006 + (ball.y > 1.45 ? 0.18 : 0) + aFatigue * 0.22
                    )
                  )
                : 0;
              if (a.isGk && incomingSpd > 14 && Math.random() < parryOdds) {
                const parrySide = ball.z >= 0 ? 1 : -1;
                ball.vx = -ball.vx * (0.28 + gkLvl * 0.16);
                ball.vz = parrySide * (4.2 + gkLvl * 4.4 + Math.random() * 3.8) + ball.vz * 0.28;
                ball.vy = Math.max(1.2, ball.vy * 0.35);
                ball.pickupLock = 0.25;
                ball.intendedReceiverId = null;
                ball.spinAccelPerp = 0;
                ball.offsideFlaggedIds.clear();
                ball.offsideTeam = null;
                a.celebrateTimer = 1.0;
                const shooterActor = actors.find((s) => s.player.name === ball.lastTouchPlayer);
                if (shooterActor) shooterActor.frustrateTimer = 1.0;
                soundEngine.playDuelImpact(0.86);
                soundEngine.playCrowdReaction('save');
                propsRef.current.onEventTrigger({
                  type: 'chance',
                  teamSide: a.team === 'home' ? 'away' : 'home',
                  playerName: a.player.name,
                  minute: propsRef.current.minute,
                  addedMinute: propsRef.current.addedMinute || undefined,
                  description: `Espetacular defesa de ${a.player.name}!`,
                });
              } else {
                ball.owner = a;
                ball.intendedReceiverId = null;
                ball.spinAccelPerp = 0;
                ball.offsideFlaggedIds.clear();
                ball.offsideTeam = null;
                if (!a.isGk && a.team === cSide && (Math.abs(inX) > 0.25 || Math.abs(inZ) > 0.25)) {
                  a.facing = Math.atan2(inX, inZ);
                  const firstTouchLen = Math.hypot(inX, inZ) || 1;
                  a.vx = THREE.MathUtils.lerp(a.vx, (inX / firstTouchLen) * 5.6, 0.55);
                  a.vz = THREE.MathUtils.lerp(a.vz, (inZ / firstTouchLen) * 5.6, 0.55);
                }
                if (a.isGk) {
                  a.diveTimer = 0.4;
                  if (incomingSpd > 14) {
                    a.celebrateTimer = 0.9;
                    soundEngine.playCrowdReaction('save');
                  }
                }
                if (ball.lastTouchTeam !== a.team) {
                  ball.assistPlayer = undefined;
                }
                ball.lastTouchTeam = a.team;
                ball.lastTouchPlayer = a.player.name;
              }
              break;
            }
          }
        }
      }

      // Check Goal Scoring, Corner, Goal Kick & Throw-In
      const inGoalMouthZ = Math.abs(ball.z) <= GOAL_HALF_Z && ball.y <= GOAL_HEIGHT + 0.35;
      if (Math.abs(ball.x) >= PITCH_HALF_X + 0.15 && inGoalMouthZ) {
        const goalSideSign = (ball.x > 0 ? 1 : -1) as -1 | 1;
        // Immediate gentle mouth ripple for visual continuity; heavy net impact fires on real back/side/roof net collision
        const entrySpeed = Math.hypot(ball.vx, ball.vy, ball.vz);
        stadium.triggerGoalNetRipple(
          goalSideSign,
          ball.z,
          ball.y,
          ball.vx * 0.55,
          ball.vy * 0.55,
          ball.vz * 0.55,
          ball.x
        );
        if (entrySpeed < 5.5) {
          // Ensure gentle tap-ins still roll naturally inside the goal frame
          ball.vx = goalSideSign * Math.max(4.5, Math.abs(ball.vx));
        }

        const scoringSide: 'home' | 'away' =
          (ball.x > 0 && attackDirectionFor('home') === 1) ||
          (ball.x < 0 && attackDirectionFor('home') === -1)
            ? 'home'
            : 'away';
        const scoringClub = scoringSide === 'home' ? hClub : aClub;
        const scorerActor =
          (ball.lastTouchTeam === scoringSide
            ? actors.find((a) => a.team === scoringSide && a.player.name === ball.lastTouchPlayer && !a.sentOff)
            : null) ||
          actors.find((a) => a.team === scoringSide && a.index === 9 && !a.sentOff) ||
          actors.find((a) => a.team === scoringSide && !a.isGk && !a.sentOff) ||
          null;
        const scorerName =
          scorerActor?.player.name ||
          (ball.lastTouchTeam === scoringSide ? ball.lastTouchPlayer : scoringClub.shortName);
        const assistName =
          ball.lastTouchTeam === scoringSide && ball.assistPlayer !== scorerName
            ? ball.assistPlayer
            : undefined;

        stoppageCount += 2;
        soundEngine.playNetImpact(Math.min(1.25, Math.max(0.5, entrySpeed / 22)));
        soundEngine.playGoalNarration(scorerName, scoringClub.shortName);
        setGoalBanner({
          clubName: scoringClub.name,
          scorer: scorerName,
          assist: assistName,
          minute: propsRef.current.minute,
          color: scoringClub.crest.primaryColor || '#10b981',
        });

        propsRef.current.onEventTrigger({
          type: 'goal',
          teamSide: scoringSide,
          playerName: scorerName,
          assistName,
          minute: propsRef.current.minute,
          addedMinute: propsRef.current.addedMinute || undefined,
          description: `GOL do ${scoringClub.shortName}! ${scorerName}${assistName ? ` (assist. ${assistName})` : ''}`,
        });

        // Keep ball momentum entering the goal so physical net containment deforms the mesh and drops the ball naturally!
        ball.owner = null;
        ball.x = goalSideSign * Math.max(PITCH_HALF_X + 0.3, Math.abs(ball.x));
        ball.z = Math.max(-GOAL_HALF_Z + 0.35, Math.min(GOAL_HALF_Z - 0.35, ball.z));
        playMode = 'GOAL_CELEBRATION';
        celebrationState = {
          timer: 3.1,
          scorer: scorerActor,
          scoringSide,
          goalSideSign,
          spotX: goalSideSign * (PITCH_HALF_X + 1.4),
          spotZ: ball.z,
        };
      } else if (Math.abs(ball.x) > PITCH_HALF_X + 0.5 || Math.abs(ball.z) > PITCH_HALF_Z + 0.5) {
        // Exterior side/roof net deflection if a missed shot grazes the outside of the net cage
        if (
          Math.abs(ball.x) > PITCH_HALF_X + 0.2 &&
          Math.abs(ball.x) <= PITCH_HALF_X + GOAL_NET_DEPTH + 0.3 &&
          Math.abs(ball.z) <= GOAL_HALF_Z + 0.45 &&
          ball.y <= GOAL_HEIGHT + 0.35
        ) {
          const nearGoalSign = (ball.x >= 0 ? 1 : -1) as -1 | 1;
          stadium.triggerGoalNetRipple(nearGoalSign, ball.z, ball.y, ball.vx * 0.4, ball.vy * 0.4, ball.vz * 0.4, ball.x);
          soundEngine.playNetImpact(0.45);
        }

        const wasEndline = Math.abs(ball.x) > PITCH_HALF_X + 0.5;
        if (wasEndline) {
          const defendingSide: 'home' | 'away' =
            (ball.x > 0 && attackDirectionFor('home') === -1) ||
            (ball.x < 0 && attackDirectionFor('home') === 1)
              ? 'home'
              : 'away';
          const attackingSide = defendingSide === 'home' ? 'away' : 'home';

          soundEngine.playWhistle('out');
          if (ball.isShotFlight) {
            soundEngine.playCrowdReaction('miss');
          }
          if (ball.lastTouchTeam === defendingSide) {
            // Real Corner Kick!
            if (!ball.isShotFlight) {
              soundEngine.playCrowdReaction('anticipation');
            }
            propsRef.current.onTelemetryDelta({ cornerSide: attackingSide });
            const attClub = attackingSide === 'home' ? hClub : aClub;
            setupSetPiece('corner', attackingSide, ball.x, ball.z, {
              title: 'ESCANTEIO',
              subtitle: `Cobrança para o ${attClub.shortName}`,
              tone: 'info',
            });
          } else {
            // Real Goal Kick!
            const defClub = defendingSide === 'home' ? hClub : aClub;
            setupSetPiece('goal_kick', defendingSide, ball.x, ball.z, {
              title: 'TIRO DE META',
              subtitle: `Reposição do ${defClub.shortName}`,
              tone: 'info',
            });
          }
        } else {
          // Real Throw-In!
          soundEngine.playWhistle('out');
          const throwTeam = ball.lastTouchTeam === 'home' ? 'away' : 'home';
          const throwClub = throwTeam === 'home' ? hClub : aClub;
          setupSetPiece('throw_in', throwTeam, ball.x, ball.z, {
            title: 'LATERAL',
            subtitle: `Arremesso para o ${throwClub.shortName}`,
            tone: 'info',
          });
        }
      }

      ballMesh.position.set(ball.x, ball.y, ball.z);
      ballShadow.position.set(ball.x, 0.025, ball.z);
      const shadowScale = Math.max(0.45, 1 - (ball.y - 0.25) * 0.14);
      ballShadow.scale.setScalar(shadowScale);

      telemetryAccumulator += dt;
      if (telemetryAccumulator >= 0.85) {
        telemetryAccumulator = 0;
        const pSide = ball.owner?.team || ball.lastTouchTeam;
        propsRef.current.onTelemetryDelta({
          possessionSide: pSide,
          ballHeat: {
            side: pSide,
            x: ball.x,
            z: ball.z,
          },
        });
      }

      // Refresh HUD Plates & Clock only when changed (throttled to ~4Hz to keep 3D frame times smooth)
      hudAccumulator += dt;
      if (hudAccumulator >= 0.25) {
        hudAccumulator = 0;
        const homeFocus =
          cSide === 'home'
            ? activeActor
            : ball.owner?.team === 'home'
              ? ball.owner
              : nearestHome || actors.find((a) => a.team === 'home' && !a.sentOff);
        const awayFocus =
          cSide === 'away'
            ? activeActor
            : ball.owner?.team === 'away'
              ? ball.owner
              : nearestAway || actors.find((a) => a.team === 'away' && !a.sentOff);

        if (homeFocus) {
          const stam = Math.round(homeFocus.stamina * 100);
          const hasB = ball.owner === homeFocus;
          const key = `${homeFocus.player.id}|${stam}|${hasB}`;
          if (key !== lastHomePlateKey) {
            lastHomePlateKey = key;
            setHomePlate({
              posLabel: toRetroPosLabel(homeFocus.player.primaryPosition),
              shortName: toShortPlayerName(homeFocus.player.name),
              number: homeFocus.player.shirtNumber || homeFocus.index + 1,
              ovr: homeFocus.player.overall,
              stamina: stam,
              hasBall: hasB,
            });
          }
        }
        if (awayFocus) {
          const stam = Math.round(awayFocus.stamina * 100);
          const hasB = ball.owner === awayFocus;
          const key = `${awayFocus.player.id}|${stam}|${hasB}`;
          if (key !== lastAwayPlateKey) {
            lastAwayPlateKey = key;
            setAwayPlate({
              posLabel: toRetroPosLabel(awayFocus.player.primaryPosition),
              shortName: toShortPlayerName(awayFocus.player.name),
              number: awayFocus.player.shirtNumber || awayFocus.index + 1,
              ovr: awayFocus.player.overall,
              stamina: stam,
              hasBall: hasB,
            });
          }
        }

        const nextClock = formatRetroHalfClock(
          curPhase,
          propsRef.current.minute,
          propsRef.current.addedMinute || 0,
          curPhase === 'H1_ADDED' || curPhase === 'H2_ADDED' ? addedElapsedSec : elapsedHalfSec
        );
        if (nextClock !== lastClockStr) {
          lastClockStr = nextClock;
          setRetroClock(nextClock);
        }
      }

      staminaSyncAccumulator += dt;
      if (staminaSyncAccumulator >= 1.25) {
        staminaSyncAccumulator = 0;
        emitLiveStamina();
      }

      radarAccumulator += dt;
      if (radarAccumulator >= 0.05) {
        radarAccumulator = 0;
        drawRadarMinimap(cSide);
      }
    };

    let isLoopScheduled = false;

    const animate = () => {
      isLoopScheduled = false;
      if (disposed || document.hidden) {
        return;
      }
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      stepSimulation(dt, now);
      stadium.updateGoalNets(dt);
      stadium.updateAtmosphere(
        dt,
        now * 0.001,
        playMode === 'GOAL_CELEBRATION',
        isSoftwareGl,
        settings.graphicsQuality
      );

      // Smart PES 2 Broadcast & Tele Camera Tracking (+ Pre-Match Lineup & Goal Close-ups)
      const mode = propsRef.current.cameraMode;
      const curCamPhase = propsRef.current.phase;
      if (curCamPhase === 'COIN_TOSS') {
        const coinTrackY = coinMesh.visible ? Math.max(0, coinMesh.position.y - 1.35) * 0.36 : 0;
        _camTargetPos.set(0, 2.88 + coinTrackY * 0.28, 6.9);
        _camLookTarget.set(0, 1.48 + coinTrackY, -0.35);
      } else if (curCamPhase === 'PRE_PRESENTATION') {
        const t = now * 0.00035;
        _camTargetPos.set(Math.sin(t) * 6.5, 5.6, 17.5);
        _camLookTarget.set(Math.sin(t * 0.7) * 1.5, 1.35, -1.8);
      } else if (curCamPhase === 'WAIT_START') {
        const t = now * 0.00028;
        _camTargetPos.set(Math.sin(t) * 14, 18.0 + Math.cos(t * 1.4) * 1.8, 36.0);
        _camLookTarget.set(0, 0.8, 0);
      } else if (playMode === 'GOAL_CELEBRATION' && celebrationState.scorer) {
        const sc = celebrationState.scorer;
        _camTargetPos.set(
          Math.max(-44, Math.min(44, sc.x + 2.4)),
          5.6,
          Math.max(-18, Math.min(35, sc.z + 10.2))
        );
        _camLookTarget.set(sc.x, 1.15, sc.z);
      } else if (playMode === 'SET_PIECE' && setPieceState.kind === 'penalty') {
        const attDir = attackDirectionFor(setPieceState.team);
        _camTargetPos.set(setPieceState.spotX - attDir * 15.5, 6.2, 7.5);
        _camLookTarget.set(attDir * PITCH_HALF_X, 1.1, 0);
      } else {
        const leadX = Math.max(-PITCH_HALF_X, Math.min(PITCH_HALF_X, ball.x + ball.vx * 0.34));
        const leadZ = Math.max(-PITCH_HALF_Z, Math.min(PITCH_HALF_Z, ball.z + ball.vz * 0.24));
        const ballSpeed = Math.hypot(ball.vx, ball.vz);
        const speedZoom = Math.min(7.5, ballSpeed * 0.24);

        if (mode === 'broadcast') {
          // Authentic PES 2 Wide/Tele Broadcast Camera: wide field visibility, players crisp
          _camTargetPos.set(leadX * 0.66, 26.2 + speedZoom * 0.52, 42.8 + leadZ * 0.28 + speedZoom * 0.62);
          _camLookTarget.set(leadX * 0.82, 0.75, leadZ * 0.52);
        } else if (mode === 'wide') {
          // Panoramic full-pitch view showing both boxes & all 22 players
          _camTargetPos.set(leadX * 0.28, 43.5, 55.0);
          _camLookTarget.set(leadX * 0.36, 0.4, 0);
        } else if (mode === 'dynamic') {
          const dir = attackDirectionFor(propsRef.current.controlledSide);
          _camTargetPos.set(leadX - dir * 18, 19.5 + speedZoom * 0.45, leadZ * 0.65 + 26.5);
          _camLookTarget.set(leadX + dir * 6, 1.0, leadZ * 0.65);
        } else {
          const dir = attackDirectionFor(propsRef.current.controlledSide);
          _camTargetPos.set(leadX - dir * 25, 15.5 + speedZoom * 0.4, leadZ * 0.72);
          _camLookTarget.set(leadX + dir * 16, 1.0, leadZ * 0.45);
        }

        // Screen-edge Frustum Safety Clamp
        _projVec.set(ball.x, ball.y, ball.z).project(camera);
        if (Math.abs(_projVec.x) > 0.76 || Math.abs(_projVec.y) > 0.76) {
          _camLookTarget.x = THREE.MathUtils.lerp(_camLookTarget.x, ball.x, 0.42);
          _camLookTarget.z = THREE.MathUtils.lerp(_camLookTarget.z, ball.z, 0.42);
          _camTargetPos.y += 4.2;
          _camTargetPos.z += 4.2;
        }
      }

      const camAlpha = 1 - Math.exp(-5.6 * dt);
      const lookAlpha = 1 - Math.exp(-7.2 * dt);
      camera.position.lerp(_camTargetPos, camAlpha);
      _camSmoothLook.lerp(_camLookTarget, lookAlpha);
      camera.lookAt(_camSmoothLook);

      renderer.render(scene, camera);

      const scheduleNext = () => {
        if (disposed || document.hidden || isLoopScheduled) return;
        isLoopScheduled = true;
        rafId = requestAnimationFrame(animate);
      };
      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        gl.flush();
        const poll = () => {
          if (disposed || document.hidden) {
            if (sync && gl.deleteSync) gl.deleteSync(sync);
            isLoopScheduled = false;
            return;
          }
          const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : 1;
          if (sync && state === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync && gl.deleteSync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 5);
      };
      if (isSoftwareGl) {
        isLoopScheduled = true;
        afterDraw(() => {
          isLoopScheduled = false;
          scheduleNext();
        });
      } else {
        scheduleNext();
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !disposed && !isLoopScheduled) {
        lastTime = performance.now();
        isLoopScheduled = true;
        rafId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    setupWaitFormation();
    drawRadarMinimap(propsRef.current.controlledSide);
    animate();

    return () => {
      disposed = true;
      setMatchGameplayActive(false);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('resize', handleResize);
      resizeObs.disconnect();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          if (!playerPool.isPoolGeo(obj.geometry)) {
            obj.geometry?.dispose();
          }
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => {
              if (m.map && !playerPool.isPoolTex(m.map)) m.map.dispose();
              if (m.roughnessMap && !playerPool.isPoolTex(m.roughnessMap)) m.roughnessMap.dispose();
              if (m.emissiveMap && !playerPool.isPoolTex(m.emissiveMap)) m.emissiveMap.dispose();
              m.dispose();
            });
          } else if (obj.material) {
            if (obj.material.map && !playerPool.isPoolTex(obj.material.map)) {
              obj.material.map.dispose();
            }
            if (obj.material.roughnessMap && !playerPool.isPoolTex(obj.material.roughnessMap)) {
              obj.material.roughnessMap.dispose();
            }
            if (obj.material.emissiveMap && !playerPool.isPoolTex(obj.material.emissiveMap)) {
              obj.material.emissiveMap.dispose();
            }
            obj.material.dispose();
          }
        } else if (obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (obj.material instanceof THREE.PointsMaterial) {
            obj.material.map?.dispose();
            obj.material.dispose();
          }
        } else if (obj instanceof THREE.Sprite) {
          if (obj.material.map && !playerPool.isPoolTex(obj.material.map)) {
            obj.material.map.dispose();
          }
          obj.material.dispose();
        }
      });
      playerPool.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [homeClub.id, awayClub.id]);

  const matchStarted =
    phase !== 'PRE' &&
    phase !== 'PRE_PRESENTATION' &&
    phase !== 'WAIT_START' &&
    phase !== 'COIN_TOSS';
  const finished = phase === 'FINISHED';

  return (
    <div className="relative w-full h-full flex flex-col overflow-hidden rounded-sm border border-slate-700/80 club-workspace-bg select-none">
      {/* 3D Canvas Viewport */}
      <div
        ref={mountRef}
        className={`w-full relative ${isFullscreen ? 'flex-1 min-h-0' : 'flex-1 min-h-[340px] sm:min-h-[420px]'}`}
      />

      {contextLost && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center club-workspace-bg p-6 text-center">
          <p className="font-display text-xl font-bold text-amber-300 uppercase">
            Contexto 3D interrompido temporariamente
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Restaurando gráficos do estádio automaticamente...
          </p>
        </div>
      )}

      {/* PES 2 PS2 CLASSIC TOP-LEFT BROADCAST SCOREBOARD */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2">
        <div className="inline-flex items-stretch overflow-hidden rounded-[2px] border border-slate-300/65 bg-gradient-to-b from-[#162742]/95 via-[#0a1324]/95 to-[#050912]/98 shadow-[0_3px_12px_rgba(0,0,0,0.75)]">
          <div className="w-1.5" style={{ backgroundColor: homeKit.primaryColor }} />
          <div className="flex items-center gap-1.5 px-2 py-1">
            <ClubBadge crest={homeClub.crest} shortName={homeClub.shortName} clubId={homeClub.id} size={20} />
            <span className="font-display text-xs sm:text-sm font-black tracking-wider text-slate-100 uppercase">
              {homeClub.shortName}
            </span>
          </div>
          <div className="flex items-center gap-1.5 border-x border-slate-500/55 bg-gradient-to-b from-slate-100 via-slate-200 to-slate-300 px-2.5 py-0.5">
            <span className="font-display text-lg sm:text-xl font-black text-slate-950 tabular-nums leading-none">
              {homeGoals}
            </span>
            <span className="font-display text-sm font-black text-slate-600 leading-none">-</span>
            <span className="font-display text-lg sm:text-xl font-black text-slate-950 tabular-nums leading-none">
              {awayGoals}
            </span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1">
            <span className="font-display text-xs sm:text-sm font-black tracking-wider text-slate-100 uppercase">
              {awayClub.shortName}
            </span>
            <ClubBadge crest={awayClub.crest} shortName={awayClub.shortName} clubId={awayClub.id} size={20} />
          </div>
          <div className="w-1.5" style={{ backgroundColor: awayKit.primaryColor }} />
        </div>
      </div>

      {/* LIVE POSSESSION BROADCAST INDICATOR (ADOPTS SCORING CLUB'S REAL COLORS) */}
      {matchStarted && (() => {
        const scoringClub =
          lastGoalSide === 'home'
            ? homeClub
            : lastGoalSide === 'away'
              ? awayClub
              : null;
        const barHomeColor = homeKit.primaryColor || homeClub.crest.primaryColor || '#10B981';
        const barAwayColor =
          awayKit.primaryColor.toLowerCase() === barHomeColor.toLowerCase()
            ? awayKit.secondaryColor || awayClub.crest.secondaryColor || '#38BDF8'
            : awayKit.primaryColor || awayClub.crest.primaryColor || '#0EA5E9';
        const accentPrimary = scoringClub?.crest.primaryColor || '#334155';
        const accentSecondary = scoringClub?.crest.secondaryColor || '#FDE047';

        return (
          <div className="pointer-events-none hidden md:flex absolute top-3 left-1/2 -translate-x-1/2 z-10 items-center">
            <div
              className="inline-flex items-center gap-2 rounded-[2px] border bg-[#070d18]/95 px-2.5 py-1 shadow-[0_3px_10px_rgba(0,0,0,0.7)] transition-colors"
              style={
                scoringClub
                  ? {
                      borderColor: accentPrimary,
                      boxShadow: `0 3px 12px rgba(0,0,0,0.75), inset 0 2px 0 ${accentSecondary}`,
                    }
                  : { borderColor: 'rgba(148, 163, 184, 0.45)' }
              }
            >
              <span
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: scoringClub ? accentSecondary : '#cbd5e1' }}
              >
                Posse
              </span>
              <span className="font-mono text-[11px] font-extrabold text-white tabular-nums">
                {homeClub.shortName} {possessionHome}%
              </span>
              <div className="w-20 h-2 rounded-full bg-slate-800 overflow-hidden flex border border-slate-700">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${possessionHome}%`, backgroundColor: barHomeColor }}
                />
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${possessionAway}%`, backgroundColor: barAwayColor }}
                />
              </div>
              <span className="font-mono text-[11px] font-extrabold text-white tabular-nums">
                {possessionAway}% {awayClub.shortName}
              </span>
            </div>
          </div>
        );
      })()}

      {/* TOP-RIGHT PES 2 MATCH CLOCK + CLEAN CONTROLS */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
        <div className="pointer-events-none inline-flex items-center rounded-[2px] border border-amber-300/65 bg-gradient-to-b from-[#162742]/95 to-[#060c18]/98 px-2.5 py-1 shadow-[0_3px_10px_rgba(0,0,0,0.7)] mr-0.5">
          <span className="font-display text-sm sm:text-base font-black italic tracking-wider text-amber-300 tabular-nums leading-none">
            {retroClock}
          </span>
        </div>
        {onOpenQuickSub && matchStarted && !finished && phase !== 'PENALTIES' && (
          <button
            type="button"
            onClick={onOpenQuickSub}
            className="inline-flex items-center gap-1 rounded-sm border border-emerald-400/60 bg-[#0b1929]/95 px-2 py-1 text-[11px] font-bold text-emerald-200 hover:brightness-125 cursor-pointer"
            title="Pausar e realizar substituição rápida"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-emerald-300" />
            <span className="hidden lg:inline">Subs</span>
            <span className="font-mono tabular-nums">{subsUsed}/{maxSubs}</span>
          </button>
        )}
        {matchStarted && !finished && (
          <button
            type="button"
            onClick={onPauseToggle}
            className="inline-flex items-center justify-center rounded-sm border border-slate-600/80 club-card club-hover-border p-1.5 text-slate-200 hover:text-white cursor-pointer"
            title={isPaused ? 'Retomar Partida' : 'Pausar Partida'}
          >
            {isPaused ? <Play className="h-3.5 w-3.5 text-emerald-400" /> : <Pause className="h-3.5 w-3.5 text-amber-300" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => handleCycleCamera()}
          className="inline-flex items-center justify-center rounded-sm border border-slate-600/80 club-card club-hover-border p-1.5 text-slate-200 hover:text-white cursor-pointer"
          title={`Câmera: ${CAMERA_LABELS.find((c) => c.id === cameraMode)?.label || 'TV'} (Tecla V)`}
        >
          <Camera className="h-3.5 w-3.5 club-text-accent" />
        </button>
        <button
          type="button"
          onClick={handleToggleMusic}
          className="inline-flex items-center justify-center rounded-sm border border-slate-600/80 club-card club-hover-border p-1.5 text-slate-200 hover:text-white cursor-pointer"
          title={musicMuted ? 'Ativar Música de Fundo' : 'Silenciar Música de Fundo'}
        >
          <Music className={`h-3.5 w-3.5 ${musicMuted ? 'text-slate-500' : 'club-text-accent'}`} />
        </button>
        <button
          type="button"
          onClick={handleToggleSfx}
          className="inline-flex items-center justify-center rounded-sm border border-slate-600/80 club-card club-hover-border p-1.5 text-slate-200 hover:text-white cursor-pointer"
          title={sfxMuted ? 'Ativar Narração e Efeitos' : 'Silenciar Narração e Efeitos'}
        >
          {sfxMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
        </button>
        {matchStarted && !finished && (
          <button
            type="button"
            onClick={() => setControlsOpen((o) => !o)}
            className={`inline-flex items-center justify-center rounded-sm border p-1.5 cursor-pointer ${
              controlsOpen
                ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                : 'border-slate-600/80 club-card club-hover-border text-slate-200 hover:text-white'
            }`}
            title={gamepadConnected ? `Comandos (${gamepadName})` : 'Mostrar/Ocultar Comandos'}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
          </button>
        )}
        {onOpenGamepadSettings && (
          <button
            type="button"
            onClick={onOpenGamepadSettings}
            className="inline-flex items-center justify-center rounded-sm border border-slate-600/80 club-card club-hover-border p-1.5 text-slate-200 hover:text-white cursor-pointer"
            title="Configurar Botões e Câmera"
          >
            <Settings className="h-3.5 w-3.5 club-text-accent" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleFullscreen}
          className="inline-flex items-center justify-center rounded-sm border border-slate-600/80 club-card club-hover-border p-1.5 text-slate-200 hover:text-white cursor-pointer"
          title={isFullscreen ? 'Sair da Tela Cheia' : 'Expandir Partida em Tela Cheia'}
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Center Goal Celebration Cartaz / Broadcast Graphic */}
      {goalBanner && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center px-4">
          <div
            className="ps2-panel rounded-sm border-2 border-amber-400 border-t-4 px-7 py-3 text-center shadow-2xl ps2-screen-enter"
            style={{ borderTopColor: goalBanner.color }}
          >
            <p className="font-display text-3xl sm:text-4xl font-black italic uppercase tracking-widest text-amber-300">
              GOOOOL! {goalBanner.minute}&apos;
            </p>
            <p className="text-xs sm:text-sm font-extrabold text-white uppercase tracking-wider mt-0.5">
              {goalBanner.scorer} · {goalBanner.clubName}
            </p>
            {goalBanner.assist && (
              <p className="text-[11px] font-semibold club-text-accent mt-0.5">
                Assistência: {goalBanner.assist}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Referee / Rules Broadcast Banner (Offside, Foul, Yellow/Red Card, Penalty, Corner, Throw-in) */}
      {ruleBanner && !goalBanner && (
        <div className="pointer-events-none absolute inset-x-0 top-14 z-20 flex justify-center px-4">
          <div
            className={`rounded-sm border px-5 py-2 text-center shadow-xl ps2-screen-enter ${
              ruleBanner.tone === 'penalty'
                ? 'border-amber-400 bg-amber-950/95 text-amber-100'
                : ruleBanner.tone === 'danger'
                  ? 'border-rose-500 bg-rose-950/95 text-rose-100'
                  : ruleBanner.tone === 'warning'
                    ? 'border-yellow-400 bg-yellow-950/95 text-yellow-100'
                    : 'border-sky-400/70 bg-[#081526]/95 text-sky-100'
            }`}
          >
            <p className="font-display text-lg sm:text-xl font-black uppercase tracking-wider">
              {ruleBanner.title}
            </p>
            <p className="text-[11px] font-semibold opacity-90">{ruleBanner.subtitle}</p>
          </div>
        </div>
      )}

      {/* Pre-Match Kickoff Overlay */}
      {!matchStarted && !hidePreMatchOverlay && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/65 px-4">
          <div className="ps2-panel rounded-sm p-5 max-w-md w-full text-center space-y-3 border-t-2 club-border-accent">
            <div className="flex items-center justify-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-widest">
              <Gamepad2 className="h-4 w-4" />
              Motor 3D · 11 contra 11 com Regras Reais
            </div>
            <h3 className="font-display text-2xl font-extrabold uppercase tracking-wider text-white">
              {homeClub.shortName} x {awayClub.shortName}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Controles PES / Teclado: <strong className="text-white">Esq. / WASD</strong> Mover ·{' '}
              <strong className="text-white">R2 / Shift</strong> Correr · <strong className="text-white">✕ / J</strong> Passe ·{' '}
              <strong className="text-white">□ / K</strong> Chute (Barra) · <strong className="text-white">△ / L</strong> Profundidade ·{' '}
              <strong className="text-white">○ / I</strong> Cruzamento/Carrinho · <strong className="text-white">L1 / Q</strong> Trocar/1-2 ·{' '}
              <strong className="text-white">L2 / E</strong> Proteger · <strong className="text-white">Dir. / C</strong> Dribles.
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuConfirm();
                onStartMatch();
              }}
              className="ps2-action-primary w-full inline-flex items-center justify-center gap-2 rounded-sm px-5 py-2.5 text-sm font-extrabold uppercase tracking-wider text-white cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Dar o Pontapé Inicial 3D
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM HUD: PES 2 HOME NAMEPLATE + 2D RADAR MINIMAP + AWAY NAMEPLATE */}
      {matchStarted && !finished && (
        <>
          {homePlate && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 w-[170px] sm:w-[205px]">
              <div className="flex items-stretch border border-slate-300/75 bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 shadow-[0_3px_10px_rgba(0,0,0,0.7)]">
                <div className="bg-[#f8fafc] px-1.5 py-0.5 flex items-center justify-center border-r border-slate-500">
                  <span
                    className="font-mono text-[11px] font-black"
                    style={{
                      color:
                        homeClub.crest.primaryColor.toLowerCase() === '#ffffff'
                          ? '#0F172A'
                          : homeClub.crest.primaryColor,
                    }}
                  >
                    {homePlate.posLabel}
                  </span>
                </div>
                <div className="flex-1 bg-gradient-to-b from-[#172844] to-[#08101d] px-2 py-0.5 flex items-center justify-between gap-1 min-w-0">
                  <span className="text-xs font-extrabold italic text-white truncate tracking-tight">
                    {homePlate.shortName}
                  </span>
                  <span className="font-mono text-[10px] font-black text-amber-300 tabular-nums shrink-0">
                    #{homePlate.number}
                  </span>
                </div>
              </div>
              <div className="mt-0.5 h-2 w-full border border-slate-400/80 bg-[#0b1322] p-[1px]">
                <div
                  className={`h-full transition-all duration-100 ${
                    homePlate.stamina > 55
                      ? 'bg-gradient-to-r from-emerald-500 to-lime-400'
                      : homePlate.stamina > 30
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-300'
                        : 'bg-gradient-to-r from-rose-600 to-orange-400'
                  }`}
                  style={{ width: `${homePlate.stamina}%` }}
                />
              </div>
              {controlledSide === 'home' && shotCharge > 0 && (
                <div className="mt-0.5 relative h-2 w-full border border-amber-300/90 bg-slate-950 overflow-hidden shadow">
                  <div
                    className="h-full bg-gradient-to-r from-lime-400 via-amber-400 to-rose-600"
                    style={{ width: `${shotCharge}%` }}
                  />
                  <div className="absolute inset-y-0 left-1/2 w-[1px] bg-white/45" />
                </div>
              )}
            </div>
          )}

          {/* Center PES 2 2D Radar Minimap */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 hidden sm:block">
            <canvas
              ref={radarCanvasRef}
              width={136}
              height={88}
              className="block rounded-[2px] border border-slate-400/45 shadow-lg"
            />
          </div>

          {awayPlate && (
            <div className="pointer-events-none absolute bottom-3 right-3 z-10 w-[170px] sm:w-[205px]">
              <div className="flex items-stretch border border-slate-300/75 bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 shadow-[0_3px_10px_rgba(0,0,0,0.7)]">
                <div className="flex-1 bg-gradient-to-b from-[#172844] to-[#08101d] px-2 py-0.5 flex items-center justify-between gap-1 min-w-0">
                  <span className="font-mono text-[10px] font-black text-amber-300 tabular-nums shrink-0">
                    #{awayPlate.number}
                  </span>
                  <span className="text-xs font-extrabold italic text-white truncate tracking-tight text-right">
                    {awayPlate.shortName}
                  </span>
                </div>
                <div className="bg-[#f8fafc] px-1.5 py-0.5 flex items-center justify-center border-l border-slate-500">
                  <span
                    className="font-mono text-[11px] font-black"
                    style={{
                      color:
                        awayClub.crest.primaryColor.toLowerCase() === '#ffffff'
                          ? '#0F172A'
                          : awayClub.crest.primaryColor,
                    }}
                  >
                    {awayPlate.posLabel}
                  </span>
                </div>
              </div>
              <div className="mt-0.5 h-2 w-full border border-slate-400/80 bg-[#0b1322] p-[1px] flex justify-end">
                <div
                  className={`h-full transition-all duration-100 ${
                    awayPlate.stamina > 55
                      ? 'bg-gradient-to-l from-emerald-500 to-lime-400'
                      : awayPlate.stamina > 30
                        ? 'bg-gradient-to-l from-amber-500 to-yellow-300'
                        : 'bg-gradient-to-l from-rose-600 to-orange-400'
                  }`}
                  style={{ width: `${awayPlate.stamina}%` }}
                />
              </div>
              {controlledSide === 'away' && shotCharge > 0 && (
                <div className="mt-0.5 relative h-2 w-full border border-amber-300/90 bg-slate-950 overflow-hidden shadow flex justify-end">
                  <div
                    className="h-full bg-gradient-to-l from-lime-400 via-amber-400 to-rose-600"
                    style={{ width: `${shotCharge}%` }}
                  />
                  <div className="absolute inset-y-0 left-1/2 w-[1px] bg-white/45" />
                </div>
              )}
            </div>
          )}

          {/* Free-Kick Aim & Height Indicator */}
          {freeKickAimHud && (
            <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 rounded-sm border border-sky-400/75 bg-[#061224]/92 px-3.5 py-1.5 text-[11px] font-bold text-white shadow-xl">
              <span className="text-sky-300 uppercase tracking-wider">Falta:</span>
              <span className="text-amber-300">{freeKickAimHud.sideLabel}</span>
              <span className="text-slate-400">·</span>
              <span className="text-emerald-300">{freeKickAimHud.heightLabel}</span>
            </div>
          )}

          {/* Optional Toggleable Controls / Touch Action Overlay (hidden by default for clean PES 2 view) */}
          {controlsOpen && (() => {
            const kbShow = initialSettings.current.keyboardBindings || DEFAULT_KEYBOARD_BINDINGS;
            return (
              <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[95%]">
                <div className="rounded-sm border border-slate-600/85 bg-[#071120]/95 px-3 py-1 text-[10px] text-slate-300 hidden md:flex flex-wrap items-center justify-center gap-2.5 shadow-xl">
                  <span>
                    <strong className="text-white">
                      {formatKeyboardKeyLabel(kbShow.moveUp)}
                      {formatKeyboardKeyLabel(kbShow.moveLeft)}
                      {formatKeyboardKeyLabel(kbShow.moveDown)}
                      {formatKeyboardKeyLabel(kbShow.moveRight)}
                    </strong>{' '}
                    Mover
                  </span>
                  <span><strong className="text-white">{formatKeyboardKeyLabel(kbShow.sprint)}</strong> Correr</span>
                  <span><strong className="text-sky-300">✕/{formatKeyboardKeyLabel(kbShow.pass)}</strong> Passe</span>
                  <span><strong className="text-amber-300">□/{formatKeyboardKeyLabel(kbShow.shoot)}</strong> Chute</span>
                  <span><strong className="text-cyan-300">○/{formatKeyboardKeyLabel(kbShow.cross)}</strong> Cruzar</span>
                  <span><strong className="text-emerald-300">△/{formatKeyboardKeyLabel(kbShow.through)}</strong> Lançar</span>
                  <span><strong className="text-rose-300">{formatKeyboardKeyLabel(kbShow.slideTackle)}</strong> Carrinho</span>
                  <span><strong className="text-white">L1/{formatKeyboardKeyLabel(kbShow.switchPlayer)}</strong> Trocar</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  <button
                    type="button"
                    onMouseDown={() => { actionTriggerRef.current.pass = true; }}
                    className="rounded-sm border border-sky-400/70 bg-[#0A1D36]/95 px-2.5 py-1 text-[10px] font-extrabold uppercase text-sky-200 hover:bg-sky-600 hover:text-white cursor-pointer"
                  >
                    Passe
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => { actionTriggerRef.current.cross = true; }}
                    className="rounded-sm border border-cyan-400/70 bg-[#08242E]/95 px-2.5 py-1 text-[10px] font-extrabold uppercase text-cyan-200 hover:bg-cyan-600 hover:text-white cursor-pointer"
                  >
                    Cruzar
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => { actionTriggerRef.current.through = true; }}
                    className="rounded-sm border border-emerald-400/70 bg-[#0A261A]/95 px-2.5 py-1 text-[10px] font-extrabold uppercase text-emerald-200 hover:bg-emerald-600 hover:text-white cursor-pointer"
                  >
                    Lançar
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => { actionTriggerRef.current.slideTackle = true; }}
                    className="rounded-sm border border-rose-400/70 bg-[#2E0A16]/95 px-2.5 py-1 text-[10px] font-extrabold uppercase text-rose-200 hover:bg-rose-600 hover:text-white cursor-pointer"
                  >
                    Carrinho
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => { actionTriggerRef.current.gkRush = true; }}
                    onMouseUp={() => { actionTriggerRef.current.gkRush = false; }}
                    onMouseLeave={() => { actionTriggerRef.current.gkRush = false; }}
                    className="rounded-sm border border-purple-400/70 bg-[#1B1033]/95 px-2.5 py-1 text-[10px] font-extrabold uppercase text-purple-200 hover:bg-purple-600 hover:text-white cursor-pointer"
                  >
                    Goleiro
                  </button>
                  <button
                    type="button"
                    onMouseDown={() => { actionTriggerRef.current.shoot = true; }}
                    className="rounded-sm border border-amber-400/80 bg-[#2E1E06]/95 px-2.5 py-1 text-[10px] font-extrabold uppercase text-amber-200 hover:bg-amber-500 hover:text-slate-950 cursor-pointer"
                  >
                    Chutar
                  </button>
                </div>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
});
