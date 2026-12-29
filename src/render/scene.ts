import * as THREE from 'three';
import { WORLD_SIZE } from '../game/grid';
import {
  pixelRatioFor,
  QUALITY_SETTINGS,
  type QualityLevel,
} from '../game/quality';
import { theme } from './theme';

/** Fog starts beyond the map and melts the distance into the horizon. */
const FOG_NEAR = 40;
const FOG_FAR = 95;

/** Covers the map diagonal from any sun angle, plus a margin. */
const SHADOW_BOX = WORLD_SIZE * 0.75;
const SHADOW_MAP_SIZE = 2048;
const SUN_OFFSET = new THREE.Vector3(14, 22, 10);

export function createRenderer(
  container: HTMLElement,
  quality: QualityLevel,
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(pixelRatioFor(quality, window.devicePixelRatio));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = QUALITY_SETTINGS[quality].shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);
  return renderer;
}

export function createScene(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.sceneBackground);
  scene.fog = new THREE.Fog(theme.fogColor, FOG_NEAR, FOG_FAR);

  const skyLight = new THREE.HemisphereLight(
    theme.skyLight,
    theme.groundLight,
    1.1,
  );
  scene.add(skyLight);

  const sun = new THREE.DirectionalLight(theme.sunLight, 2.5);
  sun.position.copy(SUN_OFFSET);
  sun.castShadow = true;
  sun.shadow.camera.left = -SHADOW_BOX;
  sun.shadow.camera.right = SHADOW_BOX;
  sun.shadow.camera.top = SHADOW_BOX;
  sun.shadow.camera.bottom = -SHADOW_BOX;
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 60;
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  // Keeps contact shadows clean: no stripes on the ground, no detached feet.
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.03;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);

  return scene;
}

export function resizeRenderer(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
): void {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
