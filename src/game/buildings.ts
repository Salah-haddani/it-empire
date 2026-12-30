import type { Wallet } from './coins';
import { cellKey, createGridMap, inBounds } from './grid';
import type { Cell, GridMap } from './grid';
import { DECORATION_LAYOUT, isDecorationBlocked } from './decorations';
import { cellTypeAt, ISLAND_MAP, isBuildableType } from './mapData';
import { stationAtCell } from './stations';

export type BuildingKind = 'box' | 'wall';

export interface Building {
  readonly id: string;
  readonly kind: BuildingKind;
  readonly cell: Cell;
  readonly name?: string;
}

export const IT_BOX_COST = 20;
export const WALL_COST = 5;
export const MAX_BUILDING_NAME_LENGTH = 24;

export const DEFAULT_BUILDING_LABELS: Readonly<Record<BuildingKind, string>> = {
  box: 'IT box',
  wall: 'Wall',
};

export function buildingLabel(building: Building): string {
  return building.name ?? DEFAULT_BUILDING_LABELS[building.kind];
}

export const BUILDING_COSTS: Readonly<Record<BuildingKind, number>> = {
  box: IT_BOX_COST,
  wall: WALL_COST,
};

export const BUILDING_REFUNDS: Readonly<Record<BuildingKind, number>> = {
  box: Math.floor(IT_BOX_COST / 2),
  wall: Math.floor(WALL_COST / 2),
};

export function refundForKind(kind: BuildingKind): number {
  return BUILDING_REFUNDS[kind];
}

export type PlacementFailure =
  | 'out-of-bounds'
  | 'blocked'
  | 'station'
  | 'character'
  | 'occupied'
  | 'not-enough-coins';

export type PlacementResult =
  | {
      readonly ok: true;
      readonly buildings: Building[];
      readonly wallet: Wallet;
      readonly building: Building;
    }
  | {
      readonly ok: false;
      readonly reason: PlacementFailure;
    };

function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
}

export function buildingAtCell(
  buildings: readonly Building[],
  cell: Cell,
): Building | null {
  return (
    buildings.find((building) => sameCell(building.cell, cell)) ?? null
  );
}

export function placementFailure(
  buildings: readonly Building[],
  cell: Cell,
  characterCell: Cell,
): PlacementFailure | null {
  if (!inBounds(cell)) {
    return 'out-of-bounds';
  }
  if (!isBuildableType(cellTypeAt(cell))) {
    return 'blocked';
  }
  // Trees and waterfall pools own their cells like rocks do.
  if (isDecorationBlocked(cell)) {
    return 'blocked';
  }
  if (stationAtCell(cell) !== null) {
    return 'station';
  }
  if (sameCell(cell, characterCell)) {
    return 'character';
  }
  if (buildings.some((building) => sameCell(building.cell, cell))) {
    return 'occupied';
  }
  return null;
}

export function canPlaceBuilding(
  buildings: readonly Building[],
  cell: Cell,
  characterCell: Cell,
): boolean {
  return placementFailure(buildings, cell, characterCell) === null;
}

/**
 * Everything that decides whether a placement preview is valid: cell rules
 * plus whether the wallet can pay for this kind.
 */
export function previewFailure(
  buildings: readonly Building[],
  wallet: Wallet,
  kind: BuildingKind,
  cell: Cell,
  characterCell: Cell,
): PlacementFailure | null {
  const failure = placementFailure(buildings, cell, characterCell);
  if (failure !== null) {
    return failure;
  }
  if (wallet.coins < BUILDING_COSTS[kind]) {
    return 'not-enough-coins';
  }
  return null;
}

function nextBuildingId(buildings: readonly Building[]): string {
  let maxId = 0;
  for (const building of buildings) {
    const match = /^building-(\d+)$/.exec(building.id);
    if (match) {
      maxId = Math.max(maxId, Number(match[1]));
    }
  }

  const existingIds = new Set(buildings.map((building) => building.id));
  let nextId = maxId + 1;
  while (existingIds.has(`building-${nextId}`)) {
    nextId += 1;
  }
  return `building-${nextId}`;
}

export function placeBuilding(
  buildings: readonly Building[],
  wallet: Wallet,
  kind: BuildingKind,
  cell: Cell,
  characterCell: Cell,
): PlacementResult {
  const failure = previewFailure(buildings, wallet, kind, cell, characterCell);
  if (failure !== null) {
    return { ok: false, reason: failure };
  }

  const cost = BUILDING_COSTS[kind];

  const building: Building = {
    id: nextBuildingId(buildings),
    kind,
    cell: { col: cell.col, row: cell.row },
  };

  return {
    ok: true,
    buildings: [...buildings, building],
    wallet: {
      coins: wallet.coins - cost,
      rewardedStationIds: [...wallet.rewardedStationIds],
    },
    building,
  };
}

/** Returns the walkable island map with decorations and buildings on it. */
export function mapWithBuildings(buildings: readonly Building[]): GridMap {
  const blockedCells: Cell[] = [
    ...ISLAND_MAP.blockedCells,
    ...DECORATION_LAYOUT.blockedCells,
  ];
  const seen = new Set(blockedCells.map(cellKey));

  for (const building of buildings) {
    const key = cellKey(building.cell);
    if (!seen.has(key)) {
      seen.add(key);
      blockedCells.push({ col: building.cell.col, row: building.cell.row });
    }
  }

  return createGridMap(blockedCells);
}

export type RemovalFailure = 'not-found';

export type RemovalResult =
  | {
      readonly ok: true;
      readonly buildings: Building[];
      readonly wallet: Wallet;
      readonly building: Building;
    }
  | {
      readonly ok: false;
      readonly reason: RemovalFailure;
    };

export type RenameFailure = 'not-found' | 'invalid-name';

export type RenameResult =
  | {
      readonly ok: true;
      readonly buildings: Building[];
      readonly building: Building;
    }
  | {
      readonly ok: false;
      readonly reason: RenameFailure;
    };

export function renameBuilding(
  buildings: readonly Building[],
  id: string,
  rawName: string,
): RenameResult {
  const building = buildings.find((item) => item.id === id);
  if (!building) {
    return { ok: false, reason: 'not-found' };
  }

  const name = rawName.trim();
  if (name.length > MAX_BUILDING_NAME_LENGTH) {
    return { ok: false, reason: 'invalid-name' };
  }

  const updated: Building =
    name.length === 0
      ? {
          id: building.id,
          kind: building.kind,
          cell: { col: building.cell.col, row: building.cell.row },
        }
      : {
          id: building.id,
          kind: building.kind,
          cell: { col: building.cell.col, row: building.cell.row },
          name,
        };

  return {
    ok: true,
    buildings: buildings.map((item) => (item.id === id ? updated : item)),
    building: updated,
  };
}

export function removeBuilding(
  buildings: readonly Building[],
  wallet: Wallet,
  id: string,
): RemovalResult {
  const building = buildings.find((item) => item.id === id);
  if (!building) {
    return { ok: false, reason: 'not-found' };
  }

  const refund = refundForKind(building.kind);
  return {
    ok: true,
    buildings: buildings.filter((item) => item.id !== id),
    wallet: {
      coins: wallet.coins + refund,
      rewardedStationIds: [...wallet.rewardedStationIds],
    },
    building,
  };
}
