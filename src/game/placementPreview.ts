import type { Cell } from './grid';

export type PreviewSource = 'hover' | 'tap';

export interface PlacementPreviewState {
  readonly cell: Cell | null;
  readonly source: PreviewSource | null;
}

export const NO_PLACEMENT_PREVIEW: PlacementPreviewState = {
  cell: null,
  source: null,
};

function copyCell(cell: Cell): Cell {
  return { col: cell.col, row: cell.row };
}

function sameCell(a: Cell, b: Cell): boolean {
  return a.col === b.col && a.row === b.row;
}

export function hoverPlacementPreview(cell: Cell): PlacementPreviewState {
  return { cell: copyCell(cell), source: 'hover' };
}

export interface PlacementTap {
  readonly state: PlacementPreviewState;
  /** True on the second tap of the same cell, meaning "place it". */
  readonly confirm: boolean;
}

/**
 * Touch/pen preview flow: the first tap previews a cell, a second tap on
 * the same cell confirms, and tapping another cell moves the preview.
 */
export function tapPlacementPreview(
  state: PlacementPreviewState,
  cell: Cell,
): PlacementTap {
  if (
    state.source === 'tap' &&
    state.cell !== null &&
    sameCell(state.cell, cell)
  ) {
    return { state, confirm: true };
  }
  return {
    state: { cell: copyCell(cell), source: 'tap' },
    confirm: false,
  };
}
