# T-013: Name and rename buildings

Status: Done

## Goal
The player can give a placed IT box or wall a short custom name, see that name
in the build controls, and keep it after a page reload. Buildings without a
custom name keep their default kind label.

## Scope
- Extend the pure module `src/game/buildings.ts` (no Three.js, no DOM, no
  storage) with:
  - an optional custom name on the building record (unnamed buildings stay
    valid);
  - a fixed maximum name length (e.g. 24 characters) and default display
    labels for the two kinds (`IT box`, `Wall`);
  - a pure display-label helper that returns the custom name when present,
    otherwise the default label for the kind;
  - a pure rename function that takes the current buildings, a building id and
    a raw name, trims the name, clears the custom name when the trimmed value
    is empty, rejects names over the limit with a clear failure reason
    (`invalid-name`), and returns the new buildings and the updated building,
    or a failure reason (`not-found` or `invalid-name`) with buildings
    unchanged; it never mutates inputs or changes the id, kind or cell;
  - placing a new building still creates it without a custom name, and removal
    still works by id for named and unnamed buildings.
- Update the plain-DOM build panel (no UI framework, phone-friendly):
  - add a Rename action inside the build mode controls without adding a second
    screen or covering the map;
  - while rename mode is on, tapping/clicking a placed building selects it
    instead of removing it and shows an inline name field prefilled with its
    custom name (or empty if unnamed) plus Save and Cancel buttons;
  - while rename mode is on, tapping empty ground or a fixed obstacle does
    nothing (no placement, no removal, no movement, no station card);
  - Save applies the trimmed name (empty clears back to the default label),
    closes the edit, and shows a short plain-text message on success and when
    saving fails (e.g. name too long); Save with nothing selected does nothing;
  - Cancel or leaving rename mode/build mode closes the field and leaves the
    building unchanged;
  - while rename mode is off, box/wall placement and tap-to-remove behave
    exactly as in T-011 and T-012;
  - the status message on removal uses the building's display label, so a
    named building shows its custom name;
  - form controls in the panel do not move the character or trigger map
    clicks.
- On a successful rename:
  - update the in-memory building list and save buildings and wallet with the
    T-010/T-011 local save, without changing coins or cells;
  - refresh the selected building's field/status text to the new name;
  - keep the building mesh, blocked cell and walk-mode behavior unchanged.
- Extend the versioned save data from T-010/T-011 (`src/game/save.ts`):
  - bump the save version and persist the optional custom name per building;
  - still load version 1 saves (wallet and rewarded stations only) and
    version 2 saves (buildings without names) with no custom names;
  - validate saved names (string, trimmed, non-empty, within the limit) and
    ignore/reject malformed name data safely without crashing;
  - if browser storage is unavailable or throws, keep playing in memory.
- Unit tests in `src/game/` for: rename returns updated buildings and trimmed
  name without mutating inputs; renaming a missing id fails and changes
  nothing; too-long names fail and change nothing; empty/whitespace clears the
  custom name; display label falls back to the kind default; placing after a
  rename keeps existing names; removing a named building still works; save
  round-trip keeps names; loading a version 2 save has no custom names;
  malformed name data is rejected safely.

## Out of scope
- Renaming stations, the player character, or anything other than placed
  buildings.
- Renaming a building while it is being placed, or naming before placement.
- Multi-building edits, search, sorting, or a building list panel.
- Changing building costs, refunds, placement rules, removal rules, movement,
  stations, quiz, coins, camera controls, or save keys.
- 3D art models, floating 3D text labels, animations, or sound.
- Backend, accounts, server-side coins, anti-cheat.

## Acceptance criteria
- [x] In build mode, Rename lets the player tap a placed building and enter a short custom name
- [x] A saved name appears in the field when that building is selected again and in the removal message
- [x] Clearing the name returns the building to its default kind label
- [x] Too-long or invalid names show a short message and leave the previous name and coins unchanged
- [x] Cancel, leaving rename mode, or leaving build mode leaves the building unchanged; placement and tap-to-remove still work when rename mode is off
- [x] Rename mode taps on empty ground or obstacles do nothing and never move the character or open a station card
- [x] Reloading keeps custom names; old version 1 and version 2 saves still load with no custom names
- [x] Corrupted or unavailable storage does not crash the game
- [x] Works on touch and in the PWA build after one online visit
- [x] `npm run build` and `npm test` pass
