export interface Point {
  x: number;
  z: number;
}

export interface MovementState {
  position: Point;
  /** Unit vector the character faces. */
  facing: Point;
  target: Point | null;
}

export const WALK_SPEED = 3; // world units per second
/** Longest time step applied in one update, to avoid jumps after tab switches. */
export const MAX_FRAME_DELTA = 0.1;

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

/**
 * Advances the character toward its target by `deltaSeconds`.
 * Pure and frame-rate independent; stops exactly on the target.
 */
export function stepMovement(
  state: MovementState,
  deltaSeconds: number,
  speed = WALK_SPEED,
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
