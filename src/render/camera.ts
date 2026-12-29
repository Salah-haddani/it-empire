import * as THREE from 'three';
import { cameraPose } from '../game/camera';
import type { CameraState } from '../game/camera';

export function createCamera(aspect: number): THREE.PerspectiveCamera {
  return new THREE.PerspectiveCamera(45, aspect, 0.1, 200);
}

/** Places the camera around the character at the given orbit pose. */
export function applyCamera(
  camera: THREE.PerspectiveCamera,
  state: CameraState,
  x: number,
  z: number,
): void {
  const pose = cameraPose(state, x, z);
  camera.position.set(pose.position.x, pose.position.y, pose.position.z);
  camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
}
