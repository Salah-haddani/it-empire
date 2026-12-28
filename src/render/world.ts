import * as THREE from 'three';
import {
  CELL_SIZE,
  GRID_SIZE,
  OBSTACLE_CELLS,
  cellToWorld,
} from '../game/grid';

export const GROUND_SIZE = GRID_SIZE * CELL_SIZE;

export interface World {
  group: THREE.Group;
  ground: THREE.Mesh;
  obstacles: THREE.Mesh[];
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

  const obstacleGeometry = new THREE.BoxGeometry(CELL_SIZE, 1, CELL_SIZE);
  const obstacleMaterial = new THREE.MeshStandardMaterial({
    color: 0x7a5c45,
    roughness: 0.85,
  });
  const obstacles: THREE.Mesh[] = [];
  for (const cell of OBSTACLE_CELLS) {
    const position = cellToWorld(cell);
    const obstacle = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
    obstacle.position.set(position.x, 0.5, position.z);
    obstacle.name = `obstacle-${cell.col}-${cell.row}`;
    group.add(obstacle);
    obstacles.push(obstacle);
  }

  return { group, ground, obstacles };
}
