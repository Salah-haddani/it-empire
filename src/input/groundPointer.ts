import * as THREE from 'three';

export type GroundPoint = { x: number; z: number };

/** Maximum pointer travel in pixels that still counts as a click or tap. */
const MAX_CLICK_DISTANCE = 6;

/**
 * Calls `onGround` with the ground position for mouse clicks and single-finger
 * taps on the ground. Drags, multi-touch gestures and clicks blocked by an
 * obstacle are ignored.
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
    if (!hit || hit.object !== ground) {
      return;
    }

    onGround({ x: hit.point.x, z: hit.point.z });
  });
}
