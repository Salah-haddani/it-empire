import * as THREE from 'three';
import { SKINS, type Skin } from '../game/skins';
import { createCharacter } from './character';
import { theme } from './theme';
import type { AssetLibrary } from './assets';

/** Preview images are square, with room to spare around the character. */
const PREVIEW_SIZE = 160;
const PREVIEW_PIXEL_RATIO = 2;

/** Frames of idle playback advanced before the snapshot is taken. */
const IDLE_WARMUP_SECONDS = 0.75;
const FRAME_SECONDS = 1 / 60;

/** Same light setup as the game scene so previews match the world. */
function createPreviewScene(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.add(
    new THREE.HemisphereLight(theme.skyLight, theme.groundLight, 1.1),
  );
  const sun = new THREE.DirectionalLight(theme.sunLight, 2.5);
  sun.position.set(14, 22, 10);
  scene.add(sun);
  return scene;
}

function snapshotSkin(
  character: ReturnType<typeof createCharacter>,
  skin: Skin,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  renderer: THREE.WebGLRenderer,
): string {
  character.applySkin(skin);
  // Let the idle pose fade in so the preview matches the standing character.
  for (
    let elapsed = 0;
    elapsed < IDLE_WARMUP_SECONDS;
    elapsed += FRAME_SECONDS
  ) {
    character.update(FRAME_SECONDS, 0);
  }
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/png');
}

/**
 * Renders every skin's character to a transparent PNG data-URL, using the
 * real models. An empty map (e.g. when WebGL is unavailable) makes the shop
 * fall back to plain color swatches.
 */
export function createSkinPreviews(
  assets: AssetLibrary,
): ReadonlyMap<string, string> {
  const previews = new Map<string, string>();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
  } catch (error) {
    console.warn('Skin previews are unavailable', error);
    return previews;
  }

  renderer.setPixelRatio(PREVIEW_PIXEL_RATIO);
  renderer.setSize(PREVIEW_SIZE, PREVIEW_SIZE);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = createPreviewScene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
  // Characters stand on y = 0 and face +Z; frame them from the front.
  camera.position.set(0, 1.15, 3.4);
  camera.lookAt(0, 0.72, 0);

  const character = createCharacter(assets, { blobShadow: false });
  scene.add(character.group);

  try {
    for (const skin of SKINS) {
      previews.set(
        skin.id,
        snapshotSkin(character, skin, scene, camera, renderer),
      );
    }
  } catch (error) {
    console.warn('Skin previews are unavailable', error);
  } finally {
    renderer.forceContextLoss();
    renderer.dispose();
  }

  return previews;
}
