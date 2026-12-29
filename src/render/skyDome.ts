import * as THREE from 'three';
import { theme } from './theme';

/** Big enough to hold the whole scene, small enough for the far plane (200). */
const DOME_RADIUS = 140;

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 skyTop;
  uniform vec3 skyMiddle;
  uniform vec3 skyHorizon;
  varying vec3 vDirection;
  void main() {
    float height = normalize(vDirection).y;
    vec3 color = mix(skyHorizon, skyMiddle, smoothstep(0.0, 0.45, height));
    color = mix(color, skyTop, smoothstep(0.35, 1.0, height));
    // Below the horizon the warm glow sinks into a deep blue sky-sea.
    color = mix(color, skyMiddle, smoothstep(0.0, 0.5, -height));
    color = mix(color, skyTop, smoothstep(0.4, 0.95, -height));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Gradient sphere around the scene: warm horizon, blue zenith. */
export function createSkyDome(): THREE.Mesh {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      skyTop: { value: new THREE.Color(theme.skyTop) },
      skyMiddle: { value: new THREE.Color(theme.skyMiddle) },
      skyHorizon: { value: new THREE.Color(theme.skyHorizon) },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(DOME_RADIUS, 32, 16),
    material,
  );
  dome.name = 'sky-dome';
  dome.renderOrder = -1;
  dome.frustumCulled = false; // The camera sits inside the dome.
  return dome;
}
