import * as THREE from 'three';
import { wallLinkMask, type WallLinks } from '../game/wallLinks';
import { theme } from './theme';
import { mergeParts, paintVertices } from './vertexColors';

export interface BuildingOccluderShape {
  readonly radius: number;
  readonly height: number;
}

export const BOX_OCCLUDER: BuildingOccluderShape = {
  radius: 0.52,
  height: 0.95,
};

export const WALL_OCCLUDER: BuildingOccluderShape = {
  radius: 0.5,
  height: 0.58,
};

export const BOX_LABEL_Y = 1.28;
export const WALL_LABEL_Y = 0.88;

/** N=1, E=2, S=4, W=8 from wallLinkMask. */
const MASK_NORTH = 1;
const MASK_EAST = 2;
const MASK_SOUTH = 4;
const MASK_WEST = 8;

let boxBody: THREE.BufferGeometry | null = null;
let boxLights: THREE.BufferGeometry | null = null;
const wallGeometries = new Map<number, THREE.BufferGeometry>();

function coloredBox(
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  color: THREE.ColorRepresentation,
): THREE.BufferGeometry {
  return paintVertices(
    new THREE.BoxGeometry(width, height, depth).translate(x, y, z),
    color,
  );
}

/** Chunky server house body: stone plinth, dark walls, roof and rack panel. */
export function boxBodyGeometry(): THREE.BufferGeometry {
  if (boxBody !== null) {
    return boxBody;
  }
  const parts: THREE.BufferGeometry[] = [
    coloredBox(0.82, 0.12, 0.82, 0, 0.06, 0, theme.rock),
    coloredBox(0.7, 0.46, 0.7, 0, 0.35, 0, theme.skyTop),
    paintVertices(
      new THREE.ConeGeometry(0.66, 0.24, 4)
        .rotateY(Math.PI / 4)
        .translate(0, 0.7, 0),
      theme.rock,
    ),
    coloredBox(0.34, 0.28, 0.04, 0, 0.35, 0.35, theme.skyMiddle),
    paintVertices(
      new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6).translate(
        0,
        0.94,
        0,
      ),
      theme.rock,
    ),
  ];
  boxBody = mergeParts(parts);
  return boxBody;
}

/** Glowing rack slots, side windows and the roof beacon. */
export function boxLightsGeometry(): THREE.BufferGeometry {
  if (boxLights !== null) {
    return boxLights;
  }
  const parts: THREE.BufferGeometry[] = [
    coloredBox(0.24, 0.045, 0.02, 0, 0.42, 0.37, theme.techGlow),
    coloredBox(0.24, 0.045, 0.02, 0, 0.35, 0.37, theme.coin),
    coloredBox(0.24, 0.045, 0.02, 0, 0.28, 0.37, theme.techGlow),
    coloredBox(0.02, 0.12, 0.18, 0.355, 0.36, -0.02, theme.techGlow),
    coloredBox(0.02, 0.12, 0.18, -0.355, 0.36, -0.02, theme.techGlow),
    coloredBox(0.075, 0.075, 0.075, 0, 1.09, 0, theme.coin),
  ];
  boxLights = mergeParts(parts);
  return boxLights;
}

function wallArm(
  alongZ: boolean,
  sign: 1 | -1,
): THREE.BufferGeometry[] {
  const center = 0.34 * sign;
  const beam = alongZ
    ? coloredBox(0.22, 0.3, 0.32, 0, 0.19, center, theme.dirt)
    : coloredBox(0.32, 0.3, 0.22, center, 0.19, 0, theme.dirt);
  const cap = alongZ
    ? coloredBox(0.3, 0.08, 0.32, 0, 0.38, center, theme.rock)
    : coloredBox(0.32, 0.08, 0.3, center, 0.38, 0, theme.rock);
  return [beam, cap];
}

/**
 * Wall piece with connector arms for its linked neighbors. All 16 neighbour
 * masks are cached so link changes only swap geometry.
 */
export function wallGeometry(mask: number): THREE.BufferGeometry {
  const cached = wallGeometries.get(mask);
  if (cached !== undefined) {
    return cached;
  }

  const parts: THREE.BufferGeometry[] = [
    coloredBox(0.52, 0.08, 0.52, 0, 0.04, 0, theme.rock),
    coloredBox(0.44, 0.46, 0.44, 0, 0.23, 0, theme.dirt),
    coloredBox(0.46, 0.045, 0.46, 0, 0.41, 0, theme.techGlow),
    coloredBox(0.56, 0.1, 0.56, 0, 0.51, 0, theme.rock),
  ];

  if (mask & MASK_NORTH) {
    parts.push(...wallArm(true, -1));
  }
  if (mask & MASK_EAST) {
    parts.push(...wallArm(false, 1));
  }
  if (mask & MASK_SOUTH) {
    parts.push(...wallArm(true, 1));
  }
  if (mask & MASK_WEST) {
    parts.push(...wallArm(false, -1));
  }

  const geometry = mergeParts(parts);
  wallGeometries.set(mask, geometry);
  return geometry;
}

export function wallGeometryForLinks(links: WallLinks): THREE.BufferGeometry {
  return wallGeometry(wallLinkMask(links));
}
