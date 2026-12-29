export interface CameraState {
  /** Horizontal angle around the character in radians. */
  yaw: number;
  /** Angle above the horizon in radians. */
  pitch: number;
  /** Distance from the camera to the look target. */
  distance: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraPose {
  position: Vec3;
  target: Vec3;
}

/** Height above the ground the camera looks at. */
export const LOOK_HEIGHT = 0.5;

export const MIN_PITCH = (25 * Math.PI) / 180;
export const MAX_PITCH = (75 * Math.PI) / 180;
export const MIN_DISTANCE = 5;
export const MAX_DISTANCE = 25;

/** Matches the original fixed offset (0, 13, 11) from the character. */
const DEFAULT_VERTICAL = 13 - LOOK_HEIGHT;
const DEFAULT_HORIZONTAL = 11;

export const DEFAULT_CAMERA: CameraState = {
  yaw: 0,
  pitch: Math.atan2(DEFAULT_VERTICAL, DEFAULT_HORIZONTAL),
  distance: Math.hypot(DEFAULT_HORIZONTAL, DEFAULT_VERTICAL),
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function createCameraState(): CameraState {
  return { ...DEFAULT_CAMERA };
}

/** Rotates the camera around the character, clamping pitch to safe limits. */
export function orbitCamera(
  state: CameraState,
  deltaYaw: number,
  deltaPitch: number,
): CameraState {
  return {
    yaw: state.yaw + deltaYaw,
    pitch: clamp(state.pitch + deltaPitch, MIN_PITCH, MAX_PITCH),
    distance: state.distance,
  };
}

/** Scales the camera distance, clamped between min and max distance. */
export function zoomCamera(state: CameraState, factor: number): CameraState {
  return {
    yaw: state.yaw,
    pitch: state.pitch,
    distance: clamp(state.distance * factor, MIN_DISTANCE, MAX_DISTANCE),
  };
}

/** Computes camera position and look target around the character on the ground. */
export function cameraPose(
  state: CameraState,
  x: number,
  z: number,
): CameraPose {
  const horizontal = Math.cos(state.pitch) * state.distance;
  const vertical = Math.sin(state.pitch) * state.distance;
  return {
    position: {
      x: x + Math.sin(state.yaw) * horizontal,
      y: LOOK_HEIGHT + vertical,
      z: z + Math.cos(state.yaw) * horizontal,
    },
    target: { x, y: LOOK_HEIGHT, z },
  };
}
