import type { Material } from 'three';
import type { Vec3 } from '../game/camera';
import { damp } from '../game/cameraRig';
import { MAX_FRAME_DELTA } from '../game/movement';
import { findOccluders, type ViewBlocker } from '../game/occlusion';

/** Opacity a blocker fades to while it hides the character. */
export const OCCLUDED_OPACITY = 0.25;
const HIDE_RATE = 12;
const SHOW_RATE = 6;
const EPSILON = 0.001;

export interface Occluder {
  readonly blocker: ViewBlocker;
  readonly material: Material;
  /** Optional extra materials that fade together with the main one. */
  readonly extraMaterials?: readonly Material[];
}

interface Entry {
  readonly occluder: Occluder;
  /** 0 is fully visible, 1 is fully faded. */
  hidden: number;
}

export interface OcclusionFader {
  add(occluder: Occluder): void;
  remove(id: string): void;
  update(character: Vec3, camera: Vec3, deltaSeconds: number): void;
}

/** Fades individual occluder materials in and out with frame-rate-independent easing. */
export function createOcclusionFader(): OcclusionFader {
  const entries = new Map<string, Entry>();

  function apply(entry: Entry): void {
    const opacity = 1 - (1 - OCCLUDED_OPACITY) * entry.hidden;
    const materials = [
      entry.occluder.material,
      ...(entry.occluder.extraMaterials ?? []),
    ];
    for (const material of materials) {
      material.transparent = true;
      material.opacity = opacity;
      material.depthWrite = entry.hidden < 0.05;
    }
  }

  return {
    add(occluder: Occluder): void {
      const entry: Entry = { occluder, hidden: 0 };
      entries.set(occluder.blocker.id, entry);
      apply(entry);
    },
    remove(id: string): void {
      entries.delete(id);
    },
    update(character: Vec3, camera: Vec3, deltaSeconds: number): void {
      if (entries.size === 0) {
        return;
      }
      const dt = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
      const blockers = [...entries.values()].map(
        (entry) => entry.occluder.blocker,
      );
      const blocked = new Set(findOccluders(character, camera, blockers));
      for (const entry of entries.values()) {
        const target = blocked.has(entry.occluder.blocker.id) ? 1 : 0;
        const rate = target > entry.hidden ? HIDE_RATE : SHOW_RATE;
        entry.hidden = damp(entry.hidden, target, rate, dt);
        if (Math.abs(target - entry.hidden) < EPSILON) {
          entry.hidden = target;
        }
        apply(entry);
      }
    },
  };
}
