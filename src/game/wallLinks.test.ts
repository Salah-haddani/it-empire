import { describe, expect, it } from 'vitest';
import type { Building } from './buildings';
import {
  wallLinkMask,
  wallLinks,
  wallLinksForBuildings,
  wallNeighbor,
} from './wallLinks';

function wall(id: string, col: number, row: number): Building {
  return { id, kind: 'wall', cell: { col, row } };
}

function box(id: string, col: number, row: number): Building {
  return { id, kind: 'box', cell: { col, row } };
}

describe('wallNeighbor', () => {
  it('steps in the four grid directions', () => {
    const cell = { col: 5, row: 6 };
    expect(wallNeighbor(cell, 'north')).toEqual({ col: 5, row: 5 });
    expect(wallNeighbor(cell, 'east')).toEqual({ col: 6, row: 6 });
    expect(wallNeighbor(cell, 'south')).toEqual({ col: 5, row: 7 });
    expect(wallNeighbor(cell, 'west')).toEqual({ col: 4, row: 6 });
  });
});

describe('wallLinks', () => {
  it('has no links for an isolated wall', () => {
    expect(wallLinks({ col: 8, row: 8 }, () => false)).toEqual({
      north: false,
      east: false,
      south: false,
      west: false,
    });
  });

  it('links each orthogonal wall neighbour independently', () => {
    const cell = { col: 8, row: 8 };
    expect(wallLinks(cell, (c) => c.col === 9 && c.row === 8)).toEqual({
      north: false,
      east: true,
      south: false,
      west: false,
    });
    expect(wallLinks(cell, (c) => c.row === 7 && c.col === 8)).toEqual({
      north: true,
      east: false,
      south: false,
      west: false,
    });
    expect(wallLinks(cell, (c) => c.row === 9 && c.col === 8)).toEqual({
      north: false,
      east: false,
      south: true,
      west: false,
    });
    expect(wallLinks(cell, (c) => c.col === 7 && c.row === 8)).toEqual({
      north: false,
      east: false,
      south: false,
      west: true,
    });
  });

  it('ignores diagonal neighbours', () => {
    expect(wallLinks({ col: 8, row: 8 }, (c) => c.col === 9 && c.row === 9)).toEqual({
      north: false,
      east: false,
      south: false,
      west: false,
    });
  });
});

describe('wallLinksForBuildings', () => {
  it('connects adjacent walls and ignores boxes, gaps and diagonal walls', () => {
    const buildings: Building[] = [
      wall('w1', 8, 8),
      wall('w2', 9, 8),
      wall('w3', 8, 7),
      wall('w4', 7, 7),
      wall('w5', 8, 10),
      box('b1', 8, 9),
      box('b2', 7, 8),
    ];

    expect(wallLinksForBuildings(buildings, { col: 8, row: 8 })).toEqual({
      north: true,
      east: true,
      south: false,
      west: false,
    });
    expect(wallLinksForBuildings(buildings, { col: 8, row: 10 })).toEqual({
      north: false,
      east: false,
      south: false,
      west: false,
    });
  });

  it('builds a straight line, a corner and a T junction mask', () => {
    const line = [wall('a', 5, 5), wall('b', 6, 5), wall('c', 7, 5)];
    expect(
      wallLinkMask(wallLinksForBuildings(line, { col: 6, row: 5 })),
    ).toBe(2 | 8);

    const corner = [wall('a', 5, 5), wall('b', 6, 5), wall('c', 6, 6)];
    expect(
      wallLinkMask(wallLinksForBuildings(corner, { col: 6, row: 5 })),
    ).toBe(8 | 4);

    const tee = [
      wall('a', 5, 5),
      wall('b', 6, 5),
      wall('c', 7, 5),
      wall('d', 6, 6),
      wall('e', 6, 4),
    ];
    expect(
      wallLinkMask(wallLinksForBuildings(tee, { col: 6, row: 5 })),
    ).toBe(1 | 2 | 4 | 8);
    expect(wallLinkMask(wallLinksForBuildings(tee, { col: 5, row: 5 }))).toBe(2);
  });
});
