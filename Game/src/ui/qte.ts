import { t } from '../core/i18n.js';

/**
 * Peristiwa waktu singkat: tekan tombol yang diminta sebelum bilah habis.
 * Selalu selesai lewat timeout atau input, jadi rantai skrip tidak pernah
 * menggantung menunggu pemain.
 */
export class QteScreen {
  element: HTMLElement;
  private resolveFn: ((success: boolean) => void) | null = null;
  private timer: number | null = null;
  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.expectedCode && event.code === this.expectedCode) this.finish(true);
  };
  private expectedCode = '';

  constructor() {
    this.element = this.createElement();
  }

  private createElement(): HTMLElement {
    const div = document.createElement('div');
    div.id = 'qte-screen';
    div.className = 'qte-screen hidden';
    div.innerHTML = `
      <div class="qte-box">
        <div class="qte-title" data-i18n="ui.qte">Tekan!</div>
        <button class="ui-btn qte-key" type="button"></button>
        <div class="qte-bar"><div class="qte-fill"></div></div>
      </div>
    `;
    div.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    return div;
  }

  present(keyCode: string, timeoutMs: number): Promise<boolean> {
    this.expectedCode = keyCode;
    const btn = this.element.querySelector<HTMLButtonElement>('.qte-key');
    if (btn) btn.textContent = this.labelFor(keyCode);
    const fill = this.element.querySelector<HTMLElement>('.qte-fill');
    this.element.classList.remove('hidden');
    document.body.appendChild(this.element);
    if (fill) {
      fill.style.transition = 'none';
      fill.style.width = '100%';
      // Paksa reflow supaya transisi dari 100% benar-benar berjalan.
      void fill.offsetWidth;
      fill.style.transition = `width ${timeoutMs}ms linear`;
      fill.style.width = '0%';
    }
    document.addEventListener('keydown', this.onKeyDown, true);
    btn?.addEventListener('click', this.onTap);
    this.timer = window.setTimeout(() => this.finish(false), timeoutMs);
    return new Promise(resolve => { this.resolveFn = resolve; });
  }

  private readonly onTap = (): void => this.finish(true);

  private labelFor(code: string): string {
    if (code === 'Space') return t('ui.space');
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    return code;
  }

  private finish(success: boolean): void {
    if (!this.resolveFn) return;
    const resolve = this.resolveFn;
    this.resolveFn = null;
    if (this.timer !== null) { clearTimeout(this.timer); this.timer = null; }
    document.removeEventListener('keydown', this.onKeyDown, true);
    this.element.querySelector('.qte-key')?.removeEventListener('click', this.onTap);
    this.hide();
    resolve(success);
  }

  hide(): void {
    this.element.classList.add('hidden');
    this.element.remove();
  }

  destroy(): void {
    this.finish(false);
    this.element.remove();
  }
}
