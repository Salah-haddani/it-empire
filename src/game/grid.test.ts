import { describe, expect, it } from 'vitest';
import {
  cellToWorld,
  createGridMap,
  DEFAULT_MAP,
  GRID_SIZE,
  inBounds,
  isBlocked,
  worldToCell,
} from './grid';

describe('grid', () => {
  it('maps cell centers to world positions and back', () => {
    const cell = { col: 14, row: 14 };
    const world = cellToWorld(cell);
    expect(world).toEqual({ x: 4.5, z: 4.5 });
    expect(worldToCell(world)).toEqual(cell);
  });

  it('maps the grid corners', () => {
    expect(cellToWorld({ col: 0, row: 0 })).toEqual({ x: -9.5, z: -9.5 });
    expect(worldToCell({ x: -10, z: -10 })).toEqual({ col: 0, row: 0 });
    expect(worldToCell({ x: 9.999, z: 9.999 })).toEqual({
      col: GRID_SIZE - 1,
      row: GRID_SIZE - 1,
    });
    expect(worldToCell({ x: 10, z: 10 })).toEqual({
      col: GRID_SIZE,
      row: GRID_SIZE,
    });
  });

  it('checks cell bounds', () => {
    expect(inBounds({ col: 0, row: 0 })).toBe(true);
    expect(inBounds({ col: GRID_SIZE - 1, row: GRID_SIZE - 1 })).toBe(true);
    expect(inBounds({ col: -1, row: 0 })).toBe(false);
    expect(inBounds({ col: 0, row: GRID_SIZE })).toBe(false);
  });

  it('knows which cells are blocked', () => {
    expect(isBlocked(DEFAULT_MAP, { col: 5, row: 5 })).toBe(true);
    expect(isBlocked(DEFAULT_MAP, { col: 14, row: 14 })).toBe(true);
    expect(isBlocked(DEFAULT_MAP, { col: 0, row: 0 })).toBe(false);
  });

  it('builds custom maps', () => {
    const map = createGridMap([{ col: 2, row: 3 }]);
    expect(isBlocked(map, { col: 2, row: 3 })).toBe(true);
    expect(isBlocked(map, { col: 3, row: 2 })).toBe(false);
    expect(map.blockedCells).toHaveLength(1);
  });

  it('keeps the spawn area open', () => {
    expect(isBlocked(DEFAULT_MAP, { col: 9, row: 9 })).toBe(false);
    expect(isBlocked(DEFAULT_MAP, { col: 10, row: 9 })).toBe(false);
    expect(isBlocked(DEFAULT_MAP, { col: 9, row: 10 })).toBe(false);
    expect(isBlocked(DEFAULT_MAP, { col: 10, row: 10 })).toBe(false);
  });
});
