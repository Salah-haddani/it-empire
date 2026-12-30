import {
  cameraPose,
  DEFAULT_CAMERA,
  MAX_DISTANCE,
  MAX_PITCH,
  MIN_DISTANCE,
  MIN_PITCH,
  type CameraPose,
  type CameraState,
} from './camera';
import type { Point } from './grid';
import { MAX_FRAME_DELTA } from './movement';
import { angleDelta } from './turning';

/** Exponential ease rate for the camera's follow point. */
export const FOLLOW_RATE = 12;
/** Rate at which the look-ahead offset eases toward the travel direction. */
export const LOOK_AHEAD_RATE = 4;
/** Look-ahead distance per unit of character speed. */
export const LOOK_AHEAD_SECONDS = 0.12;
/** Longest look-ahead offset, in world units. */
export const LOOK_AHEAD_MAX = 0.75;
/** Rate at which orbit input (yaw, pitch, zoom) catches up. */
export const ORBIT_RATE = 14;
/** Rate at which the station focus push-in eases. */
export const FOCUS_RATE = 6;
/** Fraction of the user's zoom distance kept while a station is open. */
export const FOCUS_DISTANCE_SCALE = 0.8;
/**
 * While a station card is open the look target slides this far toward the
 * camera, easing the character up into the screen area the card leaves free.
 */
export const FOCUS_TARGET_PULL = 1.5;

export interface CameraRigState {
  /** Smoothed orbit; follows the controls' desired state. */
  readonly orbit: CameraState;
  /** Damped character position on the ground. */
  readonly follow: Point;
  /** Smoothed offset ahead of the character in the travel direction. */
  readonly lookAhead: Point;
  /** 0 is normal view, 1 is fully pushed in on an open station. */
  readonly focus: number;
}

export interface CameraRigInput {
  readonly desired: CameraState;
  readonly target: Point;
  /** World-space character velocity in units per second. */
  readonly velocity: Point;
  readonly focus: boolean;
}

/** Frame-rate-independent exponential approach toward a target. */
export function damp(
  current: number,
  target: number,
  rate: number,
  deltaSeconds: number,
): number {
  if (deltaSeconds <= 0) {
    return current;
  }
  const alpha = 1 - Math.exp(-rate * deltaSeconds);
  return current + (target - current) * alpha;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function wrapAngle(angle: number): number {
  let wrapped = angle % (Math.PI * 2);
  if (wrapped > Math.PI) {
    wrapped -= Math.PI * 2;
  } else if (wrapped < -Math.PI) {
    wrapped += Math.PI * 2;
  }
  return wrapped;
}

function lookAheadFor(velocity: Point): Point {
  let x = velocity.x * LOOK_AHEAD_SECONDS;
  let z = velocity.z * LOOK_AHEAD_SECONDS;
  const length = Math.hypot(x, z);
  if (length > LOOK_AHEAD_MAX) {
    const scale = LOOK_AHEAD_MAX / length;
    x *= scale;
    z *= scale;
  }
  return { x, z };
}

export function createCameraRig(
  target: Point,
  orbit: CameraState = DEFAULT_CAMERA,
): CameraRigState {
  return {
    orbit: { ...orbit },
    follow: { x: target.x, z: target.z },
    lookAhead: { x: 0, z: 0 },
    focus: 0,
  };
}

/** Advances the damped follow, eased orbit, look-ahead and focus blend. */
export function stepCameraRig(
  state: CameraRigState,
  input: CameraRigInput,
  deltaSeconds: number,
): CameraRigState {
  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
  if (dt === 0) {
    return state;
  }

  const follow = {
    x: damp(state.follow.x, input.target.x, FOLLOW_RATE, dt),
    z: damp(state.follow.z, input.target.z, FOLLOW_RATE, dt),
  };
  const ahead = lookAheadFor(input.velocity);
  const lookAhead = {
    x: damp(state.lookAhead.x, ahead.x, LOOK_AHEAD_RATE, dt),
    z: damp(state.lookAhead.z, ahead.z, LOOK_AHEAD_RATE, dt),
  };

  const orbitAlpha = 1 - Math.exp(-ORBIT_RATE * dt);
  const yawDelta = angleDelta(state.orbit.yaw, input.desired.yaw);
  const orbit: CameraState = {
    yaw: wrapAngle(state.orbit.yaw + yawDelta * orbitAlpha),
    pitch: clamp(
      damp(state.orbit.pitch, input.desired.pitch, ORBIT_RATE, dt),
      MIN_PITCH,
      MAX_PITCH,
    ),
    distance: clamp(
      damp(state.orbit.distance, input.desired.distance, ORBIT_RATE, dt),
      MIN_DISTANCE,
      MAX_DISTANCE,
    ),
  };

  return {
    orbit,
    follow,
    lookAhead,
    focus: damp(state.focus, input.focus ? 1 : 0, FOCUS_RATE, dt),
  };
}

/** Camera pose for the current smoothed rig state. */
export function cameraRigPose(state: CameraRigState): CameraPose {
  const scale = 1 - (1 - FOCUS_DISTANCE_SCALE) * state.focus;
  const orbit: CameraState = {
    yaw: state.orbit.yaw,
    pitch: state.orbit.pitch,
    distance: state.orbit.distance * scale,
  };
  // The camera sits at (sin yaw, cos yaw) from its target, so pulling the
  // target along that vector lifts the character on screen at any orbit.
  const pull = FOCUS_TARGET_PULL * state.focus;
  return cameraPose(
    orbit,
    state.follow.x + state.lookAhead.x + Math.sin(state.orbit.yaw) * pull,
    state.follow.z + state.lookAhead.z + Math.cos(state.orbit.yaw) * pull,
  );
}
