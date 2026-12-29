import { createWallet } from '../game/coins';
import type { Wallet } from '../game/coins';
import { decodeWallet, encodeWallet } from '../game/save';

const STORAGE_KEY = 'it-empire.save';

export function loadWallet(): Wallet {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? createWallet() : decodeWallet(raw);
  } catch {
    return createWallet();
  }
}

export function saveWallet(wallet: Wallet): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, encodeWallet(wallet));
  } catch {
    // Storage unavailable; keep playing with the in-memory wallet.
  }
}
