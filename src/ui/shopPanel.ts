import { SKINS, type Skin, type SkinState } from '../game/skins';

export interface ShopPanelOptions {
  /** Snapshot data-URLs per skin id; missing entries fall back to a swatch. */
  readonly previews?: ReadonlyMap<string, string>;
  onBuy?: (skinId: string) => void;
  onEquip?: (skinId: string) => void;
  onOpenChange?: (open: boolean) => void;
}

export interface ShopPanel {
  setOpen(open: boolean): void;
  refresh(skins: SkinState): void;
  setMessage(message: string): void;
}

function cssHex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

/** Two-tone stand-in for a skin whose preview could not be rendered. */
function swatchFor(skin: Skin): HTMLElement {
  const swatch = document.createElement('span');
  swatch.className = 'shop-preview-swatch';
  swatch.setAttribute('aria-hidden', 'true');
  swatch.style.background = `linear-gradient(160deg, ${cssHex(
    skin.bodyColor,
  )} 55%, ${cssHex(skin.accentColor)} 55%)`;
  return swatch;
}

function previewFor(skin: Skin, previews: ReadonlyMap<string, string>): HTMLElement {
  const url = previews.get(skin.id);
  if (url === undefined) {
    return swatchFor(skin);
  }
  const image = document.createElement('img');
  image.className = 'shop-preview-image';
  image.alt = `${skin.label} preview`;
  image.draggable = false;
  image.src = url;
  return image;
}

/** Shop controls with a rendered preview of every character skin. */
export function createShopPanel(
  container: HTMLElement,
  options: ShopPanelOptions = {},
): ShopPanel {
  const panel = document.createElement('div');
  panel.className = 'panel shop-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Shop');
  panel.hidden = true;

  const title = document.createElement('h2');
  title.className = 'panel-title';
  title.textContent = 'Shop';

  const list = document.createElement('div');
  list.className = 'shop-list';

  const message = document.createElement('p');
  message.className = 'shop-message';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');

  const rows = new Map<
    string,
    { status: HTMLSpanElement; action: HTMLButtonElement; owned: boolean }
  >();

  for (const skin of SKINS) {
    const row = document.createElement('div');
    row.className = 'shop-item';

    const preview = document.createElement('span');
    preview.className = 'shop-preview';
    preview.append(previewFor(skin, options.previews ?? new Map()));

    const info = document.createElement('span');
    info.className = 'shop-item-info';

    const label = document.createElement('span');
    label.className = 'shop-skin-label';
    label.textContent = skin.label;

    const status = document.createElement('span');
    status.className = 'shop-skin-status';

    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'shop-action';
    action.addEventListener('click', () => {
      const current = rows.get(skin.id);
      if (!current || current.action.disabled) {
        return;
      }
      if (current.owned) {
        options.onEquip?.(skin.id);
      } else {
        options.onBuy?.(skin.id);
      }
    });

    info.append(label, status);
    row.append(preview, info, action);
    list.append(row);
    rows.set(skin.id, { status, action, owned: false });
  }

  let open = false;

  function setOpen(next: boolean): void {
    if (open === next) {
      return;
    }
    open = next;
    panel.hidden = !open;
    message.textContent = '';
    options.onOpenChange?.(open);
  }

  panel.append(title, list, message);
  container.append(panel);

  return {
    setOpen,
    refresh(skins: SkinState): void {
      for (const skin of SKINS) {
        const row = rows.get(skin.id);
        if (!row) {
          continue;
        }
        const owned = skins.ownedSkinIds.includes(skin.id);
        const equipped = skins.equippedSkinId === skin.id;
        row.owned = owned;
        row.status.textContent = equipped ? 'Wearing' : owned ? 'Owned' : '';
        row.action.replaceChildren();
        if (equipped) {
          row.action.textContent = 'Equipped';
          row.action.disabled = true;
          row.action.removeAttribute('aria-label');
        } else if (owned) {
          row.action.textContent = 'Equip';
          row.action.disabled = false;
          row.action.removeAttribute('aria-label');
        } else {
          const label = document.createElement('span');
          label.textContent = 'Buy';
          const cost = document.createElement('span');
          cost.className = 'cost-chip';
          cost.textContent = String(skin.cost);
          row.action.append(label, cost);
          row.action.disabled = false;
          row.action.setAttribute(
            'aria-label',
            `Buy ${skin.label} skin for ${skin.cost} coins`,
          );
        }
      }
    },
    setMessage(text: string): void {
      message.textContent = text;
    },
  };
}
