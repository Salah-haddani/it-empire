import { describe, expect, it } from 'vitest';
import { createGridMap, isBlocked } from './grid';
import type { Cell } from './grid';
import { cellTypeAt, ISLAND_MAP, SPAWN_CELL } from './mapData';
import { findPath } from './pathfinding';
import { STATIONS } from './stations';

function expectAdjacentPath(path: Cell[], start: Cell, goal: Cell): void {
  expect(path[0]).toEqual(start);
  expect(path[path.length - 1]).toEqual(goal);
  for (let i = 1; i < path.length; i++) {
    const prev = path[i - 1];
    const next = path[i];
    const distance =
      Math.abs(prev.col - next.col) + Math.abs(prev.row - next.row);
    expect(distance).toBe(1);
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
    expectAdjacentPath(path!, start, goal);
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
    expectAdjacentPath(path!, start, goal);
    for (const cell of path!) {
      expect(isBlocked(map, cell)).toBe(false);
    }
    expect(path!.length).toBeGreaterThan(3);
  });

  it('crosses bridges from the plaza to every station', () => {
    for (const station of STATIONS) {
      const path = findPath(ISLAND_MAP, SPAWN_CELL, station.cell);
      expect(path).not.toBeNull();
      expectAdjacentPath(path!, SPAWN_CELL, station.cell);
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
