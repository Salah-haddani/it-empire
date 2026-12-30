import { describe, expect, it } from 'vitest';
import { cellKey } from './grid';
import type { Cell } from './grid';
import {
  BUSH_COUNT,
  createDecorationLayout,
  DECORATION_LAYOUT,
  DECORATION_SEED,
  FLOWER_COUNT,
  FLOWER_COLOR_COUNT,
  GRASS_TUFT_COUNT,
  isDecorationBlocked,
  ROCK_COUNT,
  TREE_COUNT,
  WATERFALL_COUNT,
  type PropPlacement,
} from './decorations';
import { cellTypeAt, cellsOfType, isWalkableType, SPAWN_CELL } from './mapData';
import { mapWithBuildings } from './buildings';
import { findPath } from './pathfinding';
import { STATIONS } from './stations';

function placementsOf(kind: string): PropPlacement[] {
  return DECORATION_LAYOUT.props.filter((prop) => prop.kind === kind);
}

function chebyshev(a: Cell, b: Cell): number {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
}

function euclidean(a: Cell, b: Cell): number {
  return Math.hypot(a.col - b.col, a.row - b.row);
}

function cellsNear(cells: readonly Cell[], margin: number): Set<string> {
  const keys = new Set<string>();
  for (const cell of cells) {
    for (let dRow = -margin; dRow <= margin; dRow++) {
      for (let dCol = -margin; dCol <= margin; dCol++) {
        keys.add(cellKey({ col: cell.col + dCol, row: cell.row + dRow }));
      }
    }
  }
  return keys;
}

const PATH_AND_BRIDGE = [
  ...cellsOfType('path'),
  ...cellsOfType('bridge'),
];

describe('decoration layout', () => {
  it('is fully seeded, so two runs produce the same island', () => {
    expect(createDecorationLayout()).toEqual(createDecorationLayout());
    expect(createDecorationLayout(DECORATION_SEED)).toEqual(DECORATION_LAYOUT);
  });

  it('fills every prop kind', () => {
    expect(placementsOf('tree')).toHaveLength(TREE_COUNT);
    expect(placementsOf('rock')).toHaveLength(ROCK_COUNT);
    expect(placementsOf('bush')).toHaveLength(BUSH_COUNT);
    expect(placementsOf('grass')).toHaveLength(GRASS_TUFT_COUNT);
    expect(placementsOf('flower')).toHaveLength(FLOWER_COUNT);
    expect(DECORATION_LAYOUT.waterfalls).toHaveLength(WATERFALL_COUNT);
  });

  it('places every prop on grass', () => {
    for (const prop of DECORATION_LAYOUT.props) {
      expect(cellTypeAt(prop.cell)).toBe('grass');
      expect(prop.scale).toBeGreaterThan(0);
      expect(prop.colorIndex).toBeLessThan(FLOWER_COLOR_COUNT);
    }
  });

  it('keeps trees off paths, bridges, stations and the spawn', () => {
    const trees = placementsOf('tree');
    const nearPaths = cellsNear(PATH_AND_BRIDGE, 1);
    const nearStations = cellsNear(
      STATIONS.map((station) => station.cell),
      3,
    );
    const nearSpawn = cellsNear([SPAWN_CELL], 2);

    for (const tree of trees) {
      const key = cellKey(tree.cell);
      expect(nearPaths.has(key)).toBe(false);
      expect(nearStations.has(key)).toBe(false);
      expect(nearSpawn.has(key)).toBe(false);
    }

    for (const [index, tree] of trees.entries()) {
      for (const other of trees.slice(0, index)) {
        expect(chebyshev(other.cell, tree.cell)).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('keeps small props off blocked cells and station rings', () => {
    const nearStations = cellsNear(
      STATIONS.map((station) => station.cell),
      1,
    );
    const perCell = new Map<string, number>();

    for (const prop of DECORATION_LAYOUT.props) {
      if (prop.kind === 'tree') {
        continue;
      }
      expect(isDecorationBlocked(prop.cell)).toBe(false);
      expect(nearStations.has(cellKey(prop.cell))).toBe(false);
      const key = cellKey(prop.cell);
      perCell.set(key, (perCell.get(key) ?? 0) + 1);
    }

    for (const count of perCell.values()) {
      expect(count).toBeLessThanOrEqual(2);
    }
  });

  it('puts waterfalls on rim cells that spill over the declared edge', () => {
    const edges = {
      north: { col: 0, row: -1 },
      east: { col: 1, row: 0 },
      south: { col: 0, row: 1 },
      west: { col: -1, row: 0 },
    } as const;

    for (const spot of DECORATION_LAYOUT.waterfalls) {
      expect(cellTypeAt(spot.cell)).toBe('grass');
      const offset = edges[spot.edge];
      expect(
        cellTypeAt({
          col: spot.cell.col + offset.col,
          row: spot.cell.row + offset.row,
        }),
      ).toBe('void');
    }

    const spots = DECORATION_LAYOUT.waterfalls;
    for (const [index, spot] of spots.entries()) {
      for (const other of spots.slice(0, index)) {
        expect(euclidean(other.cell, spot.cell)).toBeGreaterThanOrEqual(6);
      }
    }

    const keepClear = cellsNear(
      [...PATH_AND_BRIDGE, ...STATIONS.map((station) => station.cell)],
      2,
    );
    for (const spot of spots) {
      expect(keepClear.has(cellKey(spot.cell))).toBe(false);
    }
  });

  it('blocks exactly the tree and waterfall cells', () => {
    const trees = new Set(placementsOf('tree').map((tree) => cellKey(tree.cell)));
    const falls = new Set(
      DECORATION_LAYOUT.waterfalls.map((spot) => cellKey(spot.cell)),
    );
    const blocked = new Set(
      DECORATION_LAYOUT.blockedCells.map(cellKey),
    );

    expect(blocked).toEqual(new Set([...trees, ...falls]));
    for (const cell of DECORATION_LAYOUT.blockedCells) {
      expect(isDecorationBlocked(cell)).toBe(true);
    }
    expect(isDecorationBlocked(SPAWN_CELL)).toBe(false);
    for (const station of STATIONS) {
      expect(isDecorationBlocked(station.cell)).toBe(false);
    }
  });

  it('keeps every station and every open cell reachable', () => {
    const map = mapWithBuildings([]);

    for (const station of STATIONS) {
      const path = findPath(map, SPAWN_CELL, station.cell);
      expect(path).not.toBeNull();
      if (path) {
        expect(path[path.length - 1]).toEqual(station.cell);
      }
    }

    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 32; col++) {
        const cell = { col, row };
        if (
          isWalkableType(cellTypeAt(cell)) &&
          !isDecorationBlocked(cell)
        ) {
          expect(findPath(map, SPAWN_CELL, cell)).not.toBeNull();
        }
      }
    }
  });
});
