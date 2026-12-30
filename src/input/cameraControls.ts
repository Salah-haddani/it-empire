import { orbitCamera, zoomCamera } from '../game/camera';
import type { CameraState } from '../game/camera';

/** Radians of camera rotation per pixel of drag. */
const DRAG_SENSITIVITY = 0.006;
/** Radians of rotation per second while Q or E is held. */
const KEY_ROTATE_SPEED = 1.8;
const WHEEL_ZOOM_STEP = 1.1;
const KEY_ZOOM_STEP = 0.9;
/** Longest time step applied in one update, to avoid jumps after tab switches. */
const MAX_STEP_DELTA = 0.1;

export interface CameraControls {
  getState(): CameraState;
  /** Replaces the orbit state, e.g. when the map overview opens. */
  setState(next: CameraState): void;
  /** Applies held-key rotation for this frame. */
  update(deltaSeconds: number): void;
}

/**
 * Wires mouse, touch and keyboard camera controls on `element`:
 * right-drag rotates, wheel zooms, two-finger drag rotates, pinch zooms,
 * Q/E rotate and +/- zoom.
 */
export function createCameraControls(
  element: HTMLElement,
  initial: CameraState,
): CameraControls {
  let state: CameraState = { ...initial };
  const held = new Set<string>();

  let rightPointerId: number | null = null;
  let lastMouseX = 0;
  let lastMouseY = 0;

  const touches = new Map<number, { x: number; y: number }>();
  let lastMidX = 0;
  let lastMidY = 0;
  let lastPinch = 0;

  function twoFingerGesture(): {
    midX: number;
    midY: number;
    distance: number;
  } | null {
    if (touches.size !== 2) {
      return null;
    }
    const [a, b] = [...touches.values()];
    return {
      midX: (a.x + b.x) / 2,
      midY: (a.y + b.y) / 2,
      distance: Math.hypot(a.x - b.x, a.y - b.y),
    };
  }

  function syncTouchBaseline(): void {
    const gesture = twoFingerGesture();
    if (!gesture) {
      return;
    }
    lastMidX = gesture.midX;
    lastMidY = gesture.midY;
    lastPinch = gesture.distance;
  }

  element.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') {
      if (event.button === 2) {
        rightPointerId = event.pointerId;
        lastMouseX = event.clientX;
        lastMouseY = event.clientY;
        element.setPointerCapture(event.pointerId);
      }
      return;
    }
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    syncTouchBaseline();
  });

  element.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'mouse') {
      if (event.pointerId !== rightPointerId) {
        return;
      }
      const dx = event.clientX - lastMouseX;
      const dy = event.clientY - lastMouseY;
      lastMouseX = event.clientX;
      lastMouseY = event.clientY;
      state = orbitCamera(
        state,
        -dx * DRAG_SENSITIVITY,
        dy * DRAG_SENSITIVITY,
      );
      return;
    }

    if (!touches.has(event.pointerId)) {
      return;
    }
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const gesture = twoFingerGesture();
    if (!gesture) {
      return;
    }
    const dx = gesture.midX - lastMidX;
    const dy = gesture.midY - lastMidY;
    state = orbitCamera(state, -dx * DRAG_SENSITIVITY, dy * DRAG_SENSITIVITY);
    if (lastPinch > 0 && gesture.distance > 0) {
      state = zoomCamera(state, lastPinch / gesture.distance);
    }
    lastMidX = gesture.midX;
    lastMidY = gesture.midY;
    lastPinch = gesture.distance;
  });

  function endPointer(event: PointerEvent): void {
    if (event.pointerType === 'mouse') {
      if (event.pointerId === rightPointerId) {
        rightPointerId = null;
      }
      return;
    }
    if (touches.delete(event.pointerId)) {
      syncTouchBaseline();
    }
  }

  element.addEventListener('pointerup', endPointer);
  element.addEventListener('pointercancel', endPointer);

  element.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (event.deltaY === 0) {
        return;
      }
      state = zoomCamera(
        state,
        event.deltaY > 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP,
      );
    },
    { passive: false },
  );

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'q' || key === 'e') {
      held.add(key);
    } else if (key === '+' || key === '=') {
      state = zoomCamera(state, KEY_ZOOM_STEP);
    } else if (key === '-' || key === '_') {
      state = zoomCamera(state, 1 / KEY_ZOOM_STEP);
    }
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.key.toLowerCase());
  });

  window.addEventListener('blur', () => {
    held.clear();
  });

  return {
    getState: () => state,
    setState(next: CameraState): void {
      state = { ...next };
    },
    update(deltaSeconds: number): void {
      const dt = Math.min(Math.max(deltaSeconds, 0), MAX_STEP_DELTA);
      if (dt === 0) {
        return;
      }
      let turn = 0;
      if (held.has('q')) {
        turn -= KEY_ROTATE_SPEED * dt;
      }
      if (held.has('e')) {
        turn += KEY_ROTATE_SPEED * dt;
      }
      if (turn !== 0) {
        state = orbitCamera(state, turn, 0);
      }
    },
  };
}
