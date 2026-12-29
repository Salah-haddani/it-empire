import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  CLOUD_DRIFT_SPEED,
  cloudDriftX,
  createCloudLayout,
} from '../game/sky';
import { theme } from './theme';

export interface CloudsView {
  mesh: THREE.InstancedMesh;
  update(deltaSeconds: number): void;
}

/** One chunky low-poly puff made of three flattened icosahedra. */
function createPuffGeometry(): THREE.BufferGeometry {
  const parts = [
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.IcosahedronGeometry(0.72, 0).translate(-1.05, 0, 0.15),
    new THREE.IcosahedronGeometry(0.8, 0).translate(1, 0, -0.1),
  ];
  const merged = mergeGeometries(parts, false);
  if (merged === null) {
    throw new Error('Cloud puff geometries could not be merged');
  }
  for (const part of parts) {
    part.dispose();
  }
  merged.scale(1, 0.6, 1);
  return merged;
}

/**
 * Instanced clouds drifting slowly below and around the island.
 * With `motion: false` (prefers-reduced-motion) they stay in place.
 */
export function createClouds(options: { motion: boolean }): CloudsView {
  const layout = createCloudLayout();
  const mesh = new THREE.InstancedMesh(
    createPuffGeometry(),
    new THREE.MeshStandardMaterial({
      color: theme.cloud,
      roughness: 1,
      flatShading: true,
    }),
    layout.length,
  );
  mesh.name = 'clouds';
  mesh.frustumCulled = false; // Instances wrap far around the camera.

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let elapsed = 0;

  function applyMatrices(): void {
    for (let i = 0; i < layout.length; i++) {
      const cloud = layout[i];
      const x = options.motion
        ? cloudDriftX(cloud.x, elapsed, CLOUD_DRIFT_SPEED)
        : cloud.x;
      position.set(x, cloud.y, cloud.z);
      quaternion.setFromAxisAngle(up, cloud.rotation);
      scale.setScalar(cloud.scale);
      matrix.compose(position, quaternion, scale);
      mesh.setMatrixAt(i, matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  applyMatrices();

  return {
    mesh,
    update(deltaSeconds: number): void {
      if (!options.motion) {
        return;
      }
      elapsed += deltaSeconds;
      applyMatrices();
    },
  };
}
