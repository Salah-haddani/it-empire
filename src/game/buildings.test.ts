import { describe, expect, it } from 'vitest';
import {
  BUILDING_COSTS,
  BUILDING_REFUNDS,
  buildingAtCell,
  IT_BOX_COST,
  mapWithBuildings,
  placeBuilding,
  refundForKind,
  removeBuilding,
  WALL_COST,
  type Building,
} from './buildings';
import { isBlocked } from './grid';
import { decodeSave, encodeSave } from './save';
import {
  CHARACTER_RADIUS,
  createMovement,
  setTarget,
  stepMovement,
  WALK_SPEED,
} from './movement';
import { findPath } from './pathfinding';

const CHARACTER_CELL = { col: 9, row: 9 };

function walletWith(coins: number) {
  return { coins, rewardedStationIds: ['hardware'] };
}

describe('placeBuilding', () => {
  it('places a box on a free cell and deducts its cost once', () => {
    const buildings: Building[] = [];
    const wallet = walletWith(30);
    const result = placeBuilding(
      buildings,
      wallet,
      'box',
      { col: 2, row: 2 },
      CHARACTER_CELL,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.building).toEqual({
      id: 'building-1',
      kind: 'box',
      cell: { col: 2, row: 2 },
    });
    expect(result.buildings).toEqual([result.building]);
    expect(result.wallet).toEqual({
      coins: 30 - IT_BOX_COST,
      rewardedStationIds: ['hardware'],
    });
  });

  it('places walls at a lower cost and gives each building a unique id', () => {
    const first = placeBuilding(
      [],
      walletWith(20),
      'wall',
      { col: 1, row: 2 },
      CHARACTER_CELL,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }

    const second = placeBuilding(
      first.buildings,
      first.wallet,
      'wall',
      { col: 2, row: 2 },
      CHARACTER_CELL,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }

    expect(second.building.id).not.toBe(first.building.id);
    expect(second.wallet.coins).toBe(20 - WALL_COST * 2);
    expect(second.buildings).toHaveLength(2);
  });

  it('allows spending the exact remaining balance', () => {
    const result = placeBuilding(
      [],
      walletWith(WALL_COST),
      'wall',
      { col: 1, row: 1 },
      CHARACTER_CELL,
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.wallet.coins).toBe(0);
    }
  });

  it('rejects cells that cannot be built on without spending coins', () => {
    const buildings: Building[] = [
      { id: 'building-1', kind: 'box', cell: { col: 4, row: 4 } },
    ];
    const wallet = walletWith(100);

    const cases = [
      [{ col: -1, row: 0 }, 'out-of-bounds'],
      [{ col: 20, row: 0 }, 'out-of-bounds'],
      [{ col: 5, row: 5 }, 'blocked'],
      [{ col: 3, row: 3 }, 'station'],
      [CHARACTER_CELL, 'character'],
      [{ col: 4, row: 4 }, 'occupied'],
    ] as const;

    for (const [cell, reason] of cases) {
      const result = placeBuilding(
        buildings,
        wallet,
        'box',
        cell,
        CHARACTER_CELL,
      );
      expect(result).toEqual({ ok: false, reason });
    }

    expect(buildings).toHaveLength(1);
    expect(wallet).toEqual(walletWith(100));
  });

  it('rejects a purchase when coins are insufficient', () => {
    const wallet = walletWith(IT_BOX_COST - 1);
    expect(
      placeBuilding(
        [],
        wallet,
        'box',
        { col: 1, row: 1 },
        CHARACTER_CELL,
      ),
    ).toEqual({ ok: false, reason: 'not-enough-coins' });

    expect(
      placeBuilding(
        [],
        walletWith(WALL_COST - 1),
        'wall',
        { col: 1, row: 1 },
        CHARACTER_CELL,
      ),
    ).toEqual({ ok: false, reason: 'not-enough-coins' });
  });

  it('does not mutate the input buildings or wallet', () => {
    const buildings: Building[] = [];
    const wallet = walletWith(30);

    placeBuilding(
      buildings,
      wallet,
      'box',
      { col: 2, row: 2 },
      CHARACTER_CELL,
    );

    expect(buildings).toEqual([]);
    expect(wallet).toEqual({ coins: 30, rewardedStationIds: ['hardware'] });
  });

  it('uses the configured costs', () => {
    expect(BUILDING_COSTS.box).toBe(IT_BOX_COST);
    expect(BUILDING_COSTS.wall).toBe(WALL_COST);
  });
});

describe('buildings on the map', () => {
  const building: Building = {
    id: 'building-1',
    kind: 'wall',
    cell: { col: 2, row: 1 },
  };

  it('blocks the building cell for pathfinding and routes around it', () => {
    const map = mapWithBuildings([building]);
    expect(isBlocked(map, building.cell)).toBe(true);

    const path = findPath(map, { col: 1, row: 1 }, { col: 3, row: 1 });
    expect(path).not.toBeNull();
    expect(path).not.toContainEqual(building.cell);
    expect(path!.length).toBeGreaterThan(3);
  });

  it('stops movement at the building edge', () => {
    const map = mapWithBuildings([
      { id: 'building-1', kind: 'wall', cell: { col: 10, row: 10 } },
    ]);
    let state = setTarget(createMovement(-2, 0.5), { x: 3, z: 0.5 });
    for (let i = 0; i < 100 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }

    expect(state.target).toBeNull();
    expect(state.position.x).toBeCloseTo(-CHARACTER_RADIUS, 2);
    expect(state.position.z).toBeCloseTo(0.5, 5);
  });
});

describe('removeBuilding', () => {
  const box: Building = {
    id: 'building-1',
    kind: 'box',
    cell: { col: 2, row: 2 },
  };
  const wall: Building = {
    id: 'building-2',
    kind: 'wall',
    cell: { col: 3, row: 2 },
  };

  it('refunds half the cost rounded down per kind', () => {
    expect(BUILDING_REFUNDS.box).toBe(10);
    expect(BUILDING_REFUNDS.wall).toBe(2);
    expect(refundForKind('box')).toBe(10);
    expect(refundForKind('wall')).toBe(2);
  });

  it('removes a box and adds its refund once without mutating inputs', () => {
    const buildings = [box, wall];
    const wallet = walletWith(15);

    const result = removeBuilding(buildings, wallet, box.id);

    expect(result).toEqual({
      ok: true,
      buildings: [wall],
      wallet: { coins: 15 + BUILDING_REFUNDS.box, rewardedStationIds: ['hardware'] },
      building: box,
    });
    expect(buildings).toEqual([box, wall]);
    expect(wallet).toEqual(walletWith(15));
  });

  it('removes a wall and adds the wall refund', () => {
    const result = removeBuilding([box, wall], walletWith(0), wall.id);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.buildings).toEqual([box]);
    expect(result.wallet.coins).toBe(BUILDING_REFUNDS.wall);
    expect(result.building).toBe(wall);
  });

  it('fails on an unknown id and refunds nothing', () => {
    const buildings = [box];
    const wallet = walletWith(15);

    expect(removeBuilding(buildings, wallet, 'missing')).toEqual({
      ok: false,
      reason: 'not-found',
    });
    expect(buildings).toEqual([box]);
    expect(wallet).toEqual(walletWith(15));
  });

  it('does not refund the same building twice', () => {
    const wallet = walletWith(0);
    const first = removeBuilding([box, wall], wallet, box.id);
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }

    const second = removeBuilding(first.buildings, first.wallet, box.id);
    expect(second).toEqual({ ok: false, reason: 'not-found' });
    expect(first.wallet.coins).toBe(BUILDING_REFUNDS.box);
    expect(first.buildings).toEqual([wall]);
  });

  it('frees the cell for pathfinding and movement after removal', () => {
    const placed: Building = {
      id: 'building-1',
      kind: 'wall',
      cell: { col: 10, row: 10 },
    };

    expect(isBlocked(mapWithBuildings([placed]), placed.cell)).toBe(true);

    const result = removeBuilding([placed], walletWith(0), placed.id);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const map = mapWithBuildings(result.buildings);
    expect(isBlocked(map, placed.cell)).toBe(false);

    const path = findPath(map, { col: 9, row: 10 }, { col: 11, row: 10 });
    expect(path).toContainEqual(placed.cell);

    let state = setTarget(createMovement(-2, 0.5), { x: 0.5, z: 0.5 });
    for (let i = 0; i < 200 && state.target; i++) {
      state = stepMovement(state, 0.05, WALK_SPEED, map);
    }
    expect(state.target).toBeNull();
    expect(state.position.x).toBeCloseTo(0.5, 2);
  });

  it('finds buildings by cell', () => {
    expect(buildingAtCell([box, wall], { col: 3, row: 2 })).toBe(wall);
    expect(buildingAtCell([box, wall], { col: 4, row: 2 })).toBeNull();
  });

  it('saves the remaining buildings and updated wallet after removal', () => {
    const result = removeBuilding([box, wall], walletWith(15), box.id);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    const decoded = decodeSave(
      encodeSave({ wallet: result.wallet, buildings: result.buildings }),
    );
    expect(decoded).toEqual({
      wallet: {
        coins: 15 + BUILDING_REFUNDS.box,
        rewardedStationIds: ['hardware'],
      },
      buildings: [wall],
    });
  });
});
