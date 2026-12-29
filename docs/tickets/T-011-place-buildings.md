# T-011: Place IT boxes and walls

Status: Todo

## Goal
The player can enter a simple build mode, spend earned coins on an IT box or a
wall, and place it on a free map cell. Placed objects act like obstacles and
survive a page reload together with the updated coin balance.

## Scope
- Add a pure module `src/game/buildings.ts` (no Three.js, no DOM, no storage)
  with:
  - two building kinds, `box` and `wall`, each with a fixed coin cost
    (e.g. `IT_BOX_COST = 20`, `WALL_COST = 5`);
  - a building record with a stable unique id, its kind and its cell;
  - a pure placement check that rejects cells that are out of bounds, already
    blocked by a fixed obstacle, occupied by a station, occupied by the
    character, or already contain a building;
  - a pure placement function that takes the current buildings and wallet,
    checks the cell and that the wallet can afford the cost, then returns the
    new buildings, the new wallet and the new building, or a clear failure
    reason with the wallet and buildings unchanged; it never mutates inputs.
- Add a plain-DOM build panel (no UI framework, phone-friendly):
  - a toggle button to enter or leave build mode, and a way to choose IT box or
    wall with its cost shown;
  - entering build mode clears any current walk target and target marker;
  - while build mode is on, clicking/tapping the ground places the selected
    object on the clicked cell instead of moving the character, and does not
    open stations or info cards; clicks on the panel do not place or move;
  - when build mode is off, click/tap-to-move and station interactions behave
    exactly as before;
  - show a short plain-text message when placement fails (e.g. not enough
    coins or cell unavailable); clear it on the next attempt.
- On a successful placement:
  - deduct the cost once, update the coin counter immediately and save the
    wallet with the T-010 local save;
  - add the building to the map and clear any current walk target/marker;
  - combine fixed obstacles and placed buildings into the blocked cells used
    by movement, pathfinding and click validation, so the character walks
    around placed objects and cannot enter them;
  - clicking/tapping a placed object in walk mode does nothing, like a fixed
    obstacle (update pointer handling for the new obstacle meshes).
- Render each placed box and wall in `src/render/` as a simple mesh aligned to
  its cell, visibly distinct from fixed obstacles and stations. No art models
  yet.
- Extend the versioned save data from T-010 (`src/game/save.ts` and
  `src/storage/localSave.ts`) to store placed buildings alongside the wallet:
  - bump the save version, but still load T-010 version 1 saves with their
    coins and rewarded stations and no buildings;
  - validate building ids, kinds and cells, and reject malformed data safely;
  - save after every successful placement so coins and buildings stay in sync;
  - if browser storage is unavailable or throws, keep playing in memory with
    no crash.
- Unit tests in `src/game/` for: valid and invalid placement cells (bounds,
  fixed obstacles, stations, character cell, existing buildings); enough vs.
  not enough coins; correct single deduction and wallet/building results;
  inputs not mutated; a placed building blocking pathfinding and movement;
  save round-trip with buildings; loading a version 1 save keeps the wallet
  and starts with no buildings; rejecting malformed building data.

## Out of scope
- Removing buildings or refunds (next ticket).
- Naming or renaming buildings (later ticket).
- A shop, multiple skins, upgrades, or changing building prices at runtime.
- Moving, rotating, multi-cell buildings, building health, or collision shapes
  beyond occupying one grid cell.
- Art models, animations, or sound.
- Changing fixed obstacles, stations, quiz questions, coin rewards, movement
  rules, camera controls, or the existing UI layout beyond the small build
  panel.
- Backend, accounts, server-side coins, anti-cheat.

## Acceptance criteria
- [ ] A build toggle and box/wall choice are visible and usable on phone touch
- [ ] Placing a box or wall on a free cell deducts the correct cost once and updates the coin counter
- [ ] Not enough coins, or an out-of-bounds/obstacle/station/character/occupied cell, places nothing and loses no coins
- [ ] While build mode is on, clicking/tapping the ground places instead of moving the character and does not open station cards
- [ ] Placed boxes and walls are visible on their cells, distinct from obstacles and stations
- [ ] The character cannot walk into placed objects and pathfinding walks around them; clicking a placed object in walk mode does nothing
- [ ] Leaving build mode restores normal click/tap-to-move and station behavior
- [ ] Reloading keeps placed buildings and the updated coin balance; old T-010 saves still load their coins and rewarded stations
- [ ] Corrupted or unavailable storage does not crash the game
- [ ] Works on touch and in the PWA build after one online visit
- [ ] `npm run build` and `npm test` pass
