import { MAX_FRAME_DELTA } from './movement';

export type CharacterClip = 'idle' | 'walk' | 'run' | 'cheer' | 'interact';
export type OneShotClip = 'cheer' | 'interact';

export const CHARACTER_CLIPS: readonly CharacterClip[] = [
  'idle',
  'walk',
  'run',
  'cheer',
  'interact',
];

/** Blend time when switching clips, per the ticket. */
export const CROSSFADE_SECONDS = 0.15;
/** Speeds at or below this count as standing still. */
export const IDLE_MAX_SPEED = 0.05;
/** Walk speeds from here on look like running. */
export const RUN_MIN_SPEED = 4.5;
/** World units per second each movement clip seems to cover at time scale 1.
 * Tuned by eye until the feet stop sliding at WALK_SPEED. */
export const WALK_CLIP_SPEED = 1.6;
export const RUN_CLIP_SPEED = 4.5;

export interface OneShotState {
  readonly clip: OneShotClip;
  /** Seconds left before the character returns to idle. */
  readonly remaining: number;
}

export interface AnimationState {
  /** Clip that should be playing right now. */
  readonly clip: CharacterClip;
  /** Running one-shot action, null while moving or idle. */
  readonly oneShot: OneShotState | null;
}

export function createAnimationState(): AnimationState {
  return { clip: 'idle', oneShot: null };
}

export function clipForSpeed(speed: number): CharacterClip {
  if (speed <= IDLE_MAX_SPEED) {
    return 'idle';
  }
  return speed < RUN_MIN_SPEED ? 'walk' : 'run';
}

/**
 * Playback rate that keeps the feet on the ground: movement clips are sped up
 * or slowed down to exactly the distance the character really covers.
 */
export function timeScaleFor(clip: CharacterClip, speed: number): number {
  switch (clip) {
    case 'walk':
      return speed / WALK_CLIP_SPEED;
    case 'run':
      return speed / RUN_CLIP_SPEED;
    default:
      return 1;
  }
}

/** GLTF clip names each state prefers, from the KayKit animation packs. */
const PREFERRED_CLIP_NAMES: Readonly<Record<CharacterClip, readonly string[]>> = {
  idle: ['Idle_A'],
  walk: ['Walking_A'],
  run: ['Running_A'],
  interact: ['Interact'],
  cheer: ['Use_Item'],
};

/** Nearest state to use when the preferred clip did not load. */
const CLIP_FALLBACKS: Readonly<Record<CharacterClip, readonly CharacterClip[]>> =
  {
    idle: [],
    walk: ['run', 'idle'],
    run: ['walk', 'idle'],
    interact: ['cheer', 'idle'],
    cheer: ['interact', 'idle'],
  };

export interface ResolvedClip {
  /** GLTF animation name to play. */
  readonly name: string;
  /** State the resolved name belongs to; drives the playback rate. */
  readonly clip: CharacterClip;
}

/**
 * Picks the GLTF clip for a state from the loaded animation names, falling
 * back to the nearest available state. Null when nothing matches, so the
 * caller can skip animating instead of guessing.
 */
export function resolveClip(
  clip: CharacterClip,
  available: readonly string[],
): ResolvedClip | null {
  for (const candidate of [clip, ...CLIP_FALLBACKS[clip]]) {
    for (const name of PREFERRED_CLIP_NAMES[candidate]) {
      if (available.includes(name)) {
        return { name, clip: candidate };
      }
    }
  }
  return null;
}

/** Starts a one-shot action that returns to idle after `durationSeconds`. */
export function playOnce(
  state: AnimationState,
  clip: OneShotClip,
  durationSeconds: number,
): AnimationState {
  if (durationSeconds <= 0) {
    return state;
  }
  return { clip, oneShot: { clip, remaining: durationSeconds } };
}

/** Finishes a one-shot even when float rounding leaves a sliver of time. */
const EPSILON = 1e-9;

/**
 * Advances the state machine: movement picks the clip by speed and cancels
 * any running action; while standing, a running action plays out before the
 * character settles back into idle. Pure and frame-rate independent.
 */
export function stepAnimation(
  state: AnimationState,
  deltaSeconds: number,
  speed: number,
): AnimationState {
  const moveClip = clipForSpeed(speed);
  if (moveClip !== 'idle') {
    return state.clip === moveClip && state.oneShot === null
      ? state
      : { clip: moveClip, oneShot: null };
  }
  if (state.oneShot === null) {
    return state.clip === 'idle' ? state : { clip: 'idle', oneShot: null };
  }

  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
  const remaining = state.oneShot.remaining - dt;
  if (remaining > EPSILON) {
    return {
      clip: state.clip,
      oneShot: { clip: state.oneShot.clip, remaining },
    };
  }
  return { clip: 'idle', oneShot: null };
}
