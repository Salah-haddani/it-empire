import { describe, expect, it } from 'vitest';
import {
  cameraRigPose,
  createCameraRig,
  damp,
  FOCUS_DISTANCE_SCALE,
  FOCUS_TARGET_PULL,
  LOOK_AHEAD_MAX,
  stepCameraRig,
  type CameraRigInput,
  type CameraRigState,
} from './cameraRig';
import { DEFAULT_CAMERA, MAX_DISTANCE, MAX_PITCH } from './camera';

const STILL_INPUT: CameraRigInput = {
  desired: DEFAULT_CAMERA,
  target: { x: 0, z: 0 },
  velocity: { x: 0, z: 0 },
  focus: false,
};

function run(
  initial: CameraRigState,
  input: CameraRigInput,
  seconds: number,
  fps: number,
): CameraRigState {
  let state = initial;
  const frames = Math.round(seconds * fps);
  for (let i = 0; i < frames; i++) {
    state = stepCameraRig(state, input, 1 / fps);
  }
  return state;
}

describe('camera rig', () => {
  it('damps exponentially and independently of frame rate', () => {
    const initial = createCameraRig({ x: 0, z: 0 }, {
      ...DEFAULT_CAMERA,
      yaw: 0,
      pitch: 1,
      distance: 10,
    });
    const input: CameraRigInput = {
      desired: { yaw: 1.2, pitch: 0.9, distance: 18 },
      target: { x: 6, z: -4 },
      velocity: { x: 3, z: 1.5 },
      focus: true,
    };

    const at30 = run(initial, input, 1, 30);
    const at60 = run(initial, input, 1, 60);
    const at144 = run(initial, input, 1, 144);

    for (const state of [at60, at144]) {
      expect(state.orbit.yaw).toBeCloseTo(at30.orbit.yaw, 3);
      expect(state.orbit.pitch).toBeCloseTo(at30.orbit.pitch, 3);
      expect(state.orbit.distance).toBeCloseTo(at30.orbit.distance, 3);
      expect(state.follow.x).toBeCloseTo(at30.follow.x, 3);
      expect(state.follow.z).toBeCloseTo(at30.follow.z, 3);
      expect(state.lookAhead.x).toBeCloseTo(at30.lookAhead.x, 3);
      expect(state.lookAhead.z).toBeCloseTo(at30.lookAhead.z, 3);
      expect(state.focus).toBeCloseTo(at30.focus, 3);
    }
  });

  it('follows a stepped target smoothly without overshoot or jitter', () => {
    let state = createCameraRig({ x: 0, z: 0 });
    const input: CameraRigInput = {
      ...STILL_INPUT,
      target: { x: 4, z: -3 },
    };
    let previousX = state.follow.x;
    for (let i = 0; i < 240; i++) {
      state = stepCameraRig(state, input, 1 / 60);
      expect(state.follow.x).toBeGreaterThanOrEqual(previousX);
      expect(state.follow.x).toBeLessThanOrEqual(4);
      expect(state.follow.z).toBeLessThanOrEqual(0);
      expect(state.follow.z).toBeGreaterThanOrEqual(-3);
      previousX = state.follow.x;
    }
    expect(state.follow.x).toBeCloseTo(4, 3);
    expect(state.follow.z).toBeCloseTo(-3, 3);
  });

  it('clamps look-ahead and eases it back to zero when stopping', () => {
    let state = createCameraRig({ x: 0, z: 0 });
    const moving: CameraRigInput = {
      ...STILL_INPUT,
      velocity: { x: 100, z: 0 },
    };
    state = run(state, moving, 2, 60);
    expect(state.lookAhead.x).toBeCloseTo(LOOK_AHEAD_MAX, 3);
    expect(state.lookAhead.z).toBeCloseTo(0, 5);

    const stopped: CameraRigInput = { ...STILL_INPUT };
    state = run(state, stopped, 2, 60);
    expect(state.lookAhead.x).toBeCloseTo(0, 3);
    expect(state.lookAhead.z).toBeCloseTo(0, 3);
  });

  it('eases yaw across the wrap-around boundary the short way', () => {
    const initial = createCameraRig({ x: 0, z: 0 }, {
      yaw: 3,
      pitch: 1,
      distance: 10,
    });
    const input: CameraRigInput = {
      ...STILL_INPUT,
      desired: { yaw: -3, pitch: 1, distance: 10 },
    };
    const next = stepCameraRig(initial, input, 1 / 60);
    expect(next.orbit.yaw).toBeGreaterThan(3);
    expect(next.orbit.yaw).toBeLessThan(Math.PI);
    const settled = run(initial, input, 2, 60);
    expect(settled.orbit.yaw).toBeCloseTo(-3, 3);
  });

  it('eases zoom, pitch and rotation instead of jumping', () => {
    const initial = createCameraRig({ x: 0, z: 0 });
    const desired = {
      yaw: 1,
      pitch: MAX_PITCH,
      distance: MAX_DISTANCE,
    };
    const next = stepCameraRig(
      initial,
      { ...STILL_INPUT, desired },
      1 / 60,
    );
    expect(next.orbit.yaw).toBeGreaterThan(0);
    expect(next.orbit.yaw).toBeLessThan(desired.yaw);
    expect(next.orbit.pitch).toBeGreaterThan(initial.orbit.pitch);
    expect(next.orbit.pitch).toBeLessThan(desired.pitch);
    expect(next.orbit.distance).toBeGreaterThan(initial.orbit.distance);
    expect(next.orbit.distance).toBeLessThan(desired.distance);
  });

  it('pushes in gently for focus and returns to the user zoom', () => {
    const initial = createCameraRig({ x: 0, z: 0 });
    const basePose = cameraRigPose(initial);
    const focused = run(initial, { ...STILL_INPUT, focus: true }, 2, 60);
    expect(focused.focus).toBeGreaterThan(0.99);
    expect(focused.orbit.distance).toBeCloseTo(DEFAULT_CAMERA.distance, 5);
    const focusedPose = cameraRigPose(focused);
    const baseDistance = Math.hypot(
      basePose.position.x - basePose.target.x,
      basePose.position.y - basePose.target.y,
      basePose.position.z - basePose.target.z,
    );
    const focusedDistance = Math.hypot(
      focusedPose.position.x - focusedPose.target.x,
      focusedPose.position.y - focusedPose.target.y,
      focusedPose.position.z - focusedPose.target.z,
    );
    expect(focusedDistance / baseDistance).toBeCloseTo(
      FOCUS_DISTANCE_SCALE,
      2,
    );

    const restored = run(focused, STILL_INPUT, 2, 60);
    expect(restored.focus).toBeLessThan(0.01);
    const restoredPose = cameraRigPose(restored);
    expect(restoredPose.position.x).toBeCloseTo(basePose.position.x, 2);
    expect(restoredPose.position.y).toBeCloseTo(basePose.position.y, 2);
    expect(restoredPose.position.z).toBeCloseTo(basePose.position.z, 2);
  });

  it('lifts the look target toward the camera while a card is open', () => {
    const focused = run(
      createCameraRig({ x: 0, z: 0 }),
      { ...STILL_INPUT, focus: true },
      2,
      60,
    );
    expect(focused.focus).toBeGreaterThan(0.99);
    const pose = cameraRigPose(focused);
    expect(pose.target.x).toBeCloseTo(0, 3);
    expect(pose.target.z).toBeCloseTo(FOCUS_TARGET_PULL, 3);

    // Only the frame moves: the camera keeps its bearing and the focused
    // push-in distance, with no extra skew from the target pull.
    const base = cameraRigPose(createCameraRig({ x: 0, z: 0 }));
    const groundDistance = (from: typeof base): number =>
      Math.hypot(from.position.x - from.target.x, from.position.z - from.target.z);
    expect(groundDistance(pose)).toBeCloseTo(
      groundDistance(base) * FOCUS_DISTANCE_SCALE,
      3,
    );

    // Closing the card settles the target back on the character.
    const restored = run(focused, STILL_INPUT, 2, 60);
    const restoredPose = cameraRigPose(restored);
    expect(restoredPose.target.x).toBeCloseTo(0, 3);
    expect(restoredPose.target.z).toBeCloseTo(0, 3);
  });

  it('clamps huge time steps and exposes a pure damp helper', () => {
    const initial = createCameraRig({ x: 0, z: 0 });
    const afterHuge = stepCameraRig(
      initial,
      { ...STILL_INPUT, target: { x: 10, z: 0 } },
      10,
    );
    expect(afterHuge.follow.x).toBeGreaterThan(0);
    expect(afterHuge.follow.x).toBeLessThan(10);

    expect(damp(0, 1, 5, 0)).toBe(0);
    expect(damp(0, 1, 5, 1)).toBeCloseTo(1 - Math.exp(-5), 5);
  });
});
