import * as THREE from 'three';
import type { CameraPose } from '../game/camera';

export function createCamera(aspect: number): THREE.PerspectiveCamera {
  return new THREE.PerspectiveCamera(45, aspect, 0.1, 200);
}

/** Places the camera at a computed position and look target. */
export function applyPose(
  camera: THREE.PerspectiveCamera,
  pose: CameraPose,
): void {
  camera.position.set(pose.position.x, pose.position.y, pose.position.z);
  camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
}
