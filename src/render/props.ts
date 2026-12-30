import * as THREE from 'three';
import { cellToWorld } from '../game/grid';
import {
  DECORATION_LAYOUT,
  type PropKind,
  type PropPlacement,
} from '../game/decorations';
import type { AssetLibrary } from './assets';
import type { ModelId } from './modelManifest';
import type { Occluder } from './occlusion';
import { theme } from './theme';
import { mergeParts } from './vertexColors';

export interface PropsView {
  group: THREE.Group;
  /** Tall trees whose individual materials can fade when they hide the character. */
  occluders: readonly Occluder[];
  update(deltaSeconds: number): void;
}

const MODEL_BY_KIND: Readonly<Record<PropKind, ModelId>> = {
  tree: 'nature.tree.a',
  rock: 'nature.rock.a',
  bush: 'nature.bush.a',
  grass: 'nature.grass.a',
  flower: 'nature.flower.a',
};

/** Sway amplitude per kind in world units; rocks stay put. */
const SWAY_BY_KIND: Readonly<Record<PropKind, number>> = {
  tree: 0.03,
  rock: 0,
  bush: 0.045,
  grass: 0.07,
  flower: 0.06,
};

const CASTS_SHADOW: Readonly<Record<PropKind, boolean>> = {
  tree: true,
  rock: true,
  bush: true,
  grass: false,
  flower: false,
};

/** Blossom colors from the theme palette, picked by placement colorIndex. */
const FLOWER_COLORS: readonly string[] = [
  theme.error,
  theme.coin,
  theme.techGlow,
];

/** The flower kit model names its stem material "grass". */
const FLOWER_STEM_MATERIAL = 'grass';

interface ModelMesh {
  readonly mesh: THREE.Mesh;
  readonly geometry: THREE.BufferGeometry;
}

/**
 * Every prop kind in one instanced mesh, placed by the seeded decoration
 * layout. Wind sway is a small vertex shader push weighted by height.
 */
export function createProps(
  assets: AssetLibrary,
  options: { motion: boolean },
): PropsView {
  const group = new THREE.Group();
  group.name = 'props';
  const time = { value: 0 };

  const byKind = new Map<PropKind, PropPlacement[]>();
  for (const prop of DECORATION_LAYOUT.props) {
    const list = byKind.get(prop.kind);
    if (list === undefined) {
      byKind.set(prop.kind, [prop]);
    } else {
      list.push(prop);
    }
  }

  const occluders: Occluder[] = [];
  for (const kind of Object.keys(MODEL_BY_KIND) as PropKind[]) {
    const placements = byKind.get(kind);
    if (placements === undefined || placements.length === 0) {
      continue;
    }
    const model = assets.getModel(MODEL_BY_KIND[kind]);
    if (kind === 'tree') {
      addTrees(group, model, placements, time, occluders);
    } else if (kind === 'flower') {
      addFlowers(group, model, placements, time);
    } else {
      const { geometry, material } = mergedModel(model);
      if (SWAY_BY_KIND[kind] > 0) {
        applySway(material, time, SWAY_BY_KIND[kind]);
      }
      group.add(
        makeInstances(`props-${kind}`, kind, geometry, material, placements),
      );
    }
  }

  return {
    group,
    occluders,
    update(deltaSeconds: number): void {
      if (options.motion) {
        time.value += deltaSeconds;
      }
    },
  };
}

/** Collects a model's meshes with their transforms baked into the geometry. */
function collectMeshes(model: THREE.Object3D): ModelMesh[] {
  model.updateMatrixWorld(true);
  const meshes: ModelMesh[] = [];
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      meshes.push({
        mesh: child,
        geometry: child.geometry.clone().applyMatrix4(child.matrixWorld),
      });
    }
  });
  return meshes;
}

function materialOf(mesh: THREE.Mesh): THREE.Material {
  return Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
}

/** One merged geometry with the model's own material, cloned for reuse. */
function mergedModel(model: THREE.Object3D): {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
} {
  const meshes = collectMeshes(model);
  if (meshes.length === 0) {
    throw new Error('Prop model has no meshes');
  }
  return {
    geometry: mergeParts(meshes.map((part) => part.geometry)),
    material: materialOf(meshes[0].mesh).clone(),
  };
}

/**
 * Trees are separate meshes with cloned materials so the occluder fader can
 * fade one tree without touching the rest. There are only a handful of them.
 */
function addTrees(
  group: THREE.Group,
  model: THREE.Object3D,
  placements: readonly PropPlacement[],
  time: { value: number },
  occluders: Occluder[],
): void {
  const { geometry, material } = mergedModel(model);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (box === null) {
    throw new Error('Tree model has no bounds');
  }
  const centerX = (box.min.x + box.max.x) / 2;
  const centerZ = (box.min.z + box.max.z) / 2;
  const baseRadius = Math.hypot(
    box.max.x - box.min.x,
    box.max.z - box.min.z,
  ) / 2;
  const baseHeight = box.max.y;

  placements.forEach((placement, index) => {
    const treeMaterial = material.clone();
    treeMaterial.transparent = true;
    applySway(treeMaterial, time, SWAY_BY_KIND.tree);

    const mesh = new THREE.Mesh(geometry, treeMaterial);
    const world = cellToWorld(placement.cell);
    mesh.position.set(
      world.x + placement.offsetX,
      0,
      world.z + placement.offsetZ,
    );
    mesh.rotation.y = placement.rotation;
    mesh.scale.setScalar(placement.scale);
    mesh.castShadow = CASTS_SHADOW.tree;
    mesh.receiveShadow = CASTS_SHADOW.tree;
    mesh.name = `props-tree-${index}`;
    group.add(mesh);

    const cos = Math.cos(placement.rotation);
    const sin = Math.sin(placement.rotation);
    const offsetX = (centerX * cos + centerZ * sin) * placement.scale;
    const offsetZ = (-centerX * sin + centerZ * cos) * placement.scale;
    occluders.push({
      blocker: {
        id: `tree-${index}`,
        x: mesh.position.x + offsetX,
        z: mesh.position.z + offsetZ,
        radius: baseRadius * placement.scale,
        height: baseHeight * placement.scale,
      },
      material: treeMaterial,
    });
  });
}

/**
 * Flowers ship as an unlit red model with a green stem. The island wants
 * theme colors, so both parts get fresh materials and the blossoms are
 * recolored per instance from the palette.
 */
function addFlowers(
  group: THREE.Group,
  model: THREE.Object3D,
  placements: readonly PropPlacement[],
  time: { value: number },
): void {
  const stemGeometries: THREE.BufferGeometry[] = [];
  const blossomGeometries: THREE.BufferGeometry[] = [];
  for (const { mesh, geometry } of collectMeshes(model)) {
    if (materialOf(mesh).name === FLOWER_STEM_MATERIAL) {
      stemGeometries.push(geometry);
    } else {
      blossomGeometries.push(geometry);
    }
  }

  if (stemGeometries.length > 0) {
    const stem = new THREE.MeshStandardMaterial({
      color: theme.grassDark,
      roughness: 0.8,
      flatShading: true,
    });
    applySway(stem, time, SWAY_BY_KIND.flower);
    group.add(
      makeInstances(
        'props-flower-stem',
        'flower',
        mergeParts(stemGeometries),
        stem,
        placements,
      ),
    );
  }

  if (blossomGeometries.length > 0) {
    const blossom = new THREE.MeshStandardMaterial({
      color: theme.white,
      roughness: 0.7,
      flatShading: true,
    });
    applySway(blossom, time, SWAY_BY_KIND.flower);
    group.add(
      makeInstances(
        'props-flower-blossom',
        'flower',
        mergeParts(blossomGeometries),
        blossom,
        placements,
        FLOWER_COLORS,
      ),
    );
  }
}

/** Pushes the vertex shader so plants bend gently with the wind. */
function applySway(
  material: THREE.Material,
  time: { value: number },
  amplitude: number,
): void {
  const sway = { value: amplitude };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uSway = sway;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;\nuniform float uSway;',
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 instanceCell = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #else
          vec2 instanceCell = vec2(0.0);
        #endif
        float swayPhase = uTime * 1.7 + instanceCell.x * 0.8 + instanceCell.y * 1.1;
        float swayWeight = smoothstep(0.05, 1.2, position.y);
        transformed.x += sin(swayPhase) * uSway * swayWeight;
        transformed.z += cos(swayPhase * 0.83) * uSway * swayWeight * 0.6;`,
      );
  };
}

function makeInstances(
  name: string,
  kind: PropKind,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  placements: readonly PropPlacement[],
  colors?: readonly string[],
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, placements.length);
  mesh.name = name;
  // Instances sit all over the map, far from the geometry's origin.
  mesh.frustumCulled = false;
  mesh.castShadow = CASTS_SHADOW[kind];
  mesh.receiveShadow = CASTS_SHADOW[kind];

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();

  placements.forEach((placement, index) => {
    const world = cellToWorld(placement.cell);
    position.set(world.x + placement.offsetX, 0, world.z + placement.offsetZ);
    quaternion.setFromAxisAngle(up, placement.rotation);
    scale.setScalar(placement.scale);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(index, matrix);
    if (colors !== undefined) {
      mesh.setColorAt(
        index,
        color.set(colors[placement.colorIndex % colors.length]),
      );
    }
  });
  if (mesh.instanceColor !== null) {
    mesh.instanceColor.needsUpdate = true;
  }
  return mesh;
}
