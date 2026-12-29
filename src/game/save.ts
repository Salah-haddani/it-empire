import { createWallet } from './coins';
import type { Wallet } from './coins';
import { STATIONS } from './stations';

export const SAVE_VERSION = 1;

interface SaveData {
  version: number;
  coins: number;
  rewardedStationIds: string[];
}

const KNOWN_STATION_IDS = new Set(STATIONS.map((station) => station.id));

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function encodeWallet(wallet: Wallet): string {
  const data: SaveData = {
    version: SAVE_VERSION,
    coins: wallet.coins,
    rewardedStationIds: [...wallet.rewardedStationIds],
  };
  return JSON.stringify(data);
}

export function decodeWallet(raw: string): Wallet {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return createWallet();
  }

  return walletFromSaveData(parsed);
}

function walletFromSaveData(value: unknown): Wallet {
  if (!isObject(value) || value.version !== SAVE_VERSION) {
    return createWallet();
  }

  const { coins, rewardedStationIds } = value;
  if (typeof coins !== 'number' || !Number.isInteger(coins) || coins < 0) {
    return createWallet();
  }

  if (!Array.isArray(rewardedStationIds)) {
    return createWallet();
  }

  const uniqueIds: string[] = [];
  for (const id of rewardedStationIds) {
    if (typeof id !== 'string' || !KNOWN_STATION_IDS.has(id)) {
      return createWallet();
    }
    if (!uniqueIds.includes(id)) {
      uniqueIds.push(id);
    }
  }

  return { coins, rewardedStationIds: uniqueIds };
}
