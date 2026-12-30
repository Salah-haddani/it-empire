import {
  BUILDING_COSTS,
  type BuildingKind,
} from '../game/buildings';

export interface BuildPanelOptions {
  onKindChange?: (kind: BuildingKind) => void;
  onRenameModeChange?: (active: boolean) => void;
  onSaveName?: (name: string) => void;
  onCancelRename?: () => void;
}

export interface BuildPanel {
  setOpen(open: boolean): void;
  isRenameMode(): boolean;
  getKind(): BuildingKind;
  setMessage(message: string): void;
  selectBuilding(label: string, currentName: string): void;
  clearSelection(): void;
}

const KIND_BUTTONS: readonly { kind: BuildingKind; label: string }[] = [
  { kind: 'box', label: 'IT box' },
  { kind: 'wall', label: 'Wall' },
];

/** Build controls: kind choice, rename mode and status message. */
export function createBuildPanel(
  container: HTMLElement,
  options: BuildPanelOptions = {},
): BuildPanel {
  const panel = document.createElement('div');
  panel.className = 'panel build-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Build controls');
  panel.hidden = true;

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Build';

  const kinds = document.createElement('div');
  kinds.className = 'build-options';

  let open = false;
  let renameMode = false;
  let selectedKind: BuildingKind = 'box';
  const kindButtons = new Map<BuildingKind, HTMLButtonElement>();

  const message = document.createElement('p');
  message.className = 'build-message';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');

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

  function saveName(): void {
    if (renameEditor.hidden) {
      return;
    }
    options.onSaveName?.(nameInput.value);
  }

  for (const { kind, label } of KIND_BUTTONS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'build-kind';
    const name = document.createElement('span');
    name.textContent = label;
    const cost = document.createElement('span');
    cost.className = 'cost-chip';
    cost.textContent = String(BUILDING_COSTS[kind]);
    button.append(name, cost);
    button.setAttribute(
      'aria-label',
      `${label}, costs ${BUILDING_COSTS[kind]} coins`,
    );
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
  nameInput.setAttribute('enterkeyhint', 'done');
  nameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      saveName();
    }
  });

  const renameActions = document.createElement('div');
  renameActions.className = 'rename-actions';

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'rename-action';
  saveButton.textContent = 'Save';
  saveButton.addEventListener('click', saveName);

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

  function setOpen(next: boolean): void {
    if (open === next) {
      return;
    }
    open = next;
    panel.hidden = !open;
    if (!open) {
      setRenameMode(false);
    }
    setMessage('');
  }

  panel.append(title, kinds, message, renameEditor);
  container.append(panel);

  return {
    setOpen,
    isRenameMode(): boolean {
      return renameMode;
    },
    getKind(): BuildingKind {
      return selectedKind;
    },
    setMessage,
    selectBuilding(label: string, currentName: string): void {
      renameHeading.textContent = `Name ${label}`;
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
