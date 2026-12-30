import { describe, expect, it } from 'vitest';
import {
  advanceFx,
  DROP_HEIGHT,
  DROP_IMPACT,
  DROP_SECONDS,
  dropPose,
  lampBrightness,
  REMOVAL_SECONDS,
  removalPose,
  SETTLED_POSE,
  SQUASH_STRENGTH,
} from './buildingFx';

describe('dropPose', () => {
  it('starts above the ground and lands at the impact point', () => {
    const start = dropPose(0);
    expect(start.offsetY).toBe(DROP_HEIGHT);
    expect(start.scaleX).toBe(1);
    expect(start.scaleY).toBe(1);

    const landed = dropPose(DROP_IMPACT);
    expect(landed.offsetY).toBe(0);
    expect(landed.scaleY).toBeLessThan(1);
    expect(landed.scaleX).toBeGreaterThan(1);
    expect(landed.scaleX).toBeCloseTo(landed.scaleZ, 10);
  });

  it('squashes by the configured strength on impact', () => {
    const landed = dropPose(DROP_IMPACT);
    expect(1 - landed.scaleY).toBeCloseTo(SQUASH_STRENGTH, 10);
    expect(landed.scaleX - 1).toBeCloseTo(SQUASH_STRENGTH * 0.55, 10);
  });

  it('returns exactly the settled pose at the end and outside the range', () => {
    expect(dropPose(1)).toEqual(SETTLED_POSE);
    expect(dropPose(2)).toEqual(SETTLED_POSE);
    expect(dropPose(0)).not.toEqual(SETTLED_POSE);
  });

  it('keeps offsets non-negative and scales positive during the effect', () => {
    for (let step = 0; step <= 100; step++) {
      const pose = dropPose(step / 100);
      expect(pose.offsetY).toBeGreaterThanOrEqual(0);
      expect(pose.scaleX).toBeGreaterThan(0.5);
      expect(pose.scaleY).toBeGreaterThan(0.5);
      expect(pose.scaleZ).toBeGreaterThan(0.5);
    }
  });
});

describe('removalPose', () => {
  it('shrinks from full size to zero', () => {
    expect(removalPose(0)).toEqual(SETTLED_POSE);
    expect(removalPose(1).scaleX).toBe(0);
    expect(removalPose(1).scaleY).toBe(0);
    expect(removalPose(1).scaleZ).toBe(0);
  });

  it('shrinks monotonically', () => {
    let previous = 1;
    for (let step = 1; step <= 20; step++) {
      const scale = removalPose(step / 20).scaleX;
      expect(scale).toBeLessThanOrEqual(previous);
      previous = scale;
    }
  });
});

describe('advanceFx', () => {
  it('advances by delta over duration and clamps', () => {
    expect(advanceFx(0, 0.1, DROP_SECONDS)).toBeCloseTo(0.1 / DROP_SECONDS, 10);
    expect(advanceFx(0.9, 10, DROP_SECONDS)).toBe(1);
    expect(advanceFx(0.5, -1, REMOVAL_SECONDS)).toBe(0.5);
    expect(advanceFx(0.5, 1, 0)).toBe(1);
  });

  it('clamps huge frame steps like the rest of the game', () => {
    expect(advanceFx(0, 5, 1)).toBeCloseTo(0.1, 10);
  });
});

describe('lampBrightness', () => {
  it('stays in a visible pulsing range and changes over time', () => {
    for (let step = 0; step <= 50; step++) {
      const value = lampBrightness(step * 0.13, 0.7);
      expect(value).toBeGreaterThanOrEqual(0.55);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(lampBrightness(0, 0)).not.toBeCloseTo(lampBrightness(0.5, 0), 5);
  });
});
