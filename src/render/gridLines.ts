import * as THREE from 'three';
import { CELL_SIZE, cellToWorld } from '../game/grid';
import { isDecorationBlocked } from '../game/decorations';
import { cellsOfType } from '../game/mapData';
import { theme } from './theme';

/** Lines hover just above the grass caps to avoid z-fighting. */
const GRID_LINE_HEIGHT = 0.02;

/**
 * Cell borders over buildable grass, shown only while build mode is on.
 * Tree and waterfall cells are closed for building, so they stay unlined.
 */
export function createGridLines(): THREE.LineSegments {
  const points: number[] = [];
  const drawnEdges = new Set<string>();
  const half = CELL_SIZE / 2;

  for (const cell of cellsOfType('grass')) {
    if (isDecorationBlocked(cell)) {
      continue;
    }
    const { x, z } = cellToWorld(cell);
    const corners: readonly [number, number][] = [
      [x - half, z - half],
      [x + half, z - half],
      [x + half, z + half],
      [x - half, z + half],
    ];
    for (let i = 0; i < 4; i++) {
      const key = edgeKey(corners[i], corners[(i + 1) % 4]);
      if (drawnEdges.has(key)) {
        continue;
      }
      drawnEdges.add(key);
      points.push(
        corners[i][0],
        GRID_LINE_HEIGHT,
        corners[i][1],
        corners[(i + 1) % 4][0],
        GRID_LINE_HEIGHT,
        corners[(i + 1) % 4][1],
      );
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(points, 3),
  );
  const lines = new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({
      color: theme.white,
      transparent: true,
      opacity: 0.4,
    }),
  );
  lines.name = 'grid-lines';
  lines.visible = false;
  return lines;
}

function edgeKey(a: [number, number], b: [number, number]): string {
  const first = a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? a : b;
  const second = first === a ? b : a;
  return `${first[0].toFixed(2)},${first[1].toFixed(2)}|${second[0].toFixed(2)},${second[1].toFixed(2)}`;
}
