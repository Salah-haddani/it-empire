export type FallbackShape = 'box' | 'capsule' | 'cone';
export type FallbackColor =
  | 'grass'
  | 'grassDark'
  | 'rock'
  | 'techGlow'
  | 'stationHardware'
  | 'stationSoftware'
  | 'stationNetworks';

export interface ModelEntry {
  readonly url: string;
  /** Extra files the model fetches, relative to the same base URL. */
  readonly sidecars: readonly string[];
  readonly rigged: boolean;
  readonly fallback: {
    readonly shape: FallbackShape;
    readonly color: FallbackColor;
  };
}

/** Bump when replacing files without changing their URLs. */
export const MODEL_CACHE_VERSION = 2;

export const MODEL_MANIFEST = {
  'adventurer.knight': {
    url: '/models/adventurers/Knight.glb',
    sidecars: [],
    rigged: true,
    fallback: { shape: 'capsule', color: 'techGlow' },
  },
  'adventurer.barbarian': {
    url: '/models/adventurers/Barbarian.glb',
    sidecars: [],
    rigged: true,
    fallback: { shape: 'capsule', color: 'techGlow' },
  },
  'adventurer.ranger': {
    url: '/models/adventurers/Ranger.glb',
    sidecars: [],
    rigged: true,
    fallback: { shape: 'capsule', color: 'techGlow' },
  },
  'adventurer.rogue': {
    url: '/models/adventurers/Rogue.glb',
    sidecars: [],
    rigged: true,
    fallback: { shape: 'capsule', color: 'techGlow' },
  },
  // Clip-only entries: read through getClips, never getModel, so their
  // fallback shape is never built.
  'adventurer.animations.general': {
    url: '/models/adventurers/Rig_Medium_General.glb',
    sidecars: [],
    rigged: true,
    fallback: { shape: 'capsule', color: 'techGlow' },
  },
  'adventurer.animations.movement': {
    url: '/models/adventurers/Rig_Medium_MovementBasic.glb',
    sidecars: [],
    rigged: true,
    fallback: { shape: 'capsule', color: 'techGlow' },
  },
  'nature.flower.a': {
    url: '/models/flowers/flower_redA.glb',
    sidecars: [],
    rigged: false,
    fallback: { shape: 'cone', color: 'grass' },
  },
  'nature.tree.a': {
    url: '/models/forest/Tree_1_A_Color1.gltf',
    sidecars: [
      '/models/forest/Tree_1_A_Color1.bin',
      '/models/forest/forest_texture.png',
    ],
    rigged: false,
    fallback: { shape: 'cone', color: 'grassDark' },
  },
  'nature.rock.a': {
    url: '/models/forest/Rock_1_A_Color1.gltf',
    sidecars: [
      '/models/forest/Rock_1_A_Color1.bin',
      '/models/forest/forest_texture.png',
    ],
    rigged: false,
    fallback: { shape: 'box', color: 'rock' },
  },
  'nature.bush.a': {
    url: '/models/forest/Bush_1_A_Color1.gltf',
    sidecars: [
      '/models/forest/Bush_1_A_Color1.bin',
      '/models/forest/forest_texture.png',
    ],
    rigged: false,
    fallback: { shape: 'box', color: 'grass' },
  },
  'nature.grass.a': {
    url: '/models/forest/Grass_1_A_Color1.gltf',
    sidecars: [
      '/models/forest/Grass_1_A_Color1.bin',
      '/models/forest/forest_texture.png',
    ],
    rigged: false,
    fallback: { shape: 'cone', color: 'grass' },
  },
  'station.hardware.workshop': {
    url: '/models/stations/machine-fortified.glb',
    sidecars: ['/models/stations/Textures/colormap.png'],
    rigged: false,
    fallback: { shape: 'box', color: 'stationHardware' },
  },
  'station.software.tower': {
    url: '/models/stations/hopper-high-square.glb',
    sidecars: ['/models/stations/Textures/colormap.png'],
    rigged: false,
    fallback: { shape: 'box', color: 'stationSoftware' },
  },
  'station.software.screen': {
    url: '/models/stations/screen-panel-small.glb',
    sidecars: ['/models/stations/Textures/colormap.png'],
    rigged: false,
    fallback: { shape: 'box', color: 'stationSoftware' },
  },
  'station.networks.antenna': {
    url: '/models/stations/satelliteDish_detailed.glb',
    sidecars: [],
    rigged: false,
    fallback: { shape: 'cone', color: 'stationNetworks' },
  },
} as const satisfies Record<string, ModelEntry>;

export type ModelId = keyof typeof MODEL_MANIFEST;

export const MODEL_IDS = Object.keys(MODEL_MANIFEST) as ModelId[];
