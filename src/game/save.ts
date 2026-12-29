import type { Building, BuildingKind } from './buildings';
import { createWallet, type Wallet } from './coins';
import { cellKey, DEFAULT_MAP, inBounds, isBlocked } from './grid';
import type { Cell } from './grid';
import { STATIONS, stationAtCell } from './stations';

export const SAVE_VERSION = 2;
const LEGACY_WALLET_VERSION = 1;

export interface SaveState {
  readonly wallet: Wallet;
  readonly buildings: readonly Building[];
}

export function createSaveState(): SaveState {
  return { wallet: createWallet(), buildings: [] };
}

const KNOWN_STATION_IDS = new Set(STATIONS.map((station) => station.id));

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readWallet(value: Record<string, unknown>): Wallet | null {
  const { coins, rewardedStationIds } = value;
  if (typeof coins !== 'number' || !Number.isInteger(coins) || coins < 0) {
    return null;
  }

  if (!Array.isArray(rewardedStationIds)) {
    return null;
  }

  const uniqueIds: string[] = [];
  for (const id of rewardedStationIds) {
    if (typeof id !== 'string' || !KNOWN_STATION_IDS.has(id)) {
      return null;
    }
    if (!uniqueIds.includes(id)) {
      uniqueIds.push(id);
    }
  }

  return { coins, rewardedStationIds: uniqueIds };
}

function readCell(value: unknown): Cell | null {
  if (!isObject(value)) {
    return null;
  }
  const { col, row } = value;
  if (
    typeof col !== 'number' ||
    typeof row !== 'number' ||
    !Number.isInteger(col) ||
    !Number.isInteger(row)
  ) {
    return null;
  }

  const cell = { col, row };
  if (
    !inBounds(cell) ||
    isBlocked(DEFAULT_MAP, cell) ||
    stationAtCell(cell) !== null
  ) {
    return null;
  }
  return cell;
}

function readKind(value: unknown): BuildingKind | null {
  return value === 'box' || value === 'wall' ? value : null;
}

function readBuildings(value: unknown): Building[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const ids = new Set<string>();
  const cells = new Set<string>();
  const buildings: Building[] = [];

  for (const item of value) {
    if (!isObject(item)) {
      return null;
    }
    const { id, kind, cell } = item;
    if (typeof id !== 'string' || id.trim().length === 0 || ids.has(id)) {
      return null;
    }
    const buildingKind = readKind(kind);
    const buildingCell = readCell(cell);
    if (buildingKind === null || buildingCell === null) {
      return null;
    }
    const key = cellKey(buildingCell);
    if (cells.has(key)) {
      return null;
    }

    ids.add(id);
    cells.add(key);
    buildings.push({ id, kind: buildingKind, cell: buildingCell });
  }

  return buildings;
}

export function encodeSave(state: SaveState): string {
  return JSON.stringify({
    version: SAVE_VERSION,
    coins: state.wallet.coins,
    rewardedStationIds: [...state.wallet.rewardedStationIds],
    buildings: state.buildings.map((building) => ({
      id: building.id,
      kind: building.kind,
      cell: { col: building.cell.col, row: building.cell.row },
    })),
  });
}

export function decodeSave(raw: string): SaveState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return createSaveState();
  }

  if (!isObject(parsed)) {
    return createSaveState();
  }

  if (parsed.version === LEGACY_WALLET_VERSION) {
    const wallet = readWallet(parsed);
    return wallet === null ? createSaveState() : { wallet, buildings: [] };
  }

  if (parsed.version !== SAVE_VERSION) {
    return createSaveState();
  }

  const wallet = readWallet(parsed);
  const buildings = readBuildings(parsed.buildings);
  if (wallet === null || buildings === null) {
    return createSaveState();
  }

  return { wallet, buildings };
}
