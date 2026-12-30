# T-039: Bug Detective and SQL Query
Status: Todo
Suggested model: GLM-5.3

## Goal
Playable: Bug Detective and SQL Query.

Read docs/CITY.md and docs/GAMES.md (the parts for this ticket).

## Developer prepares
Review every question, clue and explanation for correctness.

## Scope
- Follow the Bug Detective and SQL Query rows in docs/GAMES.md exactly, levels 1 to 8.
- Generator or curated content, checker, hint, explanation and 2D UI.
- Connect to their station slots.
- SQL Query runs on a small in-memory evaluator for the listed clauses only; no database library.

## Rules
- Only this ticket. Pure logic in `src/game/` with tests. Never guess asset filenames.
- Old saves keep loading.

## Acceptance criteria
- [ ] 200 generated puzzles per level are solvable (tests)
- [ ] Played by the developer at levels 1, 4 and 8
- [ ] `npm run build` and `npm test` pass
- [ ] Checked on a phone
