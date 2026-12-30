import * as THREE from 'three';
import type { Point } from '../game/grid';
import { theme } from './theme';

export interface DustView {
  mesh: THREE.InstancedMesh;
  update(
    deltaSeconds: number,
    position: Point,
    speed: number,
    facingAngle: number,
  ): void;
  /** One-off ring of dust, used when buildings drop in or get removed. */
  burst(position: Point, amount: number): void;
}

const MAX_PUFFS = 24;
const WALK_INTERVAL = 0.16;
const RUN_INTERVAL = 0.08;
const RUN_SPEED_THRESHOLD = 4;
const MAX_FRAME_DELTA = 0.1;

interface Puff {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  size: number;
}

/** Small pooled dust puffs kicked up behind the character's feet. */
export function createDust(options: { motion: boolean }): DustView {
  const geometry = new THREE.IcosahedronGeometry(0.085, 0);
  const material = new THREE.MeshBasicMaterial({
    color: theme.sand,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geometry, material, MAX_PUFFS);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.visible = options.motion;

  const puffs: Puff[] = Array.from({ length: MAX_PUFFS }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    life: 0,
    size: 1,
  }));
  const dummy = new THREE.Object3D();
  let emitTimer = 0;

  function spawn(position: Point, facingAngle: number, running: boolean): void {
    const puff = puffs.find((candidate) => !candidate.active);
    if (puff === undefined) {
      return;
    }
    const backX = -Math.sin(facingAngle);
    const backZ = -Math.cos(facingAngle);
    const sideX = Math.cos(facingAngle);
    const sideZ = -Math.sin(facingAngle);
    const side = (Math.random() - 0.5) * 0.28;
    const back = 0.12 + Math.random() * 0.1;
    puff.active = true;
    puff.x = position.x + backX * back + sideX * side;
    puff.y = 0.05;
    puff.z = position.z + backZ * back + sideZ * side;
    puff.vx = backX * (0.25 + Math.random() * 0.2) + (Math.random() - 0.5) * 0.2;
    puff.vy = 0.45 + Math.random() * 0.25;
    puff.vz = backZ * (0.25 + Math.random() * 0.2) + (Math.random() - 0.5) * 0.2;
    puff.age = 0;
    puff.life = 0.4 + Math.random() * 0.15;
    puff.size = running ? 1.25 : 0.9;
  }

  function spawnBurst(position: Point, amount: number): void {
    if (!options.motion) {
      return;
    }
    const count = Math.max(0, Math.floor(amount));
    for (let index = 0; index < count; index++) {
      const puff = puffs.find((candidate) => !candidate.active);
      if (puff === undefined) {
        return;
      }
      const angle =
        (index / Math.max(count, 1)) * Math.PI * 2 + Math.random() * 0.6;
      const speed = 0.55 + Math.random() * 0.55;
      puff.active = true;
      puff.x = position.x + Math.cos(angle) * 0.14;
      puff.y = 0.06;
      puff.z = position.z + Math.sin(angle) * 0.14;
      puff.vx = Math.cos(angle) * speed;
      puff.vy = 0.55 + Math.random() * 0.45;
      puff.vz = Math.sin(angle) * speed;
      puff.age = 0;
      puff.life = 0.45 + Math.random() * 0.2;
      puff.size = 1.15 + Math.random() * 0.35;
    }
  }

  return {
    mesh,
    burst(position: Point, amount: number): void {
      spawnBurst(position, amount);
    },
    update(
      deltaSeconds: number,
      position: Point,
      speed: number,
      facingAngle: number,
    ): void {
      if (!options.motion) {
        return;
      }
      const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
      if (dt === 0) {
        return;
      }

      if (speed > 0.4) {
        const running = speed >= RUN_SPEED_THRESHOLD;
        emitTimer -= dt;
        if (emitTimer <= 0) {
          spawn(position, facingAngle, running);
          emitTimer = running ? RUN_INTERVAL : WALK_INTERVAL;
        }
      } else {
        emitTimer = 0;
      }

      let count = 0;
      for (const puff of puffs) {
        if (!puff.active) {
          continue;
        }
        puff.age += dt;
        if (puff.age >= puff.life) {
          puff.active = false;
          continue;
        }
        puff.x += puff.vx * dt;
        puff.y += puff.vy * dt;
        puff.z += puff.vz * dt;
        puff.vy -= 1.1 * dt;
        if (puff.y < 0.02) {
          puff.y = 0.02;
        }
        const progress = puff.age / puff.life;
        const scale =
          puff.size * (0.45 + progress * 0.7) * Math.sqrt(1 - progress);
        dummy.position.set(puff.x, puff.y, puff.z);
        dummy.rotation.set(progress * 2, progress * 3, 0);
        dummy.scale.setScalar(scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(count, dummy.matrix);
        count += 1;
      }
      mesh.count = count;
      if (count > 0) {
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
