import * as THREE from 'three';
import { worldToCell, type Cell } from '../game/grid';

export type GroundPoint = { x: number; z: number };

/**
 * A mesh the pointer can pick. Instanced meshes carry their cells in
 * instance order so a hit can be mapped back to a cell.
 */
export interface PickTarget {
  object: THREE.Object3D;
  cells?: readonly Cell[];
}

/** Maximum pointer travel in pixels that still counts as a click or tap. */
const MAX_CLICK_DISTANCE = 6;

/**
 * Calls `onGround` with the hit point and its cell for mouse clicks and
 * single-finger taps on any pick target. Taps that hit nothing, drags and
 * multi-touch gestures are ignored.
 */
export function onGroundPointer(
  element: HTMLElement,
  camera: THREE.PerspectiveCamera,
  targets: readonly PickTarget[],
  onGround: (point: GroundPoint, cell: Cell) => void,
): void {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const objects = targets.map((target) => target.object);
  const cellsByObject = new Map(
    targets.map((target) => [target.object, target.cells]),
  );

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
    const hit = raycaster.intersectObjects(objects, false)[0];
    if (!hit) {
      return;
    }
    const cell =
      cellsByObject.get(hit.object)?.[hit.instanceId ?? -1] ??
      worldToCell({
        x: hit.object.position.x,
        z: hit.object.position.z,
      });
    onGround({ x: hit.point.x, z: hit.point.z }, cell);
  });
}
