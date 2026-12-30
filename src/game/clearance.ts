import { CELL_SIZE, cellToWorld } from './grid';
import type { GridMap, Point } from './grid';

const EPSILON = 1e-9;

/**
 * Distance along a ray from `from` before it enters a blocked cell expanded
 * by `radius`. Null when the ray does not reach an obstacle within
 * `maxDistance`.
 */
export function distanceToObstacle(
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

/** True when walking straight from `from` to `to` never touches an obstacle. */
export function isSegmentClear(
  from: Point,
  to: Point,
  map: GridMap,
  radius: number,
): boolean {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  if (distance === 0) {
    return true;
  }
  const dir = { x: dx / distance, z: dz / distance };
  return distanceToObstacle(from, dir, distance, map, radius) === null;
}
