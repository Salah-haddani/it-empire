# T-027: Rewards and effects
Status: Todo
Suggested model: DeepSeek Flash

## Goal
Winning must feel great.

Read docs/ART.md first.

## Scope
- Coins burst from the station and fly into the counter.
- Confetti on correct answer; gentle shake on wrong (no punishment).
- Character cheers after a correct answer.
- Optional bloom on glowing parts, `high` quality only.
- Screen transitions with easing.

## Out of scope
New rewards.

## Rules
- Pure logic stays in `src/game/` with tests.
- Do not break saves or existing features.

## Acceptance criteria
- [ ] Coin total is correct even if the animation is skipped
- [ ] Effects are pooled, no memory growth
- [ ] Works with mouse and touch
- [ ] `npm run build` and `npm test` pass
- [ ] Developer checked it on a phone and saved a screenshot in docs/screenshots/
