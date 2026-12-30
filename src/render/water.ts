import * as THREE from 'three';
import { cellToWorld } from '../game/grid';
import { DECORATION_LAYOUT } from '../game/decorations';
import type { WaterfallEdge } from '../game/decorations';
import { theme } from './theme';
import { mergeParts } from './vertexColors';

export interface WaterView {
  /** Material for the instanced water tiles; carries the soft color wave. */
  tileMaterial: THREE.MeshStandardMaterial;
  /** Waterfall sheets and pools at the island rim. */
  group: THREE.Group;
  update(deltaSeconds: number): void;
}

/** Where a waterfall leaves the island: outward direction and sheet facing. */
const EDGE_DIRECTION: Readonly<
  Record<WaterfallEdge, { x: number; z: number; rotation: number }>
> = {
  north: { x: 0, z: -1, rotation: Math.PI },
  east: { x: 1, z: 0, rotation: Math.PI / 2 },
  south: { x: 0, z: 1, rotation: 0 },
  west: { x: -1, z: 0, rotation: -Math.PI / 2 },
};

const POOL_OFFSET = 0.1;
const POOL_RADIUS = 0.36;
const SHEET_OFFSET = 0.51;
const SHEET_WIDTH = 0.66;
const SHEET_TOP = 0.04;
const SHEET_BOTTOM = -3.6;

export function createWaterView(options: { motion: boolean }): WaterView {
  const time = { value: 0 };
  const tileMaterial = createTileMaterial(time);
  const group = new THREE.Group();
  group.name = 'waterfalls';
  group.add(createSheets(time), createPools());

  return {
    tileMaterial,
    group,
    update(deltaSeconds: number): void {
      if (options.motion) {
        time.value += deltaSeconds;
      }
    },
  };
}

/** The water tiles stay white; their instance colors carry the base tint. */
function createTileMaterial(time: { value: number }): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: theme.white,
    roughness: 0.35,
  });
  const waveColor = {
    value: new THREE.Color(theme.water).lerp(new THREE.Color(theme.techGlow), 0.5),
  };

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uWaveColor = waveColor;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWaveWorld;',
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        #ifdef USE_INSTANCING
          vWaveWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vWaveWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vWaveWorld;\nuniform float uTime;\nuniform vec3 uWaveColor;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float wave = sin(vWaveWorld.x * 2.3 + uTime * 1.3)
            * sin((vWaveWorld.x + vWaveWorld.z) * 1.9 - uTime * 0.9);
          float soft = 0.5 + 0.5 * wave;
          diffuseColor.rgb = mix(diffuseColor.rgb, uWaveColor, 0.12 + 0.3 * soft * soft);
        }`,
      );
  };

  return material;
}

/** One sheet per waterfall, merged so all falls share a single draw call. */
function createSheets(time: { value: number }): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  for (const spot of DECORATION_LAYOUT.waterfalls) {
    const direction = EDGE_DIRECTION[spot.edge];
    const position = cellToWorld(spot.cell);
    parts.push(
      new THREE.PlaneGeometry(SHEET_WIDTH, SHEET_TOP - SHEET_BOTTOM, 1, 8)
        .translate(0, (SHEET_TOP + SHEET_BOTTOM) / 2, 0)
        .rotateY(direction.rotation)
        .translate(
          position.x + direction.x * SHEET_OFFSET,
          0,
          position.z + direction.z * SHEET_OFFSET,
        ),
    );
  }

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: time,
      uColor: {
        value: new THREE.Color(theme.water).lerp(new THREE.Color(theme.white), 0.25),
      },
      uFoam: { value: new THREE.Color(theme.white) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 flowing = position;
        // The stream widens a little as it falls.
        flowing.x *= mix(1.1, 0.9, vUv.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(flowing, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uFoam;
      varying vec2 vUv;
      void main() {
        float flow = vUv.y + uTime * 0.45;
        float streaks = sin(vUv.x * 21.0 + sin(flow * 7.0) * 1.4) * 0.5 + 0.5;
        vec3 color = mix(uColor, uFoam, smoothstep(0.25, 0.75, streaks) * 0.45);
        color = mix(color, uFoam, smoothstep(0.82, 1.0, vUv.y) * 0.85);
        float alpha = smoothstep(0.0, 0.18, vUv.y);
        gl_FragColor = vec4(color, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(mergeParts(parts), material);
  mesh.name = 'waterfall-sheets';
  return mesh;
}

/** Small pools at the top of each fall, merged into one mesh. */
function createPools(): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  for (const spot of DECORATION_LAYOUT.waterfalls) {
    const direction = EDGE_DIRECTION[spot.edge];
    const position = cellToWorld(spot.cell);
    parts.push(
      new THREE.CylinderGeometry(POOL_RADIUS, POOL_RADIUS * 0.85, 0.1, 10)
        .translate(
          position.x + direction.x * POOL_OFFSET,
          -0.01,
          position.z + direction.z * POOL_OFFSET,
        ),
    );
  }

  const mesh = new THREE.Mesh(
    mergeParts(parts),
    new THREE.MeshStandardMaterial({
      color: theme.water,
      roughness: 0.3,
    }),
  );
  mesh.name = 'waterfall-pools';
  mesh.receiveShadow = true;
  return mesh;
}
