# T-029: Chunk rendering and performance
Status: Todo
Suggested model: GLM-5.3

## Goal
Keep a big city fast.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Render only chunks near the camera (load and unload with margin).
- InstancedMesh per model per chunk; merge static ground; dispose properly.
- Fog hides the chunk edge; shadows only near the player.
- Service worker: precache the app and Downtown, cache other districts on first visit.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Under 150 draw calls in ?debug
- [ ] Memory stays stable after walking across the city
- [ ] 30+ fps on a phone
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
