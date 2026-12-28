# T-004: Grid map with obstacles
Status: Todo

## Goal
The ground is backed by a real grid map with a few solid obstacles that the
character cannot walk into.

## Scope
- Add a pure grid module `src/game/grid.ts` (no Three.js) describing the 20x20
  map: cell size, bounds, conversion between world positions and cells, and a
  list of blocked cells.
- Place a few fixed obstacles on free cells (at least one block and one wall
  segment), leaving enough open space around them.
- Render each obstacle as a simple box aligned to its cell in `src/render/world.ts`.
- Movement respects blocked cells: if the straight walk path enters an obstacle,
  the character stops at the obstacle edge and the target clears.
- Clicking/tapping an obstacle cell does nothing (no target, no marker).
- Unit tests in `src/game/` for world/cell conversion, bounds checks, blocked
  cells and stopping at an obstacle edge.

## Out of scope
- Pathfinding around obstacles (the character just stops at the first obstacle).
- Player-placed buildings, removing obstacles, editing the map, saving maps.
- Camera changes, stations, coins, art models.

## Acceptance criteria
- [ ] Obstacles are visible, aligned to the grid, and match the blocked cells
- [ ] The character cannot stand inside or walk through an obstacle
- [ ] Walking toward an obstacle stops cleanly at its edge with no jitter
- [ ] Clicking or tapping an obstacle cell sets no target and shows no marker
- [ ] Click/tap to move still works on open ground and on the PWA build
- [ ] `npm run build` and `npm test` pass
