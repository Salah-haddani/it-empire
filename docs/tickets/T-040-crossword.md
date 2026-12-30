# T-040: Tech Crossword
Status: Todo
Suggested model: GLM-5.3

## Goal
Playable: Tech Crossword.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Developer prepares
Review every question, clue and explanation for correctness.

## Scope
- Follow the Tech Crossword rows in docs/GAMES.md exactly, levels 1 to 8.
- Generator or curated content, checker, hint, explanation and 2D UI.
- Connect to their station slots.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] Every grid has valid intersections (tests)
- [ ] Played by the developer at levels 1, 4 and 8
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
