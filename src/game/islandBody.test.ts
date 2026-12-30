import { describe, expect, it } from 'vitest';
import { cellKey } from './grid';
import type { Cell } from './grid';
import { cellTypeAt } from './mapData';
import {
  DIRT_TOP_BASIN,
  DIRT_TOP_LAND,
  dirtTopAt,
  erodeCells,
  islandCells,
  islandLayers,
  islandRimCells,
} from './islandBody';

describe('island body', () => {
  it('collects every cell that is not void', () => {
    const cells = islandCells();
    expect(cells.length).toBeGreaterThan(500);
    for (const cell of cells) {
      expect(cellTypeAt(cell)).not.toBe('void');
    }
  });

  it('marks rim cells that touch the void or the map edge', () => {
    for (const cell of islandRimCells()) {
      expect(cellTypeAt(cell)).not.toBe('void');
      const touchesVoid = neighbours(cell).some(
        (neighbour) => cellTypeAt(neighbour) === 'void',
      );
      expect(touchesVoid).toBe(true);
    }
  });

  it('erodes away the cells that touch the set edge', () => {
    const block: Cell[] = [
      { col: 0, row: 0 },
      { col: 1, row: 0 },
      { col: 2, row: 0 },
      { col: 0, row: 1 },
      { col: 1, row: 1 },
      { col: 2, row: 1 },
      { col: 0, row: 2 },
      { col: 1, row: 2 },
      { col: 2, row: 2 },
    ];
    expect(erodeCells(block)).toEqual([{ col: 1, row: 1 }]);
    expect(erodeCells(block.slice(0, 4))).toEqual([]);
  });

  it('stacks rock layers that step down and inward', () => {
    const layers = islandLayers();
    expect(layers).toHaveLength(5);

    const islandKeys = new Set(islandCells().map(cellKey));
    for (const [index, layer] of layers.entries()) {
      expect(layer.bottom).toBeLessThan(layer.top);
      if (index > 0) {
        expect(layer.top).toBe(layers[index - 1].bottom);
      }
      for (const cell of layer.cells) {
        expect(islandKeys.has(cellKey(cell))).toBe(true);
      }
    }

    // The keel closes at the bottom with the fully eroded core.
    const last = layers[layers.length - 1];
    expect(last.cells.length).toBeGreaterThan(0);
  });

  it('starts the dirt band just below the tile above it', () => {
    expect(dirtTopAt({ col: 2, row: 2 })).toBe(DIRT_TOP_LAND); // grass
    expect(dirtTopAt({ col: 16, row: 16 })).toBe(DIRT_TOP_LAND); // path
    expect(dirtTopAt({ col: 4, row: 10 })).toBe(DIRT_TOP_LAND); // rock
    expect(dirtTopAt({ col: 10, row: 10 })).toBe(DIRT_TOP_BASIN); // water
    expect(dirtTopAt({ col: 10, row: 15 })).toBe(DIRT_TOP_BASIN); // bridge
  });
});

function neighbours(cell: Cell): Cell[] {
  const result: Cell[] = [];
  for (let dRow = -1; dRow <= 1; dRow++) {
    for (let dCol = -1; dCol <= 1; dCol++) {
      if (dRow !== 0 || dCol !== 0) {
        result.push({ col: cell.col + dCol, row: cell.row + dRow });
      }
    }
  }
  return result;
}
