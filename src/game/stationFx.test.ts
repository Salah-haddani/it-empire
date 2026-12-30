import { describe, expect, it } from 'vitest';
import { MAX_FRAME_DELTA } from './movement';
import {
  celebrationBurst,
  celebrationPop,
  CELEBRATION_SECONDS,
  MARKER_BOUNCE_HEIGHT,
  MARKER_BOUNCE_PERIOD,
  markerBounce,
  stepCelebration,
} from './stationFx';

describe('markerBounce', () => {
  it('starts on the ground and stays within its height', () => {
    expect(markerBounce(0)).toBe(0);
    for (let t = 0; t < MARKER_BOUNCE_PERIOD * 2; t += 0.05) {
      const offset = markerBounce(t);
      expect(offset).toBeGreaterThanOrEqual(0);
      expect(offset).toBeLessThanOrEqual(MARKER_BOUNCE_HEIGHT);
    }
  });

  it('peaks at the top of the period and repeats exactly', () => {
    expect(markerBounce(MARKER_BOUNCE_PERIOD / 2)).toBeCloseTo(
      MARKER_BOUNCE_HEIGHT,
    );
    const sample = 0.37;
    expect(markerBounce(sample + MARKER_BOUNCE_PERIOD)).toBeCloseTo(
      markerBounce(sample),
    );
  });
});

describe('stepCelebration', () => {
  it('reaches 1 after the full duration and then stays there', () => {
    let progress = 0;
    // 15 clamped frames of MAX_FRAME_DELTA cover the 1.5 s celebration.
    for (let _ = 0; _ < 15; _++) {
      progress = stepCelebration(progress, MAX_FRAME_DELTA);
    }
    expect(progress).toBeCloseTo(1);
    // One more step lands on exactly 1, and it never moves past it.
    progress = stepCelebration(progress, MAX_FRAME_DELTA);
    expect(progress).toBe(1);
    expect(stepCelebration(progress, 1)).toBe(1);
  });

  it('clamps the frame delta like every step function', () => {
    expect(stepCelebration(0, 999)).toBe(MAX_FRAME_DELTA / CELEBRATION_SECONDS);
    expect(stepCelebration(0.5, -1)).toBe(0.5);
  });
});

describe('celebrationPop', () => {
  it('starts at 0 and settles at exactly 1', () => {
    expect(celebrationPop(0)).toBeCloseTo(0);
    expect(celebrationPop(1)).toBe(1);
  });

  it('overshoots past 1 only slightly and never dips below 0', () => {
    for (let t = 0; t <= 1; t += 0.01) {
      const value = celebrationPop(t);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1.11);
    }
  });

  it('clamps input outside the timeline', () => {
    expect(celebrationPop(-1)).toBeCloseTo(0);
    expect(celebrationPop(2)).toBe(1);
  });
});

describe('celebrationBurst', () => {
  it('starts as a small solid ring and ends fully spread and invisible', () => {
    expect(celebrationBurst(0)).toEqual({ radius: 0, opacity: 1 });
    expect(celebrationBurst(1)).toEqual({ radius: 1, opacity: 0 });
  });

  it('spreads out while it fades', () => {
    const early = celebrationBurst(0.25);
    const late = celebrationBurst(0.75);
    expect(late.radius).toBeGreaterThan(early.radius);
    expect(late.opacity).toBeLessThan(early.opacity);
  });
});
