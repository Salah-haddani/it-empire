import * as THREE from 'three';
import type { Building, BuildingKind } from '../game/buildings';
import { CELL_SIZE, cellToWorld } from '../game/grid';
import type { Occluder } from './occlusion';
import { theme } from './theme';

export interface BuildingsView {
  group: THREE.Group;
  add(building: Building): THREE.Mesh;
  remove(id: string): THREE.Mesh | null;
  /** Occlusion data for a placed building, or null if it is gone. */
  occluder(id: string): Occluder | null;
}

interface KindAppearance {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  /** Top of the mesh above the ground, also its full height. */
  top: number;
  /** Horizontal bounding radius used for occlusion checks. */
  radius: number;
}

function createAppearance(): Record<BuildingKind, KindAppearance> {
  const boxWidth = CELL_SIZE * 0.72;
  const boxHeight = CELL_SIZE * 0.72;
  const wallWidth = CELL_SIZE * 0.86;
  const wallHeight = CELL_SIZE * 0.58;
  const wallDepth = CELL_SIZE * 0.3;
  return {
    box: {
      geometry: new THREE.BoxGeometry(boxWidth, boxHeight, boxWidth),
      material: new THREE.MeshStandardMaterial({
        color: theme.buildingBox,
        roughness: 0.65,
      }),
      top: boxHeight,
      radius: Math.hypot(boxWidth, boxWidth) / 2,
    },
    wall: {
      geometry: new THREE.BoxGeometry(wallWidth, wallHeight, wallDepth),
      material: new THREE.MeshStandardMaterial({
        color: theme.buildingWall,
        roughness: 0.75,
      }),
      top: wallHeight,
      radius: Math.hypot(wallWidth, wallDepth) / 2,
    },
  };
}

/** Simple grid-aligned meshes for player-placed IT boxes and walls. */
export function createBuildingsView(): BuildingsView {
  const group = new THREE.Group();
  const appearances = createAppearance();
  const meshes = new Map<string, THREE.Mesh>();
  const occluders = new Map<string, Occluder>();

  return {
    group,
    add(building: Building): THREE.Mesh {
      const appearance = appearances[building.kind];
      const material = appearance.material.clone();
      material.transparent = true;
      const mesh = new THREE.Mesh(appearance.geometry, material);
      const position = cellToWorld(building.cell);
      mesh.position.set(position.x, appearance.top / 2, position.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `building-${building.id}`;
      group.add(mesh);
      meshes.set(building.id, mesh);
      occluders.set(building.id, {
        blocker: {
          id: `building-${building.id}`,
          x: position.x,
          z: position.z,
          radius: appearance.radius,
          height: appearance.top,
        },
        material,
      });
      return mesh;
    },
    remove(id: string): THREE.Mesh | null {
      const mesh = meshes.get(id);
      if (!mesh) {
        return null;
      }
      meshes.delete(id);
      occluders.delete(id);
      group.remove(mesh);
      return mesh;
    },
    occluder(id: string): Occluder | null {
      return occluders.get(id) ?? null;
    },
  };
}
