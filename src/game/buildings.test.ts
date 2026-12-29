import { describe, expect, it } from 'vitest';
import {
  BUILDING_COSTS,
  IT_BOX_COST,
  mapWithBuildings,
  placeBuilding,
  WALL_COST,
  type Building,
} from './buildings';
import { isBlocked } from './grid';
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
