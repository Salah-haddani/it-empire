import { CELL_SIZE, cellToWorld } from './grid';
import type { GridMap, Point } from './grid';

export type { Point } from './grid';

export interface MovementState {
  position: Point;
  /** Unit vector the character faces. */
  facing: Point;
  target: Point | null;
  /** Intermediate points to visit before the final target. */
  waypoints: Point[];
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
    waypoints: [],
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
  return setPath(state, target, []);
}

/** Sets a target with intermediate waypoints to follow in order. */
export function setPath(
  state: MovementState,
  target: Point,
  waypoints: readonly Point[],
): MovementState {
  const firstLeg: Point = waypoints.length > 0 ? waypoints[0] : target;
  const { dir, distance } = directionTo(state.position, firstLeg);
  return {
    position: state.position,
    facing: distance === 0 ? state.facing : dir,
    target: { x: target.x, z: target.z },
    waypoints: waypoints.map((point) => ({ x: point.x, z: point.z })),
  };
}

/** Cancels the current walk and clears the target. */
export function clearTarget(state: MovementState): MovementState {
  if (state.target === null && state.waypoints.length === 0) {
    return state;
  }
  return {
    position: state.position,
    facing: state.facing,
    target: null,
    waypoints: [],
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
 * Pure and frame-rate independent; follows waypoints in order, stops exactly
 * on the target and stops at the edge of blocked cells when a map is given.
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

  let position = state.position;
  let facing = state.facing;
  const target = state.target;
  let waypoints = state.waypoints;
  let remaining = speed * dt;
  let changed = false;

  while (true) {
    const legTarget = waypoints.length > 0 ? waypoints[0] : target;
    const { dir, distance } = directionTo(position, legTarget);

    if (distance === 0) {
      if (waypoints.length > 0) {
        waypoints = waypoints.slice(1);
        changed = true;
        continue;
      }
      return {
        position: { ...target },
        facing,
        target: null,
        waypoints: [],
      };
    }

    if (remaining <= 0) {
      break;
    }

    const travel = Math.min(remaining, distance);

    if (map) {
      const hit = distanceToObstacle(position, dir, travel, map, radius);
      if (hit !== null && hit <= travel) {
        const clear = Math.max(0, hit - COLLISION_SKIN);
        return {
          position: {
            x: position.x + dir.x * clear,
            z: position.z + dir.z * clear,
          },
          facing: dir,
          target: null,
          waypoints: [],
        };
      }
    }

    if (remaining >= distance) {
      position = { x: legTarget.x, z: legTarget.z };
      remaining -= distance;
      facing = dir;
      changed = true;

      if (waypoints.length > 0) {
        waypoints = waypoints.slice(1);
        continue;
      }

      return {
        position: { ...target },
        facing: dir,
        target: null,
        waypoints: [],
      };
    }

    position = {
      x: position.x + dir.x * remaining,
      z: position.z + dir.z * remaining,
    };
    facing = dir;
    changed = true;
    break;
  }

  if (!changed) {
    return state;
  }

  return {
    position,
    facing,
    target,
    waypoints,
  };
}
