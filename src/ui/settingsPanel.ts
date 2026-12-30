import { type QualityLevel } from '../game/quality';
import { loadQuality, saveQuality } from '../storage/quality';

export interface SettingsPanelOptions {
  onOpenChange?: (open: boolean) => void;
}

export interface SettingsPanel {
  setOpen(open: boolean): void;
}

const QUALITY_CHOICES: readonly {
  level: QualityLevel;
  label: string;
  hint: string;
}[] = [
  { level: 'low', label: 'Low', hint: 'No shadows or particles' },
  { level: 'high', label: 'High', hint: 'Shadows and particles' },
];

/** Panel with the graphics quality choice; the level applies after a reload. */
export function createSettingsPanel(
  container: HTMLElement,
  options: SettingsPanelOptions = {},
): SettingsPanel {
  const panel = document.createElement('div');
  panel.className = 'panel settings-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Settings');
  panel.hidden = true;

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Settings';

  const choices = document.createElement('div');
  choices.className = 'settings-choices';
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Graphics quality');

  const buttons = new Map<QualityLevel, HTMLButtonElement>();

  function select(level: QualityLevel, save: boolean): void {
    for (const [buttonLevel, button] of buttons) {
      const selected = buttonLevel === level;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    if (save) {
      saveQuality(level);
    }
  }

  for (const choice of QUALITY_CHOICES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'settings-choice';
    const label = document.createElement('span');
    label.textContent = choice.label;
    const hint = document.createElement('span');
    hint.className = 'settings-choice-hint';
    hint.textContent = choice.hint;
    button.append(label, hint);
    button.addEventListener('click', () => {
      select(choice.level, true);
    });
    buttons.set(choice.level, button);
    choices.append(button);
  }

  const note = document.createElement('p');
  note.className = 'settings-note';
  note.textContent = 'Applies after you reload the page.';

  panel.append(title, choices, note);
  container.append(panel);

  select(loadQuality(), false);

  let open = false;

  return {
    setOpen(next: boolean): void {
      if (open === next) {
        return;
      }
      open = next;
      panel.hidden = !open;
      options.onOpenChange?.(open);
    },
  };
}
