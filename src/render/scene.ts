import * as THREE from 'three';
import {
  pixelRatioFor,
  QUALITY_SETTINGS,
  type QualityLevel,
} from '../game/quality';
import { theme } from './theme';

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
  container.appendChild(renderer.domElement);
  return renderer;
}

export function createScene(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(theme.sceneBackground);

  const skyLight = new THREE.HemisphereLight(
    theme.skyLight,
    theme.groundLight,
    1.5,
  );
  scene.add(skyLight);

  const sun = new THREE.DirectionalLight(theme.sunLight, 2);
  sun.position.set(8, 15, 6);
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
