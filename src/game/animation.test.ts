import { describe, expect, it } from 'vitest';
import {
  CHARACTER_CLIPS,
  clipForSpeed,
  createAnimationState,
  CROSSFADE_SECONDS,
  IDLE_MAX_SPEED,
  playOnce,
  resolveClip,
  RUN_CLIP_SPEED,
  RUN_MIN_SPEED,
  stepAnimation,
  timeScaleFor,
  WALK_CLIP_SPEED,
} from './animation';

const SHIPPED_CLIPS = [
  'Death_A',
  'Idle_A',
  'Idle_B',
  'Interact',
  'PickUp',
  'Running_A',
  'Running_B',
  'T-Pose',
  'Use_Item',
  'Walking_A',
  'Walking_B',
  'Walking_C',
];

describe('clipForSpeed', () => {
  it('maps speeds to idle, walk and run', () => {
    expect(clipForSpeed(0)).toBe('idle');
    expect(clipForSpeed(IDLE_MAX_SPEED)).toBe('idle');
    expect(clipForSpeed(IDLE_MAX_SPEED + 0.01)).toBe('walk');
    expect(clipForSpeed(3)).toBe('walk');
    expect(clipForSpeed(RUN_MIN_SPEED)).toBe('run');
    expect(clipForSpeed(10)).toBe('run');
  });
});

describe('timeScaleFor', () => {
  it('plays movement clips at the real speed to avoid foot sliding', () => {
    expect(timeScaleFor('walk', WALK_CLIP_SPEED)).toBe(1);
    expect(timeScaleFor('walk', 3)).toBeCloseTo(3 / WALK_CLIP_SPEED);
    expect(timeScaleFor('run', RUN_CLIP_SPEED)).toBe(1);
    expect(timeScaleFor('run', 9)).toBeCloseTo(9 / RUN_CLIP_SPEED);
  });

  it('keeps idle and actions at their authored speed', () => {
    expect(timeScaleFor('idle', 3)).toBe(1);
    expect(timeScaleFor('cheer', 3)).toBe(1);
    expect(timeScaleFor('interact', 0)).toBe(1);
  });
});

describe('resolveClip', () => {
  it('maps every state to a clip from the KayKit packs', () => {
    expect(resolveClip('idle', SHIPPED_CLIPS)).toEqual({
      name: 'Idle_A',
      clip: 'idle',
    });
    expect(resolveClip('walk', SHIPPED_CLIPS)).toEqual({
      name: 'Walking_A',
      clip: 'walk',
    });
    expect(resolveClip('run', SHIPPED_CLIPS)).toEqual({
      name: 'Running_A',
      clip: 'run',
    });
    expect(resolveClip('interact', SHIPPED_CLIPS)).toEqual({
      name: 'Interact',
      clip: 'interact',
    });
    expect(resolveClip('cheer', SHIPPED_CLIPS)).toEqual({
      name: 'Use_Item',
      clip: 'cheer',
    });
  });

  it('falls back to the nearest available clip', () => {
    const partial = ['Idle_A', 'Running_A'];
    expect(resolveClip('walk', partial)).toEqual({
      name: 'Running_A',
      clip: 'run',
    });
    expect(resolveClip('cheer', ['Idle_A'])).toEqual({
      name: 'Idle_A',
      clip: 'idle',
    });
  });

  it('returns null when no clip matches at all', () => {
    expect(resolveClip('idle', [])).toBeNull();
    expect(resolveClip('cheer', ['T-Pose'])).toBeNull();
  });

  it('resolves something for every character clip when loaded', () => {
    for (const clip of CHARACTER_CLIPS) {
      expect(resolveClip(clip, SHIPPED_CLIPS)).not.toBeNull();
    }
  });
});

describe('stepAnimation', () => {
  it('starts idle and stays the same reference while nothing happens', () => {
    const state = createAnimationState();
    expect(state.clip).toBe('idle');
    expect(state.oneShot).toBeNull();
    expect(stepAnimation(state, 0.1, 0)).toBe(state);
    expect(stepAnimation(state, -1, 0)).toBe(state);
  });

  it('switches between idle, walk and run by speed', () => {
    let state = createAnimationState();
    state = stepAnimation(state, 0.1, 3);
    expect(state.clip).toBe('walk');
    state = stepAnimation(state, 0.1, 6);
    expect(state.clip).toBe('run');
    state = stepAnimation(state, 0.1, 0);
    expect(state).toEqual({ clip: 'idle', oneShot: null });
  });

  it('plays a one-shot to the end, then returns to idle', () => {
    let state = playOnce(createAnimationState(), 'cheer', 0.25);
    expect(state.clip).toBe('cheer');
    state = stepAnimation(state, 0.1, 0);
    expect(state.clip).toBe('cheer');
    state = stepAnimation(state, 0.1, 0);
    expect(state.clip).toBe('cheer');
    state = stepAnimation(state, 0.1, 0);
    expect(state).toEqual({ clip: 'idle', oneShot: null });
  });

  it('finishes a one-shot despite float rounding in the countdown', () => {
    let state = playOnce(createAnimationState(), 'interact', 0.2);
    state = stepAnimation(state, 0.1, 0);
    state = stepAnimation(state, 0.1, 0);
    expect(state).toEqual({ clip: 'idle', oneShot: null });
  });

  it('clamps long frames while counting down a one-shot', () => {
    const state = playOnce(createAnimationState(), 'interact', 0.5);
    const hitched = stepAnimation(state, 60, 0);
    expect(hitched.oneShot?.remaining).toBeCloseTo(0.4);
    let current = hitched;
    for (let step = 0; step < 4; step += 1) {
      current = stepAnimation(current, 0.1, 0);
    }
    expect(current).toEqual({ clip: 'idle', oneShot: null });
  });

  it('cancels a one-shot immediately when the character moves', () => {
    const state = playOnce(createAnimationState(), 'interact', 1);
    const next = stepAnimation(state, 0.01, 3);
    expect(next).toEqual({ clip: 'walk', oneShot: null });
  });

  it('ignores one-shots without a duration', () => {
    const state = createAnimationState();
    expect(playOnce(state, 'cheer', 0)).toBe(state);
  });

  it('does not mutate its input', () => {
    const state = playOnce(createAnimationState(), 'cheer', 1);
    const copy = structuredClone(state);
    stepAnimation(state, 0.1, 0);
    expect(state).toEqual(copy);
  });
});

describe('crossfades', () => {
  it('uses the blend time from the ticket', () => {
    expect(CROSSFADE_SECONDS).toBe(0.15);
  });
});
