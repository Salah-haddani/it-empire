import { describe, expect, it } from 'vitest';
import { createGridMap } from './grid';
import {
  CHARACTER_RADIUS,
  createMovement,
  MAX_FRAME_DELTA,
  setTarget,
  stepMovement,
  WALK_SPEED,
} from './movement';

describe('movement', () => {
  it('starts idle at the given position, facing forward', () => {
    const state = createMovement(1, -2);
    expect(state.position).toEqual({ x: 1, z: -2 });
    expect(state.target).toBeNull();
    expect(state.facing).toEqual({ x: 0, z: 1 });
  });

  it('does not move without a target', () => {
    const state = createMovement();
    expect(stepMovement(state, 1)).toBe(state);
  });

  it('turns toward a new target immediately', () => {
    const state = setTarget(createMovement(), { x: 0, z: -5 });
    expect(state.facing).toEqual({ x: 0, z: -1 });
    expect(state.target).toEqual({ x: 0, z: -5 });
  });

  it('walks at a constant speed along the direction', () => {
    let state = setTarget(createMovement(), { x: 10, z: 0 });
    for (let i = 0; i < 10; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.position.x).toBeCloseTo(WALK_SPEED * 0.5);
    expect(state.position.z).toBeCloseTo(0);
    expect(state.facing).toEqual({ x: 1, z: 0 });
    expect(state.target).toEqual({ x: 10, z: 0 });
  });

  it('moves at the same speed diagonally', () => {
    let state = setTarget(createMovement(), { x: 3, z: 4 });
    for (let i = 0; i < 10; i++) {
      state = stepMovement(state, 0.1);
    }
    expect(state.position.x).toBeCloseTo(1.8);
    expect(state.position.z).toBeCloseTo(2.4);
    expect(Math.hypot(state.position.x, state.position.z)).toBeCloseTo(3);
  });

  it('gives the same position regardless of frame rate', () => {
    const target = { x: 10, z: 0 };
    let coarse = setTarget(createMovement(), target);
    let fine = setTarget(createMovement(), target);

    for (let i = 0; i < 20; i++) {
      coarse = stepMovement(coarse, 0.05);
    }
    for (let i = 0; i < 100; i++) {
      fine = stepMovement(fine, 0.01);
    }

    expect(coarse.position.x).toBeCloseTo(fine.position.x);
    expect(coarse.position.z).toBeCloseTo(fine.position.z);
  });

  it('stops exactly on the target without overshooting', () => {
    let state = setTarget(createMovement(), { x: 1, z: 0 });
    for (let i = 0; i < 10 && state.target; i++) {
      state = stepMovement(state, 0.1);
    }
    expect(state.position).toEqual({ x: 1, z: 0 });
    expect(state.target).toBeNull();

    const stopped = stepMovement(state, 0.1);
    expect(stopped.position).toEqual({ x: 1, z: 0 });
  });

  it('changes direction when a new target is set mid-walk', () => {
    let state = setTarget(createMovement(), { x: 10, z: 0 });
    for (let i = 0; i < 10; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.position.x).toBeCloseTo(1.5);

    state = setTarget(state, { x: 1.5, z: 2 });
    expect(state.facing).toEqual({ x: 0, z: 1 });

    for (let i = 0; i < 5; i++) {
      state = stepMovement(state, 0.1);
    }
    expect(state.position.x).toBeCloseTo(1.5);
    expect(state.position.z).toBeCloseTo(1.5);
    expect(state.target).toEqual({ x: 1.5, z: 2 });
  });

  it('caps large frame deltas', () => {
    let state = setTarget(createMovement(), { x: 10, z: 0 });
    state = stepMovement(state, 5);
    expect(state.position.x).toBeCloseTo(WALK_SPEED * MAX_FRAME_DELTA);
  });

  it('ignores zero and negative frame deltas', () => {
    const state = setTarget(createMovement(), { x: 10, z: 0 });
    expect(stepMovement(state, 0)).toBe(state);
    expect(stepMovement(state, -1)).toBe(state);
  });

  it('clears the target when the click is on the character', () => {
    let state = setTarget(createMovement(2, 2), { x: 2, z: 2 });
    state = stepMovement(state, 0.1);
    expect(state.target).toBeNull();
    expect(state.position).toEqual({ x: 2, z: 2 });
  });
});

describe('obstacle collision', () => {
  // Cell (10, 10) spans x [0, 1], z [0, 1].
  const map = createGridMap([{ col: 10, row: 10 }]);

  it('stops at the obstacle edge without entering it', () => {
    let state = setTarget(createMovement(-2, 0.5), { x: 3, z: 0.5 });
    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }

    expect(state.target).toBeNull();
    expect(state.position.x).toBeCloseTo(-CHARACTER_RADIUS, 2);
    expect(state.position.z).toBeCloseTo(0.5, 5);

    const stopped = stepMovement(
      { ...state, target: { x: 3, z: 0.5 } },
      0.05,
      WALK_SPEED,
      map,
    );
    expect(stopped.position).toEqual(state.position);
    expect(stopped.target).toBeNull();
  });

  it('stops before a diagonal obstacle', () => {
    let state = setTarget(createMovement(-2, -2), { x: 3, z: 3 });
    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }

    expect(state.target).toBeNull();
    // Closest point of the expanded square lies on its corner at (-r, -r).
    expect(state.position.x).toBeCloseTo(-CHARACTER_RADIUS, 2);
    expect(state.position.z).toBeCloseTo(-CHARACTER_RADIUS, 2);
  });

  it('reaches targets on open ground with a map', () => {
    let state = setTarget(createMovement(-2, -2), { x: -1, z: -1 });
    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }

    expect(state.target).toBeNull();
    expect(state.position).toEqual({ x: -1, z: -1 });
  });
});
