import * as THREE from 'three';
import { cellToWorld } from '../game/grid';
import { STATIONS, type Station } from '../game/stations';
import {
  celebrationBurst,
  celebrationPop,
  markerBounce,
  stepCelebration,
} from '../game/stationFx';
import type { PickTarget } from '../input/groundPointer';
import type { AssetLibrary } from './assets';
import type { ModelId } from './modelManifest';
import type { Occluder } from './occlusion';
import { theme } from './theme';
import { mergeParts } from './vertexColors';

export interface StationsView {
  group: THREE.Group;
  /** Landmark meshes that map a click to their station cell. */
  pickTargets: readonly PickTarget[];
  /** One occluder per landmark for the character-visibility fader. */
  occluders: readonly Occluder[];
  /** Marks a station completed and plays its celebration. */
  celebrate(stationId: string): void;
  update(deltaSeconds: number, elapsedSeconds: number): void;
}

interface StationStyle {
  readonly model: ModelId;
  readonly accent: string;
  /** Rotation so the landmark front faces the plaza path. */
  readonly yaw: number;
  /** Pack model scale to land in the 1.5 to 2.2 unit landmark band. */
  readonly scale: number;
  /** Model centre this far behind the cell centre the character stops on. */
  readonly back: number;
  /** Cylinder the occlusion fader fades the landmark in. */
  readonly blocker: { readonly radius: number; readonly height: number };
}

const STATION_STYLES: Readonly<Record<string, StationStyle>> = {
  hardware: {
    model: 'station.hardware.workshop',
    accent: theme.stationHardware,
    yaw: -Math.PI / 2,
    scale: 0.95,
    back: 1.01,
    blocker: { radius: 0.9, height: 1.7 },
  },
  software: {
    model: 'station.software.tower',
    accent: theme.stationSoftware,
    yaw: Math.PI / 2,
    scale: 1.1,
    back: 0.87,
    blocker: { radius: 0.8, height: 2.3 },
  },
  networks: {
    model: 'station.networks.antenna',
    accent: theme.stationNetworks,
    yaw: 0,
    scale: 1.6,
    back: 0.81,
    blocker: { radius: 0.75, height: 1.4 },
  },
};

const RING_Y = 0.02;
const BURST_Y = 0.035;
/** Marker and gold flag hover above the cell centre the character stops on. */
const MARKER_Y = 1.85;
const LABEL_Y = 2.55;
const RING_PULSE_SPEED = 2.2;
const MARKER_SPIN_SPEED = 1.4;
const FAN_SPIN_SPEED = 4;
const SCREEN_BOB_HEIGHT = 0.05;
const SCREEN_BOB_SPEED = 1.6;
/** Seconds for a networks pulse to travel its full node loop. */
const PULSE_LOOP_SECONDS = 3;

interface StationView {
  readonly station: Station;
  readonly ring: THREE.Mesh;
  readonly ringMaterial: THREE.MeshBasicMaterial;
  readonly burst: THREE.Mesh;
  readonly burstMaterial: THREE.MeshBasicMaterial;
  readonly marker: THREE.Mesh;
  readonly flag: THREE.Group;
  readonly label: THREE.Sprite;
  readonly fan: THREE.Mesh | null;
  readonly screens: readonly THREE.Object3D[];
  readonly screensBaseY: number;
  readonly pulses: readonly THREE.Mesh[];
  readonly pulseLoop: readonly THREE.Vector3[] | null;
  /** Per-station phase offset so the stations never move in lockstep. */
  readonly phase: number;
  completed: boolean;
  /** 1 when settled, otherwise the running celebration timeline. */
  celebration: number;
}

/**
 * Each learning station as a landmark in its accent colour: a pack model
 * base, animated primitive accents, a glowing ring, a floating label, and
 * a bouncing marker that turns into a gold flag once the quiz is solved.
 */
export function createStations(
  assets: AssetLibrary,
  options: { motion: boolean; completedStationIds: readonly string[] },
): StationsView {
  const group = new THREE.Group();
  group.name = 'stations';
  const pickTargets: PickTarget[] = [];
  const occluders: Occluder[] = [];
  const views: StationView[] = [];
  const completed = new Set(options.completedStationIds);

  const ringGeometry = new THREE.RingGeometry(0.38, 0.48, 32);
  ringGeometry.rotateX(-Math.PI / 2);
  const burstGeometry = new THREE.RingGeometry(0.42, 0.52, 32);
  burstGeometry.rotateX(-Math.PI / 2);
  const markerGeometry = new THREE.OctahedronGeometry(0.16);

  STATIONS.forEach((station, phase) => {
    const style = STATION_STYLES[station.id];
    const position = cellToWorld(station.cell);

    const stationGroup = new THREE.Group();
    stationGroup.name = `station-${station.id}`;
    stationGroup.position.set(position.x, 0, position.z);
    group.add(stationGroup);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: style.accent,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.y = RING_Y;
    stationGroup.add(ring);

    const burstMaterial = new THREE.MeshBasicMaterial({
      color: style.accent,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const burst = new THREE.Mesh(burstGeometry, burstMaterial);
    burst.position.y = BURST_Y;
    burst.visible = false;
    stationGroup.add(burst);

    // The landmark group sits behind the ring; local +z points away from
    // the plaza, so every accent is placed facing the arriving character.
    const landmark = new THREE.Group();
    landmark.name = `station-landmark-${station.id}`;
    landmark.rotation.y = style.yaw;
    landmark.position.z = style.back;
    stationGroup.add(landmark);

    const base = assets.getModel(style.model);
    base.name = `station-base-${station.id}`;
    base.scale.setScalar(style.scale);
    // Kit models can carry internal node offsets (the Kenney space dish
    // ships translated by [2, 0, 1.5]), so centre every base on its
    // landmark instead of trusting the file's origin.
    const bounds = new THREE.Box3().setFromObject(base);
    const centre = bounds.getCenter(new THREE.Vector3());
    base.position.set(-centre.x, 0, -centre.z);
    // Clone the base materials so the occlusion fader can fade one landmark
    // without touching the other stations or the shared loaded scene.
    const materials: THREE.Material[] = [];
    base.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const clone = Array.isArray(child.material)
          ? child.material.map((material) => material.clone())
          : child.material.clone();
        child.material = clone;
        materials.push(Array.isArray(clone) ? clone[0] : clone);
      }
    });
    landmark.add(base);

    let fan: THREE.Mesh | null = null;
    let screens: THREE.Object3D[] = [];
    let pulses: THREE.Mesh[] = [];
    let pulseLoop: readonly THREE.Vector3[] | null = null;

    if (station.id === 'hardware') {
      const accent = accentMaterial(style.accent);
      landmark.add(
        shadowed(
          new THREE.Mesh(createChipGeometry(), accent),
          `station-chip-${station.id}`,
        ),
      );
      fan = shadowed(
        new THREE.Mesh(createFanGeometry(), accentMaterial(style.accent)),
        `station-fan-${station.id}`,
      );
      fan.position.set(0.38, 1.58, -0.3);
      landmark.add(fan);
    } else if (station.id === 'software') {
      landmark.add(
        shadowed(
          new THREE.Mesh(createMastGeometry(), accentMaterial(style.accent)),
          `station-mast-${station.id}`,
        ),
      );
      screens = [-1, 1].map((side) => {
        const screen = assets.getModel('station.software.screen');
        screen.name = `station-screen-${station.id}`;
        screen.scale.setScalar(0.55);
        screen.position.set(side * 0.62, 0.78, -0.05);
        screen.rotation.y = -side * 0.35;
        landmark.add(screen);
        return screen;
      });
    } else {
      const glow = new THREE.MeshBasicMaterial({ color: style.accent });
      const nodes = new THREE.Mesh(createNodesGeometry(), glow);
      nodes.name = `station-nodes-${station.id}`;
      landmark.add(nodes);
      const pulseGeometry = new THREE.SphereGeometry(0.05, 8, 6);
      const loop: readonly THREE.Vector3[] = [
        new THREE.Vector3(-0.62, 1.25, -0.3),
        new THREE.Vector3(0.62, 1.25, -0.3),
        new THREE.Vector3(0, 1.05, 0.15),
      ];
      pulseLoop = loop;
      pulses = [0, 1, 2].map((index) => {
        const pulse = new THREE.Mesh(pulseGeometry, glow);
        pulse.name = `station-pulse-${station.id}`;
        loopPoint(loop, index / 3, pulse.position);
        landmark.add(pulse);
        return pulse;
      });
    }

    // Every solid landmark part maps a click to the station cell.
    landmark.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        pickTargets.push({ object: child, cells: [station.cell] });
      }
    });

    const backX = Math.sin(style.yaw) * style.back;
    const backZ = Math.cos(style.yaw) * style.back;
    occluders.push({
      blocker: {
        id: `station-${station.id}`,
        x: position.x + backX,
        z: position.z + backZ,
        radius: style.blocker.radius,
        height: style.blocker.height,
      },
      material: materials[0],
    });

    const marker = new THREE.Mesh(markerGeometry, new THREE.MeshBasicMaterial({
      color: style.accent,
    }));
    marker.name = `station-marker-${station.id}`;
    marker.position.y = MARKER_Y;
    stationGroup.add(marker);

    const flag = createFlag(station.id);
    stationGroup.add(flag);

    const label = createLabel(station, style.accent);
    stationGroup.add(label);

    const isCompleted = completed.has(station.id);
    marker.visible = !isCompleted;
    flag.visible = isCompleted;
    flag.scale.setScalar(isCompleted ? 1 : 0.001);

    views.push({
      station,
      ring,
      ringMaterial,
      burst,
      burstMaterial,
      marker,
      flag,
      label,
      fan,
      screens,
      screensBaseY: 0.78,
      pulses,
      pulseLoop,
      phase,
      completed: isCompleted,
      celebration: 1,
    });
  });

  function celebrate(stationId: string): void {
    const view = views.find((entry) => entry.station.id === stationId);
    if (view === undefined || view.completed) {
      return;
    }
    view.completed = true;
    view.marker.visible = false;
    view.flag.visible = true;
    if (!options.motion) {
      view.celebration = 1;
      view.flag.scale.setScalar(1);
      return;
    }
    view.celebration = 0;
  }

  return {
    group,
    pickTargets,
    occluders,
    celebrate,
    update(deltaSeconds: number, elapsedSeconds: number): void {
      for (const view of views) {
        if (view.completed && view.celebration < 1) {
          view.celebration = stepCelebration(
            view.celebration,
            deltaSeconds,
          );
          view.flag.scale.setScalar(
            Math.max(celebrationPop(view.celebration), 0.001),
          );
          const burst = celebrationBurst(view.celebration);
          view.burst.visible = burst.opacity > 0;
          view.burst.scale.setScalar(1 + burst.radius * 2.4);
          view.burstMaterial.opacity = burst.opacity * 0.9;
        }
        if (!options.motion) {
          continue;
        }

        const wave = Math.sin(
          elapsedSeconds * RING_PULSE_SPEED + view.phase * 2.1,
        );
        view.ring.scale.set(1 + wave * 0.05, 1, 1 + wave * 0.05);
        view.ringMaterial.opacity = 0.8 + wave * 0.15;

        if (!view.completed) {
          view.marker.position.y =
            MARKER_Y + markerBounce(elapsedSeconds + view.phase * 0.7);
          view.marker.rotation.y += deltaSeconds * MARKER_SPIN_SPEED;
        }

        view.label.position.y =
          LABEL_Y + Math.sin(elapsedSeconds * 1.1 + view.phase) * 0.045;

        if (view.fan !== null) {
          view.fan.rotation.y += deltaSeconds * FAN_SPIN_SPEED;
        }
        view.screens.forEach((screen, index) => {
          screen.position.y =
            view.screensBaseY +
            Math.sin(elapsedSeconds * SCREEN_BOB_SPEED + index * 2.1) *
              SCREEN_BOB_HEIGHT;
        });
        const loop = view.pulseLoop;
        if (loop !== null) {
          view.pulses.forEach((pulse, index) => {
            loopPoint(
              loop,
              (elapsedSeconds / PULSE_LOOP_SECONDS + index / 3) % 1,
              pulse.position,
            );
          });
        }
      }
    },
  };
}

/** Lit accent parts share one look: flat shaded and slightly glossy. */
function accentMaterial(color: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.55,
    flatShading: true,
  });
}

function shadowed(mesh: THREE.Mesh, name: string): THREE.Mesh {
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Hardware roof: a giant chip with pins, plus the mast carrying the fan. */
function createChipGeometry(): THREE.BufferGeometry {
  const chipY = 1.34;
  const parts: THREE.BufferGeometry[] = [
    new THREE.BoxGeometry(0.5, 0.09, 0.5).translate(0, chipY, 0),
  ];
  for (const side of [-1, 1]) {
    for (const pin of [-0.13, 0.13]) {
      parts.push(
        new THREE.BoxGeometry(0.14, 0.03, 0.05).translate(
          side * 0.32,
          chipY,
          pin,
        ),
        new THREE.BoxGeometry(0.05, 0.03, 0.14).translate(
          pin,
          chipY,
          side * 0.32,
        ),
      );
    }
  }
  parts.push(
    new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8).translate(0.38, 1.43, -0.3),
  );
  return mergeParts(parts);
}

/** Spinning roof fan: a hub with three blades reaching outward. */
function createFanGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.05, 0.05, 0.07, 8),
  ];
  for (let blade = 0; blade < 3; blade++) {
    parts.push(
      new THREE.BoxGeometry(0.26, 0.02, 0.09)
        .translate(0.17, 0, 0)
        .rotateY((blade * Math.PI * 2) / 3),
    );
  }
  return mergeParts(parts);
}

/** Software tower tip: a slim mast with a glowing ball on top. */
function createMastGeometry(): THREE.BufferGeometry {
  return mergeParts([
    new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8).translate(0, 1.9, 0),
    new THREE.SphereGeometry(0.055, 10, 8).translate(0, 2.18, 0),
  ]);
}

/** Networks: the two glowing nodes the pulses travel between. */
function createNodesGeometry(): THREE.BufferGeometry {
  return mergeParts([
    new THREE.SphereGeometry(0.09, 10, 8).translate(-0.62, 1.25, -0.3),
    new THREE.SphereGeometry(0.09, 10, 8).translate(0.62, 1.25, -0.3),
  ]);
}

/** Position on a closed loop of points at fraction `phase` (0 to 1). */
function loopPoint(
  points: readonly THREE.Vector3[],
  phase: number,
  target: THREE.Vector3,
): THREE.Vector3 {
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    total += points[i].distanceTo(points[(i + 1) % points.length]);
  }
  let want = (((phase % 1) + 1) % 1) * total;
  for (let i = 0; i < points.length; i++) {
    const next = points[(i + 1) % points.length];
    const length = points[i].distanceTo(next);
    if (want <= length) {
      return target
        .copy(points[i])
        .lerp(next, length === 0 ? 0 : want / length);
    }
    want -= length;
  }
  return target.copy(points[points.length - 1]);
}

/** The gold flag a completed station flies instead of its marker. */
function createFlag(stationId: string): THREE.Group {
  const flag = new THREE.Group();
  flag.name = `station-flag-${stationId}`;

  const gold = new THREE.MeshStandardMaterial({
    color: theme.coin,
    roughness: 0.55,
    flatShading: true,
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.55, 8), gold);
  pole.position.y = 1.83;
  pole.castShadow = true;

  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(0, 2.1);
  pennantShape.lineTo(0.3, 2.03);
  pennantShape.lineTo(0, 1.96);
  pennantShape.closePath();
  const pennant = new THREE.Mesh(
    new THREE.ShapeGeometry(pennantShape),
    new THREE.MeshStandardMaterial({
      color: theme.coin,
      roughness: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  pennant.castShadow = true;

  flag.add(pole, pennant);
  return flag;
}

/** Rounded pill with the station icon and title, always facing the camera. */
function createLabel(station: Station, accent: string): THREE.Sprite {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Canvas 2D context unavailable');
  }

  context.beginPath();
  context.roundRect(24, 76, width - 48, 104, 52);
  context.fillStyle = 'rgba(23, 30, 50, 0.88)';
  context.fill();

  drawStationIcon(context, station.id, 82, 128, accent);

  context.fillStyle = '#ffffff';
  context.font = '600 52px system-ui, sans-serif';
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.fillText(station.title, 132, 130);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  sprite.name = `station-label-${station.id}`;
  sprite.scale.set(1.5, 0.75, 1);
  sprite.position.y = LABEL_Y;
  return sprite;
}

/** Simple line icons drawn per station id so no icon files are needed. */
function drawStationIcon(
  context: CanvasRenderingContext2D,
  stationId: string,
  x: number,
  y: number,
  accent: string,
): void {
  context.strokeStyle = accent;
  context.fillStyle = accent;
  context.lineCap = 'round';
  context.lineWidth = 5;

  switch (stationId) {
    case 'hardware': {
      // Chip: a square with pins reaching out on both sides.
      context.beginPath();
      context.roundRect(x - 18, y - 18, 36, 36, 5);
      context.stroke();
      context.beginPath();
      context.roundRect(x - 7, y - 7, 14, 14, 2);
      context.fill();
      for (const offset of [-10, 0, 10]) {
        context.beginPath();
        context.moveTo(x - 27, y + offset);
        context.lineTo(x - 18, y + offset);
        context.moveTo(x + 18, y + offset);
        context.lineTo(x + 27, y + offset);
        context.stroke();
      }
      break;
    }
    case 'software': {
      context.font = '700 40px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('</>', x, y + 2);
      break;
    }
    case 'networks': {
      // Wifi: a dot under two spreading arcs.
      context.beginPath();
      context.arc(x, y + 12, 4, 0, Math.PI * 2);
      context.fill();
      for (const radius of [13, 23]) {
        context.beginPath();
        context.arc(x, y + 12, radius, -Math.PI * 0.75, -Math.PI * 0.25);
        context.stroke();
      }
      break;
    }
    default: {
      context.beginPath();
      context.arc(x, y, 10, 0, Math.PI * 2);
      context.fill();
      break;
    }
  }
}
