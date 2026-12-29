# T-028: Challenge mode and progression
Status: Todo
Suggested model: GLM-5.3

## Goal
Give players a reason to come back and beat their score.

Read docs/ART.md first.

## Developer prepares
Write or check at least 10 questions per station yourself: do not trust generated facts blindly.

## Scope
- Move questions to `src/game/questions.ts`; shuffle questions and answers.
- Challenge: 5 timed questions, combo multiplier, 1 to 3 stars, best score saved.
- XP and levels; levels unlock skins or decorations. Daily streak.
- Coins from challenges with a daily cap to stop farming.
- Always show a short explanation after each answer. Save migration and tests.

## Out of scope
Online leaderboard, multiplayer.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Scoring, cap and streak have unit tests
- [ ] Old saves still load
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
