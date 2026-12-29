import {
  isQualityLevel,
  pickQuality,
  type QualityLevel,
} from '../game/quality';

const STORAGE_KEY = 'it-empire.quality';

function detectQuality(): QualityLevel {
  return pickQuality({
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    screenWidth: window.screen.width,
    hardwareConcurrency: navigator.hardwareConcurrency ?? 0,
  });
}

export function saveQuality(level: QualityLevel): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, level);
  } catch {
    // Storage unavailable; the picked level still applies in memory.
  }
}

export function loadQuality(): QualityLevel {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isQualityLevel(stored)) {
      return stored;
    }
  } catch {
    // Storage unavailable; fall through to auto-pick.
  }
  const picked = detectQuality();
  saveQuality(picked);
  return picked;
}
