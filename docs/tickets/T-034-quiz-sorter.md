# T-034: Tech Quiz and Data Sorter
Status: Todo
Suggested model: DeepSeek V4.1 Flash

## Goal
Playable: Tech Quiz and Data Sorter.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Developer prepares
Review every question, clue and explanation for correctness.

## Scope
- Follow the Tech Quiz and Data Sorter rows in docs/GAMES.md exactly, levels 1 to 8.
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
