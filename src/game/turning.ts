import type { Point } from './grid';

/** Radians per second the rendered character turns toward its heading. */
export const TURN_SPEED = 10;

/** Wraps an angle difference into [-PI, PI]. */
export function angleDelta(from: number, to: number): number {
  let delta = (to - from) % (Math.PI * 2);
  if (delta > Math.PI) {
    delta -= Math.PI * 2;
  } else if (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return delta;
}

/** Rotates `current` toward `target` by at most `maxStep` radians. */
export function turnAngle(
  current: number,
  target: number,
  maxStep: number,
): number {
  const delta = angleDelta(current, target);
  if (Math.abs(delta) <= maxStep) {
    return current + delta;
  }
  return current + Math.sign(delta) * maxStep;
}

/** Yaw angle for a unit facing vector, matching the character model's +Z. */
export function facingAngle(facing: Point): number {
  return Math.atan2(facing.x, facing.z);
}
