import * as THREE from 'three';
import {
  CELL_SIZE,
  OBSTACLE_CELLS,
  WORLD_SIZE,
  cellToWorld,
} from '../game/grid';
import { theme } from './theme';

export interface World {
  group: THREE.Group;
  ground: THREE.Mesh;
  obstacles: THREE.Mesh[];
}

export function createWorld(): World {
  const group = new THREE.Group();

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
    new THREE.MeshStandardMaterial({ color: theme.ground, roughness: 0.9 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.name = 'ground';
  ground.receiveShadow = true;
  group.add(ground);

  const grid = new THREE.GridHelper(
    WORLD_SIZE,
    WORLD_SIZE,
    theme.gridMajor,
    theme.gridMinor,
  );
  grid.position.y = 0.01;
  group.add(grid);

  const obstacleGeometry = new THREE.BoxGeometry(CELL_SIZE, 1, CELL_SIZE);
  const obstacleMaterial = new THREE.MeshStandardMaterial({
    color: theme.obstacle,
    roughness: 0.85,
  });
  const obstacles: THREE.Mesh[] = [];
  for (const cell of OBSTACLE_CELLS) {
    const position = cellToWorld(cell);
    const obstacle = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
    obstacle.position.set(position.x, 0.5, position.z);
    obstacle.castShadow = true;
    obstacle.receiveShadow = true;
    obstacle.name = `obstacle-${cell.col}-${cell.row}`;
    group.add(obstacle);
    obstacles.push(obstacle);
  }

  return { group, ground, obstacles };
}
