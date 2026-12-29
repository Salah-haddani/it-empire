import { WORLD_SIZE } from './grid';

/** Where one cloud starts: below the island or around its sides. */
export interface CloudPlacement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: number;
  readonly rotation: number;
}

export const CLOUD_COUNT = 18;
/** Wind speed in world units per second; slow on purpose. */
export const CLOUD_DRIFT_SPEED = 0.45;
/** Clouds wrap once they drift past this distance from the map center. */
export const CLOUD_WRAP_HALF = 44;
/** No cloud rises to camera height, so the camera never flies through one. */
export const CLOUD_Y_MAX = -0.5;
/** Clouds that cross the map footprint pass clearly under the ground. */
const UNDER_Y_MAX = -2.5;
const Y_MIN = -6.5;

const MAP_HALF = WORLD_SIZE / 2;
/** Side clouds start outside the map footprint plus a puff radius. */
const SIDE_Z_MIN = MAP_HALF + 3.5;
/** Under-island clouds stay within the footprint. */
const UNDER_Z_MAX = MAP_HALF - 1;
const SIDE_Z_SPAN = 16;

const SCALE_MIN = 0.9;
const SCALE_MAX = 2.1;

/** Tiny deterministic generator so layouts are stable and testable. */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Deterministic cloud layout: even indexes beside the island, odd under it. */
export function createCloudLayout(
  count = CLOUD_COUNT,
  seed = 7,
): CloudPlacement[] {
  const random = createRandom(seed);
  const placements: CloudPlacement[] = [];
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0;
    const sideZ =
      (random() < 0.5 ? -1 : 1) * (SIDE_Z_MIN + random() * SIDE_Z_SPAN);
    const z = side ? sideZ : (random() * 2 - 1) * UNDER_Z_MAX;
    const y = side
      ? -4 + random() * (CLOUD_Y_MAX + 4)
      : Y_MIN + random() * (UNDER_Y_MAX - Y_MIN);
    const spread = (CLOUD_WRAP_HALF * 2) / count;
    const x = -CLOUD_WRAP_HALF + (i + 0.5) * spread + (random() - 0.5) * 6;
    placements.push({
      x: wrapRange(x, CLOUD_WRAP_HALF),
      y,
      z,
      scale: SCALE_MIN + random() * (SCALE_MAX - SCALE_MIN),
      rotation: random() * Math.PI * 2,
    });
  }
  return placements;
}

/** Wraps a value into [-half, half) so drifting clouds never leave the sky. */
export function wrapRange(value: number, half: number): number {
  const span = half * 2;
  return ((((value + half) % span) + span) % span) - half;
}

/** X position of a drifting cloud. Speed 0 keeps the cloud in place. */
export function cloudDriftX(
  baseX: number,
  time: number,
  speed: number,
  half = CLOUD_WRAP_HALF,
): number {
  return wrapRange(baseX + time * speed, half);
}
