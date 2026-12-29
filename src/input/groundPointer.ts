import * as THREE from 'three';
import { worldToCell, type Cell } from '../game/grid';

export type GroundPoint = { x: number; z: number };

/** Maximum pointer travel in pixels that still counts as a click or tap. */
const MAX_CLICK_DISTANCE = 6;

/**
 * Calls `onGround` for mouse clicks and single-finger taps on the ground or
 * an obstacle. For ground hits, the second argument is null; for obstacle hits
 * it is the obstacle's cell. Drags and multi-touch gestures are ignored.
 */
export function onGroundPointer(
  element: HTMLElement,
  camera: THREE.PerspectiveCamera,
  ground: THREE.Object3D,
  onGround: (point: GroundPoint, blockedCell: Cell | null) => void,
  obstacles: THREE.Object3D[] = [],
): void {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  let downId: number | null = null;
  let downX = 0;
  let downY = 0;
  let validClick = false;

  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    if (downId !== null) {
      // A second finger turns the gesture into multi-touch.
      validClick = false;
      return;
    }
    downId = event.pointerId;
    downX = event.clientX;
    downY = event.clientY;
    validClick = true;
  });

  element.addEventListener('pointermove', (event) => {
    if (event.pointerId !== downId) {
      return;
    }
    const distance = Math.hypot(
      event.clientX - downX,
      event.clientY - downY,
    );
    if (distance > MAX_CLICK_DISTANCE) {
      validClick = false;
    }
  });

  element.addEventListener('pointercancel', (event) => {
    if (event.pointerId === downId) {
      downId = null;
      validClick = false;
    }
  });

  element.addEventListener('pointerup', (event) => {
    if (event.pointerId !== downId) {
      return;
    }
    const click = validClick;
    downId = null;
    validClick = false;
    if (!click) {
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
    if (!hit) {
      return;
    }
    if (hit.object !== ground) {
      const cell = worldToCell({
        x: hit.object.position.x,
        z: hit.object.position.z,
      });
      onGround({ x: hit.point.x, z: hit.point.z }, cell);
      return;
    }

    onGround({ x: hit.point.x, z: hit.point.z }, null);
  });
}
