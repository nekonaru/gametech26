import { UIElement } from './base.js';
import { i18n, t } from '../core/i18n.js';

/** Layar kredit: tim, sumber aset berlisensi terbuka, dan ucapan terima kasih. */
export class CreditsScreen implements UIElement {
  element: HTMLElement;
  private onBack: () => void;

  constructor(onBack: () => void) {
    this.onBack = onBack;
    this.element = this.createElement();
    this.updateText();
    i18n.subscribe(() => this.updateText());
  }

  private createElement(): HTMLElement {
    const div = document.createElement('div');
    div.id = 'credits-screen';
    div.className = 'screen credits-screen';
    div.innerHTML = `
      <div class="credits-container">
        <header class="credits-header">
          <h2 data-i18n="credits.title"></h2>
          <button id="credits-back" class="ui-btn back-btn" data-i18n="ui.back"></button>
        </header>
        <section class="credits-section">
          <h3 data-i18n="credits.teamTitle"></h3>
          <p data-i18n="credits.team"></p>
        </section>
        <section class="credits-section">
          <h3 data-i18n="credits.assetsTitle"></h3>
          <p data-i18n="credits.assets"></p>
        </section>
        <section class="credits-section">
          <p data-i18n="credits.thanks"></p>
        </section>
      </div>
    `;
    return div;
  }

  private updateText(): void {
    this.element.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
  }

  show(): void {
    this.element.style.display = 'flex';
    document.body.appendChild(this.element);
    this.element.querySelector('#credits-back')?.addEventListener('click', this.onBack);
  }

  hide(): void {
    this.element.style.display = 'none';
    this.element.querySelector('#credits-back')?.removeEventListener('click', this.onBack);
  }

  destroy(): void {
    this.hide();
    this.element.remove();
  }
}
