import {
  directionForKeys,
  keyToMoveKey,
  type MoveKey,
} from '../game/keyMovement';
import type { Point } from '../game/grid';

export interface MovementKeys {
  /** Current unit direction for the camera yaw, or null when idle. */
  direction(yaw: number): Point | null;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}

/** Tracks WASD and arrow keys on the window and exposes held directions. */
export function createMovementKeys(): MovementKeys {
  const held = new Set<MoveKey>();

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    if (isTypingTarget(event.target)) {
      return;
    }
    const key = keyToMoveKey(event.code);
    if (key === null) {
      return;
    }
    held.add(key);
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    const key = keyToMoveKey(event.code);
    if (key !== null) {
      held.delete(key);
    }
  });

  window.addEventListener('blur', () => {
    held.clear();
  });

  return {
    direction(yaw: number): Point | null {
      return directionForKeys(held, yaw);
    },
  };
}
