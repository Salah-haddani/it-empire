import { isSegmentClear } from './clearance';
import { cellKey, cellToWorld, inBounds, isBlocked } from './grid';
import type { Cell, GridMap } from './grid';
import { CHARACTER_RADIUS } from './movement';

const DIAGONAL_COST = Math.SQRT2;

/** Orthogonal first, then diagonal, so equal-cost routes stay predictable. */
const NEIGHBORS: readonly { col: number; row: number; diagonal: boolean }[] = [
  { col: 1, row: 0, diagonal: false },
  { col: -1, row: 0, diagonal: false },
  { col: 0, row: 1, diagonal: false },
  { col: 0, row: -1, diagonal: false },
  { col: 1, row: 1, diagonal: true },
  { col: 1, row: -1, diagonal: true },
  { col: -1, row: 1, diagonal: true },
  { col: -1, row: -1, diagonal: true },
];

function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
}

/** Octile distance: exact cost on an open grid with 8 directions. */
function heuristic(a: Cell, b: Cell): number {
  const dx = Math.abs(a.col - b.col);
  const dz = Math.abs(a.row - b.row);
  return Math.max(dx, dz) + (DIAGONAL_COST - 1) * Math.min(dx, dz);
}

/**
 * Finds a path of walkable cells from `start` to `goal` using 8 directions.
 * Diagonal steps need both adjacent orthogonal cells free so corners are
 * never cut. Includes both endpoints. Returns null for blocked, out-of-bounds
 * or unreachable cells.
 */
export function findPath(
  map: GridMap,
  start: Cell,
  goal: Cell,
): Cell[] | null {
  if (
    !inBounds(start, map.size) ||
    !inBounds(goal, map.size) ||
    isBlocked(map, start) ||
    isBlocked(map, goal)
  ) {
    return null;
  }

  const startKey = cellKey(start);
  const goalKey = cellKey(goal);
  const cellsByKey = new Map<string, Cell>([
    [startKey, { col: start.col, row: start.row }],
    [goalKey, { col: goal.col, row: goal.row }],
  ]);
  const costSoFar = new Map<string, number>([[startKey, 0]]);
  const cameFrom = new Map<string, string>();
  const open: Cell[] = [{ col: start.col, row: start.row }];
  const closed = new Set<string>();

  while (open.length > 0) {
    let bestIndex = 0;
    let bestScore = Infinity;
    for (let i = 0; i < open.length; i++) {
      const cell = open[i];
      const score =
        (costSoFar.get(cellKey(cell)) ?? Infinity) + heuristic(cell, goal);
      if (score < bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    const current = open.splice(bestIndex, 1)[0];
    const currentKey = cellKey(current);
    if (closed.has(currentKey)) {
      continue;
    }
    closed.add(currentKey);

    if (sameCell(current, goal)) {
      const path: Cell[] = [];
      let key = goalKey;
      while (key !== startKey) {
        const cell = cellsByKey.get(key);
        const previous = cameFrom.get(key);
        if (!cell || previous === undefined) {
          return null;
        }
        path.push(cell);
        key = previous;
      }
      path.push(cellsByKey.get(startKey) ?? start);
      path.reverse();
      return path;
    }

    const currentCost = costSoFar.get(currentKey) ?? Infinity;
    for (const offset of NEIGHBORS) {
      const next: Cell = {
        col: current.col + offset.col,
        row: current.row + offset.row,
      };
      const nextKey = cellKey(next);
      if (
        !inBounds(next, map.size) ||
        isBlocked(map, next) ||
        closed.has(nextKey)
      ) {
        continue;
      }
      if (offset.diagonal) {
        const sideA: Cell = { col: current.col + offset.col, row: current.row };
        const sideB: Cell = { col: current.col, row: current.row + offset.row };
        if (isBlocked(map, sideA) || isBlocked(map, sideB)) {
          continue;
        }
      }
      const nextCost =
        currentCost + (offset.diagonal ? DIAGONAL_COST : 1);
      const known = costSoFar.get(nextKey);
      if (known !== undefined && known <= nextCost) {
        continue;
      }
      costSoFar.set(nextKey, nextCost);
      cameFrom.set(nextKey, currentKey);
      cellsByKey.set(nextKey, next);
      open.push(next);
    }
  }

  return null;
}

/**
 * Removes waypoints that a straight line can skip. The line must stay clear of
 * obstacles for the character radius, so the smoothed route never clips a
 * corner the raw grid path avoided.
 */
export function smoothPath(
  map: GridMap,
  path: readonly Cell[],
  radius = CHARACTER_RADIUS,
): Cell[] {
  if (path.length <= 2) {
    return path.map((cell) => ({ ...cell }));
  }
  const smoothed: Cell[] = [{ ...path[0] }];
  let index = 0;
  while (index < path.length - 1) {
    let farthest = index + 1;
    const from = cellToWorld(path[index]);
    for (let next = path.length - 1; next > index + 1; next--) {
      const to = cellToWorld(path[next]);
      if (isSegmentClear(from, to, map, radius)) {
        farthest = next;
        break;
      }
    }
    smoothed.push({ ...path[farthest] });
    index = farthest;
  }
  return smoothed;
}
