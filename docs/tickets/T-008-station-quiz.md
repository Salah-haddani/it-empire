# T-008: Station quiz

Status: Todo

## Goal
Each station's info card includes one short multiple-choice question about
the lesson; the player picks an answer and sees right away if it is correct.

## Scope
- Add a pure module `src/game/quiz.ts` (no Three.js) with one fixed question
  per station id: prompt, at least three answer options, and the index of the
  correct answer. Every station in `STATIONS` has a question.
- A helper to check a chosen answer against the question.
- Show the question inside the existing station info card, below the lesson
  text, with tappable answer buttons.
- After choosing: highlight correct/incorrect and show a short feedback line.
  A wrong answer can be retried; a correct answer locks that question for the
  current card open.
- Closing the info card (button, `Escape`, or tapping outside) resets the
  quiz, so reopening the station starts it fresh.
- Answer taps must not move the character or close the card.
- Keep the card readable and usable on a phone; no UI framework.
- Unit tests in `src/game/` for: every station has a valid question (prompt,
  distinct options, valid correct index), and the answer check returns the
  expected result for correct and wrong choices.

## Out of scope
- Coins, rewards, scores, progress tracking, station completion state.
- Saving anything between visits or reloads.
- More than one question per station, timed questions, or random order.
- Backend, accounts, anti-cheat.
- Changing map, movement, pathfinding, camera, stations placement, or the
  card open/close behavior from T-007.

## Acceptance criteria
- [ ] Every station's info card shows its quiz question and answer options
- [ ] Tapping a wrong answer marks it wrong and allows another try
- [ ] Tapping the correct answer marks it correct and locks the question for that card open
- [ ] Closing and reopening the card shows the question fresh
- [ ] Answer taps do not move the character or close the card
- [ ] Works on touch and in the PWA build after one online visit
- [ ] `npm run build` and `npm test` pass
