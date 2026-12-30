import { describe, expect, it } from 'vitest';
import {
  hoverPlacementPreview,
  NO_PLACEMENT_PREVIEW,
  tapPlacementPreview,
} from './placementPreview';

describe('placement preview', () => {
  it('starts empty', () => {
    expect(NO_PLACEMENT_PREVIEW).toEqual({ cell: null, source: null });
  });

  it('creates an independent hover preview cell', () => {
    const cell = { col: 3, row: 4 };
    const state = hoverPlacementPreview(cell);
    cell.col = 99;
    expect(state).toEqual({ cell: { col: 3, row: 4 }, source: 'hover' });
  });

  it('shows a ghost on the first tap without confirming', () => {
    const first = tapPlacementPreview(NO_PLACEMENT_PREVIEW, {
      col: 4,
      row: 5,
    });
    expect(first.confirm).toBe(false);
    expect(first.state).toEqual({
      cell: { col: 4, row: 5 },
      source: 'tap',
    });
  });

  it('confirms on a second tap of the same cell', () => {
    const cell = { col: 4, row: 5 };
    const first = tapPlacementPreview(NO_PLACEMENT_PREVIEW, cell);
    const second = tapPlacementPreview(first.state, { ...cell });
    expect(second.confirm).toBe(true);
    expect(second.state).toEqual(first.state);
  });

  it('moves the preview instead of confirming on another cell', () => {
    const first = tapPlacementPreview(NO_PLACEMENT_PREVIEW, {
      col: 4,
      row: 5,
    });
    const second = tapPlacementPreview(first.state, { col: 5, row: 5 });
    expect(second.confirm).toBe(false);
    expect(second.state).toEqual({
      cell: { col: 5, row: 5 },
      source: 'tap',
    });
  });

  it('does not confirm when the previous preview came from hover', () => {
    const hovered = hoverPlacementPreview({ col: 4, row: 5 });
    const tap = tapPlacementPreview(hovered, { col: 4, row: 5 });
    expect(tap.confirm).toBe(false);
    expect(tap.state.source).toBe('tap');
  });

  it('does not confirm after the preview was cleared', () => {
    const tap = tapPlacementPreview(NO_PLACEMENT_PREVIEW, { col: 4, row: 5 });
    expect(tap.confirm).toBe(false);
    const cleared = tapPlacementPreview(NO_PLACEMENT_PREVIEW, {
      col: 4,
      row: 5,
    });
    expect(cleared.confirm).toBe(false);
  });
});
