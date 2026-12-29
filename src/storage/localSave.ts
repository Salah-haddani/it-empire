import { createSaveState, decodeSave, encodeSave } from '../game/save';
import type { SaveState } from '../game/save';

const STORAGE_KEY = 'it-empire.save';

export function loadSave(): SaveState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? createSaveState() : decodeSave(raw);
  } catch {
    return createSaveState();
  }
}

export function saveSave(state: SaveState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, encodeSave(state));
  } catch {
    // Storage unavailable; keep playing with the in-memory state.
  }
}
