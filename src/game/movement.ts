import { CELL_SIZE, cellToWorld } from './grid';
import type { GridMap, Point } from './grid';

export type { Point } from './grid';

export interface MovementState {
  position: Point;
  /** Unit vector the character faces. */
  facing: Point;
  target: Point | null;
}

export const WALK_SPEED = 3; // world units per second
/** Longest time step applied in one update, to avoid jumps after tab switches. */
export const MAX_FRAME_DELTA = 0.1;
/** Radius of the character capsule on the ground plane. */
export const CHARACTER_RADIUS = 0.35;
/** Gap kept between the character and an obstacle so it never overlaps it. */
const COLLISION_SKIN = 0.001;
const EPSILON = 1e-9;

export function createMovement(x = 0, z = 0): MovementState {
  return {
    position: { x, z },
    facing: { x: 0, z: 1 },
    target: null,
  };
}

function directionTo(from: Point, to: Point): { dir: Point; distance: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  if (distance === 0) {
    return { dir: { x: 0, z: 0 }, distance: 0 };
  }
  return { dir: { x: dx / distance, z: dz / distance }, distance };
}

/** Sets a new walk target and turns the character toward it immediately. */
export function setTarget(state: MovementState, target: Point): MovementState {
  const { dir, distance } = directionTo(state.position, target);
  return {
    position: state.position,
    facing: distance === 0 ? state.facing : dir,
    target: { x: target.x, z: target.z },
  };
}

/** Distance along a ray from `from` before it enters an expanded blocked cell. */
function distanceToObstacle(
  from: Point,
  dir: Point,
  maxDistance: number,
  map: GridMap,
  radius: number,
): number | null {
  let nearest: number | null = null;

  for (const cell of map.blockedCells) {
    const center = cellToWorld(cell);
    const minX = center.x - CELL_SIZE / 2 - radius;
    const maxX = center.x + CELL_SIZE / 2 + radius;
    const minZ = center.z - CELL_SIZE / 2 - radius;
    const maxZ = center.z + CELL_SIZE / 2 + radius;

    let enter = 0;
    let exit = maxDistance;

    if (Math.abs(dir.x) < EPSILON) {
      if (from.x < minX || from.x > maxX) {
        continue;
      }
    } else {
      let t1 = (minX - from.x) / dir.x;
      let t2 = (maxX - from.x) / dir.x;
      if (t1 > t2) {
        [t1, t2] = [t2, t1];
      }
      enter = Math.max(enter, t1);
      exit = Math.min(exit, t2);
    }

    if (Math.abs(dir.z) < EPSILON) {
      if (from.z < minZ || from.z > maxZ) {
        continue;
      }
    } else {
      let t1 = (minZ - from.z) / dir.z;
      let t2 = (maxZ - from.z) / dir.z;
      if (t1 > t2) {
        [t1, t2] = [t2, t1];
      }
      enter = Math.max(enter, t1);
      exit = Math.min(exit, t2);
    }

    if (enter <= exit && exit > 0) {
      nearest = nearest === null ? enter : Math.min(nearest, enter);
    }
  }

  return nearest;
}

/**
 * Advances the character toward its target by `deltaSeconds`.
 * Pure and frame-rate independent; stops exactly on the target and stops at
 * the edge of blocked cells when a map is given.
 */
export function stepMovement(
  state: MovementState,
  deltaSeconds: number,
  speed = WALK_SPEED,
  map: GridMap | null = null,
  radius = CHARACTER_RADIUS,
): MovementState {
  if (!state.target) {
    return state;
  }

  const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
  if (dt === 0) {
    return state;
  }

  const { dir, distance } = directionTo(state.position, state.target);
  if (distance === 0) {
    return { ...state, target: null };
  }

  const step = speed * dt;
  const travel = Math.min(step, distance);

  if (map) {
    const hit = distanceToObstacle(state.position, dir, travel, map, radius);
    if (hit !== null && hit <= travel) {
      const clear = Math.max(0, hit - COLLISION_SKIN);
      return {
        position: {
          x: state.position.x + dir.x * clear,
          z: state.position.z + dir.z * clear,
        },
        facing: dir,
        target: null,
      };
    }
  }

  if (step >= distance) {
    return {
      position: { ...state.target },
      facing: dir,
      target: null,
    };
  }

  return {
    position: {
      x: state.position.x + dir.x * step,
      z: state.position.z + dir.z * step,
    },
    facing: dir,
    target: state.target,
  };
}
