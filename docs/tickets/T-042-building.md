# T-042: Better building in the Home district
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
Building that feels like an empire.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Building only on lot cells.
- Catalog with previews: houses, offices, decorations, with price and unlock level.
- Ghost preview, rotate, move, sell (half refund), name.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Old buildings and names still load
- [ ] Cannot block a road
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
