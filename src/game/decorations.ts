import { cellKey } from './grid';
import type { Cell } from './grid';
import { cellTypeAt, cellsOfType, isWalkableType, SPAWN_CELL } from './mapData';
import { createSeededRandom } from './random';
import { STATIONS } from './stations';

/**
 * Deterministic island decoration: trees, bushes, rocks, grass tufts and
 * flowers, plus waterfall spots on the rim. The seed is fixed, so the
 * island looks the same for everyone and every reload.
 */

export type PropKind = 'tree' | 'rock' | 'bush' | 'grass' | 'flower';
export type WaterfallEdge = 'north' | 'east' | 'south' | 'west';

export interface PropPlacement {
  readonly kind: PropKind;
  readonly cell: Cell;
  /** Nudge inside the cell so props do not sit on the grid. */
  readonly offsetX: number;
  readonly offsetZ: number;
  /** Rotation around Y in radians. */
  readonly rotation: number;
  readonly scale: number;
  /** Blossom color for flowers; unused by the other kinds. */
  readonly colorIndex: number;
}

export interface WaterfallSpot {
  readonly cell: Cell;
  /** The side of the cell that faces the void, where the water pours off. */
  readonly edge: WaterfallEdge;
}

export interface DecorationLayout {
  readonly props: readonly PropPlacement[];
  readonly waterfalls: readonly WaterfallSpot[];
  /** Tree and waterfall cells: solid for walking and closed for building. */
  readonly blockedCells: readonly Cell[];
}

export const DECORATION_SEED = 21;
export const TREE_COUNT = 14;
export const ROCK_COUNT = 10;
export const BUSH_COUNT = 16;
export const GRASS_TUFT_COUNT = 70;
export const FLOWER_COUNT = 36;
export const WATERFALL_COUNT = 3;
/** Blossom colors come from the palette; flowers pick one by index. */
export const FLOWER_COLOR_COUNT = 3;

/** Trees keep this far from paths, bridges and plaza tiles. */
const TREE_PATH_MARGIN = 1;
/** Trees keep this far from stations so the beacons stand free. */
const TREE_STATION_MARGIN = 3;
const TREE_SPAWN_MARGIN = 2;
const TREE_SPACING = 2;
/** Small props keep clear of the station rings. */
const SMALL_STATION_MARGIN = 1;
/** At most this many small props share one cell. */
const SMALL_PER_CELL = 2;
/** Waterfall pools keep this far from paths, bridges and stations. */
const WATERFALL_MARGIN = 2;
const WATERFALL_SPACING = 6;

/** How far a prop may drift from the centre of its cell. */
const OFFSET_SPAN = 0.28;

const SCALE_RANGE: Readonly<Record<PropKind, readonly [number, number]>> = {
  tree: [0.55, 0.75],
  rock: [0.7, 1.1],
  bush: [1.5, 2.2],
  grass: [0.9, 1.3],
  flower: [1.4, 1.8],
};

const EDGE_OFFSETS: Readonly<Record<WaterfallEdge, Cell>> = {
  north: { col: 0, row: -1 },
  east: { col: 1, row: 0 },
  south: { col: 0, row: 1 },
  west: { col: -1, row: 0 },
};

const ISLAND_CENTRE = { col: 15.5, row: 15.5 };

/** Keys of every cell within `margin` (Chebyshev) of the given cells. */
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

function pathAndBridgeCells(): Cell[] {
  return [...cellsOfType('path'), ...cellsOfType('bridge')];
}

function chebyshev(a: Cell, b: Cell): number {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
}

function euclidean(a: Cell, b: Cell): number {
  return Math.hypot(a.col - b.col, a.row - b.row);
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makePlacement(
  kind: PropKind,
  cell: Cell,
  random: () => number,
): PropPlacement {
  const [minScale, maxScale] = SCALE_RANGE[kind];
  return {
    kind,
    cell: { col: cell.col, row: cell.row },
    offsetX: (random() * 2 - 1) * OFFSET_SPAN,
    offsetZ: (random() * 2 - 1) * OFFSET_SPAN,
    rotation: random() * Math.PI * 2,
    scale: minScale + random() * (maxScale - minScale),
    colorIndex: Math.floor(random() * FLOWER_COLOR_COUNT),
  };
}

/** Grass cells on the rim with the outward edge they spill over. */
function waterfallCandidates(): WaterfallSpot[] {
  const spots: WaterfallSpot[] = [];

  for (const cell of cellsOfType('grass')) {
    const edges = (Object.keys(EDGE_OFFSETS) as WaterfallEdge[]).filter(
      (edge) => {
        const offset = EDGE_OFFSETS[edge];
        return (
          cellTypeAt({ col: cell.col + offset.col, row: cell.row + offset.row }) ===
          'void'
        );
      },
    );
    if (edges.length === 0) {
      continue;
    }
    // The outward-most edge is the one most in line with the island centre.
    const outward = edges.sort((a, b) => {
      const dotA = outwardness(cell, a);
      const dotB = outwardness(cell, b);
      return dotB - dotA;
    });
    spots.push({ cell, edge: outward[0] });
  }

  return spots;
}

function outwardness(cell: Cell, edge: WaterfallEdge): number {
  const offset = EDGE_OFFSETS[edge];
  return (
    (cell.col + offset.col - ISLAND_CENTRE.col) * offset.col +
    (cell.row + offset.row - ISLAND_CENTRE.row) * offset.row
  );
}

function pickWaterfalls(
  random: () => number,
  blocked: ReadonlySet<string>,
): WaterfallSpot[] {
  const keepClear = new Set<string>([
    ...cellsNear(pathAndBridgeCells(), WATERFALL_MARGIN),
    ...cellsNear(
      STATIONS.map((station) => station.cell),
      WATERFALL_MARGIN,
    ),
    ...blocked,
  ]);

  const picked: WaterfallSpot[] = [];
  const pickedKeys = new Set<string>();
  for (const spot of shuffle(waterfallCandidates(), random)) {
    if (keepClear.has(cellKey(spot.cell))) {
      continue;
    }
    const tooClose = picked.some(
      (other) => euclidean(other.cell, spot.cell) < WATERFALL_SPACING,
    );
    if (tooClose || !keepsIslandConnected(pickedKeys, spot.cell)) {
      continue;
    }
    picked.push(spot);
    pickedKeys.add(cellKey(spot.cell));
    if (picked.length === WATERFALL_COUNT) {
      break;
    }
  }
  return picked;
}

function pickTrees(
  random: () => number,
  blocked: ReadonlySet<string>,
): Cell[] {
  const keepClear = new Set<string>([
    ...cellsNear(pathAndBridgeCells(), TREE_PATH_MARGIN),
    ...cellsNear(
      STATIONS.map((station) => station.cell),
      TREE_STATION_MARGIN,
    ),
    ...cellsNear([SPAWN_CELL], TREE_SPAWN_MARGIN),
    ...blocked,
  ]);

  const candidates = cellsOfType('grass').filter(
    (cell) => !keepClear.has(cellKey(cell)),
  );

  const picked: Cell[] = [];
  const pickedKeys = new Set<string>();
  for (const cell of shuffle(candidates, random)) {
    const tooClose = picked.some(
      (other) => chebyshev(other, cell) < TREE_SPACING,
    );
    if (tooClose || !keepsIslandConnected(pickedKeys, cell)) {
      continue;
    }
    picked.push(cell);
    pickedKeys.add(cellKey(cell));
    if (picked.length === TREE_COUNT) {
      break;
    }
  }
  return picked;
}

function pickSmallCells(
  random: () => number,
  count: number,
  blocked: ReadonlySet<string>,
  perCell: Map<string, number>,
): Cell[] {
  const keepClear = new Set<string>([
    ...cellsNear(
      STATIONS.map((station) => station.cell),
      SMALL_STATION_MARGIN,
    ),
    ...cellsNear([SPAWN_CELL], 0),
    ...blocked,
  ]);

  const picked: Cell[] = [];
  for (const cell of shuffle(cellsOfType('grass'), random)) {
    const key = cellKey(cell);
    if (keepClear.has(key) || (perCell.get(key) ?? 0) >= SMALL_PER_CELL) {
      continue;
    }
    perCell.set(key, (perCell.get(key) ?? 0) + 1);
    picked.push(cell);
    if (picked.length === count) {
      break;
    }
  }
  return picked;
}

/**
 * True when blocking `candidate` still leaves every walkable cell connected
 * to the spawn. Rejecting cutting cells keeps paths and pockets open.
 */
function keepsIslandConnected(
  blocked: ReadonlySet<string>,
  candidate: Cell,
): boolean {
  const blockedNext = new Set(blocked);
  blockedNext.add(cellKey(candidate));

  const reachable = new Set<string>([cellKey(SPAWN_CELL)]);
  const queue: Cell[] = [SPAWN_CELL];
  while (queue.length > 0) {
    const cell = queue.pop()!;
    for (const neighbour of [
      { col: cell.col - 1, row: cell.row },
      { col: cell.col + 1, row: cell.row },
      { col: cell.col, row: cell.row - 1 },
      { col: cell.col, row: cell.row + 1 },
    ]) {
      const key = cellKey(neighbour);
      if (
        reachable.has(key) ||
        blockedNext.has(key) ||
        !isWalkableType(cellTypeAt(neighbour))
      ) {
        continue;
      }
      reachable.add(key);
      queue.push(neighbour);
    }
  }

  for (const cell of cellsOfType('grass')) {
    const key = cellKey(cell);
    if (!blockedNext.has(key) && !reachable.has(key)) {
      return false;
    }
  }
  return true;
}

export function createDecorationLayout(
  seed = DECORATION_SEED,
): DecorationLayout {
  const random = createSeededRandom(seed);

  const waterfalls = pickWaterfalls(random, new Set());
  const waterfallKeys = new Set(waterfalls.map((spot) => cellKey(spot.cell)));
  const trees = pickTrees(random, waterfallKeys);
  const blockedKeys = new Set<string>([
    ...waterfallKeys,
    ...trees.map(cellKey),
  ]);

  const props: PropPlacement[] = [];
  for (const cell of trees) {
    props.push(makePlacement('tree', cell, random));
  }

  const kinds: readonly { kind: PropKind; count: number }[] = [
    { kind: 'rock', count: ROCK_COUNT },
    { kind: 'bush', count: BUSH_COUNT },
    { kind: 'grass', count: GRASS_TUFT_COUNT },
    { kind: 'flower', count: FLOWER_COUNT },
  ];
  const perCell = new Map<string, number>();
  for (const { kind, count } of kinds) {
    for (const cell of pickSmallCells(random, count, blockedKeys, perCell)) {
      props.push(makePlacement(kind, cell, random));
    }
  }

  return {
    props,
    waterfalls,
    blockedCells: [
      ...trees.map((cell) => ({ col: cell.col, row: cell.row })),
      ...waterfalls.map((spot) => ({
        col: spot.cell.col,
        row: spot.cell.row,
      })),
    ],
  };
}

export const DECORATION_LAYOUT: DecorationLayout =
  createDecorationLayout();

const BLOCKED_KEYS = new Set(DECORATION_LAYOUT.blockedCells.map(cellKey));

/** True when a cell holds a tree or a waterfall pool. */
export function isDecorationBlocked(cell: Cell): boolean {
  return BLOCKED_KEYS.has(cellKey(cell));
}
