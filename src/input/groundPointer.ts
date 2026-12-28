import * as THREE from 'three';

export type GroundPoint = { x: number; z: number };

/**
 * Calls `onGround` with the ground position for mouse clicks and taps on the
 * ground. Clicks blocked by an obstacle are ignored.
 */
export function onGroundPointer(
  element: HTMLElement,
  camera: THREE.PerspectiveCamera,
  ground: THREE.Object3D,
  onGround: (point: GroundPoint) => void,
  obstacles: THREE.Object3D[] = [],
): void {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    const rect = element.getBoundingClientRect();
    ndc.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );

    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects([ground, ...obstacles], false)[0];
    if (!hit || hit.object !== ground) {
      return;
    }

    onGround({ x: hit.point.x, z: hit.point.z });
  });
}
