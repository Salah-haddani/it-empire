import { WORLD_SIZE } from './grid';
import { createSeededRandom } from './random';

/**
 * Background mini islands floating around the sky kingdom. Pure layout;
 * src/render/miniIslands.ts draws them and bobs them slowly.
 */

export interface MiniIslandPlacement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly rotation: number;
  readonly bobPhase: number;
}

export const MINI_ISLAND_COUNT = 5;
export const MINI_ISLAND_SEED = 23;

/** Far enough to float free of the map, near enough to sit in the fog. */
const RADIUS_MIN = WORLD_SIZE / 2 + 6;
const RADIUS_MAX = 42;
const Y_MIN = -9;
const Y_MAX = -2.5;
const SCALE_MIN = 1.6;
const SCALE_MAX = 3;

/** Slow bobbing so the islands feel weightless. */
export const MINI_ISLAND_BOB_AMPLITUDE = 0.35;
export const MINI_ISLAND_BOB_SPEED = 0.5;

export function createMiniIslandLayout(
  seed = MINI_ISLAND_SEED,
): MiniIslandPlacement[] {
  const random = createSeededRandom(seed);
  const placements: MiniIslandPlacement[] = [];

  for (let i = 0; i < MINI_ISLAND_COUNT; i++) {
    // Evenly spread angles with a little jitter so the ring never clumps.
    const angle = (i / MINI_ISLAND_COUNT) * Math.PI * 2 + (random() - 0.5) * 0.9;
    const radius = RADIUS_MIN + random() * (RADIUS_MAX - RADIUS_MIN);
    placements.push({
      x: Math.cos(angle) * radius,
      y: Y_MIN + random() * (Y_MAX - Y_MIN),
      z: Math.sin(angle) * radius,
      scale: SCALE_MIN + random() * (SCALE_MAX - SCALE_MIN),
      rotation: random() * Math.PI * 2,
      bobPhase: random() * Math.PI * 2,
    });
  }

  return placements;
}
