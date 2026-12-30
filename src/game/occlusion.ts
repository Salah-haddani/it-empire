import type { Vec3 } from './camera';

/** Height of the line of sight from the character's feet. */
export const CHARACTER_SIGHT_HEIGHT = 0.6;

export interface ViewBlocker {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** Radius of the upright cylinder around (x, z). */
  readonly radius: number;
  /** Top of the cylinder above the ground at y = 0. */
  readonly height: number;
}

interface Interval {
  readonly start: number;
  readonly end: number;
}

/** Parameter range of the XZ segment inside the blocker's cylinder. */
function circleInterval(
  from: Vec3,
  to: Vec3,
  blocker: ViewBlocker,
): Interval | null {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const fx = from.x - blocker.x;
  const fz = from.z - blocker.z;
  const a = dx * dx + dz * dz;
  const c = fx * fx + fz * fz - blocker.radius * blocker.radius;

  if (a < 1e-9) {
    return c <= 0 ? { start: 0, end: 1 } : null;
  }

  const b = 2 * (fx * dx + fz * dz);
  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) {
    return null;
  }
  const root = Math.sqrt(discriminant);
  const start = Math.max(0, (-b - root) / (2 * a));
  const end = Math.min(1, (-b + root) / (2 * a));
  if (start > end) {
    return null;
  }
  return { start, end };
}

/** True when the sight line from the character to the camera is obscured. */
export function blocksView(
  from: Vec3,
  to: Vec3,
  blocker: ViewBlocker,
): boolean {
  if (blocker.radius <= 0 || blocker.height <= 0) {
    return false;
  }
  const interval = circleInterval(from, to, blocker);
  if (interval === null) {
    return false;
  }
  const yStart = from.y + (to.y - from.y) * interval.start;
  const yEnd = from.y + (to.y - from.y) * interval.end;
  return Math.min(yStart, yEnd) <= blocker.height;
}

/** IDs of every blocker that obscures the sight line. */
export function findOccluders(
  from: Vec3,
  to: Vec3,
  blockers: readonly ViewBlocker[],
): string[] {
  const ids: string[] = [];
  for (const blocker of blockers) {
    if (blocksView(from, to, blocker)) {
      ids.push(blocker.id);
    }
  }
  return ids;
}
