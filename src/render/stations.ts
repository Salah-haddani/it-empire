import * as THREE from 'three';
import { cellToWorld } from '../game/grid';
import { STATIONS } from '../game/stations';
import { theme } from './theme';

export interface StationsView {
  group: THREE.Group;
}

/** Simple markers for each learning station: a ground ring and a floating beacon. */
export function createStations(): StationsView {
  const group = new THREE.Group();

  const ringGeometry = new THREE.RingGeometry(0.38, 0.48, 24);
  ringGeometry.rotateX(-Math.PI / 2);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: theme.stationRing,
    side: THREE.DoubleSide,
  });
  const beaconGeometry = new THREE.OctahedronGeometry(0.18);
  const beaconMaterial = new THREE.MeshStandardMaterial({
    color: theme.stationBeacon,
    roughness: 0.5,
  });

  for (const station of STATIONS) {
    const position = cellToWorld(station.cell);

    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.set(position.x, 0.02, position.z);
    ring.name = `station-ring-${station.id}`;

    const beacon = new THREE.Mesh(beaconGeometry, beaconMaterial);
    beacon.position.set(position.x, 1.8, position.z);
    beacon.castShadow = true;
    beacon.name = `station-beacon-${station.id}`;

    group.add(ring, beacon);
  }

  return { group };
}
