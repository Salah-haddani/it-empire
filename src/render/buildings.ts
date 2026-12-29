import * as THREE from 'three';
import type { Building, BuildingKind } from '../game/buildings';
import { CELL_SIZE, cellToWorld } from '../game/grid';
import { theme } from './theme';

export interface BuildingsView {
  group: THREE.Group;
  add(building: Building): THREE.Mesh;
  remove(id: string): THREE.Mesh | null;
}

interface KindAppearance {
  geometry: THREE.BufferGeometry;
  material: THREE.MeshStandardMaterial;
  height: number;
}

function createAppearance(): Record<BuildingKind, KindAppearance> {
  return {
    box: {
      geometry: new THREE.BoxGeometry(
        CELL_SIZE * 0.72,
        CELL_SIZE * 0.72,
        CELL_SIZE * 0.72,
      ),
      material: new THREE.MeshStandardMaterial({
        color: theme.buildingBox,
        roughness: 0.65,
      }),
      height: CELL_SIZE * 0.36,
    },
    wall: {
      geometry: new THREE.BoxGeometry(
        CELL_SIZE * 0.86,
        CELL_SIZE * 0.58,
        CELL_SIZE * 0.3,
      ),
      material: new THREE.MeshStandardMaterial({
        color: theme.buildingWall,
        roughness: 0.75,
      }),
      height: CELL_SIZE * 0.29,
    },
  };
}

/** Simple grid-aligned meshes for player-placed IT boxes and walls. */
export function createBuildingsView(): BuildingsView {
  const group = new THREE.Group();
  const appearances = createAppearance();
  const meshes = new Map<string, THREE.Mesh>();

  return {
    group,
    add(building: Building): THREE.Mesh {
      const appearance = appearances[building.kind];
      const mesh = new THREE.Mesh(appearance.geometry, appearance.material);
      const position = cellToWorld(building.cell);
      mesh.position.set(position.x, appearance.height, position.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `building-${building.id}`;
      group.add(mesh);
      meshes.set(building.id, mesh);
      return mesh;
    },
    remove(id: string): THREE.Mesh | null {
      const mesh = meshes.get(id);
      if (!mesh) {
        return null;
      }
      meshes.delete(id);
      group.remove(mesh);
      return mesh;
    },
  };
}
