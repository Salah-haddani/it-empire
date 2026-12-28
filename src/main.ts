import './style.css';
import {
  clearTarget,
  createMovement,
  setPath,
  stepMovement,
  WALK_SPEED,
} from './game/movement';
import {
  cellToWorld,
  DEFAULT_MAP,
  inBounds,
  isBlocked,
  worldToCell,
} from './game/grid';
import { findPath } from './game/pathfinding';
import { createRenderer, createScene, resizeRenderer } from './render/scene';
import { createWorld } from './render/world';
import { createCharacter } from './render/character';
import { createCamera, followCharacter } from './render/camera';
import { createTargetMarker } from './render/targetMarker';
import { onGroundPointer } from './input/groundPointer';
import { registerServiceWorker } from './pwa';

const container = document.querySelector<HTMLDivElement>('#app');
if (!container) {
  throw new Error('Missing #app container');
}

const scene = createScene();
const renderer = createRenderer(container);
const camera = createCamera(window.innerWidth / window.innerHeight);
const world = createWorld();
scene.add(world.group);

const character = createCharacter();
scene.add(character);

const marker = createTargetMarker();
scene.add(marker);

let state = createMovement(0, 0);

onGroundPointer(
  renderer.domElement,
  camera,
  world.ground,
  (point) => {
    const cell = worldToCell(point);
    if (!inBounds(cell) || isBlocked(DEFAULT_MAP, cell)) {
      return;
    }
    const path = findPath(DEFAULT_MAP, worldToCell(state.position), cell);
    if (!path) {
      state = clearTarget(state);
      marker.visible = false;
      return;
    }
    const waypoints =
      path.length > 1 ? path.map((pathCell) => cellToWorld(pathCell)) : [];
    state = setPath(state, point, waypoints);
    marker.position.x = point.x;
    marker.position.z = point.z;
    marker.visible = true;
  },
  world.obstacles,
);

window.addEventListener('resize', () => resizeRenderer(renderer, camera));

let lastTime = performance.now();

renderer.setAnimationLoop((time) => {
  const deltaSeconds = (time - lastTime) / 1000;
  lastTime = time;

  state = stepMovement(state, deltaSeconds, WALK_SPEED, DEFAULT_MAP);

  character.position.set(state.position.x, 0, state.position.z);
  character.rotation.y = Math.atan2(state.facing.x, state.facing.z);
  marker.visible = state.target !== null;

  followCharacter(camera, state.position.x, state.position.z);
  renderer.render(scene, camera);
});

followCharacter(camera, state.position.x, state.position.z);

registerServiceWorker();
