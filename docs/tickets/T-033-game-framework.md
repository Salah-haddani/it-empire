# T-033: Station mini-game framework
Status: Todo
Suggested model: GLM-5.3

## Goal
One system for all games.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Implement the common contract in docs/GAMES.md with a game registry.
- Station panel: intro, play, hint, result with stars, explanation, retry.
- Rewards table from docs/GAMES.md; station progress in the save with migration.
- One tiny demo game to prove the framework, then assign games to all 48 slots (unfinished ones show 'coming soon').

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Reward rules are unit tested
- [ ] Panel blocks map clicks
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
