# T-036: Robot Maze and Code Blocks
Status: Todo
Suggested model: GLM-5.3

## Goal
Playable: Robot Maze and Code Blocks.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Scope
- Follow the Robot Maze and Code Blocks rows in docs/GAMES.md exactly, levels 1 to 8.
- Generator or curated content, checker, hint, explanation and 2D UI.
- Connect to their station slots.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] 200 generated puzzles per level are solvable (tests)
- [ ] Played by the developer at levels 1, 4 and 8
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
