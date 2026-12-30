import { cellToWorld } from './grid';
import type { Cell, Point } from './grid';

export interface Station {
  id: string;
  title: string;
  text: string;
  cell: Cell;
}

/** How close the character must stop to a station center to reach it. */
export const ARRIVAL_RADIUS = 0.45;

/** One station per zone, each at the end of its path from the plaza. */
export const STATIONS: readonly Station[] = [
  {
    id: 'hardware',
    title: 'Hardware',
    text: 'Hardware is the physical part of a computer: the CPU, memory, screen, and keyboard. Software tells the hardware what to do.',
    cell: { col: 4, row: 15 },
  },
  {
    id: 'software',
    title: 'Software',
    text: 'Software is a set of instructions that runs on hardware. Apps, games, and operating systems are all software.',
    cell: { col: 27, row: 15 },
  },
  {
    id: 'networks',
    title: 'Networks',
    text: 'A network connects computers so they can share data. The internet is a giant network of networks that talk using shared rules called protocols.',
    cell: { col: 15, row: 27 },
  },
];

export function stationAtCell(cell: Cell): Station | null {
  return (
    STATIONS.find(
      (station) =>
        station.cell.col === cell.col && station.cell.row === cell.row,
    ) ?? null
  );
}

/** Returns the station nearest to `position` within `radius`, if any. */
export function findStationAt(
  position: Point,
  stations: readonly Station[] = STATIONS,
  radius = ARRIVAL_RADIUS,
): Station | null {
  let nearest: Station | null = null;
  let nearestDistance = radius;

  for (const station of stations) {
    const center = cellToWorld(station.cell);
    const distance = Math.hypot(
      position.x - center.x,
      position.z - center.z,
    );
    if (distance <= radius && (nearest === null || distance < nearestDistance)) {
      nearest = station;
      nearestDistance = distance;
    }
  }

  return nearest;
}
