import { describe, expect, it } from 'vitest';
import { createGridMap, GRID_SIZE, inBounds, isBlocked } from './grid';
import type { Cell } from './grid';
import {
  cellTypeAt,
  cellsOfType,
  ISLAND_MAP,
  ISLAND_ROWS,
  isBuildableType,
  isWalkableType,
  SPAWN_CELL,
  type CellType,
} from './mapData';
import { findPath } from './pathfinding';
import { STATIONS } from './stations';

const ALL_TYPES: readonly CellType[] = [
  'grass',
  'path',
  'water',
  'bridge',
  'rock',
  'void',
];
const RING_OUTER = 10;
const RING_INNER = 21;

function everyCell(): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      cells.push({ col, row });
    }
  }
  return cells;
}

function expectWalkablePath(path: Cell[] | null, from: Cell, to: Cell): void {
  expect(path).not.toBeNull();
  expect(path![0]).toEqual(from);
  expect(path![path!.length - 1]).toEqual(to);
  for (const cell of path!) {
    expect(isWalkableType(cellTypeAt(cell))).toBe(true);
  }
}

describe('map data', () => {
  it('defines a square map of known cell types', () => {
    expect(ISLAND_ROWS).toHaveLength(GRID_SIZE);
    for (const row of ISLAND_ROWS) {
      expect(row).toHaveLength(GRID_SIZE);
    }
    for (const cell of everyCell()) {
      expect(ALL_TYPES).toContain(cellTypeAt(cell));
    }
  });

  it('uses every cell type', () => {
    for (const type of ALL_TYPES) {
      expect(cellsOfType(type).length).toBeGreaterThan(0);
    }
  });

  it('lists cells of a type row by row', () => {
    const bridges = cellsOfType('bridge');
    expect(bridges.length).toBe(12);
    expect(bridges[0]).toEqual({ col: 10, row: 15 });
    expect(bridges[11]).toEqual({ col: 16, row: 21 });
  });

  it('treats cells outside the map as void', () => {
    expect(cellTypeAt({ col: -1, row: 15 })).toBe('void');
    expect(cellTypeAt({ col: 32, row: 15 })).toBe('void');
    expect(cellTypeAt({ col: 15, row: 32 })).toBe('void');
  });

  it('walks on grass, path and bridge, and builds only on grass', () => {
    for (const type of ALL_TYPES) {
      expect(isWalkableType(type)).toBe(
        type === 'grass' || type === 'path' || type === 'bridge',
      );
      expect(isBuildableType(type)).toBe(type === 'grass');
    }
  });

  it('starts on a path cell in the middle of the plaza', () => {
    expect(SPAWN_CELL).toEqual({ col: 16, row: 16 });
    expect(cellTypeAt(SPAWN_CELL)).toBe('path');
    expect(isBlocked(ISLAND_MAP, SPAWN_CELL)).toBe(false);
  });

  it('blocks exactly the cells that cannot be walked on', () => {
    for (const cell of everyCell()) {
      expect(isBlocked(ISLAND_MAP, cell)).toBe(
        !isWalkableType(cellTypeAt(cell)),
      );
    }
  });

  it('connects every walkable cell to the spawn', () => {
    for (const cell of everyCell()) {
      if (isWalkableType(cellTypeAt(cell))) {
        expectWalkablePath(findPath(ISLAND_MAP, SPAWN_CELL, cell), SPAWN_CELL, cell);
      }
    }
  });

  it('rings the plaza with water crossed only by three bridges', () => {
    for (const cell of everyCell()) {
      const onRing =
        cell.col >= RING_OUTER &&
        cell.col <= RING_INNER &&
        cell.row >= RING_OUTER &&
        cell.row <= RING_INNER &&
        (cell.col <= RING_OUTER + 1 ||
          cell.col >= RING_INNER - 1 ||
          cell.row <= RING_OUTER + 1 ||
          cell.row >= RING_INNER - 1);
      if (onRing) {
        expect(['water', 'bridge']).toContain(cellTypeAt(cell));
      }
    }
    expect(cellsOfType('bridge')).toHaveLength(12);
  });
});

describe('stations on the island', () => {
  const ZONE_BY_STATION_ID: Readonly<Record<string, 'west' | 'east' | 'south'>> = {
    hardware: 'west',
    software: 'east',
    networks: 'south',
  };

  it('places each station on grass in its zone, next to its path', () => {
    for (const station of STATIONS) {
      const { col, row } = station.cell;
      expect(cellTypeAt(station.cell)).toBe('grass');
      expect(isBuildableType(cellTypeAt(station.cell))).toBe(true);

      const neighbours: Cell[] = [
        { col: col - 1, row },
        { col: col + 1, row },
        { col, row: row - 1 },
        { col, row: row + 1 },
      ];
      expect(
        neighbours.some((cell) => cellTypeAt(cell) === 'path'),
      ).toBe(true);

      switch (ZONE_BY_STATION_ID[station.id]) {
        case 'west':
          expect(col).toBeLessThan(RING_OUTER);
          break;
        case 'east':
          expect(col).toBeGreaterThan(RING_INNER);
          break;
        case 'south':
          expect(row).toBeGreaterThan(RING_INNER);
          break;
      }
    }
  });

  it('reaches every station from the spawn over a bridge', () => {
    for (const station of STATIONS) {
      const path = findPath(ISLAND_MAP, SPAWN_CELL, station.cell);
      expectWalkablePath(path, SPAWN_CELL, station.cell);
      expect(path!.some((cell) => cellTypeAt(cell) === 'bridge')).toBe(true);
    }
  });

  it('keeps every station reachable when all other grass is built on', () => {
    const grassExceptStations = cellsOfType('grass').filter(
      (cell) =>
        !STATIONS.some(
          (station) =>
            station.cell.col === cell.col && station.cell.row === cell.row,
        ),
    );
    const builtOut = createGridMap([
      ...ISLAND_MAP.blockedCells,
      ...grassExceptStations,
    ]);

    for (const station of STATIONS) {
      expectWalkablePath(
        findPath(builtOut, SPAWN_CELL, station.cell),
        SPAWN_CELL,
        station.cell,
      );
    }
  });

  it('keeps station cells in bounds', () => {
    for (const station of STATIONS) {
      expect(inBounds(station.cell)).toBe(true);
    }
  });
});
