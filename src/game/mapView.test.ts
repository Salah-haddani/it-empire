import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CAMERA,
  MAX_DISTANCE,
  MAX_PITCH,
  type CameraState,
} from './camera';
import { isOverviewCamera, overviewFrom } from './mapView';

describe('overviewFrom', () => {
  it('keeps the current yaw and zooms out to the camera limits', () => {
    const overview = overviewFrom({ yaw: 1.2, pitch: 0.5, distance: 9 });
    expect(overview.yaw).toBe(1.2);
    expect(overview.pitch).toBe(MAX_PITCH);
    expect(overview.distance).toBe(MAX_DISTANCE);
  });

  it('recognizes its own pose as the overview', () => {
    expect(isOverviewCamera(overviewFrom(DEFAULT_CAMERA))).toBe(true);
  });

  it('stays an overview while it rotates', () => {
    const overview = overviewFrom(DEFAULT_CAMERA);
    const rotated: CameraState = { ...overview, yaw: overview.yaw + 2 };
    expect(isOverviewCamera(rotated)).toBe(true);
  });

  it('stops being the overview once the player zooms or tilts away', () => {
    const overview = overviewFrom(DEFAULT_CAMERA);
    expect(
      isOverviewCamera({ ...overview, distance: MAX_DISTANCE - 1 }),
    ).toBe(false);
    expect(
      isOverviewCamera({ ...overview, pitch: MAX_PITCH - 0.01 }),
    ).toBe(false);
  });

  it('does not treat the normal camera as an overview', () => {
    expect(isOverviewCamera(DEFAULT_CAMERA)).toBe(false);
  });
});
