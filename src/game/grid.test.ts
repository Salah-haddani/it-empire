import { describe, expect, it } from 'vitest';
import {
  cellToWorld,
  createGridMap,
  GRID_SIZE,
  inBounds,
  isBlocked,
  worldToCell,
} from './grid';

describe('grid', () => {
  it('maps cell centers to world positions and back', () => {
    const cell = { col: 22, row: 22 };
    const world = cellToWorld(cell);
    expect(world).toEqual({ x: 6.5, z: 6.5 });
    expect(worldToCell(world)).toEqual(cell);
  });

  it('maps the grid corners', () => {
    expect(cellToWorld({ col: 0, row: 0 })).toEqual({ x: -15.5, z: -15.5 });
    expect(worldToCell({ x: -16, z: -16 })).toEqual({ col: 0, row: 0 });
    expect(worldToCell({ x: 15.999, z: 15.999 })).toEqual({
      col: GRID_SIZE - 1,
      row: GRID_SIZE - 1,
    });
    expect(worldToCell({ x: 16, z: 16 })).toEqual({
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

  it('builds maps from a list of blocked cells', () => {
    const map = createGridMap([{ col: 2, row: 3 }]);
    expect(isBlocked(map, { col: 2, row: 3 })).toBe(true);
    expect(isBlocked(map, { col: 3, row: 2 })).toBe(false);
    expect(map.blockedCells).toHaveLength(1);
  });
});
