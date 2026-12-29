import * as THREE from 'three';
import type { Skin } from '../game/skins';
import { theme } from './theme';

export interface CharacterView {
  group: THREE.Group;
  applySkin(skin: Skin): void;
}

/** Simple capsule character. Local +Z is the front. */
export function createCharacter(): CharacterView {
  const group = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: theme.characterBody,
    roughness: 0.6,
  });
  const accentMaterial = new THREE.MeshStandardMaterial({
    color: theme.characterAccent,
    roughness: 0.5,
  });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.7, 4, 12),
    bodyMaterial,
  );
  body.position.y = 0.7;
  body.castShadow = true;
  group.add(body);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.16, 0.16),
    accentMaterial,
  );
  visor.position.set(0, 1.0, 0.3);
  visor.castShadow = true;
  group.add(visor);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.25, 8),
    accentMaterial,
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.7, 0.45);
  nose.castShadow = true;
  group.add(nose);

  return {
    group,
    applySkin(skin: Skin): void {
      bodyMaterial.color.setHex(skin.bodyColor);
      accentMaterial.color.setHex(skin.accentColor);
    },
  };
}
