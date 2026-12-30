import { describe, expect, it } from 'vitest';
import { cellToWorld, inBounds } from './grid';
import { cellTypeAt, isWalkableType } from './mapData';
import {
  ARRIVAL_RADIUS,
  findStationAt,
  stationAtCell,
  STATIONS,
} from './stations';

describe('stations', () => {
  it('places stations on unique walkable in-bounds cells', () => {
    const keys = new Set<string>();
    for (const station of STATIONS) {
      expect(inBounds(station.cell)).toBe(true);
      expect(isWalkableType(cellTypeAt(station.cell))).toBe(true);
      expect(station.title.trim().length).toBeGreaterThan(0);
      expect(station.text.trim().length).toBeGreaterThan(0);
      keys.add(`${station.cell.col},${station.cell.row}`);
    }
    expect(new Set(STATIONS.map((station) => station.id)).size).toBe(
      STATIONS.length,
    );
    expect(keys.size).toBe(STATIONS.length);
    expect(STATIONS.length).toBeGreaterThanOrEqual(3);
  });

  it('finds a station by its cell', () => {
    for (const station of STATIONS) {
      expect(stationAtCell(station.cell)).toBe(station);
    }
    expect(stationAtCell({ col: 0, row: 0 })).toBeNull();
  });

  it('detects arrival near a station center only', () => {
    for (const station of STATIONS) {
      const center = cellToWorld(station.cell);
      expect(findStationAt(center)).toBe(station);
      expect(
        findStationAt({ x: center.x + ARRIVAL_RADIUS * 0.9, z: center.z }),
      ).toBe(station);
      expect(
        findStationAt({ x: center.x + ARRIVAL_RADIUS + 0.1, z: center.z }),
      ).toBeNull();
    }
    expect(findStationAt({ x: 0, z: 0 })).toBeNull();
  });

  it('returns the nearest station within radius', () => {
    const stations = [
      { id: 'a', title: 'A', text: 'a', cell: { col: 0, row: 0 } },
      { id: 'b', title: 'B', text: 'b', cell: { col: 1, row: 0 } },
    ];
    const a = cellToWorld(stations[0].cell);
    expect(
      findStationAt({ x: a.x + 0.8, z: a.z }, stations, 1)?.id,
    ).toBe('b');
    expect(findStationAt({ x: a.x + 0.1, z: a.z }, stations, 1)?.id).toBe(
      'a',
    );
  });
});
