import {
  BUILDING_COSTS,
  type BuildingKind,
} from '../game/buildings';

export interface BuildPanelOptions {
  onModeChange?: (active: boolean) => void;
}

export interface BuildPanel {
  isActive(): boolean;
  getKind(): BuildingKind;
  setMessage(message: string): void;
}

const KIND_BUTTONS: readonly { kind: BuildingKind; label: string }[] = [
  { kind: 'box', label: `IT box (${BUILDING_COSTS.box} coins)` },
  { kind: 'wall', label: `Wall (${BUILDING_COSTS.wall} coins)` },
];

/** Plain DOM build-mode controls: toggle, kind choice and status message. */
export function createBuildPanel(
  container: HTMLElement,
  options: BuildPanelOptions = {},
): BuildPanel {
  const panel = document.createElement('div');
  panel.className = 'build-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Build controls');

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'build-toggle';
  toggle.textContent = 'Build';
  toggle.setAttribute('aria-pressed', 'false');

  const kinds = document.createElement('div');
  kinds.className = 'build-options';
  kinds.hidden = true;

  let active = false;
  let selectedKind: BuildingKind = 'box';
  const kindButtons = new Map<BuildingKind, HTMLButtonElement>();

  for (const { kind, label } of KIND_BUTTONS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'build-kind';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(kind === selectedKind));
    button.classList.toggle('selected', kind === selectedKind);
    button.addEventListener('click', () => {
      selectedKind = kind;
      for (const [buttonKind, kindButton] of kindButtons) {
        const selected = buttonKind === selectedKind;
        kindButton.classList.toggle('selected', selected);
        kindButton.setAttribute('aria-pressed', String(selected));
      }
      setMessage('');
    });
    kindButtons.set(kind, button);
    kinds.append(button);
  }

  const message = document.createElement('p');
  message.className = 'build-message';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');

  function setMessage(text: string): void {
    message.textContent = text;
  }

  toggle.addEventListener('click', () => {
    active = !active;
    toggle.textContent = active ? 'Done' : 'Build';
    toggle.setAttribute('aria-pressed', String(active));
    kinds.hidden = !active;
    setMessage('');
    options.onModeChange?.(active);
  });

  panel.append(toggle, kinds, message);
  container.append(panel);

  return {
    isActive(): boolean {
      return active;
    },
    getKind(): BuildingKind {
      return selectedKind;
    },
    setMessage,
  };
}
