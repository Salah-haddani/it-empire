import * as THREE from 'three';
import { CELL_SIZE, cellToWorld } from '../game/grid';
import type { Cell } from '../game/grid';
import { cellsOfType } from '../game/mapData';
import type { PickTarget } from '../input/groundPointer';
import { theme } from './theme';
import { createWaterView, type WaterView } from './water';

export interface World {
  group: THREE.Group;
  /** Tile meshes with their cells, for pointer picking. */
  pickTargets: readonly PickTarget[];
  /** Animated water tiles and the rim waterfalls. */
  water: WaterView;
}

/** Void cells show the sky, so they are the only cell type without tiles. */
const TILE_TYPES = ['grass', 'path', 'bridge', 'water', 'rock'] as const;
type TileType = (typeof TILE_TYPES)[number];

interface TileStyle {
  /** Height of the tile's top face; walkable tiles share the land height. */
  top: number;
  /** Height of the tile's underside. */
  bottom: number;
  /** Tile colors, alternated in a checkerboard when there are two. */
  colors: readonly string[];
  roughness: number;
  castShadow: boolean;
  receiveShadow: boolean;
}

const LAND_BOTTOM = -0.3;

const TILE_STYLES: Record<TileType, TileStyle> = {
  grass: {
    top: 0,
    bottom: LAND_BOTTOM,
    colors: [theme.grass, theme.grassDark],
    roughness: 0.9,
    castShadow: false,
    receiveShadow: true,
  },
  path: {
    top: 0,
    bottom: LAND_BOTTOM,
    colors: [theme.path],
    roughness: 0.9,
    castShadow: false,
    receiveShadow: true,
  },
  // Bridges are planks raised just above the water they cross.
  bridge: {
    top: 0.02,
    bottom: -0.2,
    colors: [theme.bridge],
    roughness: 0.85,
    castShadow: false,
    receiveShadow: true,
  },
  water: {
    top: -0.18,
    bottom: -0.3,
    colors: [theme.water],
    roughness: 0.35,
    castShadow: false,
    receiveShadow: false,
  },
  rock: {
    top: 0.6,
    bottom: LAND_BOTTOM,
    colors: [theme.rock],
    roughness: 0.85,
    castShadow: true,
    receiveShadow: true,
  },
};

/** One instanced box mesh holding every tile of a cell type. */
function createTiles(
  type: TileType,
  cells: readonly Cell[],
  material: THREE.Material,
): THREE.InstancedMesh {
  const style = TILE_STYLES[type];
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(CELL_SIZE, style.top - style.bottom, CELL_SIZE),
    // Instance colors carry the tile color, so the material stays white.
    material,
    cells.length,
  );
  mesh.name = `tiles-${type}`;
  mesh.castShadow = style.castShadow;
  mesh.receiveShadow = style.receiveShadow;

  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  cells.forEach((cell, index) => {
    const position = cellToWorld(cell);
    matrix.makeTranslation(
      position.x,
      (style.top + style.bottom) / 2,
      position.z,
    );
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(
      index,
      color.set(style.colors[(cell.col + cell.row) % style.colors.length]),
    );
  });
  if (mesh.instanceColor !== null) {
    mesh.instanceColor.needsUpdate = true;
  }
  return mesh;
}

/**
 * The island as flat colored tiles: one instanced mesh per cell type. Water
 * tiles share the animated water material; the rest stay plain.
 */
export function createWorld(options: { motion: boolean }): World {
  const group = new THREE.Group();
  const pickTargets: PickTarget[] = [];
  const water = createWaterView(options);

  for (const type of TILE_TYPES) {
    const cells = cellsOfType(type);
    const material =
      type === 'water'
        ? water.tileMaterial
        : new THREE.MeshStandardMaterial({
            color: theme.white,
            roughness: TILE_STYLES[type].roughness,
          });
    const mesh = createTiles(type, cells, material);
    group.add(mesh);
    pickTargets.push({ object: mesh, cells });
  }

  return { group, pickTargets, water };
}
