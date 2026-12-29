# T-006: Camera controls

Status: Done

## Goal
The player can rotate and zoom the camera around the character while still
following it.

## Scope
- Pure camera math in `src/game/camera.ts` (no Three.js): given yaw, pitch,
  distance and the character position, compute the camera position and look
  target; clamp pitch and distance to safe limits so the camera never goes
  under the ground or too far away.
- Rotate: drag with the right mouse button, drag with two fingers on touch,
  or hold `Q`/`E` to turn left/right.
- Zoom: mouse wheel, pinch with two fingers on touch, or `+`/`-` keys.
- Camera still follows the character on the ground, keeping the current yaw,
  pitch and distance when the character moves.
- A short left-button click or single-finger tap still moves the character;
  a left-button drag or two-finger gesture does not set a target. Dragging
  must not select text or open the browser context menu on the canvas.
- Update `src/render/camera.ts` and `src/input/` to use the new controls;
  keep click/tap-to-move and obstacle clicks working at any camera angle.
- Unit tests in `src/game/` for camera position/target math, clamping, and
  yaw/pitch updates.

## Out of scope
- Panning the camera independently of the character, camera collision with
  obstacles, camera presets or smooth/inertial camera motion.
- Stations, coins, buildings, art models, map editing.

## Acceptance criteria
- [ ] On desktop, right-drag or `Q`/`E` rotates the camera and wheel or `+`/`-` zooms
- [ ] On touch, two-finger drag rotates and pinch zooms
- [ ] Left click / single tap still moves the character; a drag does not
- [ ] Camera cannot go under the ground, flip over, or zoom past its limits
- [ ] Obstacle clicks are still ignored from any camera angle
- [ ] Works in the PWA build after one online visit
- [ ] `npm run build` and `npm test` pass
