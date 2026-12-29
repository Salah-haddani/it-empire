# T-005: Pathfinding around obstacles

Status: Done

## Goal
Clicking or tapping open ground behind an obstacle walks the character around
the obstacle to the clicked point instead of stopping at its edge.

## Scope
- Add a pure grid pathfinder `src/game/pathfinding.ts` (no Three.js):
  four-directional search (BFS or A*) that returns a list of walkable cell
  centers from a start cell to a goal cell, or no path when the goal is blocked
  or out of bounds.
- Movement follows the path waypoints in `src/game/movement.ts`: the character
  turns and walks through the cell centers at the normal speed, then stops
  exactly on the clicked point.
- Clicking/tapping a blocked or out-of-bounds cell still does nothing.
- If no path exists, set no target and show no marker.
- A new click replaces the current path.
- Stop cleanly at obstacle edges if the character starts off a cell center or
  the path is followed imperfectly; no clipping or jitter.
- Unit tests in `src/game/` for: open-ground straight paths, path around the
  existing wall segment and 2x2 block, unreachable/blocked goals, and following
  waypoints to the final cell.

## Out of scope
- Diagonal movement, movement smoothing, smarter path costs.
- Camera controls (T-006), player-placed buildings, removing obstacles.
- Stations, coins, art models, saving paths.

## Acceptance criteria
- [ ] Clicking behind an obstacle routes the character around it to the target
- [ ] Clicking an obstacle or outside the map sets no target and shows no marker
- [ ] Character follows the route without clipping into obstacles or jitter
- [ ] A new click cancels the old route and starts a new one
- [ ] Click/tap to move still works on open ground and on the PWA build
- [ ] `npm run build` and `npm test` pass
