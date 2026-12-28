import { cellKey, inBounds, isBlocked } from './grid';
import type { Cell, GridMap } from './grid';

const NEIGHBORS: readonly Cell[] = [
  { col: 1, row: 0 },
  { col: -1, row: 0 },
  { col: 0, row: 1 },
  { col: 0, row: -1 },
];

function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
}

/**
 * Finds a four-directional path of walkable cells from `start` to `goal`,
 * including both cells. Returns null for blocked, out-of-bounds or
 * unreachable cells.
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
  const cameFrom = new Map<string, string>();
  const cellsByKey = new Map<string, Cell>([
    [startKey, { col: start.col, row: start.row }],
    [goalKey, { col: goal.col, row: goal.row }],
  ]);
  const queue: Cell[] = [{ col: start.col, row: start.row }];
  let head = 0;
  cameFrom.set(startKey, startKey);

  while (head < queue.length) {
    const current = queue[head++];
    const currentKey = cellKey(current);
    if (sameCell(current, goal)) {
      const path: Cell[] = [];
      let key = goalKey;
      while (key !== startKey) {
        const cell = cellsByKey.get(key);
        if (!cell) {
          return null;
        }
        path.push(cell);
        const previous = cameFrom.get(key);
        if (previous === undefined) {
          return null;
        }
        key = previous;
      }
      path.push(cellsByKey.get(startKey) ?? start);
      path.reverse();
      return path;
    }

    for (const offset of NEIGHBORS) {
      const next: Cell = {
        col: current.col + offset.col,
        row: current.row + offset.row,
      };
      const nextKey = cellKey(next);
      if (
        !inBounds(next, map.size) ||
        isBlocked(map, next) ||
        cameFrom.has(nextKey)
      ) {
        continue;
      }
      cameFrom.set(nextKey, currentKey);
      cellsByKey.set(nextKey, next);
      queue.push(next);
    }
  }

  return null;
}
