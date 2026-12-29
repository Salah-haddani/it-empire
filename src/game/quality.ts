export type QualityLevel = 'low' | 'high';

export interface QualitySettings {
  readonly shadows: boolean;
  readonly particles: boolean;
  readonly maxPixelRatio: number;
}

export interface DeviceInfo {
  readonly coarsePointer: boolean;
  readonly screenWidth: number;
  readonly hardwareConcurrency: number;
}

export const LOW_SCREEN_WIDTH = 768;
export const LOW_CORE_COUNT = 4;

export const QUALITY_SETTINGS: Record<QualityLevel, QualitySettings> = {
  low: { shadows: false, particles: false, maxPixelRatio: 1 },
  high: { shadows: true, particles: true, maxPixelRatio: 2 },
};

export function isQualityLevel(value: unknown): value is QualityLevel {
  return value === 'low' || value === 'high';
}

export function pickQuality(info: DeviceInfo): QualityLevel {
  if (
    info.coarsePointer ||
    info.screenWidth < LOW_SCREEN_WIDTH ||
    info.hardwareConcurrency <= LOW_CORE_COUNT
  ) {
    return 'low';
  }
  return 'high';
}

export function pixelRatioFor(
  quality: QualityLevel,
  devicePixelRatio: number,
): number {
  return Math.min(devicePixelRatio, QUALITY_SETTINGS[quality].maxPixelRatio);
}
