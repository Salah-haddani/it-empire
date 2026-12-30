import { describe, expect, it } from 'vitest';
import {
  COIN_COUNT_SECONDS,
  createCoinCountState,
  setCoinTarget,
  stepCoinCount,
} from './counterFx';
import { MAX_FRAME_DELTA } from './movement';

describe('setCoinTarget', () => {
  it('shows the target at once when the duration is zero (reduced motion)', () => {
    const state = setCoinTarget(createCoinCountState(3), 48, 0);
    expect(state.displayed).toBe(48);
    expect(state.remaining).toBe(0);
    expect(stepCoinCount(state, 0.1).displayed).toBe(48);
  });

  it('starts a new count from the value currently shown', () => {
    let state = setCoinTarget(createCoinCountState(0), 20);
    state = stepCoinCount(state, COIN_COUNT_SECONDS / 2);
    const halfway = state.displayed;
    const retargeted = setCoinTarget(state, 30);
    expect(retargeted.from).toBe(halfway);
    expect(retargeted.target).toBe(30);
    expect(retargeted.displayed).toBe(halfway);
  });

  it('returns the same state when already settled at the target', () => {
    const state = createCoinCountState(12);
    expect(setCoinTarget(state, 12)).toBe(state);
  });
});

describe('stepCoinCount', () => {
  it('counts up toward the target and lands exactly on it', () => {
    let state = setCoinTarget(createCoinCountState(0), 25);
    let previous = 0;
    for (let step = 0; step < 90; step++) {
      state = stepCoinCount(state, 1 / 60);
      expect(state.displayed).toBeGreaterThanOrEqual(previous);
      previous = state.displayed;
    }
    expect(previous).toBe(25);
    expect(state.remaining).toBe(0);
  });

  it('counts down for refunds', () => {
    let state = setCoinTarget(createCoinCountState(50), 47);
    let previous = 50;
    for (let step = 0; step < 90; step++) {
      state = stepCoinCount(state, 1 / 60);
      expect(state.displayed).toBeLessThanOrEqual(previous);
      previous = state.displayed;
    }
    expect(previous).toBe(47);
  });

  it('clamps long frame steps like the rest of the game', () => {
    const state = setCoinTarget(createCoinCountState(0), 100);
    const after = stepCoinCount(state, 5);
    expect(after.remaining).toBeCloseTo(COIN_COUNT_SECONDS - MAX_FRAME_DELTA, 10);
    expect(after.displayed).toBeGreaterThan(0);
    expect(after.displayed).toBeLessThan(100);
  });

  it('ignores zero and negative frame steps', () => {
    const state = setCoinTarget(createCoinCountState(0), 10);
    expect(stepCoinCount(state, 0)).toBe(state);
    expect(stepCoinCount(state, -1)).toBe(state);
  });

  it('stops stepping once the count has settled', () => {
    let state = setCoinTarget(createCoinCountState(0), 8);
    // Frame steps are clamped, so the count needs several frames to land.
    for (let step = 0; step < 10; step++) {
      state = stepCoinCount(state, MAX_FRAME_DELTA);
    }
    expect(state.displayed).toBe(8);
    expect(state.remaining).toBe(0);
    expect(stepCoinCount(state, 0.1)).toBe(state);
  });
});
