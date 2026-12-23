import { t, i18n } from '../core/i18n.js';

export interface UIElement {
  element: HTMLElement;
  show(): void;
  hide(): void;
  destroy(): void;
}

export class UIManager {
  private elements: Map<string, UIElement> = new Map();
  private activeScreen: string | null = null;
  private root: HTMLElement;

  constructor(root: HTMLElement = document.body) {
    this.root = root;
  }

  register(name: string, element: UIElement): void {
    this.elements.set(name, element);
  }

  unregister(name: string): void {
    const el = this.elements.get(name);
    if (el) {
      el.destroy();
      this.elements.delete(name);
    }
  }

  show(name: string): void {
    const el = this.elements.get(name);
    if (el) {
      if (this.activeScreen) {
        this.hide(this.activeScreen);
      }
      el.show();
      this.activeScreen = name;
    }
  }

  hide(name: string): void {
    const el = this.elements.get(name);
    if (el) {
      el.hide();
      if (this.activeScreen === name) {
        this.activeScreen = null;
      }
    }
  }

  get(name: string): UIElement | undefined {
    return this.elements.get(name);
  }

  getActiveScreen(): string | null {
    return this.activeScreen;
  }

  createOverlay(id: string, html: string): HTMLElement {
    const existing = document.getElementById(id);
    if (existing) existing.remove();

    const div = document.createElement('div');
    div.id = id;
    div.innerHTML = html;
    this.root.appendChild(div);
    return div;
  }

  destroy(): void {
    this.elements.forEach(el => el.destroy());
    this.elements.clear();
  }
}

export function createButton(text: string, onClick: () => void, className = ''): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.textContent = text;
  btn.className = `ui-btn ${className}`;
  btn.addEventListener('click', onClick);
  return btn;
}

export function createSlider(min: number, max: number, step: number, value: number, onChange: (v: number) => void, className = ''): HTMLInputElement {
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = min.toString();
  slider.max = max.toString();
  slider.step = step.toString();
  slider.value = value.toString();
  slider.className = `ui-slider ${className}`;
  slider.addEventListener('input', (e) => onChange(parseFloat((e.target as HTMLInputElement).value)));
  return slider;
}

export function createSelect(options: { value: string; text: string }[], value: string, onChange: (v: string) => void, className = ''): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = `ui-select ${className}`;
  options.forEach(opt => {
    const option = document.createElement('option');
    option.value = opt.value;
    option.textContent = opt.text;
    select.appendChild(option);
  });
  select.value = value;
  select.addEventListener('change', (e) => onChange((e.target as HTMLSelectElement).value));
  return select;
}

export function createCheckbox(checked: boolean, onChange: (v: boolean) => void, className = ''): HTMLInputElement {
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = checked;
  checkbox.className = `ui-checkbox ${className}`;
  checkbox.addEventListener('change', (e) => onChange((e.target as HTMLInputElement).checked));
  return checkbox;
}

/**
 * Konfirmasi bawaan browser (`confirm`) memblokir main thread, tidak bisa
 * ditata gayanya, dan menghilangkan imersi. Fungsi ini menggantinya dengan
 * dialog kecil di dalam permainan; hasilnya dikembalikan sebagai Promise
 * sehingga alur pemanggil bisa tetap dibaca seperti `if (!confirm(...))`.
 */
export function confirmAction(
  message: string,
  options: { title?: string; confirmLabel?: string; cancelLabel?: string } = {}
): Promise<boolean> {
  return new Promise(resolve => {
    const root = document.createElement('div');
    root.className = 'confirm-dialog-backdrop';
    root.innerHTML = `
      <div class="confirm-dialog" role="dialog" aria-modal="true">
        <div class="confirm-dialog-title">${escapeHtml(options.title ?? '')}</div>
        <div class="confirm-dialog-message">${escapeHtml(message)}</div>
        <div class="confirm-dialog-actions">
          <button type="button" class="ui-btn confirm-cancel"></button>
          <button type="button" class="ui-btn primary confirm-ok"></button>
        </div>
      </div>
    `;

    const ok = root.querySelector('.confirm-ok') as HTMLButtonElement;
    const cancel = root.querySelector('.confirm-cancel') as HTMLButtonElement;
    const title = root.querySelector('.confirm-dialog-title') as HTMLElement;
    if (!options.title) title.remove();
    ok.textContent = options.confirmLabel ?? t('ui.ok');
    cancel.textContent = options.cancelLabel ?? t('ui.cancel');

    let settled = false;
    const finish = (value: boolean): void => {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKey, true);
      root.remove();
      resolve(value);
    };

    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        finish(true);
      }
    };

    ok.addEventListener('click', () => finish(true));
    cancel.addEventListener('click', () => finish(false));
    root.addEventListener('click', (e) => {
      if (e.target === root) finish(false);
    });
    document.addEventListener('keydown', onKey, true);

    document.body.appendChild(root);
    // Fokus ke aksi utama agar Enter/Space langsung bekerja.
    ok.focus();
  });
}

/**
 * Pilihan satu dari beberapa opsi (mis. slot tujuan impor save).
 * Mengembalikan `value` opsi yang dipilih, atau null bila dibatalkan.
 */
export function chooseAction(
  message: string,
  options: { title?: string; choices: Array<{ label: string; value: string }>; cancelLabel?: string }
): Promise<string | null> {
  return new Promise(resolve => {
    const root = document.createElement('div');
    root.className = 'confirm-dialog-backdrop';
    root.innerHTML = `
      <div class="confirm-dialog" role="dialog" aria-modal="true">
        <div class="confirm-dialog-title">${escapeHtml(options.title ?? '')}</div>
        <div class="confirm-dialog-message">${escapeHtml(message)}</div>
        <div class="confirm-dialog-actions confirm-dialog-choices"></div>
        <div class="confirm-dialog-actions">
          <button type="button" class="ui-btn confirm-cancel"></button>
        </div>
      </div>
    `;

    const title = root.querySelector('.confirm-dialog-title') as HTMLElement;
    if (!options.title) title.remove();
    const choiceRow = root.querySelector('.confirm-dialog-choices') as HTMLElement;
    const cancel = root.querySelector('.confirm-cancel') as HTMLButtonElement;
    cancel.textContent = options.cancelLabel ?? t('ui.cancel');

    let settled = false;
    const finish = (value: string | null): void => {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKey, true);
      root.remove();
      resolve(value);
    };

    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        finish(null);
      }
    };

    const buttons = options.choices.map(choice => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ui-btn';
      btn.textContent = choice.label;
      btn.addEventListener('click', () => finish(choice.value));
      choiceRow.appendChild(btn);
      return btn;
    });

    cancel.addEventListener('click', () => finish(null));
    root.addEventListener('click', (e) => {
      if (e.target === root) finish(null);
    });
    document.addEventListener('keydown', onKey, true);

    document.body.appendChild(root);
    buttons[0]?.focus();
  });
}

/** Escape teks dari HTML agar pesan yang disuntikkan tetap aman. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Kunci deskripsi barang yang sesuai perangkat.
 *
 * Sebagian deskripsi menyebut tombol keyboard ("Tekan Q", "Tekan F") yang
 * tidak ada di layar sentuh. Varian `item.<id>.descTouch` dipakai bila ada dan
 * perangkat memakai penunjuk kasar; kalau tidak ada, kunci biasa dipakai
 * apa adanya sehingga teks yang belum dibuat varian tidak hilang.
 */
export function itemDescKey(id: string): string {
  const touchKey = `item.${id}.descTouch`;
  const coarse = typeof matchMedia === 'function'
    && matchMedia('(pointer: coarse)').matches;
  return coarse && i18n.hasKey(touchKey) ? touchKey : `item.${id}.desc`;
}

export function createKeyBindingInput(currentKey: string, onChange: (key: string) => void, className = ''): HTMLDivElement {
  const container = document.createElement('div');
  container.className = `key-binding ${className}`;

  const btn = document.createElement('button');
  let shownKey = currentKey || 'None';
  let listening = false;
  let handler: ((e: KeyboardEvent) => void) | null = null;

  // Tanpa stopListening, handler keydown document tidak pernah dilepas kalau
  // pemain berpikir ulang: tekanan tombol berikutnya (di layar mana pun)
  // diam-diam menjadi binding baru, dan klik kedua menumpuk handler kedua.
  const stopListening = (): void => {
    if (!listening) return;
    listening = false;
    if (handler) {
      document.removeEventListener('keydown', handler);
      handler = null;
    }
    btn.classList.remove('listening');
    btn.textContent = shownKey;
  };

  btn.textContent = shownKey;
  btn.className = 'key-btn';
  btn.addEventListener('click', () => {
    // Klik tombol saat sedang mendengarkan = batal: label lama dipulihkan
    // tanpa memanggil onChange. (Escape tetap bisa diikat; tombol lain untuk
    // membatalkan tidak ada karena Escape sendiri adalah kunci yang sah,
    // bawaan untuk aksi pause.)
    if (listening) {
      stopListening();
      return;
    }
    listening = true;
    btn.textContent = t('settings.pressKey');
    btn.classList.add('listening');

    handler = (e: KeyboardEvent) => {
      e.preventDefault();
      const key = e.code;
      shownKey = key || t('settings.none');
      onChange(key);
      stopListening();
    };

    document.addEventListener('keydown', handler);
  });

  container.appendChild(btn);
  return container;
}