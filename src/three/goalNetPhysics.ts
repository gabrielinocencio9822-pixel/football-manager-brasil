export const GOAL_NET_DEPTH = 2.4;
export const GOAL_HALF_WIDTH = 3.66;
export const GOAL_HEIGHT_M = 2.44;
export const GOAL_BALL_RADIUS = 0.25;

export type NetImpactSurface = 'none' | 'back' | 'sideL' | 'sideR' | 'roof';

export interface BallNetState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export interface NetContainmentStepResult {
  hitSurface: NetImpactSurface;
  impactSpeed: number;
  impactX: number;
  impactY: number;
  impactZ: number;
  preVx: number;
  preVy: number;
  preVz: number;
}

/**
 * Simulates physical ball motion & containment inside a 3D goal net box
 * without allocating per-frame heap garbage when reusing `out`.
 * Prevents the ball from ever passing through back, side, or roof netting.
 */
export function stepBallInsideGoalNet(
  ball: BallNetState,
  goalSideSign: -1 | 1,
  dt: number,
  out: NetContainmentStepResult,
  pitchHalfX = 52.5,
  goalHalfZ = GOAL_HALF_WIDTH,
  goalHeight = GOAL_HEIGHT_M,
  netDepth = GOAL_NET_DEPTH,
  ballRadius = GOAL_BALL_RADIUS
): NetContainmentStepResult {
  out.hitSurface = 'none';
  out.impactSpeed = 0;

  const preVx = ball.vx;
  const preVy = ball.vy;
  const preVz = ball.vz;

  // Air drag + gravity inside goal cage
  const airDrag = Math.pow(0.76, dt);
  ball.vx *= airDrag;
  ball.vz *= airDrag;
  ball.vy -= 18.5 * dt;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  const frontLineX = goalSideSign * (pitchHalfX + 0.1);
  const backInnerLimit = pitchHalfX + netDepth - ballRadius;
  const sideInnerLimit = goalHalfZ - ballRadius * 0.92;
  const roofInnerLimit = goalHeight - ballRadius * 0.92;

  // 1. Back Net Collision (primary energy absorption & visible bulge)
  const absX = Math.abs(ball.x);
  if (absX >= backInnerLimit && Math.sign(ball.x) === goalSideSign) {
    const impactSpd = Math.hypot(preVx, preVy * 0.5, preVz * 0.6);
    if (impactSpd > 0.65) {
      out.hitSurface = 'back';
      out.impactSpeed = impactSpd;
      out.impactX = ball.x;
      out.impactY = ball.y;
      out.impactZ = ball.z;
      out.preVx = preVx;
      out.preVy = preVy;
      out.preVz = preVz;
    }
    ball.x = goalSideSign * (backInnerLimit - 0.02);
    // Mesh absorbs most kinetic energy, drops ball gently back inside goal
    ball.vx = -goalSideSign * Math.min(3.2, Math.abs(preVx) * 0.17);
    ball.vy *= 0.42;
    ball.vz *= 0.45;
  } else if (goalSideSign > 0 ? ball.x < frontLineX : ball.x > frontLineX) {
    // Keep goal celebration ball from rolling back out onto pitch
    ball.x = frontLineX;
    ball.vx = Math.abs(ball.vx) * 0.25 * goalSideSign;
  }

  // 2. Side Net Collisions (Left -Z / Right +Z)
  if (Math.abs(ball.z) >= sideInnerLimit) {
    const sideSignZ = ball.z >= 0 ? 1 : -1;
    const impactSpd = Math.hypot(preVz, preVx * 0.55, preVy * 0.4);
    if (impactSpd > 0.65 && impactSpd >= out.impactSpeed) {
      out.hitSurface = sideSignZ > 0 ? 'sideR' : 'sideL';
      out.impactSpeed = impactSpd;
      out.impactX = ball.x;
      out.impactY = ball.y;
      out.impactZ = ball.z;
      out.preVx = preVx;
      out.preVy = preVy;
      out.preVz = preVz;
    }
    ball.z = sideSignZ * (sideInnerLimit - 0.02);
    ball.vz = -sideSignZ * Math.min(2.6, Math.abs(preVz) * 0.22);
    ball.vx *= 0.58;
    ball.vy *= 0.62;
  }

  // 3. Top Roof Net Collision
  if (ball.y >= roofInnerLimit) {
    const impactSpd = Math.hypot(preVy, preVx * 0.5, preVz * 0.4);
    if (impactSpd > 0.65 && impactSpd >= out.impactSpeed) {
      out.hitSurface = 'roof';
      out.impactSpeed = impactSpd;
      out.impactX = ball.x;
      out.impactY = ball.y;
      out.impactZ = ball.z;
      out.preVx = preVx;
      out.preVy = preVy;
      out.preVz = preVz;
    }
    ball.y = roofInnerLimit - 0.02;
    ball.vy = -Math.min(2.4, Math.abs(preVy) * 0.24);
    ball.vx *= 0.62;
    ball.vz *= 0.62;
  }

  // 4. Turf contact inside goal cage
  if (ball.y <= ballRadius) {
    ball.y = ballRadius;
    if (Math.abs(ball.vy) > 1.7) {
      ball.vy = -ball.vy * 0.34;
    } else {
      ball.vy = 0;
    }
    const groundFriction = Math.pow(0.015, dt);
    ball.vx *= groundFriction;
    ball.vz *= groundFriction;
  }

  return out;
}
