import {
  cameraPose,
  DEFAULT_CAMERA,
  type CameraPose,
  type Vec3,
} from './camera';
import type { Point } from './grid';
import { MAX_FRAME_DELTA } from './movement';

/** Length of the opening flyover in seconds. */
export const INTRO_DURATION = 3.2;
/** Length of the quick ease to gameplay pose when the intro is skipped. */
export const INTRO_SKIP_DURATION = 0.25;
/** Extra height of the flyover arc above the straight path. */
const INTRO_ARC_HEIGHT = 2;

export type IntroState =
  | { readonly phase: 'playing'; readonly elapsed: number }
  | {
      readonly phase: 'skipping';
      readonly elapsed: number;
      readonly fromTime: number;
    }
  | { readonly phase: 'done' };

export interface IntroPoses {
  readonly start: CameraPose;
  readonly end: CameraPose;
}

/** Wide island shot that lands on the default view over the spawn point. */
export function createIntroPoses(spawn: Point): IntroPoses {
  return {
    start: {
      position: { x: 15, y: 26, z: 30 },
      target: { x: 0, y: 0, z: 0 },
    },
    end: cameraPose(DEFAULT_CAMERA, spawn.x, spawn.z),
  };
}

/** A disabled intro starts finished, which is used for reduced motion. */
export function createIntroState(enabled: boolean): IntroState {
  return enabled ? { phase: 'playing', elapsed: 0 } : { phase: 'done' };
}

export function isIntroActive(state: IntroState): boolean {
  return state.phase !== 'done';
}

/** Immediately starts the short eased finish from the current pose. */
export function skipIntro(state: IntroState): IntroState {
  if (state.phase !== 'playing') {
    return state;
  }
  return { phase: 'skipping', elapsed: 0, fromTime: state.elapsed };
}

export function stepIntro(
  state: IntroState,
  deltaSeconds: number,
): IntroState {
  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
  if (state.phase === 'done' || dt === 0) {
    return state;
  }
  if (state.phase === 'playing') {
    const elapsed = state.elapsed + dt;
    return elapsed >= INTRO_DURATION
      ? { phase: 'done' }
      : { phase: 'playing', elapsed };
  }
  const elapsed = state.elapsed + dt;
  return elapsed >= INTRO_SKIP_DURATION
    ? { phase: 'done' }
    : { phase: 'skipping', elapsed, fromTime: state.fromTime };
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

function lerpVec(from: Vec3, to: Vec3, t: number): Vec3 {
  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t),
    z: lerp(from.z, to.z, t),
  };
}

function lerpPose(from: CameraPose, to: CameraPose, t: number): CameraPose {
  return {
    position: lerpVec(from.position, to.position, t),
    target: lerpVec(from.target, to.target, t),
  };
}

function curvePose(
  start: CameraPose,
  end: CameraPose,
  progress: number,
): CameraPose {
  const t = easeInOutCubic(clamp01(progress));
  const position = lerpVec(start.position, end.position, t);
  position.y += Math.sin(Math.PI * t) * INTRO_ARC_HEIGHT;
  return {
    position,
    target: lerpVec(start.target, end.target, t),
  };
}

export function introPose(
  state: IntroState,
  poses: IntroPoses,
): CameraPose {
  if (state.phase === 'done') {
    return {
      position: { ...poses.end.position },
      target: { ...poses.end.target },
    };
  }
  if (state.phase === 'playing') {
    return curvePose(poses.start, poses.end, state.elapsed / INTRO_DURATION);
  }
  const from = curvePose(poses.start, poses.end, state.fromTime / INTRO_DURATION);
  const t = easeOutCubic(clamp01(state.elapsed / INTRO_SKIP_DURATION));
  return lerpPose(from, poses.end, t);
}
