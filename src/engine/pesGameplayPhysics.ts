import { Player } from '../types/game';

export const PES_PITCH_HALF_X = 52.5;
export const PES_PITCH_HALF_Z = 34.0;
export const PES_GOAL_HALF_Z = 3.66;
export const PES_GOAL_HEIGHT = 2.44;
export const PES_GRAVITY = 18.5;
export const PES_GROUND_RETENTION = 0.44;
export const PES_AIR_RETENTION = 0.78;
export const PES_K_GROUND = -Math.log(PES_GROUND_RETENTION); // ~0.82098 / s
export const PES_K_AIR = -Math.log(PES_AIR_RETENTION); // ~0.24846 / s

export type SkillMoveKind = 'stepover' | 'feint' | 'cut' | 'roulette' | 'stop_go';

export interface PesShotParams {
  charge: number; // 0..1
  shooterX: number;
  shooterZ: number;
  goalX: number;
  attDir: 1 | -1;
  aimX: number; // -1..1 world X input
  aimZ: number; // -1..1 world Z input
  shooterFacing: number;
  finishing: number;
  strength: number;
  agility: number;
  composure: number;
  preferredFoot: Player['preferredFoot'];
  stamina: number; // 0..1
  underPressure: boolean;
  finesse: boolean;
  firstTime: boolean;
  isFreeKick?: boolean;
  rng?: () => number;
}

export interface ShotAimPreview {
  targetX: number;
  targetZ: number;
  dirX: number;
  dirZ: number;
  distance: number;
  expectedGoalY: number;
  powerTier: 'low' | 'medium' | 'high' | 'overcharged';
  targetCornerNorm: number;
}

export interface PesShotResult {
  targetX: number;
  targetZ: number;
  speed: number;
  loft: number;
  spinAccelPerp: number; // lateral Magnus curve acceleration (m/s^2)
  expectedGoalY: number;
  powerTier: 'low' | 'medium' | 'high' | 'overcharged';
}

export interface StoppageEvaluationInput {
  playMode: 'LIVE' | 'GOAL_CELEBRATION' | 'SET_PIECE';
  setPieceKind: 'kickoff' | 'throw_in' | 'corner' | 'goal_kick' | 'free_kick' | 'penalty';
  ballX: number;
  ballZ: number;
  ballVx: number;
  isShotFlight: boolean;
  ownerTeam: 'home' | 'away' | null;
  ownerAttackDir: 1 | -1 | 0;
  extraHoldSec: number;
  maxExtraHoldSec?: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Exact continuous-time kinematic solver for horizontal pass launch speed.
 * Guarantees passes travel the full `distance` (accounting for grass & air drag)
 * and arrive with `desiredArrivalSpeed` instead of dying mid-pitch.
 */
export function solvePassLaunchSpeed(
  distance: number,
  loftVy: number,
  desiredArrivalSpeed = 5.0
): number {
  const dist = Math.max(1.0, distance);
  const arrival = clamp(desiredArrivalSpeed, 2.0, 12.0);

  if (loftVy <= 0.15) {
    return clamp(arrival + PES_K_GROUND * dist, 8.2, 42.0);
  }

  const tAir = (2 * loftVy) / PES_GRAVITY;
  const airDecay = Math.exp(-PES_K_AIR * tAir);
  const airDistPerV0 = (1 - airDecay) / PES_K_AIR;

  const v0AirAndGround =
    (arrival + PES_K_GROUND * dist) / Math.max(0.1, airDecay + PES_K_GROUND * airDistPerV0);

  // If the ball covers `dist` while still airborne (lofted pass/cross landing on target)
  if (v0AirAndGround * airDistPerV0 > dist) {
    const v0AirOnly = (dist * PES_K_AIR) / Math.max(0.05, 1 - airDecay);
    return clamp(v0AirOnly, 9.0, 38.0);
  }

  return clamp(v0AirAndGround, 9.0, 42.0);
}

/**
 * Pure deterministic aim preview shared between 3D pitch aiming arrows and shot execution.
 */
export function computeShotAimPreview(params: {
  charge: number;
  shooterX: number;
  shooterZ: number;
  goalX: number;
  attDir: 1 | -1;
  aimX: number;
  aimZ: number;
  shooterFacing: number;
  composure?: number;
  finishing?: number;
  underPressure?: boolean;
  isFreeKick?: boolean;
}): ShotAimPreview {
  const p = clamp(params.charge, 0.05, 1.0);
  const dxG = params.goalX - params.shooterX;
  const dzG = -params.shooterZ;
  const distance = Math.max(2.5, Math.hypot(dxG, dzG));

  const powerTier: ShotAimPreview['powerTier'] =
    p < 0.28 ? 'low' : p < 0.6 ? 'medium' : p < 0.86 ? 'high' : 'overcharged';

  let targetCornerNorm = 0;
  if (params.isFreeKick) {
    targetCornerNorm = clamp(params.aimZ, -1.12, 1.12);
  } else if (Math.abs(params.aimZ) > 0.08) {
    targetCornerNorm = clamp(params.aimZ, -1.06, 1.06);
  } else {
    // Never force every open-play shot down the dead center: blend body facing angle + far-post lane
    const facingLat = clamp(Math.cos(params.shooterFacing) * 0.52, -0.58, 0.58);
    const farPostHint = Math.abs(params.shooterZ) > 3.2 ? clamp(-params.shooterZ * 0.038, -0.45, 0.45) : 0;
    targetCornerNorm = clamp(facingLat * 0.65 + farPostHint * 0.65, -0.78, 0.78);
  }

  const forwardAimPush = params.aimX * params.attDir; // >0 driven low (rasteira), <0 leaning back lofted (alta)
  let desiredGoalY = 0.4;
  if (p < 0.28) {
    desiredGoalY = 0.24 + (p / 0.28) * 0.36; // Rasteira 0.24..0.60m
  } else if (p < 0.6) {
    desiredGoalY = 0.6 + ((p - 0.28) / 0.32) * 0.96; // Media 0.60..1.56m
  } else if (p < 0.86) {
    desiredGoalY = 1.56 + ((p - 0.6) / 0.26) * 0.76; // Alta / Gaveta 1.56..2.32m
  } else {
    const overRatio = (p - 0.86) / 0.14;
    const comp = params.composure ?? 72;
    const fin = params.finishing ?? 72;
    const composureSave = clamp((comp + fin - 130) * 0.008, -0.15, 0.35);
    desiredGoalY = 2.36 + overRatio * 1.55 - composureSave;
  }

  const heightPushScale = params.isFreeKick ? 0.52 : 0.34;
  desiredGoalY = clamp(
    desiredGoalY - forwardAimPush * heightPushScale + (params.underPressure ? 0.32 : 0) + (params.isFreeKick && p >= 0.35 ? 0.35 : 0),
    0.24,
    4.5
  );

  const targetZ = targetCornerNorm * (PES_GOAL_HALF_Z - 0.14);
  const toTargetX = params.goalX - params.shooterX;
  const toTargetZ = targetZ - params.shooterZ;
  const toTargetLen = Math.hypot(toTargetX, toTargetZ) || 1;

  return {
    targetX: params.goalX,
    targetZ,
    dirX: toTargetX / toTargetLen,
    dirZ: toTargetZ / toTargetLen,
    distance,
    expectedGoalY: desiredGoalY,
    powerTier,
    targetCornerNorm,
  };
}

/**
 * Computes realistic PES progressive shooting power, height/loft, corner placement,
 * lateral curl (Magnus spin), weak-foot tolerance, and overcharge miss variance.
 */
export function computePesShotTrajectory(params: PesShotParams): PesShotResult {
  const rng = params.rng ?? Math.random;
  const p = clamp(params.charge, 0.05, 1.0);
  const preview = computeShotAimPreview({
    charge: p,
    shooterX: params.shooterX,
    shooterZ: params.shooterZ,
    goalX: params.goalX,
    attDir: params.attDir,
    aimX: params.aimX,
    aimZ: params.aimZ,
    shooterFacing: params.shooterFacing,
    composure: params.composure,
    finishing: params.finishing,
    underPressure: params.underPressure,
    isFreeKick: params.isFreeKick,
  });

  const dxG = params.goalX - params.shooterX;
  const dzG = -params.shooterZ;
  const dist = preview.distance;
  const facingDot =
    Math.sin(params.shooterFacing) * (dxG / dist) +
    Math.cos(params.shooterFacing) * (dzG / dist);

  const stamFactor = 0.82 + clamp(params.stamina, 0.1, 1) * 0.18;
  const strBonus = (params.strength - 70) * 0.12 + (params.finishing - 70) * 0.09;

  // Determine preferred foot alignment for cross-body/curler strikes
  const targetCornerNorm = preview.targetCornerNorm;
  const needsRightFoot = params.attDir > 0 ? targetCornerNorm <= 0.15 : targetCornerNorm >= -0.15;
  const isStrongFoot =
    params.preferredFoot === 'Ambidestro' ||
    (params.preferredFoot === 'Direito' && needsRightFoot) ||
    (params.preferredFoot === 'Esquerdo' && !needsRightFoot);
  const footPowerMult = isStrongFoot ? 1.03 : 0.92;
  const footErrMult = isStrongFoot ? 0.92 : 1.24;

  // Base horizontal launch speed scales progressively with charge bar
  let baseSpeed = 18.0;
  if (p < 0.28) {
    baseSpeed = 17.5 + (p / 0.28) * 6.5; // 17.5..24.0 m/s
  } else if (p < 0.6) {
    baseSpeed = 24.0 + ((p - 0.28) / 0.32) * 7.8; // 24.0..31.8 m/s
  } else if (p < 0.86) {
    baseSpeed = 31.8 + ((p - 0.6) / 0.26) * 5.4; // 31.8..37.2 m/s
  } else {
    baseSpeed = 37.2 + ((p - 0.86) / 0.14) * 4.4; // 37.2..41.6 m/s
  }

  if (params.finesse) baseSpeed *= 0.91; // Placed finesse sacrifices ~9% velocity for sharp curve
  if (params.firstTime) baseSpeed *= 1.05; // Clean momentum on one-touch volley/half-volley

  const speed = clamp((baseSpeed + strBonus) * stamFactor * footPowerMult, 15.0, 44.0);
  const desiredGoalY = preview.expectedGoalY;

  // Solve exact vertical velocity vy0 accounting for air drag so free kicks & lofted shots clear the wall and dip!
  const airRatio = clamp(1 - (dist * PES_K_AIR) / Math.max(12, speed), 0.22, 0.96);
  const estTimeToGoal = clamp(-Math.log(airRatio) / PES_K_AIR, 0.12, 2.05);
  const vyNeeded =
    (desiredGoalY - 0.25 + 0.5 * PES_GRAVITY * estTimeToGoal * estTimeToGoal) / estTimeToGoal;
  const loft = clamp(vyNeeded, 0.25, 14.8);

  // Horizontal accuracy & corner placement
  const fatiguePen = 1 + Math.max(0, 0.72 - params.stamina) * 1.15;
  const balancePen = params.isFreeKick
    ? 1.0
    : facingDot < 0.15
      ? 1.85
      : facingDot < 0.55
        ? 1.32
        : 1.0;
  const pressurePen = params.underPressure ? 1.48 : 1.0;
  const overchargeErrMult = p > 0.86 ? 1.38 + (p - 0.86) * 2.5 : 1.0;
  const firstTimeErr = params.firstTime ? 1.18 : 1.0;

  const skillComposite = params.finishing * 0.68 + params.composure * 0.32;
  const baseSpread = Math.max(params.isFreeKick ? 0.16 : 0.22, (96 - skillComposite) * (params.isFreeKick ? 0.036 : 0.048));
  const totalSpread =
    baseSpread * fatiguePen * balancePen * pressurePen * footErrMult * overchargeErrMult * firstTimeErr;

  // Aim toward corners / top corners using lateral stick input
  const intendedGoalZ = preview.targetZ;
  const missVariance = (rng() - 0.5) * 2 * totalSpread;

  // Apply lateral Magnus curve (curls back toward far post / inside corner!)
  let spinAccelPerp = 0;
  if (params.finesse || params.isFreeKick || Math.abs(targetCornerNorm) > 0.45) {
    const curveStrength =
      (params.finesse && params.isFreeKick
        ? 6.6
        : params.finesse
          ? 5.8
          : params.isFreeKick
            ? 4.6
            : 2.5) *
      (0.75 + clamp((params.finishing - 60) / 40, 0, 0.6)) *
      (isStrongFoot ? 1.0 : 0.72);
    const curveSign = Math.abs(targetCornerNorm) > 0.08 ? Math.sign(targetCornerNorm) : -Math.sign(params.shooterZ || 1);
    spinAccelPerp = curveSign * curveStrength;
  }

  // Compensate initial aim slightly outward when finesse curl is active so it bends INTO the corner!
  const curveAimOffset = -spinAccelPerp * 0.092 * estTimeToGoal;
  const targetZ = clamp(
    intendedGoalZ + curveAimOffset + missVariance,
    -PES_GOAL_HALF_Z * 1.5,
    PES_GOAL_HALF_Z * 1.5
  );

  return {
    targetX: params.goalX,
    targetZ,
    speed,
    loft,
    spinAccelPerp,
    expectedGoalY: desiredGoalY,
    powerTier: preview.powerTier,
  };
}

/**
 * Computes PES skill move type, speed impulse, and stamina cost from Right Stick or C + direction.
 */
export function resolvePesSkillMove(params: {
  moveX: number;
  moveZ: number;
  rightStickX: number;
  rightStickZ: number;
  facing: number;
  dribbling: number;
  agility: number;
  stamina: number;
}): {
  kind: SkillMoveKind;
  dirX: number;
  dirZ: number;
  burstSpeed: number;
  duration: number;
  cooldown: number;
  staminaCost: number;
} {
  const fX = Math.sin(params.facing);
  const fZ = Math.cos(params.facing);
  const hasRs = Math.hypot(params.rightStickX, params.rightStickZ) > 0.25;
  const rawX = hasRs ? params.rightStickX : Math.abs(params.moveX) > 0.15 ? params.moveX : fX;
  const rawZ = hasRs ? params.rightStickZ : Math.abs(params.moveZ) > 0.15 ? params.moveZ : fZ;
  const len = Math.hypot(rawX, rawZ) || 1;
  const dX = rawX / len;
  const dZ = rawZ / len;

  // Dot product relative to current facing determines skill type!
  const alignDot = dX * fX + dZ * fZ;
  let kind: SkillMoveKind = 'stepover';
  if (alignDot < -0.45) {
    kind = 'roulette'; // Pull stick back / opposite facing -> 360° Roulette!
  } else if (alignDot < 0.35) {
    kind = params.dribbling >= 76 ? 'cut' : 'feint'; // Sideways flick -> sharp cut or body feint!
  } else if (Math.hypot(params.moveX, params.moveZ) < 0.15 && hasRs) {
    kind = 'stop_go'; // Quick tap forward from stand -> explosive stop-and-burst!
  }

  const skillNorm = clamp((params.dribbling * 0.62 + params.agility * 0.38 - 50) / 50, 0, 1);
  const stamScale = 0.72 + clamp(params.stamina, 0.1, 1) * 0.28;
  const baseBurst =
    kind === 'cut'
      ? 11.4
      : kind === 'roulette'
        ? 9.8
        : kind === 'stop_go'
          ? 12.2
          : 11.0;

  return {
    kind,
    dirX: kind === 'roulette' ? fX * 0.65 + dX * 0.35 : dX,
    dirZ: kind === 'roulette' ? fZ * 0.65 + dZ * 0.35 : dZ,
    burstSpeed: baseBurst * (0.82 + skillNorm * 0.34) * stamScale,
    duration: kind === 'roulette' ? 0.52 : kind === 'stepover' ? 0.44 : 0.38,
    cooldown: kind === 'roulette' ? 1.05 : 0.78,
    staminaCost: kind === 'roulette' ? 0.042 : 0.028,
  };
}

/**
 * Intelligent referee end-of-period check:
 * Never blows halftime/fulltime during an active shot, inside/attacking near the box,
 * corner/penalty/dangerous free kick, or goal celebration. Blows cleanly once play reaches
 * a neutral zone, is cleared out of danger, or reaches the hard safety time cap.
 */
export function shouldHoldEndPeriodWhistle(input: StoppageEvaluationInput): boolean {
  const maxHold = input.maxExtraHoldSec ?? 13.5;
  if (input.extraHoldSec >= maxHold) return false;

  if (input.playMode === 'GOAL_CELEBRATION') return true;
  if (input.isShotFlight) return true;

  if (input.playMode === 'SET_PIECE') {
    if (
      input.setPieceKind === 'penalty' ||
      input.setPieceKind === 'corner' ||
      (input.setPieceKind === 'free_kick' && Math.abs(input.ballX) > PES_PITCH_HALF_X - 30)
    ) {
      return true;
    }
    // Kickoff / goal kick / midfield throw-in after time expired -> safe to end period!
    return false;
  }

  // Ball inside or dangerously approaching either penalty third while attacking
  const absX = Math.abs(input.ballX);
  const goalSideSign = input.ballX >= 0 ? 1 : -1;

  if (absX > PES_PITCH_HALF_X - 24) {
    // Active possession attacking that goal OR loose ball moving fast toward that goal
    if (input.ownerTeam !== null && input.ownerAttackDir === goalSideSign) {
      return true;
    }
    if (input.ownerTeam === null && input.ballVx * goalSideSign > 3.5) {
      return true;
    }
  }

  // Clear counter-attack / breakaway into final third
  if (
    absX > PES_PITCH_HALF_X - 31 &&
    input.ownerTeam !== null &&
    input.ownerAttackDir === goalSideSign
  ) {
    return true;
  }

  // Neutral zone / midfield / cleared by defense -> blow the whistle!
  return false;
}

/**
 * Realistic non-linear match stamina drain multiplier by match minute.
 * Holds energy well in the first hour and accelerates noticeably between 70' and 80'+,
 * prompting managers to bring on fresh legs in the final third of the match.
 */
export function computeMatchStaminaDrainFactor(minute: number): number {
  const m = Math.max(0, Math.min(125, minute));
  if (m <= 45) {
    return 0.56 + (m / 45) * 0.14; // 0.56 -> 0.70 in 1st half
  }
  if (m <= 65) {
    return 0.74 + ((m - 45) / 20) * 0.24; // 0.74 -> 0.98 before 65'
  }
  if (m <= 82) {
    const t = (m - 65) / 17; // 65' -> 82' sharp 70'-80' fatigue drop
    return 1.25 + t * 1.05; // 1.25 -> 2.30
  }
  return 2.05;
}

/**
 * Estimates remaining stamina percentage (0..100) for a starter given match minute,
 * goalkeeper role, and player's stamina attribute (following the 70'-80' drop curve).
 */
export function computeMinuteStaminaPercent(
  baseFitness: number,
  minute: number,
  isGk: boolean,
  staminaAttr = 72
): number {
  const m = Math.max(0, Math.min(125, minute));
  if (m === 0) return Math.max(20, Math.min(100, Math.round(baseFitness)));

  if (isGk) {
    return Math.max(55, Math.min(100, Math.round(baseFitness - m * 0.08)));
  }

  const attrMod = clamp(1.16 - (staminaAttr - 65) * 0.0085, 0.72, 1.32);
  let wear = 0;
  // 0..45': mild ~11 pts
  wear += Math.min(m, 45) * 0.24;
  // 45..66': moderate ~8 pts
  if (m > 45) wear += Math.min(m - 45, 21) * 0.38;
  // 66..82': steep 70'-80' drop ~16 pts
  if (m > 66) wear += Math.min(m - 66, 16) * 0.98;
  // 82..120': endgame & extra-time wear
  if (m > 82) wear += (m - 82) * 0.52;

  return Math.max(22, Math.min(100, Math.round(baseFitness - wear * attrMod)));
}

