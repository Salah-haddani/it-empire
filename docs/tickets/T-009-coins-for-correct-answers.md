# T-009: Coins for correct quiz answers

Status: Todo

## Goal
Answering a station's quiz correctly earns the player coins. The player sees
their coin balance on screen, and each station pays out only once per session.

## Scope
- Add a pure module `src/game/coins.ts` (no Three.js, no DOM, no storage) with:
  - a fixed reward amount per station, e.g. `COINS_PER_CORRECT_ANSWER = 10`;
  - a wallet state holding the balance and which station ids have already
    paid out, plus a factory for an empty wallet;
  - a pure function that awards the reward for a station id: it returns the
    updated wallet and the amount awarded (`0` if that station already paid),
    without mutating the input wallet.
- Show a small plain-DOM coin counter overlay (e.g. "Coins: 0") that is always
  visible and updates immediately when coins are earned.
- When a station quiz answer is correct for the first time in the session:
  award the coins, update the counter, and mention the reward in the quiz
  feedback (e.g. "Correct! +10 coins").
- Answering the same station correctly again after closing and reopening the
  card still works like T-008, but awards no more coins and says so in the
  feedback.
- Answering wrong still awards nothing and allows a retry as before.
- Coin counter and card interactions must not move the character or close the
  card.
- Keep it readable and usable on a phone; no UI framework.
- Unit tests in `src/game/` for: a new wallet starts at zero with nothing
  rewarded; the first award for a station increases the balance and returns the
  reward amount; a repeat award for the same station returns zero and leaves the
  balance unchanged; a different station can still earn its reward; awarding
  does not mutate the previous wallet.

## Out of scope
- Saving coins or rewarded stations between reloads (next ticket).
- Spending coins, shop, buildings ("IT boxes"), walls, or skins.
- Changing quiz questions, answers, or the card open/close behavior from T-007
  and T-008.
- Progress or completion UI beyond the coin counter and quiz feedback.
- Backend, accounts, anti-cheat.
- Changing map, movement, pathfinding, camera, or stations placement.

## Acceptance criteria
- [ ] A coin counter is visible during play and starts at 0
- [ ] Answering a station's quiz correctly for the first time adds its reward and updates the counter
- [ ] Re-answering the same station correctly after reopening the card awards no extra coins
- [ ] A different station still awards its coins
- [ ] A wrong answer awards nothing and can still be retried
- [ ] Counter and card interactions do not move the character
- [ ] Works on touch and in the PWA build after one online visit
- [ ] `npm run build` and `npm test` pass
