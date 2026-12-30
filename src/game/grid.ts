/** Must match the row count and row length of the island in mapData.ts. */
export const GRID_SIZE = 32;
export const CELL_SIZE = 1;
/** Map size in world units. */
export const WORLD_SIZE = GRID_SIZE * CELL_SIZE;

export interface Point {
  x: number;
  z: number;
}

export interface Cell {
  col: number;
  row: number;
}

export interface GridMap {
  size: number;
  blockedCells: readonly Cell[];
  blocked: ReadonlySet<string>;
}

export function cellKey(cell: Cell): string {
  return `${cell.col},${cell.row}`;
}

export function createGridMap(
  blockedCells: readonly Cell[],
  size = GRID_SIZE,
): GridMap {
  const cells = blockedCells.map((cell) => ({ col: cell.col, row: cell.row }));
  return {
    size,
    blockedCells: cells,
    blocked: new Set(cells.map(cellKey)),
  };
}

export function inBounds(cell: Cell, size = GRID_SIZE): boolean {
  return (
    cell.col >= 0 &&
    cell.col < size &&
    cell.row >= 0 &&
    cell.row < size
  );
}

export function isBlocked(map: GridMap, cell: Cell): boolean {
  return map.blocked.has(cellKey(cell));
}

export function worldToCell(point: Point): Cell {
  const half = WORLD_SIZE / 2;
  return {
    col: Math.floor((point.x + half) / CELL_SIZE),
    row: Math.floor((point.z + half) / CELL_SIZE),
  };
}

export function cellToWorld(cell: Cell): Point {
  const half = WORLD_SIZE / 2;
  return {
    x: (cell.col + 0.5) * CELL_SIZE - half,
    z: (cell.row + 0.5) * CELL_SIZE - half,
  };
}
