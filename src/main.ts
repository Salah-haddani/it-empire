import './style.css';
import {
  brakingDistance,
  clearTarget,
  createMovement,
  MAX_FRAME_DELTA,
  setPath,
  setTarget,
  stepMovement,
  WALK_SPEED,
} from './game/movement';
import { cellToWorld, isBlocked, worldToCell } from './game/grid';
import { findPath, smoothPath } from './game/pathfinding';
import { facingAngle, TURN_SPEED, turnAngle } from './game/turning';
import { createMovementKeys } from './input/movementKeys';
import { SPAWN_CELL } from './game/mapData';
import { createRenderer, createScene, resizeRenderer } from './render/scene';
import { createSkyDome } from './render/skyDome';
import { createClouds } from './render/clouds';
import { createIslandBody } from './render/islandBody';
import { createWorld } from './render/world';
import { createProps } from './render/props';
import { createMiniIslands } from './render/miniIslands';
import { createGridLines } from './render/gridLines';
import { createCharacter } from './render/character';
import { applyPose, createCamera } from './render/camera';
import { createTargetMarker } from './render/targetMarker';
import { createDust } from './render/dust';
import { createStations } from './render/stations';
import { createBuildingsView } from './render/buildings';
import { createOcclusionFader } from './render/occlusion';
import type { AssetLibrary } from './render/assets';
import {
  onGroundPointer,
  type PickTarget,
} from './input/groundPointer';
import { createCameraControls } from './input/cameraControls';
import { createCameraState } from './game/camera';
import {
  cameraRigPose,
  createCameraRig,
  stepCameraRig,
} from './game/cameraRig';
import {
  createIntroPoses,
  createIntroState,
  introPose,
  isIntroActive,
  skipIntro,
  stepIntro,
} from './game/cameraIntro';
import { CHARACTER_SIGHT_HEIGHT } from './game/occlusion';
import { QUALITY_SETTINGS } from './game/quality';
import { findStationAt, stationAtCell, STATIONS } from './game/stations';
import { awardCoinsForStation } from './game/coins';
import {
  buildingAtCell,
  buildingLabel,
  mapWithBuildings,
  MAX_BUILDING_NAME_LENGTH,
  placeBuilding,
  refundForKind,
  removeBuilding,
  renameBuilding,
  type PlacementFailure,
} from './game/buildings';
import { buySkin, equipSkin, skinById } from './game/skins';
import { createInfoCard } from './ui/infoCard';
import { createCoinCounter } from './ui/coinCounter';
import { createBuildPanel } from './ui/buildPanel';
import { createShopPanel } from './ui/shopPanel';
import { loadSave, saveSave } from './storage/localSave';
import { loadQuality } from './storage/quality';
import { createDebugOverlay } from './ui/debugOverlay';
import { registerServiceWorker } from './pwa';
import { createAssetLoader } from './render/assets';
import { createLoadingScreen } from './ui/loadingScreen';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) {
  throw new Error('Missing #app container');
}
const container: HTMLDivElement = root;

function startGame(assets: AssetLibrary): void {
  const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = createScene();
  scene.add(createSkyDome());
  const quality = loadQuality();
  const renderer = createRenderer(container, quality);
  const debugOverlay = createDebugOverlay(container);
  const camera = createCamera(window.innerWidth / window.innerHeight);
  scene.add(createIslandBody());
  const world = createWorld({ motion });
  scene.add(world.group);
  scene.add(world.water.group);

  const clouds = createClouds({ motion });
  scene.add(clouds.mesh);

  const props = createProps(assets, { motion });
  scene.add(props.group);

  const miniIslands = createMiniIslands({ motion });
  scene.add(miniIslands.mesh);

  const gridLines = createGridLines();
  scene.add(gridLines);

  const character = createCharacter(assets, {
    blobShadow: !QUALITY_SETTINGS[quality].shadows,
  });
  scene.add(character.group);

  const marker = createTargetMarker({ motion });
  scene.add(marker.group);

  const dust = createDust({ motion });
  scene.add(dust.mesh);

  const saved = loadSave();
  let wallet = saved.wallet;
  let buildings = saved.buildings;
  let skins = saved.skins;
  character.applySkin(skinById(skins.equippedSkinId));
  let map = mapWithBuildings(buildings);

  const stations = createStations(assets, {
    motion,
    completedStationIds: wallet.rewardedStationIds,
  });
  scene.add(stations.group);

  const buildingsView = createBuildingsView();
  scene.add(buildingsView.group);
  const occlusion = createOcclusionFader();
  for (const occluder of props.occluders) {
    occlusion.add(occluder);
  }
  for (const occluder of stations.occluders) {
    occlusion.add(occluder);
  }
  const pickTargets: PickTarget[] = [...world.pickTargets];
  for (const target of stations.pickTargets) {
    pickTargets.push(target);
  }
  for (const building of buildings) {
    pickTargets.push({ object: buildingsView.add(building) });
    const occluder = buildingsView.occluder(building.id);
    if (occluder !== null) {
      occlusion.add(occluder);
    }
  }

  const coinCounter = createCoinCounter(container);
  coinCounter.setCoins(wallet.coins);

  const spawn = cellToWorld(SPAWN_CELL);
  let state = createMovement(spawn.x, spawn.z);
  let visitStationId: string | null = null;
  let renameTargetId: string | null = null;
  let keyDriving = false;
  let keyBraking = false;
  let characterAngle = facingAngle(state.facing);
  let stationCardOpen = false;

  const introPoses = createIntroPoses(spawn);
  let intro = createIntroState(motion);
  let rig = createCameraRig(spawn);

  // The first tap during the flyover skips it and does not order a walk.
  window.addEventListener(
    'pointerdown',
    (event) => {
      if (!isIntroActive(intro)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      intro = skipIntro(intro);
    },
    { capture: true, passive: false },
  );

  const buildPanel = createBuildPanel(container, {
    onModeChange(active) {
      renameTargetId = null;
      gridLines.visible = active;
      if (active) {
        state = clearTarget(state);
        marker.clear();
      }
    },
    onRenameModeChange(active) {
      renameTargetId = null;
      if (active) {
        state = clearTarget(state);
        marker.clear();
      }
    },
    onCancelRename() {
      renameTargetId = null;
    },
    onSaveName(rawName) {
      if (renameTargetId === null) {
        return;
      }
      const result = renameBuilding(buildings, renameTargetId, rawName);
      if (!result.ok) {
        if (result.reason === 'invalid-name') {
          buildPanel.setMessage(
            `Name is too long (max ${MAX_BUILDING_NAME_LENGTH} characters).`,
          );
        } else {
          renameTargetId = null;
          buildPanel.clearSelection();
          buildPanel.setMessage('That building is already gone.');
        }
        return;
      }

      buildings = result.buildings;
      saveSave({ wallet, buildings, skins });
      renameTargetId = null;
      buildPanel.clearSelection();
      buildPanel.setMessage(
        result.building.name
          ? `Named "${result.building.name}".`
          : `Name cleared (${buildingLabel(result.building)}).`,
      );
    },
  });

  const PLACEMENT_MESSAGES: Record<PlacementFailure, string> = {
    'out-of-bounds': 'Cannot build outside the map.',
    blocked: 'Cannot build on paths, bridges, water, rocks or trees.',
    station: 'Cannot build on a station.',
    character: 'Cannot build on your character.',
    occupied: 'That cell already has a building.',
    'not-enough-coins': 'Not enough coins.',
  };

  const infoCard = createInfoCard(container, {
    onOpenChange(open) {
      stationCardOpen = open;
    },
    onCorrectAnswer(station) {
      const result = awardCoinsForStation(wallet, station.id);
      wallet = result.wallet;
      if (result.awarded > 0) {
        saveSave({ wallet, buildings, skins });
        character.playOnce('cheer');
        stations.celebrate(station.id);
      }
      coinCounter.setCoins(wallet.coins);
      return result.awarded;
    },
  });

  const BUY_MESSAGES = {
    'unknown-skin': 'That skin is not available.',
    'already-owned': 'You already own that skin.',
    'not-enough-coins': 'Not enough coins.',
  } as const;

  const shopPanel = createShopPanel(container, {
    onOpenChange(open) {
      if (open) {
        buildPanel.setActive(false);
        state = clearTarget(state);
        marker.clear();
      }
    },
    onBuy(skinId) {
      const result = buySkin(skins, wallet, skinId);
      if (!result.ok) {
        shopPanel.setMessage(BUY_MESSAGES[result.reason]);
        return;
      }
      skins = result.skins;
      wallet = result.wallet;
      coinCounter.setCoins(wallet.coins);
      character.applySkin(result.skin);
      shopPanel.refresh(skins);
      saveSave({ wallet, buildings, skins });
      shopPanel.setMessage(`Bought ${result.skin.label}.`);
    },
    onEquip(skinId) {
      const result = equipSkin(skins, skinId);
      if (!result.ok) {
        shopPanel.setMessage(
          result.reason === 'not-owned'
            ? 'You do not own that skin.'
            : 'That skin is not available.',
        );
        return;
      }
      skins = result.skins;
      character.applySkin(result.skin);
      shopPanel.refresh(skins);
      saveSave({ wallet, buildings, skins });
      shopPanel.setMessage(`Equipped ${result.skin.label}.`);
    },
  });
  shopPanel.refresh(skins);

  const cameraControls = createCameraControls(
    renderer.domElement,
    createCameraState(),
  );
  const movementKeys = createMovementKeys();

  onGroundPointer(renderer.domElement, camera, pickTargets, (point, cell) => {
    if (shopPanel.isOpen()) {
      return;
    }
    if (buildPanel.isActive()) {
      const existing = buildingAtCell(buildings, cell);
      if (buildPanel.isRenameMode()) {
        if (existing === null) {
          return;
        }
        renameTargetId = existing.id;
        buildPanel.selectBuilding(
          buildingLabel(existing),
          existing.name ?? '',
        );
        return;
      }
      if (existing !== null) {
        const result = removeBuilding(buildings, wallet, existing.id);
        if (!result.ok) {
          buildPanel.setMessage('That building is already gone.');
          return;
        }

        buildings = result.buildings;
        wallet = result.wallet;
        map = mapWithBuildings(buildings);
        occlusion.remove(`building-${existing.id}`);
        const mesh = buildingsView.remove(existing.id);
        if (mesh !== null) {
          const index = pickTargets.findIndex(
            (target) => target.object === mesh,
          );
          if (index !== -1) {
            pickTargets.splice(index, 1);
          }
        }
        coinCounter.setCoins(wallet.coins);
        saveSave({ wallet, buildings, skins });
        state = clearTarget(state);
        marker.clear();
        buildPanel.setMessage(
          `Removed ${buildingLabel(existing)} (+${refundForKind(existing.kind)} coins).`,
        );
        return;
      }

      const result = placeBuilding(
        buildings,
        wallet,
        buildPanel.getKind(),
        cell,
        worldToCell(state.position),
      );
      if (!result.ok) {
        buildPanel.setMessage(PLACEMENT_MESSAGES[result.reason]);
        return;
      }

      buildings = result.buildings;
      wallet = result.wallet;
      map = mapWithBuildings(buildings);
      pickTargets.push({ object: buildingsView.add(result.building) });
      const occluder = buildingsView.occluder(result.building.id);
      if (occluder !== null) {
        occlusion.add(occluder);
      }
      coinCounter.setCoins(wallet.coins);
      saveSave({ wallet, buildings, skins });
      state = clearTarget(state);
      marker.clear();
      buildPanel.setMessage('');
      return;
    }

    // Water, rock, void and buildings are all blocked on the walk map.
    if (isBlocked(map, cell)) {
      return;
    }
    const station = stationAtCell(cell);
    const target = station ? cellToWorld(station.cell) : point;
    const path = findPath(map, worldToCell(state.position), cell);
    if (!path) {
      state = clearTarget(state);
      marker.clear();
      return;
    }
    const route = smoothPath(map, path);
    const waypoints = route
      .slice(1)
      .map((pathCell) => cellToWorld(pathCell));
    state = setPath(state, target, waypoints);
    marker.setPath(target, waypoints);
    keyBraking = false;
  });

  window.addEventListener('resize', () => resizeRenderer(renderer, camera));

  let lastTime = performance.now();
  let elapsed = 0;

  renderer.setAnimationLoop((time) => {
    const deltaSeconds = (time - lastTime) / 1000;
    lastTime = time;
    elapsed += deltaSeconds;
    intro = stepIntro(intro, deltaSeconds);
    const introActive = isIntroActive(intro);

    const uiBlocked =
      buildPanel.isActive() || shopPanel.isOpen() || introActive;
    const keyDirection = uiBlocked
      ? null
      : movementKeys.direction(rig.orbit.yaw);

    if (keyDirection !== null) {
      const lookahead = 0.5;
      state = setTarget(state, {
        x: state.position.x + keyDirection.x * lookahead,
        z: state.position.z + keyDirection.z * lookahead,
      });
      keyDriving = true;
      keyBraking = false;
      marker.clear();
    } else {
      if (keyDriving) {
        keyDriving = false;
        if (state.target !== null && state.speed > 0) {
          const stop = brakingDistance(state.speed);
          state = setTarget(state, {
            x: state.position.x + state.facing.x * stop,
            z: state.position.z + state.facing.z * stop,
          });
          keyBraking = true;
        }
      }
      if (keyBraking && state.target === null) {
        keyBraking = false;
      }
    }

    const previousPosition = state.position;
    state = stepMovement(state, deltaSeconds, WALK_SPEED, map);
    const moved = Math.hypot(
      state.position.x - previousPosition.x,
      state.position.z - previousPosition.z,
    );
    const frameDelta = Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA);
    const speed = frameDelta > 0 ? moved / frameDelta : 0;
    if (!introActive) {
      cameraControls.update(deltaSeconds);
    }
    clouds.update(deltaSeconds);
    world.water.update(deltaSeconds);
    props.update(deltaSeconds);
    miniIslands.update(deltaSeconds);
    stations.update(deltaSeconds, elapsed);

    character.group.position.set(state.position.x, 0, state.position.z);
    const targetAngle = facingAngle(state.facing);
    characterAngle = turnAngle(
      characterAngle,
      targetAngle,
      TURN_SPEED * Math.min(Math.max(deltaSeconds, 0), MAX_FRAME_DELTA),
    );
    character.face(characterAngle);
    character.update(deltaSeconds, speed);
    dust.update(deltaSeconds, state.position, speed, characterAngle);
    marker.update(
      deltaSeconds,
      elapsed,
      state.position,
      state.target !== null && !keyDriving && !keyBraking,
    );

    const reachedStation =
      state.target === null &&
      !buildPanel.isActive() &&
      !shopPanel.isOpen() &&
      !introActive
        ? findStationAt(state.position, STATIONS)
        : null;
    if (reachedStation) {
      if (visitStationId !== reachedStation.id) {
        visitStationId = reachedStation.id;
        infoCard.open(reachedStation);
        character.playOnce('interact');
      }
    } else {
      visitStationId = null;
    }

    if (!introActive) {
      rig = stepCameraRig(
        rig,
        {
          desired: cameraControls.getState(),
          target: state.position,
          velocity: {
            x: state.facing.x * state.speed,
            z: state.facing.z * state.speed,
          },
          focus: stationCardOpen && motion,
        },
        deltaSeconds,
      );
    }
    const pose = introActive ? introPose(intro, introPoses) : cameraRigPose(rig);
    applyPose(camera, pose);
    if (!introActive) {
      occlusion.update(
        {
          x: state.position.x,
          y: CHARACTER_SIGHT_HEIGHT,
          z: state.position.z,
        },
        pose.position,
        deltaSeconds,
      );
    }
    renderer.render(scene, camera);
    if (debugOverlay !== null) {
      const { calls, triangles } = renderer.info.render;
      debugOverlay.update(deltaSeconds, { calls, triangles });
    }
  });

  applyPose(
    camera,
    isIntroActive(intro) ? introPose(intro, introPoses) : cameraRigPose(rig),
  );
}

async function boot(): Promise<void> {
  registerServiceWorker();

  const assets = createAssetLoader();
  let launched = false;

  function launch(): void {
    if (launched) {
      return;
    }
    launched = true;
    loadingScreen.hide();
    startGame(assets);
  }

  const loadingScreen = createLoadingScreen(container, {
    onRetry() {
      loadingScreen.startRetry();
      void assets
        .retryFailed((progress) => loadingScreen.setProgress(progress))
        .then((result) => {
          if (result.failedIds.length === 0) {
            launch();
          } else {
            loadingScreen.showFailure(result.failedIds.length);
          }
        });
    },
    onContinue() {
      launch();
    },
  });

  const result = await assets.loadAll((progress) =>
    loadingScreen.setProgress(progress),
  );
  if (result.failedIds.length === 0) {
    launch();
  } else {
    loadingScreen.showFailure(result.failedIds.length);
  }
}

void boot();
