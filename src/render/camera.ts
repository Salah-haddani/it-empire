import * as THREE from 'three';

const OFFSET = new THREE.Vector3(0, 13, 11);
const LOOK_HEIGHT = 0.5;

export function createCamera(aspect: number): THREE.PerspectiveCamera {
  return new THREE.PerspectiveCamera(45, aspect, 0.1, 200);
}

/** Keeps the camera at a fixed angle, following the character on the ground. */
export function followCharacter(
  camera: THREE.PerspectiveCamera,
  x: number,
  z: number,
): void {
  camera.position.set(x + OFFSET.x, OFFSET.y, z + OFFSET.z);
  camera.lookAt(x, LOOK_HEIGHT, z);
}
