import { describe, expect, it } from 'vitest';
import { directionForKeys, keyToMoveKey, type MoveKey } from './keyMovement';

function keys(...values: MoveKey[]): Set<MoveKey> {
  return new Set(values);
}

describe('keyToMoveKey', () => {
  it('maps WASD and arrow keys to directions', () => {
    expect(keyToMoveKey('KeyW')).toBe('up');
    expect(keyToMoveKey('ArrowUp')).toBe('up');
    expect(keyToMoveKey('KeyS')).toBe('down');
    expect(keyToMoveKey('ArrowDown')).toBe('down');
    expect(keyToMoveKey('KeyA')).toBe('left');
    expect(keyToMoveKey('ArrowLeft')).toBe('left');
    expect(keyToMoveKey('KeyD')).toBe('right');
    expect(keyToMoveKey('ArrowRight')).toBe('right');
    expect(keyToMoveKey('KeyQ')).toBeNull();
  });
});

describe('directionForKeys', () => {
  it('returns null with no keys or opposing keys only', () => {
    expect(directionForKeys(keys(), 0)).toBeNull();
    expect(directionForKeys(keys('up', 'down'), 0)).toBeNull();
    expect(directionForKeys(keys('left', 'right'), 1)).toBeNull();
  });

  it('walks away from the camera on up at yaw 0', () => {
    const up = directionForKeys(keys('up'), 0)!;
    expect(up.x).toBeCloseTo(0);
    expect(up.z).toBeCloseTo(-1);
    const down = directionForKeys(keys('down'), 0)!;
    expect(down.x).toBeCloseTo(0);
    expect(down.z).toBeCloseTo(1);
    const right = directionForKeys(keys('right'), 0)!;
    expect(right.x).toBeCloseTo(1);
    expect(right.z).toBeCloseTo(0);
    const left = directionForKeys(keys('left'), 0)!;
    expect(left.x).toBeCloseTo(-1);
    expect(left.z).toBeCloseTo(0);
  });

  it('rotates directions with the camera yaw', () => {
    const halfTurn = Math.PI / 2;
    const up = directionForKeys(keys('up'), halfTurn);
    expect(up?.x).toBeCloseTo(-1);
    expect(up?.z).toBeCloseTo(0);
    const right = directionForKeys(keys('right'), halfTurn);
    expect(right?.x).toBeCloseTo(0);
    expect(right?.z).toBeCloseTo(-1);
  });

  it('normalizes diagonals', () => {
    const diagonal = directionForKeys(keys('up', 'right'), 0);
    expect(diagonal).not.toBeNull();
    expect(Math.hypot(diagonal!.x, diagonal!.z)).toBeCloseTo(1);
    expect(diagonal!.x).toBeCloseTo(Math.SQRT1_2);
    expect(diagonal!.z).toBeCloseTo(-Math.SQRT1_2);
  });
});
