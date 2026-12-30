import { MAX_FRAME_DELTA } from './movement';

/** Height the unsolved station marker rises to at the top of its bounce. */
export const MARKER_BOUNCE_HEIGHT = 0.16;
/** Seconds for one full up-and-down bounce of the unsolved marker. */
export const MARKER_BOUNCE_PERIOD = 1.4;

/** Vertical offset of the bouncing marker at `elapsedSeconds`. */
export function markerBounce(elapsedSeconds: number): number {
  const phase = (elapsedSeconds / MARKER_BOUNCE_PERIOD) % 1;
  return MARKER_BOUNCE_HEIGHT * (0.5 - 0.5 * Math.cos(phase * Math.PI * 2));
}

/** How long a station celebration runs, in seconds. */
export const CELEBRATION_SECONDS = 1.5;

/**
 * Advances a celebration from 0 (just completed) towards 1 (settled).
 * Frame-rate independent and clamped like every other step function.
 */
export function stepCelebration(
  progress: number,
  deltaSeconds: number,
): number {
  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
  return Math.min(progress + dt / CELEBRATION_SECONDS, 1);
}

/** Ease-out-back overshoot for the flag rising out of the marker. */
const POP_OVERSHOOT = 1.70158;

/**
 * Scale curve for the celebration pop: rises past 1, then settles back
 * to exactly 1. Outside [0, 1] the input is clamped.
 */
export function celebrationPop(progress: number): number {
  const t = Math.min(Math.max(progress, 0), 1);
  const c3 = POP_OVERSHOOT + 1;
  const shifted = t - 1;
  return 1 + c3 * shifted ** 3 + POP_OVERSHOOT * shifted ** 2;
}

export interface CelebrationBurst {
  /** Ring radius factor, 0 to 1. */
  readonly radius: number;
  /** Ring opacity, 1 at the start and 0 once the burst has fully spread. */
  readonly opacity: number;
}

/** Expanding ground ring of the celebration, eased out while it fades. */
export function celebrationBurst(progress: number): CelebrationBurst {
  const t = Math.min(Math.max(progress, 0), 1);
  return {
    radius: 1 - (1 - t) ** 2,
    opacity: 1 - t,
  };
}
