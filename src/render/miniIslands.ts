import * as THREE from 'three';
import {
  createMiniIslandLayout,
  MINI_ISLAND_BOB_AMPLITUDE,
  MINI_ISLAND_BOB_SPEED,
  type MiniIslandPlacement,
} from '../game/floatingIslands';
import { theme } from './theme';
import { mergeParts, paintVertices } from './vertexColors';

export interface MiniIslandsView {
  mesh: THREE.InstancedMesh;
  update(deltaSeconds: number): void;
}

/** One chunky mini island: grass cap, dirt belly, rock tip pointing down. */
function createIslandGeometry(): THREE.BufferGeometry {
  const parts = [
    paintVertices(
      new THREE.IcosahedronGeometry(1.15, 0)
        .scale(1, 0.35, 1)
        .translate(0, 0.05, 0),
      theme.grass,
    ),
    paintVertices(
      new THREE.IcosahedronGeometry(1, 0)
        .scale(1, 0.45, 1)
        .translate(0, -0.35, 0),
      theme.dirt,
    ),
    paintVertices(
      // The cone is indexed; the icosahedra are not. Match them to merge.
      new THREE.ConeGeometry(0.62, 1.5, 6)
        .toNonIndexed()
        .rotateX(Math.PI)
        .translate(0, -1, 0),
      theme.rock,
    ),
  ];
  return mergeParts(parts);
}

/** Background islands floating around the kingdom, bobbing slowly. */
export function createMiniIslands(
  options: { motion: boolean },
): MiniIslandsView {
  const layout = createMiniIslandLayout();
  const mesh = new THREE.InstancedMesh(
    createIslandGeometry(),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.95,
    }),
    layout.length,
  );
  mesh.name = 'mini-islands';
  mesh.frustumCulled = false;

  applyMatrices(mesh, layout, 0);

  let elapsed = 0;
  return {
    mesh,
    update(deltaSeconds: number): void {
      if (!options.motion) {
        return;
      }
      elapsed += deltaSeconds;
      applyMatrices(mesh, layout, elapsed);
    },
  };
}

function applyMatrices(
  mesh: THREE.InstancedMesh,
  layout: readonly MiniIslandPlacement[],
  elapsed: number,
): void {
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  layout.forEach((island, index) => {
    const bob =
      Math.sin(elapsed * MINI_ISLAND_BOB_SPEED + island.bobPhase) *
      MINI_ISLAND_BOB_AMPLITUDE;
    position.set(island.x, island.y + bob, island.z);
    quaternion.setFromAxisAngle(up, island.rotation);
    scale.setScalar(island.scale);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(index, matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}
