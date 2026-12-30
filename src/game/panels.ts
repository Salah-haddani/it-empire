/** Dock panels; only one of them may be open at a time. */
export type PanelId = 'build' | 'shop' | 'map' | 'settings';

export interface PanelsState {
  /** The one open dock panel, or null when every panel is closed. */
  readonly openPanel: PanelId | null;
}

export function createPanelsState(): PanelsState {
  return { openPanel: null };
}

/**
 * Toggles one panel: opening it closes whichever panel was open before,
 * tapping the open panel's button again closes it.
 */
export function togglePanel(state: PanelsState, panel: PanelId): PanelsState {
  const openPanel = state.openPanel === panel ? null : panel;
  return openPanel === state.openPanel ? state : { openPanel };
}

/** Closes whichever panel is open, if any. */
export function closePanels(state: PanelsState): PanelsState {
  return state.openPanel === null ? state : { openPanel: null };
}

export function isPanelOpen(state: PanelsState, panel: PanelId): boolean {
  return state.openPanel === panel;
}
