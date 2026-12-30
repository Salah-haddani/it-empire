import { createGridMap, inBounds } from './grid';
import type { Cell, GridMap } from './grid';

export type CellType = 'grass' | 'path' | 'water' | 'bridge' | 'rock' | 'void';

/** One character per cell type in the map rows. */
const CELL_TYPE_BY_CHAR: Readonly<Record<string, CellType>> = {
  '.': 'grass',
  '#': 'path',
  '~': 'water',
  '=': 'bridge',
  O: 'rock',
  _: 'void',
};

const WALKABLE_TYPES: ReadonlySet<CellType> = new Set([
  'grass',
  'path',
  'bridge',
]);

/**
 * The island from north (row 0) to south. A plaza sits in the center inside
 * a ring of water. Three bridges leave it: west leads to Hardware, east to
 * Software and south to Networks. Paths and bridges connect every zone, so
 * buildings can never cut a station off.
 */
export const ISLAND_ROWS: readonly string[] = [
  '________________________________',
  '______________....______________',
  '__________..........O___________',
  '________..O..........O..________',
  '______.....O......~~~~....______',
  '_____.......O......~~~~...._____',
  '____....O..........~~~~.....____',
  '___..O.......O..........O.._____',
  '__........................O.____',
  '__............................__',
  '__..O.....~~~~~~~~~~~~........__',
  '__........~~~~~~~~~~~~........__',
  '__........~~........~~........__',
  '__........~~.######.~~........__',
  '__....O...~~.######.~~...O....__',
  '__...#####==########==#####...__',
  '__...#####==########==#####...__',
  '__........~~.######.~~........__',
  '__..O.....~~.######.~~.....O..__',
  '__........~~...##...~~........__',
  '__........~~~~~==~~~~~........__',
  '__........~~~~~==~~~~~........__',
  '____...........##...........____',
  '____.....O.....##.....O.....____',
  '_____~~~.......##...........____',
  '_____~~~~......##.......O...____',
  '____...........##...........____',
  '____.....O........O.........____',
  '______....................._____',
  '_________..........O....._______',
  '______________....______________',
  '________________________________',
];

/** Where the character starts: the middle of the plaza. */
export const SPAWN_CELL: Cell = { col: 16, row: 16 };

/** Returns the cell type, or void outside the map. */
export function cellTypeAt(cell: Cell): CellType {
  if (!inBounds(cell)) {
    return 'void';
  }
  return CELL_TYPE_BY_CHAR[ISLAND_ROWS[cell.row][cell.col]];
}

export function isWalkableType(type: CellType): boolean {
  return WALKABLE_TYPES.has(type);
}

/** Only open grass can be built on. */
export function isBuildableType(type: CellType): boolean {
  return type === 'grass';
}

/** All cells of one type, row by row from the north-west corner. */
export function cellsOfType(type: CellType): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < ISLAND_ROWS.length; row++) {
    const chars = ISLAND_ROWS[row];
    for (let col = 0; col < chars.length; col++) {
      if (CELL_TYPE_BY_CHAR[chars[col]] === type) {
        cells.push({ col, row });
      }
    }
  }
  return cells;
}

/** The island for pathfinding and movement. Water, rock and void are blocked. */
export const ISLAND_MAP: GridMap = createGridMap([
  ...cellsOfType('water'),
  ...cellsOfType('rock'),
  ...cellsOfType('void'),
]);
