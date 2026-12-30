import { distanceToObstacle } from './clearance';
import type { GridMap, Point } from './grid';

export type { Point } from './grid';

export interface MovementState {
  position: Point;
  /** Unit vector the character faces. */
  facing: Point;
  target: Point | null;
  /** Intermediate points to visit before the final target. */
  waypoints: Point[];
  /** Current speed in world units per second. */
  speed: number;
}

export const WALK_SPEED = 3; // world units per second
/** Speed reached when the remaining route is long enough to run. */
export const RUN_SPEED = 5.5;
/** Routes shorter than this stay at walking speed. */
export const WALK_ONLY_DISTANCE = 5;
/** Routes at least this long reach full run speed. */
export const FULL_RUN_DISTANCE = 12;
/** Speed gained per second while speeding up. */
export const ACCELERATION = 18;
/** Speed lost per second while slowing down. */
export const DECELERATION = 22;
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
    speed: 0,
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
    speed: state.speed,
  };
}

/** Cancels the current walk and clears the target. */
export function clearTarget(state: MovementState): MovementState {
  if (
    state.target === null &&
    state.waypoints.length === 0 &&
    state.speed === 0
  ) {
    return state;
  }
  return {
    position: state.position,
    facing: state.facing,
    target: null,
    waypoints: [],
    speed: 0,
  };
}

/** Distance needed to stop from `speed` at the normal deceleration. */
export function brakingDistance(speed: number): number {
  return (speed * speed) / (2 * DECELERATION);
}

/**
 * Cruise speed for the route ahead. It blends smoothly between walking and
 * running so long routes speed up gradually instead of jumping at a threshold.
 */
function cruiseSpeedFor(remaining: number, walkSpeed: number): number {
  const runSpeed = Math.max(walkSpeed, RUN_SPEED);
  if (remaining <= WALK_ONLY_DISTANCE) {
    return walkSpeed;
  }
  if (remaining >= FULL_RUN_DISTANCE) {
    return runSpeed;
  }
  const t =
    (remaining - WALK_ONLY_DISTANCE) /
    (FULL_RUN_DISTANCE - WALK_ONLY_DISTANCE);
  const eased = t * t * (3 - 2 * t);
  return walkSpeed + (runSpeed - walkSpeed) * eased;
}

function remainingDistance(
  position: Point,
  waypoints: readonly Point[],
  target: Point,
): number {
  let total = 0;
  let previous = position;
  for (const point of waypoints) {
    total += Math.hypot(point.x - previous.x, point.z - previous.z);
    previous = point;
  }
  return total + Math.hypot(target.x - previous.x, target.z - previous.z);
}

interface SpeedStep {
  speed: number;
  distance: number;
}

/**
 * Moves the speed toward `targetSpeed` with constant acceleration, returning
 * the exact distance covered during the step.
 */
function advanceSpeed(
  speed: number,
  targetSpeed: number,
  dt: number,
): SpeedStep {
  if (speed === targetSpeed) {
    return { speed, distance: speed * dt };
  }
  const accelerating = speed < targetSpeed;
  const rate = accelerating ? ACCELERATION : DECELERATION;
  const changeTime = Math.abs(targetSpeed - speed) / rate;
  if (changeTime >= dt) {
    const next = accelerating
      ? speed + rate * dt
      : speed - rate * dt;
    return { speed: next, distance: ((speed + next) / 2) * dt };
  }
  const toTarget = ((speed + targetSpeed) / 2) * changeTime;
  const hold = targetSpeed * (dt - changeTime);
  return { speed: targetSpeed, distance: toTarget + hold };
}

/**
 * Advances the character toward its target by `deltaSeconds`.
 * Pure and frame-rate independent; follows waypoints in order, speeds up,
 * slows down to stop exactly on the target, and stops at the edge of blocked
 * cells when a map is given.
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

  const target = state.target;
  let waypoints = state.waypoints;
  let position = state.position;
  let facing = state.facing;

  const remaining = remainingDistance(position, waypoints, target);
  if (remaining <= EPSILON) {
    return {
      position: { x: target.x, z: target.z },
      facing,
      target: null,
      waypoints: [],
      speed: 0,
    };
  }

  const cruise = cruiseSpeedFor(remaining, speed);
  const stoppingSpeed = Math.sqrt(2 * DECELERATION * remaining);
  const desiredSpeed = Math.min(cruise, stoppingSpeed);
  const step = advanceSpeed(state.speed, desiredSpeed, dt);
  let budget = step.distance;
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
        position: { x: target.x, z: target.z },
        facing,
        target: null,
        waypoints: [],
        speed: 0,
      };
    }

    if (budget <= 0) {
      break;
    }

    const travel = Math.min(budget, distance);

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
          speed: 0,
        };
      }
    }

    facing = dir;
    changed = true;

    if (budget >= distance) {
      position = { x: legTarget.x, z: legTarget.z };
      budget -= distance;

      if (waypoints.length > 0) {
        waypoints = waypoints.slice(1);
        continue;
      }

      return {
        position: { x: target.x, z: target.z },
        facing: dir,
        target: null,
        waypoints: [],
        speed: 0,
      };
    }

    position = {
      x: position.x + dir.x * budget,
      z: position.z + dir.z * budget,
    };
    break;
  }

  if (!changed && step.speed === state.speed) {
    return state;
  }

  return {
    position,
    facing,
    target,
    waypoints,
    speed: step.speed,
  };
}
