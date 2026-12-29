import { SKINS, type SkinState } from '../game/skins';

export interface ShopPanelOptions {
  onOpenChange?: (open: boolean) => void;
  onBuy?: (skinId: string) => void;
  onEquip?: (skinId: string) => void;
}

export interface ShopPanel {
  isOpen(): boolean;
  refresh(skins: SkinState): void;
  setMessage(message: string): void;
}

/** Plain DOM shop controls for buying and equipping character skins. */
export function createShopPanel(
  container: HTMLElement,
  options: ShopPanelOptions = {},
): ShopPanel {
  const panel = document.createElement('div');
  panel.className = 'shop-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Shop');

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'shop-toggle';
  toggle.textContent = 'Shop';
  toggle.setAttribute('aria-pressed', 'false');

  const body = document.createElement('div');
  body.className = 'shop-body';
  body.hidden = true;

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

    row.append(label, status, action);
    list.append(row);
    rows.set(skin.id, { status, action, owned: false });
  }

  let open = false;

  function setOpen(next: boolean): void {
    if (open === next) {
      return;
    }
    open = next;
    toggle.textContent = open ? 'Close shop' : 'Shop';
    toggle.setAttribute('aria-pressed', String(open));
    body.hidden = !open;
    message.textContent = '';
    options.onOpenChange?.(open);
  }

  toggle.addEventListener('click', () => {
    setOpen(!open);
  });

  body.append(list, message);
  panel.append(toggle, body);
  container.append(panel);

  return {
    isOpen(): boolean {
      return open;
    },
    refresh(skins: SkinState): void {
      for (const skin of SKINS) {
        const row = rows.get(skin.id);
        if (!row) {
          continue;
        }
        const owned = skins.ownedSkinIds.includes(skin.id);
        const equipped = skins.equippedSkinId === skin.id;
        row.owned = owned;
        if (equipped) {
          row.status.textContent = '';
          row.action.textContent = 'Equipped';
          row.action.disabled = true;
        } else if (owned) {
          row.status.textContent = 'Owned';
          row.action.textContent = 'Equip';
          row.action.disabled = false;
        } else {
          row.status.textContent = '';
          row.action.textContent = `Buy (${skin.cost} coins)`;
          row.action.disabled = false;
        }
      }
    },
    setMessage(text: string): void {
      message.textContent = text;
    },
  };
}
