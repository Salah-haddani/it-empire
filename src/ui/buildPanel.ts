import {
  BUILDING_COSTS,
  type BuildingKind,
} from '../game/buildings';

export interface BuildPanelOptions {
  onModeChange?: (active: boolean) => void;
  onKindChange?: (kind: BuildingKind) => void;
  onRenameModeChange?: (active: boolean) => void;
  onSaveName?: (name: string) => void;
  onCancelRename?: () => void;
}

export interface BuildPanel {
  isActive(): boolean;
  setActive(active: boolean): void;
  isRenameMode(): boolean;
  getKind(): BuildingKind;
  setMessage(message: string): void;
  selectBuilding(label: string, currentName: string): void;
  clearSelection(): void;
}

const KIND_BUTTONS: readonly { kind: BuildingKind; label: string }[] = [
  { kind: 'box', label: `IT box (${BUILDING_COSTS.box} coins)` },
  { kind: 'wall', label: `Wall (${BUILDING_COSTS.wall} coins)` },
];

/** Plain DOM build-mode controls: toggle, kind choice, rename and status. */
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
  let renameMode = false;
  let selectedKind: BuildingKind = 'box';
  const kindButtons = new Map<BuildingKind, HTMLButtonElement>();

  function setMessage(text: string): void {
    message.textContent = text;
  }

  function closeRenameEditor(notify: boolean): void {
    if (renameEditor.hidden) {
      return;
    }
    renameEditor.hidden = true;
    nameInput.value = '';
    if (notify) {
      options.onCancelRename?.();
    }
  }

  function setRenameMode(next: boolean): void {
    if (renameMode === next) {
      return;
    }
    renameMode = next;
    renameButton.classList.toggle('selected', renameMode);
    renameButton.setAttribute('aria-pressed', String(renameMode));
    if (!renameMode) {
      closeRenameEditor(true);
    }
    options.onRenameModeChange?.(renameMode);
  }

  function selectKind(kind: BuildingKind): void {
    selectedKind = kind;
    for (const [buttonKind, kindButton] of kindButtons) {
      const selected = buttonKind === selectedKind;
      kindButton.classList.toggle('selected', selected);
      kindButton.setAttribute('aria-pressed', String(selected));
    }
    setRenameMode(false);
    setMessage('');
    options.onKindChange?.(selectedKind);
  }

  for (const { kind, label } of KIND_BUTTONS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'build-kind';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(kind === selectedKind));
    button.classList.toggle('selected', kind === selectedKind);
    button.addEventListener('click', () => selectKind(kind));
    kindButtons.set(kind, button);
    kinds.append(button);
  }

  const renameButton = document.createElement('button');
  renameButton.type = 'button';
  renameButton.className = 'build-kind build-rename';
  renameButton.textContent = 'Rename';
  renameButton.setAttribute('aria-pressed', 'false');
  renameButton.addEventListener('click', () => {
    setRenameMode(!renameMode);
    setMessage('');
  });
  kinds.append(renameButton);

  const renameEditor = document.createElement('div');
  renameEditor.className = 'rename-editor';
  renameEditor.hidden = true;

  const renameHeading = document.createElement('p');
  renameHeading.className = 'rename-heading';

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'rename-input';
  nameInput.setAttribute('aria-label', 'Building name');
  nameInput.setAttribute('autocomplete', 'off');

  const renameActions = document.createElement('div');
  renameActions.className = 'rename-actions';

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'rename-action';
  saveButton.textContent = 'Save';
  saveButton.addEventListener('click', () => {
    if (renameEditor.hidden) {
      return;
    }
    options.onSaveName?.(nameInput.value);
  });

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'rename-action';
  cancelButton.textContent = 'Cancel';
  cancelButton.addEventListener('click', () => {
    closeRenameEditor(true);
    setMessage('');
  });

  renameActions.append(saveButton, cancelButton);
  renameEditor.append(renameHeading, nameInput, renameActions);

  const message = document.createElement('p');
  message.className = 'build-message';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');

  function setActive(next: boolean): void {
    if (active === next) {
      return;
    }
    active = next;
    toggle.textContent = active ? 'Done' : 'Build';
    toggle.setAttribute('aria-pressed', String(active));
    kinds.hidden = !active;
    if (!active) {
      setRenameMode(false);
    }
    setMessage('');
    options.onModeChange?.(active);
  }

  toggle.addEventListener('click', () => {
    setActive(!active);
  });

  panel.append(toggle, kinds, renameEditor, message);
  container.append(panel);

  return {
    isActive(): boolean {
      return active;
    },
    setActive,
    isRenameMode(): boolean {
      return renameMode;
    },
    getKind(): BuildingKind {
      return selectedKind;
    },
    setMessage,
    selectBuilding(label: string, currentName: string): void {
      renameHeading.textContent = `Rename ${label}`;
      nameInput.placeholder = label;
      nameInput.value = currentName;
      renameEditor.hidden = false;
      setMessage('');
      nameInput.focus();
    },
    clearSelection(): void {
      closeRenameEditor(false);
    },
  };
}
