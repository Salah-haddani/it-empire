/** Palette from docs/ART.md plus scene colors mapped onto it. */
const palette = {
  skyTop: '#2b3a8f',
  skyMiddle: '#7aa7f0',
  skyHorizon: '#ffd9a8',
  grass: '#7ccf6b',
  grassDark: '#5fb45c',
  dirt: '#a8714a',
  rock: '#6d6a8a',
  water: '#3fc7d9',
  techGlow: '#35f2e0',
  coin: '#ffcc33',
  success: '#4ade80',
  error: '#fb7185',
  stationHardware: '#ff8a3d',
  stationSoftware: '#a78bfa',
  stationNetworks: '#35f2e0',
  white: '#ffffff',
} as const;

export const theme = {
  ...palette,
  sceneBackground: palette.skyMiddle,
  sunLight: palette.skyHorizon, // warm golden-hour sun
  skyLight: palette.skyMiddle, // cool blue fill from above
  groundLight: palette.dirt, // warm bounce from below
  cloud: palette.white,
  fogColor: palette.skyHorizon,
  ground: palette.grass,
  gridMajor: palette.grassDark,
  gridMinor: palette.dirt,
  obstacle: palette.rock,
  characterBody: palette.techGlow,
  characterAccent: palette.coin,
  buildingBox: palette.skyTop,
  buildingWall: palette.dirt,
  stationRing: palette.techGlow,
  stationBeacon: palette.coin,
  targetMarker: palette.stationHardware,
} as const;
