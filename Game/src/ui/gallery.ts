import { UIElement, createSelect, escapeHtml } from './base.js';
import { i18n, t } from '../core/i18n.js';
import { achievementManager } from '../core/achievements.js';
import { buildChoiceTrail, hasUnlocked, TRAIL_OTHER, type TrailNode } from '../game/choiceTrail.js';

export interface EndingData {
  id: string;
  name: string;
  description: string;
  unlocked: boolean;
  /** Syarat cabang dari endings.json; dipakai peta jejak pilihan. */
  requirements?: Record<string, unknown>;
  playthroughDate?: string;
  stats?: {
    playtime: number;
    cluesFound: number;
    ending: string;
  };
}

export class GalleryScreen implements UIElement {
  element: HTMLElement;
  private onBack: () => void;
  private endings: EndingData[] = [];
  private currentEnding: EndingData | null = null;
  private filter: 'all' | 'unlocked' | 'locked' = 'all';
  private filterSelect: HTMLSelectElement | null = null;

  constructor(onBack: () => void) {
    this.onBack = onBack;
    this.element = this.createElement();
    this.updateText();
    i18n.subscribe(() => this.updateText());
  }

  private createElement(): HTMLElement {
    const div = document.createElement('div');
    div.id = 'gallery-screen';
    div.className = 'screen gallery-screen';
    div.innerHTML = `
      <div class="gallery-container">
        <header class="gallery-header">
          <h2 data-i18n="ending.gallery"></h2>
          <div class="gallery-progress">
            <span class="unlocked-count">0</span> / <span class="total-count">9</span>
            <span data-i18n="ending.unlocked"></span>
          </div>
          <button id="gallery-back" class="ui-btn back-btn" data-i18n="ui.back"></button>
          <span class="gallery-filter-slot"></span>
        </header>
        <div class="gallery-grid" id="gallery-grid"></div>
        <section class="gallery-trail" id="gallery-trail">
          <h3 data-i18n="ending.trail"></h3>
          <div class="trail-tree" id="trail-tree"></div>
        </section>
        <section class="gallery-achievements" id="gallery-achievements">
          <h3 data-i18n="achievements.title"></h3>
          <div class="achievement-list" id="achievement-list"></div>
        </section>
        <div class="gallery-detail hidden" id="gallery-detail">
          <div class="detail-content">
            <h3 class="detail-name"></h3>
            <p class="detail-description"></p>
            <div class="detail-stats hidden">
              <h4 data-i18n="ui.playtime"></h4>
              <div class="stats-grid">
                <div class="stat"><span class="stat-label" data-i18n="ui.playtime"></span><span class="stat-value playtime"></span></div>
                <div class="stat"><span class="stat-label" data-i18n="journal.clues"></span><span class="stat-value clues"></span></div>
                <div class="stat"><span class="stat-label" data-i18n="ending.ending"></span><span class="stat-value ending"></span></div>
                <div class="stat"><span class="stat-label" data-i18n="ui.date"></span><span class="stat-value date"></span></div>
              </div>
            </div>
            <button class="ui-btn" id="detail-back" data-i18n="ui.back"></button>
          </div>
        </div>
      </div>
    `;
    return div;
  }

  private updateText(): void {
    this.element.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    this.renderEndings();
    this.renderAchievements();
    this.renderTrail();
  }

  show(): void {
    this.element.style.display = 'flex';
    document.body.appendChild(this.element);
    this.setupListeners();
    this.renderEndings();
    this.renderAchievements();
    this.renderTrail();
  }

  private renderAchievements(): void {
    const list = this.element.querySelector('#achievement-list');
    if (!list) return;
    const items = achievementManager.getAll();
    list.innerHTML = items.map(item => `
      <div class="achievement-item ${item.unlocked ? 'unlocked' : 'locked'}">
        <span class="achievement-icon">${item.unlocked ? '🏆' : '🔒'}</span>
        <div class="achievement-text">
          <span class="achievement-name">${item.unlocked ? t(item.nameKey) : '???'}</span>
          <span class="achievement-desc">${item.unlocked ? t(item.descKey) : t('achievements.locked')}</span>
        </div>
      </div>
    `).join('');
  }

  hide(): void {
    this.element.style.display = 'none';
    this.removeListeners();
  }

  destroy(): void {
    this.removeListeners();
    this.element.remove();
  }

  private onDetailBack = (): void => this.showGrid();

  private setupListeners(): void {
    if (!this.filterSelect) {
      const slot = this.element.querySelector('.gallery-filter-slot');
      if (slot) {
        this.filterSelect = createSelect(
          [
            { value: 'all', text: t('ending.filterAll') },
            { value: 'unlocked', text: t('ending.unlocked') },
            { value: 'locked', text: t('ending.locked') }
          ],
          this.filter,
          (v) => { this.filter = v as 'all' | 'unlocked' | 'locked'; this.renderEndings(); }
        );
        slot.appendChild(this.filterSelect);
      }
    }
    const backBtn = this.element.querySelector('#gallery-back');
    const detailBack = this.element.querySelector('#detail-back');
    backBtn?.addEventListener('click', this.onBack);
    detailBack?.addEventListener('click', this.onDetailBack);
  }

  private removeListeners(): void {
    const backBtn = this.element.querySelector('#gallery-back');
    const detailBack = this.element.querySelector('#detail-back');
    backBtn?.removeEventListener('click', this.onBack);
    detailBack?.removeEventListener('click', this.onDetailBack);
  }

  setEndings(endings: EndingData[]): void {
    this.endings = endings;
    this.renderEndings();
    this.renderTrail();
  }

  private renderEndings(): void {
    const grid = this.element.querySelector('#gallery-grid') as HTMLElement;
    const unlockedCount = this.element.querySelector('.unlocked-count');
    const totalCount = this.element.querySelector('.total-count');

    if (unlockedCount) unlockedCount.textContent = this.endings.filter(e => e.unlocked).length.toString();
    if (totalCount) totalCount.textContent = this.endings.length.toString();

    if (!grid) return;

    const visible = this.endings
      .map((ending, index) => ({ ending, index }))
      .filter(({ ending }) => this.filter === 'all' || (this.filter === 'unlocked' ? ending.unlocked : !ending.unlocked));

    grid.innerHTML = visible.map(({ ending, index }) => `
      <div class="ending-card ${ending.unlocked ? 'unlocked' : 'locked'}" data-ending="${ending.id}"${ending.unlocked ? ' tabindex="0" role="button"' : ' aria-disabled="true"'}>
        <div class="ending-number">${index + 1}</div>
        <div class="ending-icon">${ending.unlocked ? '🏆' : '🔒'}</div>
        <div class="ending-name">${ending.unlocked ? ending.name : '???'}</div>
        <div class="ending-status">${ending.unlocked ? t('ending.unlocked') : t('ending.locked')}</div>
      </div>
    `).join('');

    grid.querySelectorAll<HTMLElement>('.ending-card.unlocked').forEach(card => {
      const open = (): void => {
        const id = card.dataset.ending!;
        const ending = this.endings.find(e => e.id === id);
        if (ending) this.showDetail(ending);
      };
      card.addEventListener('click', open);
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      });
    });
  }

  /**
   * Peta jejak pilihan: pohon cabang dari syarat ending asli. Cabang tanpa
   * ending terbuka disamarkan supaya galeri tidak membocorkan jalan cerita.
   */
  private renderTrail(): void {
    const host = this.element.querySelector('#trail-tree');
    const section = this.element.querySelector('#gallery-trail') as HTMLElement | null;
    if (!host || !section) return;
    const trail = buildChoiceTrail(this.endings.map(e => ({
      id: e.id,
      unlocked: e.unlocked,
      requirements: e.requirements ?? {}
    })));
    if (!trail) {
      section.classList.add('hidden');
      host.innerHTML = '';
      return;
    }
    section.classList.remove('hidden');
    host.innerHTML = `<ul class="trail-children root">${this.trailNodeHtml(trail)}</ul>`;
  }

  private trailNodeHtml(node: TrailNode): string {
    const value = node.value !== null
      ? `<span class="trail-value">${escapeHtml(this.trailValueLabel(node.value))}</span>`
      : '';
    if (node.ending) {
      const unlocked = node.ending.unlocked;
      const ending = this.endings.find(e => e.id === node.ending?.id);
      const name = unlocked ? (ending?.name ?? node.ending.id) : '???';
      return `<li class="trail-node leaf ${unlocked ? 'unlocked' : 'locked'}">
        ${value}<span class="trail-leaf">${escapeHtml(name)}</span>
      </li>`;
    }
    const unlocked = hasUnlocked(node);
    const key = node.key
      ? `<span class="trail-key${unlocked ? '' : ' masked'}">${escapeHtml(unlocked ? node.key : '???')}</span>`
      : '';
    const children = node.children.map(child => this.trailNodeHtml(child)).join('');
    return `<li class="trail-node branch${unlocked ? '' : ' masked'}">
      ${value}${key}
      <ul class="trail-children">${children}</ul>
    </li>`;
  }

  private trailValueLabel(value: string): string {
    if (value === 'true') return t('trail.yes');
    if (value === 'false') return t('trail.no');
    if (value === TRAIL_OTHER) return t('trail.other');
    return value;
  }

  private showDetail(ending: EndingData): void {
    this.currentEnding = ending;
    const grid = this.element.querySelector('#gallery-grid') as HTMLElement;
    const trail = this.element.querySelector('#gallery-trail') as HTMLElement;
    const detail = this.element.querySelector('#gallery-detail') as HTMLElement;
    const name = detail.querySelector('.detail-name');
    const desc = detail.querySelector('.detail-description');
    const stats = detail.querySelector('.detail-stats') as HTMLElement;
    const playtime = detail.querySelector('.stat-value.playtime');
    const clues = detail.querySelector('.stat-value.clues');
    const endingName = detail.querySelector('.stat-value.ending');
    const date = detail.querySelector('.stat-value.date');

    grid?.classList.add('hidden');
    trail?.classList.add('hidden');
    detail?.classList.remove('hidden');

    if (name) name.textContent = ending.name;
    if (desc) desc.textContent = ending.description;

    if (ending.stats) {
      stats?.classList.remove('hidden');
      if (playtime) playtime.textContent = this.formatTime(ending.stats.playtime);
      if (clues) clues.textContent = `${ending.stats.cluesFound}/7`;
      if (endingName) endingName.textContent = ending.stats.ending;
      if (date) date.textContent = ending.playthroughDate || '-';
    } else {
      stats?.classList.add('hidden');
    }
  }

  private showGrid(): void {
    const grid = this.element.querySelector('#gallery-grid') as HTMLElement;
    const trail = this.element.querySelector('#gallery-trail') as HTMLElement;
    const detail = this.element.querySelector('#gallery-detail') as HTMLElement;
    grid?.classList.remove('hidden');
    trail?.classList.remove('hidden');
    detail?.classList.add('hidden');
    this.currentEnding = null;
  }

  private formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  }
}

export class ChapterSelectScreen implements UIElement {
  element: HTMLElement;
  private onBack: () => void;
  private onSelect: (chapterId: string) => void;
  private chapters: Array<{ id: string; name: string; hari: number; jam: string; pov: string; completed: boolean; clues: number; unlocked: boolean; current: boolean }> = [];

  constructor(onBack: () => void, onSelect: (chapterId: string) => void) {
    this.onBack = onBack;
    this.onSelect = onSelect;
    this.element = this.createElement();
    this.updateText();
    i18n.subscribe(() => this.updateText());
  }

  private createElement(): HTMLElement {
    const div = document.createElement('div');
    div.id = 'chapter-select';
    div.className = 'screen chapter-select';
    div.innerHTML = `
      <div class="chapter-container">
        <header class="chapter-header">
          <h2 data-i18n="ending.chapterSelect"></h2>
          <button id="chapter-back" class="ui-btn back-btn" data-i18n="ui.back"></button>
        </header>
        <div class="chapter-progress" id="chapter-progress"></div>
        <div class="chapter-list" id="chapter-list"></div>
      </div>
    `;
    return div;
  }

  private updateText(): void {
    this.element.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    this.renderChapters();
  }

  show(): void {
    this.element.style.display = 'flex';
    document.body.appendChild(this.element);
    this.setupListeners();
    this.renderChapters();
  }

  hide(): void {
    this.element.style.display = 'none';
    this.removeListeners();
  }

  destroy(): void {
    this.removeListeners();
    this.element.remove();
  }

  private setupListeners(): void {
    const backBtn = this.element.querySelector('#chapter-back');
    backBtn?.addEventListener('click', this.onBack);
  }

  private removeListeners(): void {
    const backBtn = this.element.querySelector('#chapter-back');
    backBtn?.removeEventListener('click', this.onBack);
  }

  setChapters(chapters: ChapterSelectScreen['chapters']): void {
    this.chapters = chapters;
    this.renderChapters();
  }

  private renderChapters(): void {
    const list = this.element.querySelector('#chapter-list') as HTMLElement;
    if (!list) return;

    const progress = this.element.querySelector<HTMLElement>('#chapter-progress');
    if (progress) {
      const done = this.chapters.filter(c => c.completed).length;
      progress.textContent = `${done} / ${this.chapters.length} ${t('ending.chaptersDone')}`;
    }

    const lockIcon = '<svg class="chapter-lock-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
    list.innerHTML = this.chapters.map(chapter => `
      <div class="chapter-item ${chapter.completed ? 'completed' : ''} ${chapter.current ? 'current' : ''} ${chapter.unlocked ? 'unlocked' : 'locked'}" data-chapter="${chapter.id}"${chapter.unlocked ? ' tabindex="0" role="button"' : ' aria-disabled="true"'}>
        <div class="chapter-info">
          <div class="chapter-name">${chapter.name}</div>
          <div class="chapter-meta">
            <span>${t('ui.day')} ${chapter.hari} - ${chapter.jam}</span>
            <span>${chapter.pov}</span>
            <span>${chapter.clues}/7 clues</span>
            ${chapter.current ? `<span class="chapter-current-label">${t('ending.currentChapter')}</span>` : ''}
            ${chapter.unlocked ? '' : `<span class="chapter-locked-label">${t('ending.locked')}</span>`}
          </div>
        </div>
        <div class="chapter-status" title="${chapter.unlocked ? '' : t('ending.locked')}">${chapter.completed ? '✓' : chapter.unlocked ? '▶' : lockIcon}</div>
      </div>
    `).join('');

    // Bab terkunci tidak dipasangi klik: tidak ada transisi layar yang gagal dan kembali ke menu.
    list.querySelectorAll<HTMLElement>('.chapter-item.unlocked').forEach(item => {
      const select = (): void => this.onSelect(item.dataset.chapter!);
      item.addEventListener('click', select);
      item.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          select();
        }
      });
    });
  }
}