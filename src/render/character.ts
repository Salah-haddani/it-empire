import * as THREE from 'three';
import {
  CHARACTER_CLIPS,
  CROSSFADE_SECONDS,
  createAnimationState,
  playOnce,
  resolveClip,
  stepAnimation,
  timeScaleFor,
  type AnimationState,
  type CharacterClip,
  type OneShotClip,
} from '../game/animation';
import type { Skin, SkinCharacter } from '../game/skins';
import type { AssetLibrary } from './assets';
import type { ModelId } from './modelManifest';

export interface CharacterView {
  /** Position-only root; never rotated so the blob shadow stays round. */
  group: THREE.Group;
  applySkin(skin: Skin): void;
  face(angleRadians: number): void;
  update(deltaSeconds: number, speed: number): void;
  playOnce(clip: OneShotClip): void;
}

/** Manifest entries that together hold the KayKit animation sets. */
const ANIMATION_MODEL_IDS: readonly ModelId[] = [
  'adventurer.animations.general',
  'adventurer.animations.movement',
];

const CHARACTER_MODEL_BY_SKIN: Readonly<Record<SkinCharacter, ModelId>> = {
  knight: 'adventurer.knight',
  barbarian: 'adventurer.barbarian',
  ranger: 'adventurer.ranger',
  rogue: 'adventurer.rogue',
};

/**
 * KayKit characters stand on y = 0, face +Z and are roughly 2.4 units tall;
 * this brings them down to the size the camera and map are tuned for.
 */
const MODEL_SCALE = 0.6;

/** Above every walkable tile top (grass 0, bridge 0.02) to avoid z-fighting. */
const BLOB_SHADOW_Y = 0.03;

interface ClipEntry {
  readonly action: THREE.AnimationAction;
  /** State the loaded clip belongs to; drives the playback rate. */
  readonly clip: CharacterClip;
  readonly duration: number;
}

export function createCharacter(
  assets: AssetLibrary,
  options: { blobShadow: boolean },
): CharacterView {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  if (options.blobShadow) {
    group.add(createBlobShadow());
  }

  const clips = new Map<string, THREE.AnimationClip>();
  for (const id of ANIMATION_MODEL_IDS) {
    for (const clip of assets.getClips(id)) {
      if (!clips.has(clip.name)) {
        clips.set(clip.name, clip);
      }
    }
  }
  const clipNames = [...clips.keys()];

  let skin: Skin | null = null;
  let mixer: THREE.AnimationMixer | null = null;
  let entries = new Map<CharacterClip, ClipEntry>();
  let animation: AnimationState = createAnimationState();
  let lastClip: CharacterClip | null = null;

  function applySkin(nextSkin: Skin): void {
    if (skin !== null && skin.character === nextSkin.character) {
      skin = nextSkin;
      return;
    }
    skin = nextSkin;

    body.clear();
    const model = assets.getModel(CHARACTER_MODEL_BY_SKIN[nextSkin.character]);
    model.scale.setScalar(MODEL_SCALE);
    body.add(model);

    mixer = new THREE.AnimationMixer(model);
    entries = new Map();
    for (const clip of CHARACTER_CLIPS) {
      const resolved = resolveClip(clip, clipNames);
      if (resolved === null) {
        continue;
      }
      const animationClip = clips.get(resolved.name);
      if (animationClip === undefined) {
        continue;
      }
      const action = mixer.clipAction(animationClip);
      if (clip === 'cheer' || clip === 'interact') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      entries.set(clip, {
        action,
        clip: resolved.clip,
        duration: animationClip.duration,
      });
    }

    animation = createAnimationState();
    lastClip = null;
  }

  function playOnceView(clip: OneShotClip): void {
    const entry = entries.get(clip);
    if (entry === undefined) {
      return;
    }
    animation = playOnce(animation, clip, entry.duration);
  }

  return {
    group,
    applySkin,
    face(angleRadians: number): void {
      body.rotation.y = angleRadians;
    },
    playOnce: playOnceView,
    update(deltaSeconds: number, speed: number): void {
      animation = stepAnimation(animation, deltaSeconds, speed);
      if (mixer === null) {
        return;
      }
      const entry = entries.get(animation.clip);
      if (entry === undefined) {
        return;
      }
      entry.action.timeScale = timeScaleFor(entry.clip, speed);

      if (lastClip !== animation.clip) {
        if (lastClip !== null) {
          const previous = entries.get(lastClip);
          if (previous !== undefined && previous.action !== entry.action) {
            previous.action.fadeOut(CROSSFADE_SECONDS);
          }
        }
        entry.action.reset().fadeIn(CROSSFADE_SECONDS).play();
        lastClip = animation.clip;
      }

      mixer.update(deltaSeconds);
    },
  };
}

/** Soft dark disc that stands in for the shadow map on low quality. */
function createBlobShadow(): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Canvas 2D context unavailable');
  }
  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.1,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, 'rgba(24, 32, 58, 0.55)');
  gradient.addColorStop(1, 'rgba(24, 32, 58, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.85),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = BLOB_SHADOW_Y;
  return mesh;
}
