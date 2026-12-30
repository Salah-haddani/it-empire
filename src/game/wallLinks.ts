import type { Building } from './buildings';
import { cellKey, type Cell } from './grid';

export type WallDirection = 'north' | 'east' | 'south' | 'west';

export interface WallLinks {
  readonly north: boolean;
  readonly east: boolean;
  readonly south: boolean;
  readonly west: boolean;
}

export const WALL_DIRECTIONS: readonly WallDirection[] = [
  'north',
  'east',
  'south',
  'west',
];

export const WALL_LINK_BITS: Readonly<Record<WallDirection, number>> = {
  north: 1,
  east: 2,
  south: 4,
  west: 8,
};

const NEIGHBOR_DELTA: Readonly<Record<WallDirection, Cell>> = {
  north: { col: 0, row: -1 },
  east: { col: 1, row: 0 },
  south: { col: 0, row: 1 },
  west: { col: -1, row: 0 },
};

export function wallNeighbor(cell: Cell, direction: WallDirection): Cell {
  const delta = NEIGHBOR_DELTA[direction];
  return { col: cell.col + delta.col, row: cell.row + delta.row };
}

/** Which orthogonal neighbours of `cell` are walls. */
export function wallLinks(
  cell: Cell,
  hasWall: (cell: Cell) => boolean,
): WallLinks {
  return {
    north: hasWall(wallNeighbor(cell, 'north')),
    east: hasWall(wallNeighbor(cell, 'east')),
    south: hasWall(wallNeighbor(cell, 'south')),
    west: hasWall(wallNeighbor(cell, 'west')),
  };
}

/** Compact 4-bit mask (N=1, E=2, S=4, W=8) for cached wall geometries. */
export function wallLinkMask(links: WallLinks): number {
  let mask = 0;
  for (const direction of WALL_DIRECTIONS) {
    if (links[direction]) {
      mask |= WALL_LINK_BITS[direction];
    }
  }
  return mask;
}

export function wallLinksForBuildings(
  buildings: readonly Building[],
  cell: Cell,
): WallLinks {
  const walls = new Set(
    buildings
      .filter((building) => building.kind === 'wall')
      .map((building) => cellKey(building.cell)),
  );
  return wallLinks(cell, (neighbor) => walls.has(cellKey(neighbor)));
}
