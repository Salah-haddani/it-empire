import { describe, expect, it } from 'vitest';
import {
  createIntroPoses,
  createIntroState,
  INTRO_DURATION,
  INTRO_SKIP_DURATION,
  introPose,
  isIntroActive,
  skipIntro,
  stepIntro,
  type IntroState,
} from './cameraIntro';

const POSES = createIntroPoses({ x: 0.5, z: 0.5 });

function advance(state: IntroState, seconds: number): IntroState {
  let current = state;
  const frames = Math.ceil(seconds * 60) + 1;
  for (let i = 0; i < frames; i++) {
    current = stepIntro(current, 1 / 60);
  }
  return current;
}

describe('camera intro', () => {
  it('starts at the wide shot and ends at the default gameplay pose', () => {
    let state = createIntroState(true);
    expect(isIntroActive(state)).toBe(true);
    expect(introPose(state, POSES)).toEqual(POSES.start);

    state = advance(state, INTRO_DURATION);
    expect(state.phase).toBe('done');
    expect(isIntroActive(state)).toBe(false);
    expect(introPose(state, POSES)).toEqual(POSES.end);
  });

  it('starts finished when disabled for reduced motion', () => {
    const state = createIntroState(false);
    expect(state.phase).toBe('done');
    expect(isIntroActive(state)).toBe(false);
    expect(introPose(state, POSES)).toEqual(POSES.end);
  });

  it('moves smoothly through the flyover and reaches the end pose', () => {
    let state = createIntroState(true);
    let previous = introPose(state, POSES);
    for (let i = 0; i < 120; i++) {
      state = stepIntro(state, 1 / 60);
      const pose = introPose(state, POSES);
      const step = Math.hypot(
        pose.position.x - previous.position.x,
        pose.position.y - previous.position.y,
        pose.position.z - previous.position.z,
      );
      expect(step).toBeLessThan(2);
      previous = pose;
    }
    expect(isIntroActive(state)).toBe(true);
    state = advance(state, INTRO_DURATION);
    expect(state.phase).toBe('done');
    const end = introPose(state, POSES);
    expect(end.position.x).toBeCloseTo(POSES.end.position.x, 5);
    expect(end.position.y).toBeCloseTo(POSES.end.position.y, 5);
    expect(end.position.z).toBeCloseTo(POSES.end.position.z, 5);
  });

  it('skips with a short eased finish from the current pose', () => {
    const playing = advance(createIntroState(true), 1);
    const beforeSkip = introPose(playing, POSES);
    const skipping = skipIntro(playing);
    expect(skipping.phase).toBe('skipping');
    expect(introPose(skipping, POSES)).toEqual(beforeSkip);

    const halfway = stepIntro(skipping, INTRO_SKIP_DURATION / 2);
    expect(isIntroActive(halfway)).toBe(true);
    const midPose = introPose(halfway, POSES);
    expect(midPose.position.y).toBeLessThan(beforeSkip.position.y);

    const done = advance(halfway, INTRO_SKIP_DURATION);
    expect(done.phase).toBe('done');
    expect(introPose(done, POSES)).toEqual(POSES.end);
  });

  it('ignores repeated skip calls and zero or negative time steps', () => {
    const state = createIntroState(true);
    const skipped = skipIntro(state);
    expect(skipIntro(skipped)).toBe(skipped);
    expect(stepIntro(skipped, 0)).toBe(skipped);
    expect(stepIntro(skipped, -1)).toBe(skipped);
    const done = createIntroState(false);
    expect(skipIntro(done)).toBe(done);
    expect(stepIntro(done, 1)).toBe(done);
  });
});
