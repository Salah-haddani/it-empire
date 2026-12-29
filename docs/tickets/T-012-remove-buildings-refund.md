# T-012: Remove buildings and refund

Status: Done

## Goal
The player can remove a placed IT box or wall, get part of its cost back as
coins, and the removal survives a page reload so the freed cell is walkable
again.

## Scope
- Extend the pure module `src/game/buildings.ts` (no Three.js, no DOM, no
  storage) with:
  - a fixed refund value per building kind (e.g. half the cost, rounded down)
    exposed as a pure function;
  - a pure removal function that takes the current buildings, wallet and a
    building id, finds the building, removes it, adds the refund to the wallet,
    and returns the new buildings, new wallet and removed building, or a clear
    failure reason (e.g. unknown id) with wallet and buildings unchanged; it
    never mutates inputs.
- Update build mode in the plain-DOM panel (no UI framework, phone-friendly):
  - while build mode is on, clicking/tapping a placed box or wall removes it
    instead of placing a new object, using the same cell hit detection as
    placement;
  - show the refund amount in the panel/status text for each kind or on
    removal, and show a short plain-text message when removal fails or a
    building is removed;
  - clicking empty ground in build mode still places the selected object;
  - keep the panel usable on phone touch without adding new UI clutter.
- On a successful removal:
  - add the refund to the wallet once, update the coin counter immediately and
    save the wallet and buildings with the T-010/T-011 local save;
  - remove the building from the map, remove its mesh, and free its cell;
  - clear any current walk target/marker;
  - rebuild blocked cells from fixed obstacles and remaining placed buildings so
    movement, pathfinding and click validation allow walking onto the freed
    cell again.
- Clicking/tapping the freed cell in walk mode behaves like any free cell again
  (moves the character; pathfinding can pass through it).
- Keep save validation compatible with existing saves; saving after removal
  stores the shorter building list and updated wallet. Corrupted or unavailable
  storage still does not crash the game.
- Unit tests in `src/game/` for: removing an existing box or wall gives the
  correct refund once and returns the expected buildings/wallet; removing an
  unknown id fails and changes nothing; inputs are not mutated; a removed
  building no longer blocks pathfinding or movement and its cell can be walked
  on; refund is not granted twice; save round-trip after removal keeps the
  remaining buildings and updated coins.

## Out of scope
- Full cost refunds, selling at a different price, or dynamic prices.
- Undo/redo history.
- Naming or renaming buildings (later ticket).
- Multi-select, drag removal, or removing fixed obstacles or stations.
- Shop, skins, upgrades, or changing building costs.
- Changing placement rules, movement, stations, quiz, coin rewards, camera
  controls, or the existing UI layout beyond small text/behavior in the build
  panel.
- Art models, animations, or sound.
- Backend, accounts, server-side coins, anti-cheat.

## Acceptance criteria
- [x] In build mode, tapping/clicking a placed box or wall removes it and adds the correct partial refund to coins once
- [x] The coin counter updates immediately and reload keeps the removal, remaining buildings and new coin balance
- [x] The freed cell becomes walkable again and pathfinding can pass through it
- [x] Clicking empty ground in build mode still places the selected object; walk mode behavior is unchanged
- [x] Removing a missing/unknown building loses or grants no coins and shows a short message
- [x] Corrupted or unavailable storage does not crash the game
- [x] Works on touch and in the PWA build after one online visit
- [x] `npm run build` and `npm test` pass
