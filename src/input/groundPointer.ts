import * as THREE from 'three';
import { cellKey, worldToCell, type Cell } from '../game/grid';

export type GroundPoint = { x: number; z: number };
export type PointerKind = 'mouse' | 'touch';

/**
 * A mesh the pointer can pick. Instanced meshes carry their cells in
 * instance order so a hit can be mapped back to a cell.
 */
export interface PickTarget {
  object: THREE.Object3D;
  cells?: readonly Cell[];
}

export interface GroundHit {
  readonly point: GroundPoint;
  readonly cell: Cell;
  readonly pointerType: PointerKind;
}

export interface GroundPointerHandlers {
  /** Called on mouse clicks and single-finger taps. */
  readonly onGround: (hit: GroundHit) => void;
  /** Called when the mouse moves over a different cell, or leaves. */
  readonly onHover?: (hit: GroundHit | null) => void;
}

/** Maximum pointer travel in pixels that still counts as a click or tap. */
const MAX_CLICK_DISTANCE = 6;

function pointerKind(pointerType: string): PointerKind {
  return pointerType === 'mouse' ? 'mouse' : 'touch';
}

/**
 * Calls `onGround` with the hit point and its cell for mouse clicks and
 * single-finger taps on any pick target. Taps that hit nothing, drags and
 * multi-touch gestures are ignored. Mouse movement also reports the hovered
 * cell. The target list is read live, so added/removed buildings pick correctly.
 */
export function onGroundPointer(
  element: HTMLElement,
  camera: THREE.PerspectiveCamera,
  targets: readonly PickTarget[],
  handlers: GroundPointerHandlers,
): void {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  let downId: number | null = null;
  let downX = 0;
  let downY = 0;
  let validClick = false;
  let lastHoverKey: string | null = null;

  function raycast(
    clientX: number,
    clientY: number,
    kind: PointerKind,
  ): GroundHit | null {
    const rect = element.getBoundingClientRect();
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const objects = targets.map((target) => target.object);
    const hit = raycaster.intersectObjects(objects, false)[0];
    if (!hit) {
      return null;
    }
    const target = targets.find((candidate) => candidate.object === hit.object);
    const cell =
      target?.cells?.[hit.instanceId ?? 0] ??
      worldToCell({
        x: hit.object.position.x,
        z: hit.object.position.z,
      });
    return {
      point: { x: hit.point.x, z: hit.point.z },
      cell,
      pointerType: kind,
    };
  }

  function emitHover(hit: GroundHit | null): void {
    const key = hit === null ? null : cellKey(hit.cell);
    if (key === lastHoverKey) {
      return;
    }
    lastHoverKey = key;
    handlers.onHover?.(hit);
  }

  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      emitHover(null);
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
    if (event.pointerId === downId) {
      const distance = Math.hypot(
        event.clientX - downX,
        event.clientY - downY,
      );
      if (distance > MAX_CLICK_DISTANCE) {
        validClick = false;
      }
    }
    if (event.pointerType !== 'mouse') {
      return;
    }
    if (event.buttons !== 0) {
      emitHover(null);
      return;
    }
    emitHover(raycast(event.clientX, event.clientY, 'mouse'));
  });

  element.addEventListener('pointerleave', () => {
    emitHover(null);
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
    const hit = raycast(
      event.clientX,
      event.clientY,
      pointerKind(event.pointerType),
    );
    if (hit !== null) {
      handlers.onGround(hit);
    }
  });
}
