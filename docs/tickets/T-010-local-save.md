# T-010: Save progress locally

Status: Todo

## Goal
The player's coin balance and already-rewarded stations survive a page reload
in the browser, so earned coins are not lost and stations do not pay out again.

## Scope
- Add a pure module `src/game/save.ts` (no Three.js, no DOM, no storage
  imports) for the save data:
  - a versioned save shape containing the wallet's coins and rewarded station
    ids (reuse `Wallet` from `coins.ts`);
  - a pure function to turn a wallet into save data and another to turn save
    data (or arbitrary parsed JSON) into a valid wallet, validating types,
    non-negative integer coins, known station ids only, and removing duplicate
    ids;
  - invalid, unknown-version, or missing data returns a fresh empty wallet
    instead of throwing.
- Add a small browser storage wrapper (e.g. `src/storage/localSave.ts`) that
  reads and writes the save data under a fixed `localStorage` key; if storage
  is unavailable or throws (private mode, quota), the game keeps working with
  an in-memory wallet and no crash.
- On startup, load the saved wallet before showing the coin counter, so the
  counter shows the saved balance immediately.
- After every wallet change (first correct answer at a station), save the
  updated wallet; previously rewarded stations still award no coins after a
  reload.
- Unit tests in `src/game/save.ts`'s test file for: wallet round-trip; saving
  an empty wallet; rejecting malformed data (wrong types, negative or
  fractional coins, unknown station ids, duplicate ids); unknown/missing save
  version falls back to an empty wallet; the input wallet is not mutated.

## Out of scope
- Saving character position, camera angle, open info cards, current quiz
  state, or any settings.
- Accounts, cloud sync, server-side coins, anti-cheat, multiple save slots,
  or export/import.
- A reset/clear-progress button or settings UI.
- Spending coins, shop, buildings ("IT boxes"), walls, or skins.
- Changing movement, map, stations, quiz, coin rewards, or existing UI layout
  beyond loading/saving the wallet.

## Acceptance criteria
- [ ] Earning coins and reloading the page keeps the same coin balance
- [ ] A station that already paid out does not pay again after reload
- [ ] A station that has not paid yet still pays after reload
- [ ] First visit with no save starts at 0 coins and saves normally
- [ ] Corrupted or incompatible saved data does not crash the game and starts clean
- [ ] Game still playable when browser storage is unavailable or throws
- [ ] Works on touch and in the PWA build after one online visit
- [ ] `npm run build` and `npm test` pass
