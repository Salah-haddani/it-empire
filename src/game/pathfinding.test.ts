import { describe, expect, it } from 'vitest';
import { isSegmentClear } from './clearance';
import { cellToWorld, createGridMap, isBlocked } from './grid';
import type { Cell, GridMap } from './grid';
import { cellTypeAt, ISLAND_MAP, SPAWN_CELL } from './mapData';
import { CHARACTER_RADIUS } from './movement';
import { findPath, smoothPath } from './pathfinding';
import { STATIONS } from './stations';

function expectAdjacentPath(
  map: GridMap,
  path: Cell[],
  start: Cell,
  goal: Cell,
): void {
  expect(path[0]).toEqual(start);
  expect(path[path.length - 1]).toEqual(goal);
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const next = path[i];
    const colStep = Math.abs(prev.col - next.col);
    const rowStep = Math.abs(prev.row - next.row);
    expect(Math.max(colStep, rowStep)).toBe(1);
    if (colStep === 1 && rowStep === 1) {
      expect(
        isBlocked(map, { col: prev.col + (next.col - prev.col), row: prev.row }),
      ).toBe(false);
      expect(
        isBlocked(map, { col: prev.col, row: prev.row + (next.row - prev.row) }),
      ).toBe(false);
    }
  }
}

describe('findPath', () => {
  it('finds a straight path on open ground', () => {
    const map = createGridMap([]);
    const start = { col: 2, row: 3 };
    const goal = { col: 6, row: 3 };
    const path = findPath(map, start, goal);
    expect(path).not.toBeNull();
    expect(path).toHaveLength(5);
    expectAdjacentPath(map, path!, start, goal);
  });

  it('takes diagonals on open ground', () => {
    const map = createGridMap([]);
    const start = { col: 2, row: 3 };
    const goal = { col: 6, row: 7 };
    const path = findPath(map, start, goal);
    expect(path).not.toBeNull();
    expect(path).toHaveLength(5);
    expectAdjacentPath(map, path!, start, goal);
  });

  it('does not cut corners around blocked cells', () => {
    const map = createGridMap([{ col: 1, row: 0 }]);
    const start = { col: 0, row: 0 };
    const goal = { col: 1, row: 1 };
    const path = findPath(map, start, goal);
    expect(path).not.toBeNull();
    expectAdjacentPath(map, path!, start, goal);
    expect(path).toHaveLength(3);
    expect(path![1]).toEqual({ col: 0, row: 1 });
  });

  it('returns a single cell when start equals goal', () => {
    const map = createGridMap([]);
    const cell = { col: 4, row: 4 };
    expect(findPath(map, cell, cell)).toEqual([cell]);
  });

  it('routes around a wall of blocked cells', () => {
    const map = createGridMap([
      { col: 1, row: 0 },
      { col: 1, row: 1 },
      { col: 1, row: 2 },
    ]);
    const start = { col: 0, row: 1 };
    const goal = { col: 2, row: 1 };
    const path = findPath(map, start, goal);
    expect(path).not.toBeNull();
    expectAdjacentPath(map, path!, start, goal);
    for (const cell of path!) {
      expect(isBlocked(map, cell)).toBe(false);
    }
    expect(path!.length).toBeGreaterThan(3);
  });

  it('crosses bridges from the plaza to every station', () => {
    for (const station of STATIONS) {
      const path = findPath(ISLAND_MAP, SPAWN_CELL, station.cell);
      expect(path).not.toBeNull();
      expectAdjacentPath(ISLAND_MAP, path!, SPAWN_CELL, station.cell);
      expect(path!.some((cell) => cellTypeAt(cell) === 'bridge')).toBe(true);
    }
  });

  it('never crosses water, rock or void', () => {
    const goal = { col: 4, row: 9 };
    const path = findPath(ISLAND_MAP, SPAWN_CELL, goal);
    expect(path).not.toBeNull();
    for (const cell of path!) {
      expect(isBlocked(ISLAND_MAP, cell)).toBe(false);
    }
  });

  it('rejects blocked start or goal cells', () => {
    const water = { col: 10, row: 10 };
    const rock = { col: 4, row: 10 };
    expect(cellTypeAt(water)).toBe('water');
    expect(cellTypeAt(rock)).toBe('rock');
    expect(findPath(ISLAND_MAP, water, SPAWN_CELL)).toBeNull();
    expect(findPath(ISLAND_MAP, SPAWN_CELL, water)).toBeNull();
    expect(findPath(ISLAND_MAP, SPAWN_CELL, rock)).toBeNull();
  });

  it('rejects out-of-bounds cells', () => {
    expect(
      findPath(ISLAND_MAP, { col: -1, row: 0 }, { col: 0, row: 0 }),
    ).toBeNull();
    expect(
      findPath(ISLAND_MAP, { col: 0, row: 0 }, { col: 32, row: 0 }),
    ).toBeNull();
  });

  it('returns null when the goal is unreachable', () => {
    const map = createGridMap([
      { col: 1, row: 0 },
      { col: 0, row: 1 },
      { col: 1, row: 1 },
    ]);
    expect(findPath(map, { col: 0, row: 0 }, { col: 2, row: 2 })).toBeNull();
  });
});

describe('smoothPath', () => {
  it('removes unneeded waypoints on a clear straight line', () => {
    const map = createGridMap([]);
    const raw: Cell[] = [
      { col: 0, row: 0 },
      { col: 1, row: 0 },
      { col: 2, row: 0 },
      { col: 2, row: 1 },
      { col: 2, row: 2 },
    ];
    expect(smoothPath(map, raw)).toEqual([
      { col: 0, row: 0 },
      { col: 2, row: 2 },
    ]);
  });

  it('keeps a waypoint when the straight line would hit an obstacle', () => {
    const wall = createGridMap(
      Array.from({ length: 5 }, (_, row) => ({ col: 3, row })),
    );
    const start = { col: 1, row: 1 };
    const goal = { col: 5, row: 1 };
    const raw = findPath(wall, start, goal);
    expect(raw).not.toBeNull();
    const smoothed = smoothPath(wall, raw!);
    expect(smoothed.length).toBeGreaterThanOrEqual(3);
    expect(smoothed.length).toBeLessThan(raw!.length);
    for (let i = 1; i < smoothed.length; i++) {
      expect(
        isSegmentClear(
          cellToWorld(smoothed[i - 1]),
          cellToWorld(smoothed[i]),
          wall,
          CHARACTER_RADIUS,
        ),
      ).toBe(true);
    }
  });

  it('leaves short paths unchanged', () => {
    const map = createGridMap([]);
    const raw: Cell[] = [
      { col: 0, row: 0 },
      { col: 1, row: 0 },
    ];
    expect(smoothPath(map, raw)).toEqual(raw);
  });

  it('keeps routes on the island map clear for the character radius', () => {
    for (const station of STATIONS) {
      const raw = findPath(ISLAND_MAP, SPAWN_CELL, station.cell);
      expect(raw).not.toBeNull();
      const smoothed = smoothPath(ISLAND_MAP, raw!);
      expect(smoothed[0]).toEqual(SPAWN_CELL);
      expect(smoothed[smoothed.length - 1]).toEqual(station.cell);
      for (let i = 1; i < smoothed.length; i++) {
        expect(
          isSegmentClear(
            cellToWorld(smoothed[i - 1]),
            cellToWorld(smoothed[i]),
            ISLAND_MAP,
            CHARACTER_RADIUS,
          ),
        ).toBe(true);
      }
    }
  });
});
