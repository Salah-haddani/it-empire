import type { Point } from './grid';

export type MoveKey = 'up' | 'down' | 'left' | 'right';

const KEY_CODE_TO_MOVE: Readonly<Record<string, MoveKey>> = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

/** Maps a physical key code to a movement direction, or null. */
export function keyToMoveKey(code: string): MoveKey | null {
  return KEY_CODE_TO_MOVE[code] ?? null;
}

/**
 * Turns held movement keys into a unit ground direction relative to camera
 * yaw: up walks away from the camera, right walks to screen right.
 */
export function directionForKeys(
  keys: ReadonlySet<MoveKey>,
  yaw: number,
): Point | null {
  let forward = 0;
  let right = 0;
  for (const key of keys) {
    if (key === 'up') {
      forward += 1;
    } else if (key === 'down') {
      forward -= 1;
    } else if (key === 'right') {
      right += 1;
    } else {
      right -= 1;
    }
  }
  if (forward === 0 && right === 0) {
    return null;
  }
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const x = -sin * forward + cos * right;
  const z = -cos * forward - sin * right;
  const length = Math.hypot(x, z);
  return { x: x / length, z: z / length };
}
