import { describe, expect, it } from 'vitest';
import { cellToWorld, createGridMap, CELL_SIZE } from './grid';
import type { GridMap, Point } from './grid';
import { findPath, smoothPath } from './pathfinding';
import {
  ACCELERATION,
  brakingDistance,
  CHARACTER_RADIUS,
  clearTarget,
  createMovement,
  DECELERATION,
  MAX_FRAME_DELTA,
  RUN_SPEED,
  setPath,
  setTarget,
  stepMovement,
  WALK_SPEED,
  type MovementState,
} from './movement';

function runToRest(
  state: MovementState,
  dt: number,
  map: GridMap | null = null,
  onStep?: (state: MovementState) => void,
): MovementState {
  let current = state;
  for (let i = 0; i < 4000 && current.target !== null; i++) {
    current = stepMovement(current, dt, WALK_SPEED, map);
    onStep?.(current);
  }
  return current;
}

describe('movement', () => {
  it('starts idle at the given position, facing forward', () => {
    const state = createMovement(1, -2);
    expect(state.position).toEqual({ x: 1, z: -2 });
    expect(state.target).toBeNull();
    expect(state.facing).toEqual({ x: 0, z: 1 });
    expect(state.speed).toBe(0);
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

  it('accelerates up to walking speed on short walks', () => {
    let state = setTarget(createMovement(), { x: 5, z: 0 });
    state = stepMovement(state, 0.05);
    expect(state.speed).toBeCloseTo(ACCELERATION * 0.05);
    expect(state.position.x).toBeGreaterThan(0);
    expect(state.position.x).toBeLessThan(WALK_SPEED * 0.05);

    for (let i = 0; i < 19; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.speed).toBeCloseTo(WALK_SPEED);
    const before = state.position.x;
    for (let i = 0; i < 4; i++) {
      state = stepMovement(state, 0.05);
    }
    expect((state.position.x - before) / 0.2).toBeCloseTo(WALK_SPEED);
  });

  it('moves diagonally along the same line at the same speed', () => {
    let state = setTarget(createMovement(), { x: 3, z: 4 });
    for (let i = 0; i < 10; i++) {
      state = stepMovement(state, 0.1);
    }
    expect(state.position.x / state.position.z).toBeCloseTo(3 / 4);
    expect(state.speed).toBeLessThanOrEqual(WALK_SPEED);
    expect(state.position.z).toBeGreaterThan(0);
    state = runToRest(state, 0.05);
    expect(state.position).toEqual({ x: 3, z: 4 });
  });

  it('runs on long routes and walks on short ones', () => {
    let long = setTarget(createMovement(), { x: 20, z: 0 });
    for (let i = 0; i < 20; i++) {
      long = stepMovement(long, 0.05);
    }
    expect(long.speed).toBeCloseTo(RUN_SPEED);
    expect(long.speed).toBeGreaterThan(WALK_SPEED);

    let short = setTarget(createMovement(), { x: 5, z: 0 });
    for (let i = 0; i < 20; i++) {
      short = stepMovement(short, 0.05);
      expect(short.speed).toBeLessThanOrEqual(WALK_SPEED);
    }
  });

  it('blends smoothly between run and walk speed', () => {
    let state = setTarget(createMovement(), { x: 20, z: 0 });
    let previous = state.speed;
    let maxDrop = 0;
    let sawIntermediate = false;
    state = runToRest(state, 0.05, null, (current) => {
      if (current.position.x < 17) {
        maxDrop = Math.max(maxDrop, previous - current.speed);
      }
      if (
        current.speed > WALK_SPEED + 0.2 &&
        current.speed < RUN_SPEED - 0.2
      ) {
        sawIntermediate = true;
      }
      previous = current.speed;
    });
    expect(sawIntermediate).toBe(true);
    expect(maxDrop).toBeLessThan(0.25);
    expect(state.position).toEqual({ x: 20, z: 0 });
  });

  it('decelerates before reaching the target', () => {
    let state = setTarget(createMovement(), { x: 5, z: 0 });
    let sawSlowdown = false;
    state = runToRest(state, 0.05, null, (current) => {
      if (
        current.target !== null &&
        current.position.x > 4.9 &&
        current.speed > 0 &&
        current.speed < WALK_SPEED
      ) {
        sawSlowdown = true;
      }
    });
    expect(sawSlowdown).toBe(true);
    expect(state.position).toEqual({ x: 5, z: 0 });
    expect(state.speed).toBe(0);
  });

  it('gives nearly the same position regardless of frame rate', () => {
    const target = { x: 5, z: 0 };
    let coarse = setTarget(createMovement(), target);
    let fine = setTarget(createMovement(), target);

    for (let i = 0; i < 10; i++) {
      coarse = stepMovement(coarse, 0.05);
    }
    for (let i = 0; i < 50; i++) {
      fine = stepMovement(fine, 0.01);
    }

    expect(coarse.position.x).toBeCloseTo(fine.position.x, 2);
    expect(coarse.position.z).toBeCloseTo(fine.position.z, 2);
  });

  it('stops exactly on the target without overshooting', () => {
    let state = setTarget(createMovement(), { x: 1, z: 0 });
    state = runToRest(state, 0.05);
    expect(state.position).toEqual({ x: 1, z: 0 });
    expect(state.target).toBeNull();
    expect(state.speed).toBe(0);

    const stopped = stepMovement(state, 0.1);
    expect(stopped.position).toEqual({ x: 1, z: 0 });
  });

  it('changes direction when a new target is set mid-walk', () => {
    let state = setTarget(createMovement(), { x: 10, z: 0 });
    for (let i = 0; i < 10; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.position.x).toBeGreaterThan(1);
    const speedBefore = state.speed;

    const turnX = state.position.x;
    state = setTarget(state, { x: turnX, z: state.position.z + 2 });
    expect(state.facing).toEqual({ x: 0, z: 1 });
    expect(state.speed).toBe(speedBefore);

    state = runToRest(state, 0.05);
    expect(state.position).toEqual({ x: turnX, z: 2 });
    expect(state.target).toBeNull();
  });

  it('caps large frame deltas', () => {
    const state = setTarget(createMovement(), { x: 10, z: 0 });
    const huge = stepMovement(state, 5);
    const capped = stepMovement(state, MAX_FRAME_DELTA);
    expect(huge.position.x).toBeCloseTo(capped.position.x, 10);
    expect(huge.speed).toBeCloseTo(capped.speed, 10);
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
    expect(state.speed).toBe(0);
  });

  it('computes the braking distance from speed and deceleration', () => {
    expect(brakingDistance(WALK_SPEED)).toBeCloseTo(
      (WALK_SPEED * WALK_SPEED) / (2 * DECELERATION),
    );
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
    expect(state.speed).toBe(0);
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

    let reachedFirst: Point | null = null;
    state = runToRest(state, 0.05, null, (current) => {
      if (reachedFirst === null && current.waypoints.length === 1) {
        reachedFirst = { x: current.position.x, z: current.position.z };
      }
    });
    expect(reachedFirst).not.toBeNull();
    // The frame that reaches the waypoint keeps moving along the next leg.
    expect(reachedFirst!.z).toBeCloseTo(2);
    expect(reachedFirst!.x).toBeGreaterThanOrEqual(0);
    expect(reachedFirst!.x).toBeLessThan(0.3);
    expect(state.target).toBeNull();
    expect(state.waypoints).toEqual([]);
    expect(state.position).toEqual(target);
    expect(state.speed).toBe(0);
    expect(state.facing.x).toBeCloseTo(1 / Math.hypot(1, 0.5));
    expect(state.facing.z).toBeCloseTo(0.5 / Math.hypot(1, 0.5));
  });

  it('is nearly frame-rate independent along a path', () => {
    const target = { x: 4, z: 2 };
    const waypoints = [
      { x: 0, z: 2 },
      { x: 3, z: 2 },
    ];
    let coarse = setPath(createMovement(), target, waypoints);
    let fine = setPath(createMovement(), target, waypoints);

    for (let i = 0; i < 20; i++) {
      coarse = stepMovement(coarse, 0.05);
    }
    for (let i = 0; i < 100; i++) {
      fine = stepMovement(fine, 0.01);
    }
    expect(coarse.position.x).toBeCloseTo(fine.position.x, 1);
    expect(coarse.position.z).toBeCloseTo(fine.position.z, 1);

    coarse = runToRest(coarse, 0.05);
    fine = runToRest(fine, 0.01);
    expect(coarse.position).toEqual(target);
    expect(fine.position).toEqual(target);
    expect(coarse.target).toBeNull();
    expect(fine.target).toBeNull();
  });

  it('replaces the route when a new path is set mid-walk', () => {
    let state = setPath(createMovement(), { x: 10, z: 0 }, [{ x: 5, z: 0 }]);
    for (let i = 0; i < 10; i++) {
      state = stepMovement(state, 0.05);
    }
    expect(state.position.x).toBeGreaterThan(1);

    const turnX = state.position.x;
    const target = { x: turnX, z: 2 };
    state = setPath(state, target, [{ x: turnX, z: 1 }]);
    expect(state.facing).toEqual({ x: 0, z: 1 });

    state = runToRest(state, 0.05);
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
    expect(cleared.speed).toBe(0);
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

  it('walks a smoothed path around a wall without touching it', () => {
    const wall = createGridMap(
      Array.from({ length: 5 }, (_, row) => ({ col: 3, row })),
    );
    const start = { col: 1, row: 1 };
    const goal = { col: 5, row: 1 };
    const raw = findPath(wall, start, goal);
    expect(raw).not.toBeNull();
    const route = smoothPath(wall, raw!);
    expect(route.length).toBeLessThan(raw!.length);

    const startWorld = cellToWorld(start);
    const goalWorld = cellToWorld(goal);
    const waypoints = route.slice(1).map((cell) => cellToWorld(cell));
    let state = setPath(
      createMovement(startWorld.x, startWorld.z),
      goalWorld,
      waypoints,
    );

    const checkClear = (point: Point): void => {
      for (const cell of wall.blockedCells) {
        const center = cellToWorld(cell);
        const half = CELL_SIZE / 2 + CHARACTER_RADIUS - 0.005;
        const inside =
          point.x > center.x - half &&
          point.x < center.x + half &&
          point.z > center.z - half &&
          point.z < center.z + half;
        expect(inside, `hit blocked cell ${cell.col},${cell.row}`).toBe(false);
      }
    };

    checkClear(state.position);
    state = runToRest(state, 0.03, wall, (current) => {
      checkClear(current.position);
    });
    expect(state.position).toEqual(goalWorld);
    expect(state.target).toBeNull();
  });
});
