import * as THREE from 'three';

export function createTargetMarker(): THREE.Mesh {
  const geometry = new THREE.RingGeometry(0.22, 0.36, 32);
  geometry.rotateX(-Math.PI / 2);
  const marker = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: 0xff5a36, side: THREE.DoubleSide }),
  );
  marker.position.y = 0.03;
  marker.visible = false;
  return marker;
}
