import * as THREE from 'three';
import { theme } from './theme';

export interface BuildingLabel {
  readonly sprite: THREE.Sprite;
  dispose(): void;
}

const CANVAS_WIDTH = 512;
const CANVAS_HEIGHT = 128;
const SPRITE_WIDTH = 1.5;
const SPRITE_HEIGHT = (SPRITE_WIDTH * CANVAS_HEIGHT) / CANVAS_WIDTH;

/** Rounded floating name tag matching the station labels. */
export function createBuildingLabel(text: string): BuildingLabel {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Canvas 2D context unavailable');
  }

  context.beginPath();
  context.roundRect(16, 22, CANVAS_WIDTH - 32, 84, 34);
  context.fillStyle = 'rgba(23, 30, 50, 0.88)';
  context.fill();
  context.strokeStyle = 'rgba(53, 242, 224, 0.55)';
  context.lineWidth = 4;
  context.stroke();

  let fontSize = 42;
  const maxTextWidth = CANVAS_WIDTH - 84;
  context.font = `600 ${fontSize}px system-ui, sans-serif`;
  const textWidth = context.measureText(text).width;
  if (textWidth > maxTextWidth) {
    fontSize = Math.max(
      18,
      Math.floor((fontSize * maxTextWidth) / textWidth),
    );
  }
  context.font = `600 ${fontSize}px system-ui, sans-serif`;
  context.fillStyle = theme.white;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, CANVAS_WIDTH / 2, 66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.name = 'building-label';
  sprite.scale.set(SPRITE_WIDTH, SPRITE_HEIGHT, 1);

  return {
    sprite,
    dispose(): void {
      texture.dispose();
      material.dispose();
    },
  };
}
