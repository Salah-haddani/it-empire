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
import { applyCamera, createCamera } from './render/camera';
import { createTargetMarker } from './render/targetMarker';
import { createStations } from './render/stations';
import { onGroundPointer } from './input/groundPointer';
import { createCameraControls } from './input/cameraControls';
import { createCameraState } from './game/camera';
import { findStationAt, stationAtCell, STATIONS } from './game/stations';
import { awardCoinsForStation } from './game/coins';
import { createInfoCard } from './ui/infoCard';
import { createCoinCounter } from './ui/coinCounter';
import { loadWallet, saveWallet } from './storage/localSave';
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

const stations = createStations();
scene.add(stations.group);

let wallet = loadWallet();
const coinCounter = createCoinCounter(container);
coinCounter.setCoins(wallet.coins);

const infoCard = createInfoCard(container, {
  onCorrectAnswer(station) {
    const result = awardCoinsForStation(wallet, station.id);
    wallet = result.wallet;
    if (result.awarded > 0) {
      saveWallet(wallet);
    }
    coinCounter.setCoins(wallet.coins);
    return result.awarded;
  },
});

const cameraControls = createCameraControls(
  renderer.domElement,
  createCameraState(),
);

let state = createMovement(0, 0);
let visitStationId: string | null = null;

onGroundPointer(
  renderer.domElement,
  camera,
  world.ground,
  (point) => {
    const cell = worldToCell(point);
    if (!inBounds(cell) || isBlocked(DEFAULT_MAP, cell)) {
      return;
    }
    const station = stationAtCell(cell);
    const target = station ? cellToWorld(station.cell) : point;
    const path = findPath(DEFAULT_MAP, worldToCell(state.position), cell);
    if (!path) {
      state = clearTarget(state);
      marker.visible = false;
      return;
    }
    const waypoints =
      path.length > 1 ? path.map((pathCell) => cellToWorld(pathCell)) : [];
    state = setPath(state, target, waypoints);
    marker.position.x = target.x;
    marker.position.z = target.z;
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
  cameraControls.update(deltaSeconds);

  character.position.set(state.position.x, 0, state.position.z);
  character.rotation.y = Math.atan2(state.facing.x, state.facing.z);
  marker.visible = state.target !== null;

  const reachedStation =
    state.target === null ? findStationAt(state.position, STATIONS) : null;
  if (reachedStation) {
    if (visitStationId !== reachedStation.id) {
      visitStationId = reachedStation.id;
      infoCard.open(reachedStation);
    }
  } else {
    visitStationId = null;
  }

  applyCamera(
    camera,
    cameraControls.getState(),
    state.position.x,
    state.position.z,
  );
  renderer.render(scene, camera);
});

applyCamera(camera, cameraControls.getState(), state.position.x, state.position.z);

registerServiceWorker();
