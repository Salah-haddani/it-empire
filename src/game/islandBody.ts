import { cellKey, inBounds } from './grid';
import type { Cell } from './grid';
import { cellTypeAt } from './mapData';

/**
 * The island underside: a dirt band under the rim, then rock layers that
 * taper inward one cell per step, like a chunky floating island keel.
 * Pure layout data; src/render/islandBody.ts turns it into geometry.
 */

/** Dirt band depths. The top sits just below the tiles above it. */
export const DIRT_TOP_LAND = -0.28;
export const DIRT_TOP_BASIN = -0.4;
export const DIRT_BOTTOM = -1.35;

export interface BodyLayer {
  readonly top: number;
  readonly bottom: number;
  /** Cells whose boxes form this layer: a ring, or the core on the last one. */
  readonly cells: readonly Cell[];
}

const LAYER_DEPTHS: readonly { top: number; bottom: number }[] = [
  { top: -1.3, bottom: -2.05 },
  { top: -2.05, bottom: -2.7 },
  { top: -2.7, bottom: -3.25 },
  { top: -3.25, bottom: -3.7 },
  { top: -3.7, bottom: -4.05 },
];

/** Every cell that belongs to the island, including water and bridges. */
export function islandCells(): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < 32; row++) {
    for (let col = 0; col < 32; col++) {
      const cell = { col, row };
      if (cellTypeAt(cell) !== 'void') {
        cells.push(cell);
      }
    }
  }
  return cells;
}

function keysOf(cells: readonly Cell[]): Set<string> {
  return new Set(cells.map(cellKey));
}

function isIslandCell(cell: Cell): boolean {
  return inBounds(cell) && cellTypeAt(cell) !== 'void';
}

/** Cells that touch a void cell or the map edge, directly or diagonally. */
export function boundaryCells(cells: readonly Cell[]): Cell[] {
  return cells.filter((cell) =>
    neighbours(cell).some((neighbour) => !isIslandCell(neighbour)),
  );
}

/** Keeps only the cells whose whole 3x3 neighbourhood is in the set. */
export function erodeCells(cells: readonly Cell[]): Cell[] {
  const keys = keysOf(cells);
  return cells.filter((cell) =>
    neighbours(cell).every((neighbour) => keys.has(cellKey(neighbour))),
  );
}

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

/** The rim cells that carry the visible dirt cliff. */
export function islandRimCells(): Cell[] {
  return boundaryCells(islandCells());
}

/** Where the dirt band starts under a rim cell, just below its tile. */
export function dirtTopAt(cell: Cell): number {
  const type = cellTypeAt(cell);
  return type === 'water' || type === 'bridge'
    ? DIRT_TOP_BASIN
    : DIRT_TOP_LAND;
}

/**
 * The tapering rock layers. Each layer steps one cell inward; the last one
 * keeps its whole cell set so the keel closes at the bottom.
 */
export function islandLayers(): BodyLayer[] {
  let current = islandCells();
  const layers: BodyLayer[] = [];

  for (let index = 0; index < LAYER_DEPTHS.length; index++) {
    const inner = erodeCells(current);
    const innerKeys = keysOf(inner);
    const isCore = index === LAYER_DEPTHS.length - 1;
    const cells = isCore
      ? current
      : current.filter((cell) => !innerKeys.has(cellKey(cell)));
    layers.push({ ...LAYER_DEPTHS[index], cells });
    current = inner;
  }

  return layers;
}
