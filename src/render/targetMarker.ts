import * as THREE from 'three';
import type { Point } from '../game/grid';
import { theme } from './theme';

export interface TargetMarker {
  group: THREE.Group;
  /** Sets the ring position and the route drawn as dots. */
  setPath(target: Point | null, waypoints: readonly Point[]): void;
  clear(): void;
  update(
    deltaSeconds: number,
    elapsedSeconds: number,
    from: Point,
    visible: boolean,
  ): void;
}

const RING_Y = 0.03;
const DOT_Y = 0.035;
/** Distance between two dots of the route preview. */
const DOT_SPACING = 0.45;
/** Gap before the first dot so it does not sit under the character. */
const DOT_START = 0.35;
const MAX_DOTS = 180;
const PULSE_SPEED = 4;

/**
 * Pulsing ring on the target plus a dotted preview of the route ahead.
 * The pulse stops when `motion` is false (prefers-reduced-motion).
 */
export function createTargetMarker(options: { motion: boolean }): TargetMarker {
  const group = new THREE.Group();
  group.visible = false;

  const ringGeometry = new THREE.RingGeometry(0.22, 0.36, 32);
  ringGeometry.rotateX(-Math.PI / 2);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: theme.targetMarker,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeometry, ringMaterial);
  ring.position.y = RING_Y;
  group.add(ring);

  const dotGeometry = new THREE.CircleGeometry(0.065, 10);
  dotGeometry.rotateX(-Math.PI / 2);
  const dotMaterial = new THREE.MeshBasicMaterial({
    color: theme.targetMarker,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const dots = new THREE.InstancedMesh(dotGeometry, dotMaterial, MAX_DOTS);
  dots.count = 0;
  dots.frustumCulled = false;
  group.add(dots);

  const dummy = new THREE.Object3D();
  let target: Point | null = null;
  let waypoints: Point[] = [];
  let pulseTime = 0;

  function updateDots(from: Point): void {
    if (target === null) {
      dots.count = 0;
      return;
    }
    const route: Point[] = [from, ...waypoints, target];
    let placed = 0;
    let travelled = 0;
    let nextDot = DOT_START;

    for (let i = 1; i < route.length && placed < MAX_DOTS; i++) {
      const a = route[i - 1];
      const b = route[i];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length <= 0) {
        continue;
      }
      while (nextDot <= travelled + length && placed < MAX_DOTS) {
        const t = (nextDot - travelled) / length;
        dummy.position.set(
          a.x + (b.x - a.x) * t,
          DOT_Y,
          a.z + (b.z - a.z) * t,
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        dots.setMatrixAt(placed, dummy.matrix);
        placed += 1;
        nextDot += DOT_SPACING;
      }
      travelled += length;
    }

    dots.count = placed;
    dots.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    setPath(nextTarget: Point | null, nextWaypoints: readonly Point[]): void {
      target =
        nextTarget === null ? null : { x: nextTarget.x, z: nextTarget.z };
      waypoints = nextWaypoints.map((point) => ({ x: point.x, z: point.z }));
      if (target !== null) {
        ring.position.x = target.x;
        ring.position.z = target.z;
      }
      group.visible = target !== null;
    },
    clear(): void {
      target = null;
      waypoints = [];
      group.visible = false;
      dots.count = 0;
    },
    update(
      deltaSeconds: number,
      elapsedSeconds: number,
      from: Point,
      visible: boolean,
    ): void {
      const show = visible && target !== null;
      group.visible = show;
      if (!show) {
        return;
      }
      if (options.motion) {
        pulseTime += deltaSeconds;
        const wave = 0.5 + 0.5 * Math.sin(pulseTime * PULSE_SPEED);
        const scale = 0.85 + wave * 0.35;
        ring.scale.set(scale, 1, scale);
        ringMaterial.opacity = 0.55 + wave * 0.4;
        const shimmer = elapsedSeconds * 2;
        dotMaterial.opacity = 0.72 + 0.18 * Math.sin(shimmer);
      } else {
        ring.scale.set(1, 1, 1);
        ringMaterial.opacity = 0.9;
        dotMaterial.opacity = 0.85;
      }
      updateDots(from);
    },
  };
}
