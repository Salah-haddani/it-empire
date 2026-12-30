import type { PanelId } from '../game/panels';

export interface DockOptions {
  /** Fired when a dock button is pressed; toggling is handled by the caller. */
  onSelect?: (panel: PanelId) => void;
}

export interface Dock {
  /** Highlights the open panel's button, or none when the dock is closed. */
  setActive(panel: PanelId | null): void;
  /** Moves focus to a panel's button, e.g. after closing it with Escape. */
  focusPanel(panel: PanelId): void;
}

interface DockItem {
  readonly panel: PanelId;
  readonly label: string;
}

const DOCK_ITEMS: readonly DockItem[] = [
  { panel: 'build', label: 'Build' },
  { panel: 'shop', label: 'Shop' },
  { panel: 'map', label: 'Map' },
  { panel: 'settings', label: 'Settings' },
];

/** Line-drawn 24x24 icons in one family; the stroke follows the text color. */
const ICON_STROKE =
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

const ICONS: Readonly<Record<PanelId, string>> = {
  build: `<svg ${ICON_STROKE}><path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20h12v-9.5"/><path d="M10 20v-5.5h4V20"/></svg>`,
  shop: `<svg ${ICON_STROKE}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  map: `<svg ${ICON_STROKE}><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><path d="M8 2v16"/><path d="M16 6v16"/></svg>`,
  settings: `<svg ${ICON_STROKE}><path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/></svg>`,
};

/** Bottom dock with the game's four sections. */
export function createDock(
  container: HTMLElement,
  options: DockOptions = {},
): Dock {
  const dock = document.createElement('nav');
  dock.className = 'dock';
  dock.setAttribute('aria-label', 'Game menu');

  const buttons = new Map<PanelId, HTMLButtonElement>();

  for (const item of DOCK_ITEMS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dock-button';
    button.setAttribute('aria-pressed', 'false');
    const icon = document.createElement('span');
    icon.className = 'dock-icon';
    icon.innerHTML = ICONS[item.panel];
    const label = document.createElement('span');
    label.className = 'dock-label';
    label.textContent = item.label;
    button.append(icon, label);
    button.addEventListener('click', () => {
      options.onSelect?.(item.panel);
    });
    buttons.set(item.panel, button);
    dock.append(button);
  }

  container.append(dock);

  return {
    setActive(panel: PanelId | null): void {
      for (const [id, button] of buttons) {
        const active = id === panel;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      }
    },
    focusPanel(panel: PanelId): void {
      buttons.get(panel)?.focus({ preventScroll: true });
    },
  };
}
