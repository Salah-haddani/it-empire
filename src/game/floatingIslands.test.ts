import { describe, expect, it } from 'vitest';
import { WORLD_SIZE } from './grid';
import {
  createMiniIslandLayout,
  MINI_ISLAND_BOB_AMPLITUDE,
  MINI_ISLAND_BOB_SPEED,
  MINI_ISLAND_COUNT,
} from './floatingIslands';

describe('mini islands', () => {
  it('is seeded, so the ring is stable across reloads', () => {
    expect(createMiniIslandLayout()).toEqual(createMiniIslandLayout());
  });

  it('floats every island clear of the map footprint', () => {
    for (const island of createMiniIslandLayout()) {
      const distance = Math.hypot(island.x, island.z);
      expect(distance).toBeGreaterThanOrEqual(WORLD_SIZE / 2 + 4);
      expect(island.y).toBeLessThan(0);
      expect(island.y).toBeGreaterThan(-10);
      expect(island.scale).toBeGreaterThanOrEqual(1.5);
      expect(island.scale).toBeLessThanOrEqual(3.1);
    }
  });

  it('spreads the islands around the sky', () => {
    const islands = createMiniIslandLayout();
    expect(islands).toHaveLength(MINI_ISLAND_COUNT);

    const angles = islands.map((island) => Math.atan2(island.z, island.x));
    for (const [index, angle] of angles.entries()) {
      const nearest = Math.min(
        ...angles
          .slice(0, index)
          .concat(angles.slice(index + 1))
          .map((other) => Math.abs(other - angle)),
      );
      // Even a seeded jitter keeps neighbours apart by half a sector.
      if (Number.isFinite(nearest)) {
        expect(nearest).toBeGreaterThan(0.2);
      }
    }
  });

  it('bobs gently', () => {
    expect(MINI_ISLAND_BOB_AMPLITUDE).toBeLessThan(1);
    expect(MINI_ISLAND_BOB_SPEED).toBeLessThan(1);
  });
});
