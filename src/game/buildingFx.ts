import { MAX_FRAME_DELTA } from './movement';

export const DROP_SECONDS = 0.65;
export const DROP_HEIGHT = 1.1;
/** Fraction of the drop where the building hits the ground and squashes. */
export const DROP_IMPACT = 0.42;
export const SQUASH_STRENGTH = 0.28;
export const REMOVAL_SECONDS = 0.35;

export interface BuildingPose {
  /** Height above the ground while falling. */
  readonly offsetY: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly scaleZ: number;
}

export const SETTLED_POSE: BuildingPose = {
  offsetY: 0,
  scaleX: 1,
  scaleY: 1,
  scaleZ: 1,
};

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Drop-in pose: fall to the ground, then squash and wobble back to rest.
 * Progress 0 is the start of the drop and 1 is fully settled.
 */
export function dropPose(progress: number): BuildingPose {
  const t = clamp01(progress);
  if (t >= 1) {
    return SETTLED_POSE;
  }
  if (t < DROP_IMPACT) {
    const fall = t / DROP_IMPACT;
    return {
      offsetY: DROP_HEIGHT * (1 - fall * fall),
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
    };
  }

  const settle = (t - DROP_IMPACT) / (1 - DROP_IMPACT);
  const envelope = (1 - settle) ** 2;
  const squash = SQUASH_STRENGTH * envelope * Math.cos(settle * Math.PI * 3);
  return {
    offsetY: 0,
    scaleX: 1 + squash * 0.55,
    scaleY: 1 - squash,
    scaleZ: 1 + squash * 0.55,
  };
}

/** Shrink-to-nothing pose used while a removed building disappears. */
export function removalPose(progress: number): BuildingPose {
  const t = clamp01(progress);
  const scale = 1 - t * t;
  return { offsetY: 0, scaleX: scale, scaleY: scale, scaleZ: scale };
}

/** Advances a 0..1 effect progress with a clamped frame step. */
export function advanceFx(
  progress: number,
  deltaSeconds: number,
  durationSeconds: number,
): number {
  if (durationSeconds <= 0) {
    return 1;
  }
  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
  return clamp01(progress + dt / durationSeconds);
}

/** Smooth 0.55..1 brightness wave for the server house lamps. */
export function lampBrightness(elapsedSeconds: number, phase: number): number {
  const wave = 0.5 + 0.5 * Math.sin(elapsedSeconds * 3.2 + phase);
  return 0.55 + 0.45 * wave;
}
