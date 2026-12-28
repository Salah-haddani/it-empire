import { describe, expect, it } from 'vitest';
import { createGridMap, DEFAULT_MAP, isBlocked } from './grid';
import type { Cell } from './grid';
import { findPath } from './pathfinding';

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

  it('routes around the wall segment', () => {
    const start = { col: 7, row: 4 };
    const goal = { col: 7, row: 6 };
    const path = findPath(DEFAULT_MAP, start, goal);
    expect(path).not.toBeNull();
    expectAdjacentPath(path!, start, goal);
    for (const cell of path!) {
      expect(isBlocked(DEFAULT_MAP, cell)).toBe(false);
    }
    expect(path!.length).toBeGreaterThan(3);
  });

  it('routes around the 2x2 block', () => {
    const start = { col: 12, row: 13 };
    const goal = { col: 15, row: 13 };
    const path = findPath(DEFAULT_MAP, start, goal);
    expect(path).not.toBeNull();
    expectAdjacentPath(path!, start, goal);
    for (const cell of path!) {
      expect(isBlocked(DEFAULT_MAP, cell)).toBe(false);
    }
    expect(path!.length).toBeGreaterThan(4);
  });

  it('rejects blocked start or goal cells', () => {
    expect(
      findPath(DEFAULT_MAP, { col: 5, row: 5 }, { col: 0, row: 0 }),
    ).toBeNull();
    expect(
      findPath(DEFAULT_MAP, { col: 0, row: 0 }, { col: 5, row: 5 }),
    ).toBeNull();
  });

  it('rejects out-of-bounds cells', () => {
    expect(
      findPath(DEFAULT_MAP, { col: -1, row: 0 }, { col: 0, row: 0 }),
    ).toBeNull();
    expect(
      findPath(DEFAULT_MAP, { col: 0, row: 0 }, { col: 20, row: 0 }),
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
