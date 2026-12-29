import { describe, expect, it } from 'vitest';
import {
  cameraPose,
  createCameraState,
  DEFAULT_CAMERA,
  LOOK_HEIGHT,
  MAX_DISTANCE,
  MAX_PITCH,
  MIN_DISTANCE,
  MIN_PITCH,
  orbitCamera,
  zoomCamera,
} from './camera';

describe('camera', () => {
  it('starts at the old fixed offset from the character', () => {
    const pose = cameraPose(createCameraState(), 2, -3);
    expect(pose.target).toEqual({ x: 2, y: LOOK_HEIGHT, z: -3 });
    expect(pose.position.x).toBeCloseTo(2);
    expect(pose.position.y).toBeCloseTo(13);
    expect(pose.position.z).toBeCloseTo(-3 + 11);
  });

  it('orbits around the character when yaw changes', () => {
    const state = { ...DEFAULT_CAMERA, pitch: MIN_PITCH, distance: 10 };
    const pose = cameraPose(orbitCamera(state, Math.PI / 2, 0), 0, 0);
    expect(pose.position.x).toBeCloseTo(10 * Math.cos(MIN_PITCH));
    expect(pose.position.y).toBeCloseTo(LOOK_HEIGHT + 10 * Math.sin(MIN_PITCH));
    expect(pose.position.z).toBeCloseTo(0);
  });

  it('clamps pitch to safe limits', () => {
    const low = orbitCamera(DEFAULT_CAMERA, 0, -10);
    expect(low.pitch).toBe(MIN_PITCH);
    const high = orbitCamera(DEFAULT_CAMERA, 0, 10);
    expect(high.pitch).toBe(MAX_PITCH);
  });

  it('keeps pitch, yaw and character offset when zooming', () => {
    const state = { ...DEFAULT_CAMERA, yaw: 0.5 };
    const zoomed = zoomCamera(state, 0.5);
    expect(zoomed.yaw).toBe(state.yaw);
    expect(zoomed.pitch).toBe(state.pitch);
    expect(zoomed.distance).toBeLessThan(state.distance);
  });

  it('clamps zoom distance', () => {
    expect(zoomCamera(DEFAULT_CAMERA, 0.001).distance).toBe(MIN_DISTANCE);
    expect(zoomCamera(DEFAULT_CAMERA, 1000).distance).toBe(MAX_DISTANCE);
  });

  it('follows the character without changing orientation', () => {
    const state = orbitCamera(createCameraState(), 1.1, 0.2);
    const a = cameraPose(state, 0, 0);
    const b = cameraPose(state, 4, -7);
    expect(b.position.x - a.position.x).toBeCloseTo(4);
    expect(b.position.y - a.position.y).toBeCloseTo(0);
    expect(b.position.z - a.position.z).toBeCloseTo(-7);
    expect(b.target.x - a.target.x).toBeCloseTo(4);
    expect(b.target.z - a.target.z).toBeCloseTo(-7);
  });
});
