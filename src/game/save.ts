import {
  MAX_BUILDING_NAME_LENGTH,
  type Building,
  type BuildingKind,
} from './buildings';
import { createWallet, type Wallet } from './coins';
import { cellKey, DEFAULT_MAP, inBounds, isBlocked } from './grid';
import type { Cell } from './grid';
import {
  createSkinState,
  DEFAULT_SKIN_ID,
  isKnownSkinId,
  type SkinState,
} from './skins';
import { STATIONS, stationAtCell } from './stations';

export const SAVE_VERSION = 4;
const LEGACY_WALLET_VERSION = 1;
const LEGACY_BUILDINGS_VERSION = 2;
const LEGACY_NAMES_VERSION = 3;

export interface SaveState {
  readonly wallet: Wallet;
  readonly buildings: readonly Building[];
  readonly skins: SkinState;
}

export function createSaveState(): SaveState {
  return {
    wallet: createWallet(),
    buildings: [],
    skins: createSkinState(),
  };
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

function readName(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_BUILDING_NAME_LENGTH ||
    trimmed !== value
  ) {
    return null;
  }
  return trimmed;
}

function readBuildings(
  value: unknown,
  allowNames: boolean,
): Building[] | null {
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
    const { id, kind, cell, name } = item;
    if (typeof id !== 'string' || id.trim().length === 0 || ids.has(id)) {
      return null;
    }
    const buildingKind = readKind(kind);
    const buildingCell = readCell(cell);
    if (buildingKind === null || buildingCell === null) {
      return null;
    }
    let buildingName: string | undefined;
    if (allowNames && name !== undefined) {
      const parsedName = readName(name);
      if (parsedName === null) {
        return null;
      }
      buildingName = parsedName;
    }
    const key = cellKey(buildingCell);
    if (cells.has(key)) {
      return null;
    }

    ids.add(id);
    cells.add(key);
    buildings.push(
      buildingName === undefined
        ? { id, kind: buildingKind, cell: buildingCell }
        : { id, kind: buildingKind, cell: buildingCell, name: buildingName },
    );
  }

  return buildings;
}

function readSkins(value: unknown): SkinState | null {
  if (!isObject(value)) {
    return null;
  }
  const { ownedSkinIds, equippedSkinId } = value;
  if (!Array.isArray(ownedSkinIds) || typeof equippedSkinId !== 'string') {
    return null;
  }

  const owned: string[] = [];
  for (const id of ownedSkinIds) {
    if (
      typeof id !== 'string' ||
      !isKnownSkinId(id) ||
      owned.includes(id)
    ) {
      return null;
    }
    owned.push(id);
  }

  if (
    !owned.includes(DEFAULT_SKIN_ID) ||
    !isKnownSkinId(equippedSkinId) ||
    !owned.includes(equippedSkinId)
  ) {
    return null;
  }

  return { ownedSkinIds: owned, equippedSkinId };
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
      ...(building.name ? { name: building.name } : {}),
    })),
    skins: {
      ownedSkinIds: [...state.skins.ownedSkinIds],
      equippedSkinId: state.skins.equippedSkinId,
    },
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
    return wallet === null
      ? createSaveState()
      : { wallet, buildings: [], skins: createSkinState() };
  }

  if (parsed.version === LEGACY_BUILDINGS_VERSION) {
    const wallet = readWallet(parsed);
    const buildings = readBuildings(parsed.buildings, false);
    if (wallet === null || buildings === null) {
      return createSaveState();
    }
    return { wallet, buildings, skins: createSkinState() };
  }

  if (parsed.version === LEGACY_NAMES_VERSION) {
    const wallet = readWallet(parsed);
    const buildings = readBuildings(parsed.buildings, true);
    if (wallet === null || buildings === null) {
      return createSaveState();
    }
    return { wallet, buildings, skins: createSkinState() };
  }

  if (parsed.version !== SAVE_VERSION) {
    return createSaveState();
  }

  const wallet = readWallet(parsed);
  const buildings = readBuildings(parsed.buildings, true);
  const skins = readSkins(parsed.skins);
  if (wallet === null || buildings === null || skins === null) {
    return createSaveState();
  }

  return { wallet, buildings, skins };
}
