import { describe, expect, it } from 'vitest';
import type { Vec3 } from './camera';
import { blocksView, findOccluders, type ViewBlocker } from './occlusion';

const CHARACTER: Vec3 = { x: 0, y: 0.6, z: 0 };
const CAMERA: Vec3 = { x: 0, y: 6, z: 8 };

function blocker(overrides: Partial<ViewBlocker> = {}): ViewBlocker {
  return {
    id: 'tree',
    x: 0,
    z: 4,
    radius: 1,
    height: 3,
    ...overrides,
  };
}

describe('occlusion', () => {
  it('detects a blocker directly between the character and camera', () => {
    expect(blocksView(CHARACTER, CAMERA, blocker())).toBe(true);
  });

  it('ignores blockers beside the sight line, behind it or at the ends', () => {
    expect(blocksView(CHARACTER, CAMERA, blocker({ x: 3 }))).toBe(false);
    expect(blocksView(CHARACTER, CAMERA, blocker({ z: -4 }))).toBe(false);
    expect(blocksView(CHARACTER, CAMERA, blocker({ z: 12 }))).toBe(false);
  });

  it('ignores blockers that do not reach the line of sight', () => {
    expect(blocksView(CHARACTER, CAMERA, blocker({ height: 0.5 }))).toBe(false);
    expect(blocksView(CHARACTER, CAMERA, blocker({ height: 3 }))).toBe(true);
  });

  it('handles a camera straight above the character', () => {
    const above: Vec3 = { x: 0, y: 8, z: 0 };
    const under: ViewBlocker = { id: 'near', x: 0, z: 0, radius: 1, height: 3 };
    const over: ViewBlocker = { id: 'above', x: 0, z: 0, radius: 1, height: 9 };
    expect(blocksView(CHARACTER, above, under)).toBe(true);
    expect(blocksView(CHARACTER, above, over)).toBe(true);
    expect(blocksView(CHARACTER, above, blocker({ x: 2, z: 0 }))).toBe(false);
  });

  it('ignores degenerate blockers and returns all blocking ids', () => {
    expect(blocksView(CHARACTER, CAMERA, blocker({ radius: 0 }))).toBe(false);
    expect(blocksView(CHARACTER, CAMERA, blocker({ height: 0 }))).toBe(false);

    const blockers: ViewBlocker[] = [
      blocker({ id: 'low', height: 0.2 }),
      blocker({ id: 'clear', z: 4 }),
      blocker({ id: 'side', x: 4 }),
      blocker({ id: 'high', z: 4, height: 5 }),
    ];
    expect(findOccluders(CHARACTER, CAMERA, blockers)).toEqual(['clear', 'high']);
  });
});
