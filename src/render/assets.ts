import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  MODEL_IDS,
  MODEL_MANIFEST,
  type FallbackShape,
  type ModelEntry,
  type ModelId,
} from './modelManifest';
import { theme } from './theme';

export interface AssetLoadProgress {
  /** Weighted progress from 0 to 1, including bytes received so far. */
  readonly fraction: number;
  readonly finished: number;
  readonly total: number;
}

export interface AssetLoadResult {
  readonly failedIds: readonly ModelId[];
}

export type AssetProgressListener = (progress: AssetLoadProgress) => void;

export interface AssetLibrary {
  getModel(id: ModelId): THREE.Group;
  /** Animation clips of an entry; empty until it has loaded. */
  getClips(id: ModelId): readonly THREE.AnimationClip[];
}

export interface AssetLoader extends AssetLibrary {
  loadAll(onProgress?: AssetProgressListener): Promise<AssetLoadResult>;
  retryFailed(onProgress?: AssetProgressListener): Promise<AssetLoadResult>;
}

type EntryState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | {
      readonly status: 'ready';
      readonly scene: THREE.Group;
      readonly animations: readonly THREE.AnimationClip[];
    }
  | { readonly status: 'failed' };

/** Loads every manifest model once and hands out independent clones. */
export function createAssetLoader(): AssetLoader {
  const loader = new GLTFLoader();
  const states = new Map<ModelId, EntryState>(
    MODEL_IDS.map((id) => [id, { status: 'idle' }]),
  );

  async function loadEntries(
    ids: readonly ModelId[],
    onProgress?: AssetProgressListener,
  ): Promise<AssetLoadResult> {
    if (ids.length === 0) {
      onProgress?.({ fraction: 1, finished: 0, total: 0 });
      return { failedIds: [] };
    }

    const fractions = new Map<ModelId, number>(ids.map((id) => [id, 0]));
    const finished = new Set<ModelId>();

    function emitProgress(): void {
      let sum = 0;
      for (const fraction of fractions.values()) {
        sum += fraction;
      }
      onProgress?.({
        fraction: sum / ids.length,
        finished: finished.size,
        total: ids.length,
      });
    }

    emitProgress();

    await Promise.all(
      ids.map(
        (id) =>
          new Promise<void>((resolve) => {
            const entry = MODEL_MANIFEST[id];
            states.set(id, { status: 'loading' });

            function finish(state: EntryState): void {
              if (finished.has(id)) {
                return;
              }
              states.set(id, state);
              fractions.set(id, 1);
              finished.add(id);
              emitProgress();
              resolve();
            }

            try {
              loader.load(
                entry.url,
                (gltf) => {
                  finish({
                    status: 'ready',
                    scene: gltf.scene,
                    animations: gltf.animations,
                  });
                },
                (event) => {
                  if (!event.lengthComputable || event.total <= 0) {
                    return;
                  }
                  const next = Math.min(0.99, event.loaded / event.total);
                  const previous = fractions.get(id) ?? 0;
                  if (next > previous) {
                    fractions.set(id, next);
                    emitProgress();
                  }
                },
                (error: unknown) => {
                  console.warn(`Could not load model ${id}`, error);
                  finish({ status: 'failed' });
                },
              );
            } catch (error: unknown) {
              console.warn(`Could not load model ${id}`, error);
              finish({ status: 'failed' });
            }
          }),
      ),
    );

    return {
      failedIds: ids.filter((id) => states.get(id)?.status === 'failed'),
    };
  }

  return {
    loadAll(onProgress?: AssetProgressListener): Promise<AssetLoadResult> {
      return loadEntries(MODEL_IDS, onProgress);
    },

    retryFailed(onProgress?: AssetProgressListener): Promise<AssetLoadResult> {
      const failed = MODEL_IDS.filter(
        (id) => states.get(id)?.status === 'failed',
      );
      return loadEntries(failed, onProgress);
    },

    getModel(id: ModelId): THREE.Group {
      const entry = MODEL_MANIFEST[id];
      const state = states.get(id);

      if (state?.status === 'ready') {
        const model = entry.rigged
          ? (cloneSkinned(state.scene) as THREE.Group)
          : state.scene.clone(true);
        enableShadows(model);
        return model;
      }

      return createFallback(entry);
    },

    getClips(id: ModelId): readonly THREE.AnimationClip[] {
      const state = states.get(id);
      return state?.status === 'ready' ? state.animations : [];
    },
  };
}

/** Clones share geometry and materials; future skin work can copy materials. */
function enableShadows(model: THREE.Object3D): void {
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createFallback(entry: ModelEntry): THREE.Group {
  const group = new THREE.Group();
  group.name = 'model-fallback';

  const geometry = fallbackGeometry(entry.fallback.shape);
  const material = new THREE.MeshStandardMaterial({
    color: theme[entry.fallback.color],
    roughness: 0.8,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}

function fallbackGeometry(shape: FallbackShape): THREE.BufferGeometry {
  switch (shape) {
    case 'capsule': {
      const geometry = new THREE.CapsuleGeometry(0.3, 0.6, 4, 8);
      geometry.translate(0, 0.6, 0);
      return geometry;
    }
    case 'cone': {
      const geometry = new THREE.ConeGeometry(0.45, 1.2, 6);
      geometry.translate(0, 0.6, 0);
      return geometry;
    }
    case 'box': {
      const geometry = new THREE.BoxGeometry(0.6, 0.6, 0.6);
      geometry.translate(0, 0.3, 0);
      return geometry;
    }
  }
}
