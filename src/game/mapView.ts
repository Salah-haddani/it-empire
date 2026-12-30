import { MAX_DISTANCE, MAX_PITCH, type CameraState } from './camera';

/** How far the pose may drift before it stops counting as the overview. */
const EPSILON = 1e-4;

/**
 * The look-down pose the dock's Map button eases the camera to: as far out
 * and as steep as the normal camera limits allow, keeping the current yaw.
 */
export function overviewFrom(state: CameraState): CameraState {
  return { yaw: state.yaw, pitch: MAX_PITCH, distance: MAX_DISTANCE };
}

/**
 * True while the camera still sits at the overview pose. Rotating the
 * overview keeps it; zooming or tilting away does not.
 */
export function isOverviewCamera(state: CameraState): boolean {
  return (
    state.pitch >= MAX_PITCH - EPSILON &&
    state.distance >= MAX_DISTANCE - EPSILON
  );
}
