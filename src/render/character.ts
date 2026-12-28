import * as THREE from 'three';

/** Simple capsule character. Local +Z is the front. */
export function createCharacter(): THREE.Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.7, 4, 12),
    new THREE.MeshStandardMaterial({ color: 0x2f6fed, roughness: 0.6 }),
  );
  body.position.y = 0.7;
  group.add(body);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.16, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.5 }),
  );
  visor.position.set(0, 1.0, 0.3);
  group.add(visor);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.25, 8),
    new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.5 }),
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.7, 0.45);
  group.add(nose);

  return group;
}
