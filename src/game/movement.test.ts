import { describe, expect, it } from 'vitest';
import { createGridMap } from './grid';
import {
  CHARACTER_RADIUS,
  clearTarget,
  createMovement,
  MAX_FRAME_DELTA,
  setPath,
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
  // Cell (16, 16) spans x [0, 1], z [0, 1].
  const map = createGridMap([{ col: 16, row: 16 }]);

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

describe('path following', () => {
  it('follows waypoints in order and stops on the final target', () => {
    const target = { x: 4, z: 2.5 };
    let state = setPath(createMovement(), target, [
      { x: 0, z: 2 },
      { x: 3, z: 2 },
    ]);
    expect(state.facing).toEqual({ x: 0, z: 1 });

    // 14 steps cover 2.1 units: 2 along the first leg, 0.1 along the second.
    for (let i = 0; i < 14; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.position.z).toBeCloseTo(2, 5);
    expect(state.position.x).toBeCloseTo(0.1, 5);
    expect(state.waypoints).toHaveLength(1);
    expect(state.target).toEqual(target);
    expect(state.facing).toEqual({ x: 1, z: 0 });

    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.target).toBeNull();
    expect(state.waypoints).toEqual([]);
    expect(state.position).toEqual(target);
  });

  it('is frame-rate independent along a path', () => {
    const target = { x: 4, z: 2 };
    const waypoints = [
      { x: 0, z: 2 },
      { x: 3, z: 2 },
    ];
    let coarse = setPath(createMovement(), target, waypoints);
    let fine = setPath(createMovement(), target, waypoints);

    for (let i = 0; i < 41; i++) {
      coarse = stepMovement(coarse, 0.05);
    }
    for (let i = 0; i < 205; i++) {
      fine = stepMovement(fine, 0.01);
    }

    expect(coarse.position.x).toBeCloseTo(fine.position.x, 5);
    expect(coarse.position.z).toBeCloseTo(fine.position.z, 5);
    expect(coarse.position.x).toBeCloseTo(target.x, 5);
    expect(coarse.target).toBeNull();
    expect(fine.target).toBeNull();
  });

  it('replaces the route when a new path is set mid-walk', () => {
    let state = setPath(createMovement(), { x: 10, z: 0 }, [{ x: 5, z: 0 }]);
    for (let i = 0; i < 10; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.position.x).toBeCloseTo(1.5);

    const target = { x: 1.5, z: 2 };
    state = setPath(state, target, [{ x: 1.5, z: 1 }]);
    expect(state.facing).toEqual({ x: 0, z: 1 });

    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.target).toBeNull();
    expect(state.position).toEqual(target);
  });

  it('clears the target and path on request', () => {
    const state = setPath(createMovement(), { x: 4, z: 0 }, [
      { x: 2, z: 0 },
    ]);
    const cleared = clearTarget(state);
    expect(cleared.target).toBeNull();
    expect(cleared.waypoints).toEqual([]);
    expect(cleared.position).toEqual(state.position);
    expect(stepMovement(cleared, 0.1)).toBe(cleared);
  });

  it('clears all waypoints when a path hits an obstacle', () => {
    const map = createGridMap([{ col: 16, row: 16 }]);
    let state = setPath(createMovement(-2, 0.5), { x: 3, z: 0.5 }, [
      { x: -0.5, z: 0.5 },
      { x: 0.5, z: 0.5 },
    ]);
    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }

    expect(state.target).toBeNull();
    expect(state.waypoints).toEqual([]);
    expect(state.position.x).toBeCloseTo(-CHARACTER_RADIUS, 2);
    expect(state.position.z).toBeCloseTo(0.5, 5);
  });
});
