import { describe, expect, it } from 'vitest';
import {
  closePanels,
  createPanelsState,
  isPanelOpen,
  togglePanel,
  type PanelId,
} from './panels';

const PANELS: readonly PanelId[] = ['build', 'shop', 'map', 'settings'];

describe('togglePanel', () => {
  it('opens a panel from a closed dock', () => {
    const state = togglePanel(createPanelsState(), 'shop');
    expect(isPanelOpen(state, 'shop')).toBe(true);
  });

  it('opening any panel closes the others', () => {
    for (const open of PANELS) {
      for (const next of PANELS) {
        if (next === open) {
          continue;
        }
        const state = togglePanel(
          togglePanel(createPanelsState(), open),
          next,
        );
        expect(isPanelOpen(state, open)).toBe(false);
        expect(isPanelOpen(state, next)).toBe(true);
      }
    }
  });

  it('tapping the open panel again closes it', () => {
    const state = togglePanel(togglePanel(createPanelsState(), 'build'), 'build');
    expect(state.openPanel).toBeNull();
  });
});

describe('closePanels', () => {
  it('closes whichever panel is open', () => {
    for (const panel of PANELS) {
      const state = closePanels(togglePanel(createPanelsState(), panel));
      expect(state.openPanel).toBeNull();
    }
  });

  it('keeps the same state object when nothing is open', () => {
    const state = createPanelsState();
    expect(closePanels(state)).toBe(state);
  });
});

describe('isPanelOpen', () => {
  it('is false for every panel while the dock is closed', () => {
    const state = createPanelsState();
    for (const panel of PANELS) {
      expect(isPanelOpen(state, panel)).toBe(false);
    }
  });
});
