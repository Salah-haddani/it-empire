import { describe, expect, it } from 'vitest';
import { WORLD_SIZE } from './grid';
import {
  CLOUD_COUNT,
  CLOUD_DRIFT_SPEED,
  CLOUD_WRAP_HALF,
  CLOUD_Y_MAX,
  cloudDriftX,
  createCloudLayout,
  wrapRange,
} from './sky';

const MAP_HALF = WORLD_SIZE / 2;

describe('sky', () => {
  it('creates the default number of clouds deterministically', () => {
    const layout = createCloudLayout();
    expect(layout).toHaveLength(CLOUD_COUNT);
    expect(createCloudLayout()).toEqual(layout);
    expect(createCloudLayout(CLOUD_COUNT, 99)).not.toEqual(layout);
  });

  it('places clouds both around and under the island', () => {
    const layout = createCloudLayout();
    const around = layout.filter((cloud) => Math.abs(cloud.z) > MAP_HALF);
    const under = layout.filter((cloud) => Math.abs(cloud.z) <= MAP_HALF);
    expect(around.length).toBeGreaterThan(0);
    expect(under.length).toBeGreaterThan(0);
  });

  it('keeps every cloud below island level', () => {
    for (const cloud of createCloudLayout()) {
      expect(cloud.y).toBeLessThanOrEqual(CLOUD_Y_MAX);
    }
  });

  it('clouds that cross the map footprint pass under the island', () => {
    for (const cloud of createCloudLayout()) {
      if (Math.abs(cloud.z) <= MAP_HALF) {
        expect(cloud.y).toBeLessThanOrEqual(-2.5);
      }
    }
  });

  it('spreads clouds inside the wrap range with a positive scale', () => {
    for (const cloud of createCloudLayout()) {
      expect(Math.abs(cloud.x)).toBeLessThanOrEqual(CLOUD_WRAP_HALF);
      expect(cloud.scale).toBeGreaterThan(0);
    }
  });

  it('drifts slowly and wraps seamlessly at the edge', () => {
    expect(cloudDriftX(10, 1, CLOUD_DRIFT_SPEED)).toBeCloseTo(
      10 + CLOUD_DRIFT_SPEED,
    );
    expect(cloudDriftX(0, 43.9, 1)).toBeCloseTo(43.9);
    expect(cloudDriftX(0, 44, 1)).toBeCloseTo(-CLOUD_WRAP_HALF);
    expect(cloudDriftX(0, 88, 1)).toBeCloseTo(0);
  });

  it('does not move when the speed is zero (reduced motion)', () => {
    expect(cloudDriftX(-12.5, 100, 0)).toBe(-12.5);
  });

  it('wraps values into the range', () => {
    expect(wrapRange(0, 44)).toBe(0);
    expect(wrapRange(44, 44)).toBe(-44);
    expect(wrapRange(-44.5, 44)).toBeCloseTo(43.5);
    expect(wrapRange(100, 44)).toBeCloseTo(12);
  });
});
