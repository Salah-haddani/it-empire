import * as THREE from 'three';
import type { Building, BuildingKind } from '../game/buildings';
import {
  advanceFx,
  DROP_IMPACT,
  DROP_SECONDS,
  dropPose,
  lampBrightness,
  REMOVAL_SECONDS,
  removalPose,
  SETTLED_POSE,
  type BuildingPose,
} from '../game/buildingFx';
import { cellKey, cellToWorld, type Cell } from '../game/grid';
import {
  wallLinks,
  wallNeighbor,
  WALL_DIRECTIONS,
} from '../game/wallLinks';
import type { PickTarget } from '../input/groundPointer';
import { createBuildingLabel, type BuildingLabel } from './buildingLabel';
import {
  BOX_LABEL_Y,
  BOX_OCCLUDER,
  boxBodyGeometry,
  boxLightsGeometry,
  WALL_LABEL_Y,
  WALL_OCCLUDER,
  wallGeometryForLinks,
} from './buildingModels';
import type { Occluder } from './occlusion';
import { theme } from './theme';

export interface BuildingsViewOptions {
  readonly motion: boolean;
  /** Live pick target list shared with pointer input. */
  readonly pickTargets: PickTarget[];
  readonly onDust?: (position: { x: number; z: number }, amount: number) => void;
}

export interface BuildingActionOptions {
  /** Play the drop-in or shrink animation. Ignored for reduced motion. */
  readonly animate?: boolean;
}

export interface BuildingsView {
  group: THREE.Group;
  add(building: Building, options?: BuildingActionOptions): void;
  remove(id: string, options?: BuildingActionOptions): void;
  rename(id: string, name: string | undefined): void;
  /** Shows a green/red placement silhouette, or hides it with null. */
  setGhost(kind: BuildingKind | null, cell: Cell | null, valid: boolean): void;
  occluder(id: string): Occluder | null;
  update(deltaSeconds: number, elapsedSeconds: number): void;
}

type EntryState = 'dropping' | 'settled' | 'removing';

interface Entry {
  readonly id: string;
  readonly kind: BuildingKind;
  readonly cell: Cell;
  name: string | undefined;
  readonly root: THREE.Group;
  readonly body: THREE.Mesh;
  readonly lights: THREE.Mesh | null;
  readonly bodyMaterial: THREE.MeshStandardMaterial;
  readonly lightsMaterial: THREE.MeshBasicMaterial | null;
  readonly occluder: Occluder;
  readonly pickTargets: PickTarget[];
  readonly phase: number;
  label: BuildingLabel | null;
  state: EntryState;
  progress: number;
  dustEmitted: boolean;
}

const GHOST_OPACITY = 0.55;

function labelYFor(kind: BuildingKind): number {
  return kind === 'box' ? BOX_LABEL_Y : WALL_LABEL_Y;
}

function phaseForId(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index++) {
    hash = (hash * 31 + id.charCodeAt(index)) % 1000;
  }
  return (hash / 1000) * Math.PI * 2;
}

function applyPose(root: THREE.Group, pose: BuildingPose): void {
  root.position.y = pose.offsetY;
  root.scale.set(pose.scaleX, pose.scaleY, pose.scaleZ);
}

/**
 * Player-placed IT boxes and walls with procedural low-poly models, wall
 * connector links, drop/shrink animation, lamps, name labels and ghost preview.
 */
export function createBuildingsView(options: BuildingsViewOptions): BuildingsView {
  const group = new THREE.Group();
  group.name = 'buildings';

  const placed = new Map<string, Entry>();
  const placedCells = new Map<string, string>();
  const wallCells = new Set<string>();
  const removing: Entry[] = [];
  const ghostMaterial = new THREE.MeshBasicMaterial({
    color: theme.success,
    transparent: true,
    opacity: GHOST_OPACITY,
    depthWrite: false,
    toneMapped: false,
  });
  let ghost: THREE.Mesh | null = null;

  function isWallCell(cell: Cell): boolean {
    return wallCells.has(cellKey(cell));
  }

  function entryAtCell(cell: Cell): Entry | null {
    const id = placedCells.get(cellKey(cell));
    return id === undefined ? null : (placed.get(id) ?? null);
  }

  function refreshWallAt(cell: Cell): void {
    const entry = entryAtCell(cell);
    if (entry === null || entry.kind !== 'wall') {
      return;
    }
    entry.body.geometry = wallGeometryForLinks(wallLinks(cell, isWallCell));
  }

  function refreshWallsAround(cell: Cell): void {
    refreshWallAt(cell);
    for (const direction of WALL_DIRECTIONS) {
      refreshWallAt(wallNeighbor(cell, direction));
    }
  }

  function emitDust(entry: Entry, amount: number): void {
    if (!options.motion || options.onDust === undefined) {
      return;
    }
    options.onDust(
      { x: entry.root.position.x, z: entry.root.position.z },
      amount,
    );
  }

  function removePickTargets(entry: Entry): void {
    for (const target of entry.pickTargets) {
      const index = options.pickTargets.indexOf(target);
      if (index !== -1) {
        options.pickTargets.splice(index, 1);
      }
    }
  }

  function removeLabel(entry: Entry): void {
    if (entry.label === null) {
      return;
    }
    group.remove(entry.label.sprite);
    entry.label.dispose();
    entry.label = null;
  }

  function addLabel(entry: Entry): void {
    if (entry.name === undefined) {
      return;
    }
    const position = cellToWorld(entry.cell);
    const label = createBuildingLabel(entry.name);
    label.sprite.position.set(position.x, labelYFor(entry.kind), position.z);
    group.add(label.sprite);
    entry.label = label;
  }

  function finishRemoval(entry: Entry): void {
    group.remove(entry.root);
    entry.bodyMaterial.dispose();
    entry.lightsMaterial?.dispose();
  }

  function createEntry(
    building: Building,
    animate: boolean,
  ): Entry {
    const position = cellToWorld(building.cell);
    const root = new THREE.Group();
    root.name = `building-${building.id}`;
    root.position.set(position.x, 0, position.z);
    group.add(root);

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: theme.white,
      vertexColors: true,
      flatShading: true,
      roughness: 0.7,
    });
    const bodyGeometry =
      building.kind === 'wall'
        ? wallGeometryForLinks(wallLinks(building.cell, isWallCell))
        : boxBodyGeometry();
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.name = `building-body-${building.id}`;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    let lights: THREE.Mesh | null = null;
    let lightsMaterial: THREE.MeshBasicMaterial | null = null;
    if (building.kind === 'box') {
      lightsMaterial = new THREE.MeshBasicMaterial({
        color: theme.white,
        vertexColors: true,
        toneMapped: false,
      });
      lights = new THREE.Mesh(boxLightsGeometry(), lightsMaterial);
      lights.name = `building-lights-${building.id}`;
      root.add(lights);
    }

    const shape = building.kind === 'box' ? BOX_OCCLUDER : WALL_OCCLUDER;
    const occluder: Occluder = {
      blocker: {
        id: `building-${building.id}`,
        x: position.x,
        z: position.z,
        radius: shape.radius,
        height: shape.height,
      },
      material: bodyMaterial,
      ...(lightsMaterial === null ? {} : { extraMaterials: [lightsMaterial] }),
    };

    const pickTargets: PickTarget[] = [];
    for (const mesh of lights === null ? [body] : [body, lights]) {
      const target: PickTarget = { object: mesh, cells: [building.cell] };
      pickTargets.push(target);
      options.pickTargets.push(target);
    }

    const dropping = animate && options.motion;
    const entry: Entry = {
      id: building.id,
      kind: building.kind,
      cell: { col: building.cell.col, row: building.cell.row },
      name: building.name,
      root,
      body,
      lights,
      bodyMaterial,
      lightsMaterial,
      occluder,
      pickTargets,
      phase: phaseForId(building.id),
      label: null,
      state: dropping ? 'dropping' : 'settled',
      progress: 0,
      dustEmitted: false,
    };
    if (dropping) {
      applyPose(root, dropPose(0));
    } else {
      applyPose(root, SETTLED_POSE);
    }
    return entry;
  }

  return {
    group,

    add(building: Building, actionOptions?: BuildingActionOptions): void {
      const entry = createEntry(
        building,
        actionOptions?.animate === true,
      );
      placed.set(entry.id, entry);
      placedCells.set(cellKey(entry.cell), entry.id);
      if (entry.kind === 'wall') {
        wallCells.add(cellKey(entry.cell));
        refreshWallsAround(entry.cell);
      }
      if (entry.name !== undefined) {
        addLabel(entry);
      }
    },

    remove(id: string, actionOptions?: BuildingActionOptions): void {
      const entry = placed.get(id);
      if (entry === undefined) {
        return;
      }
      placed.delete(id);
      placedCells.delete(cellKey(entry.cell));
      if (entry.kind === 'wall') {
        wallCells.delete(cellKey(entry.cell));
        refreshWallsAround(entry.cell);
      }
      removePickTargets(entry);
      removeLabel(entry);
      entry.state = 'removing';
      entry.progress = 0;

      if (actionOptions?.animate !== true || !options.motion) {
        finishRemoval(entry);
        return;
      }
      emitDust(entry, 7);
      removing.push(entry);
    },

    rename(id: string, name: string | undefined): void {
      const entry = placed.get(id);
      if (entry === undefined) {
        return;
      }
      const trimmed = name?.trim();
      entry.name =
        trimmed === undefined || trimmed.length === 0 ? undefined : trimmed;
      removeLabel(entry);
      addLabel(entry);
    },

    setGhost(
      kind: BuildingKind | null,
      cell: Cell | null,
      valid: boolean,
    ): void {
      if (kind === null || cell === null) {
        if (ghost !== null) {
          ghost.visible = false;
        }
        return;
      }
      if (ghost === null) {
        ghost = new THREE.Mesh(boxBodyGeometry(), ghostMaterial);
        ghost.name = 'building-ghost';
        ghost.renderOrder = 2;
        group.add(ghost);
      }
      ghost.geometry =
        kind === 'wall'
          ? wallGeometryForLinks(wallLinks(cell, isWallCell))
          : boxBodyGeometry();
      const position = cellToWorld(cell);
      ghost.position.set(position.x, 0.01, position.z);
      ghost.scale.set(1, 1, 1);
      ghostMaterial.color.set(valid ? theme.success : theme.error);
      ghostMaterial.opacity = valid ? GHOST_OPACITY : 0.6;
      ghost.visible = true;
    },

    occluder(id: string): Occluder | null {
      return placed.get(id)?.occluder ?? null;
    },

    update(deltaSeconds: number, elapsedSeconds: number): void {
      for (const entry of placed.values()) {
        if (entry.state === 'dropping') {
          const previous = entry.progress;
          entry.progress = advanceFx(
            entry.progress,
            deltaSeconds,
            DROP_SECONDS,
          );
          if (
            !entry.dustEmitted &&
            previous < DROP_IMPACT &&
            entry.progress >= DROP_IMPACT
          ) {
            entry.dustEmitted = true;
            emitDust(entry, 9);
          }
          if (entry.progress >= 1) {
            entry.state = 'settled';
            applyPose(entry.root, SETTLED_POSE);
          } else {
            applyPose(entry.root, dropPose(entry.progress));
          }
        }
        if (entry.lightsMaterial !== null) {
          const brightness = options.motion
            ? lampBrightness(elapsedSeconds, entry.phase)
            : 1;
          entry.lightsMaterial.color.setScalar(brightness);
        }
      }

      for (let index = removing.length - 1; index >= 0; index--) {
        const entry = removing[index];
        entry.progress = advanceFx(
          entry.progress,
          deltaSeconds,
          REMOVAL_SECONDS,
        );
        applyPose(entry.root, removalPose(entry.progress));
        if (entry.progress >= 1) {
          finishRemoval(entry);
          removing.splice(index, 1);
        }
      }
    },
  };
}
