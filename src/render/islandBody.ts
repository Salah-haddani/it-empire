import * as THREE from 'three';
import { CELL_SIZE, cellToWorld } from '../game/grid';
import type { Cell } from '../game/grid';
import {
  DIRT_BOTTOM,
  dirtTopAt,
  islandLayers,
  islandRimCells,
} from '../game/islandBody';
import { theme } from './theme';
import { mergeParts, paintVertices } from './vertexColors';

/**
 * The island underside: a dirt cliff under the rim, then rock layers that
 * taper inward step by step. One merged, vertex-colored mesh.
 */
export function createIslandBody(): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];

  for (const cell of islandRimCells()) {
    parts.push(bodyBox(cell, dirtTopAt(cell), DIRT_BOTTOM, theme.dirt));
  }

  const rock = new THREE.Color(theme.rock);
  const layers = islandLayers();
  for (const [index, layer] of layers.entries()) {
    // Slightly darker with every step down, so the keel reads as depth.
    const shade = rock.clone().multiplyScalar(1 - index * 0.07);
    for (const cell of layer.cells) {
      parts.push(
        paintVertices(
          new THREE.BoxGeometry(CELL_SIZE, layer.top - layer.bottom, CELL_SIZE)
            .translate(
              cellToWorld(cell).x,
              (layer.top + layer.bottom) / 2,
              cellToWorld(cell).z,
            ),
          shade,
        ),
      );
    }
  }

  const mesh = new THREE.Mesh(
    mergeParts(parts),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.95,
    }),
  );
  mesh.name = 'island-body';
  return mesh;
}

function bodyBox(
  cell: Cell,
  top: number,
  bottom: number,
  color: THREE.ColorRepresentation,
): THREE.BufferGeometry {
  const position = cellToWorld(cell);
  return paintVertices(
    new THREE.BoxGeometry(CELL_SIZE, top - bottom, CELL_SIZE).translate(
      position.x,
      (top + bottom) / 2,
      position.z,
    ),
    color,
  );
}
