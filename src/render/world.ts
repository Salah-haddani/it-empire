import * as THREE from 'three';

export const GROUND_SIZE = 20;

export interface World {
  group: THREE.Group;
  ground: THREE.Mesh;
}

export function createWorld(): World {
  const group = new THREE.Group();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE),
    new THREE.MeshStandardMaterial({ color: 0x86a873, roughness: 0.9 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.name = 'ground';
  group.add(ground);

  const grid = new THREE.GridHelper(GROUND_SIZE, GROUND_SIZE, 0x2f4a2b, 0x4c6b45);
  grid.position.y = 0.01;
  group.add(grid);

  return { group, ground };
}
