# T-047: Title screen and tutorial
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
A new visitor understands in 60 seconds.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Title screen with camera over the city; Play / Continue.
- Skippable tutorial: move, station, coins, build, companion.
- Reset progress with confirmation.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] A new person finishes it without help
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
