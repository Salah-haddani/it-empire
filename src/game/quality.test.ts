import { describe, expect, it } from 'vitest';
import {
  isQualityLevel,
  pickQuality,
  pixelRatioFor,
  QUALITY_SETTINGS,
} from './quality';

describe('quality', () => {
  it('picks high on a capable pointer device', () => {
    expect(
      pickQuality({
        coarsePointer: false,
        screenWidth: 1920,
        hardwareConcurrency: 8,
      }),
    ).toBe('high');
  });

  it('picks low for touch, small screens or few cores', () => {
    const base = {
      coarsePointer: false,
      screenWidth: 1920,
      hardwareConcurrency: 8,
    };
    expect(pickQuality({ ...base, coarsePointer: true })).toBe('low');
    expect(pickQuality({ ...base, screenWidth: 390 })).toBe('low');
    expect(pickQuality({ ...base, hardwareConcurrency: 4 })).toBe('low');
  });

  it('validates stored quality levels', () => {
    expect(isQualityLevel('low')).toBe(true);
    expect(isQualityLevel('high')).toBe(true);
    expect(isQualityLevel('ultra')).toBe(false);
    expect(isQualityLevel(null)).toBe(false);
  });

  it('caps pixel ratio per quality level', () => {
    expect(pixelRatioFor('high', 3)).toBe(2);
    expect(pixelRatioFor('high', 1.5)).toBe(1.5);
    expect(pixelRatioFor('low', 3)).toBe(1);
    expect(QUALITY_SETTINGS.low.shadows).toBe(false);
    expect(QUALITY_SETTINGS.high.shadows).toBe(true);
    expect(QUALITY_SETTINGS.low.particles).toBe(false);
    expect(QUALITY_SETTINGS.high.particles).toBe(true);
  });
});
