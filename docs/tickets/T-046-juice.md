# T-046: Rewards and effects
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
Winning must feel great.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Coins fly to the counter, confetti, stars pop, character cheers, station lights up.
- District unlock celebration.
- Pooled effects, reduced motion respected.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Coin total correct even if skipped
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
