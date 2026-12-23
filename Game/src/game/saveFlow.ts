/**
 * Alur save/load yang dulu tinggal di dalam kelas Game: menyusun payload
 * save, menulis ke slot, autosave, dan memulihkan permainan dari save.
 *
 * Dipisah supaya jalur muat yang dulu hanya teruji lewat auto-play bisa diuji
 * unit dengan dependensi palsu (SaveFlowDeps), tanpa DOM maupun IndexedDB.
 */
import { saveManager, SaveManager, SaveData } from '../core/save.js';
import { gameState, GameStateManager } from './state.js';
import { chapterManager, ChapterManager } from './chapter.js';
import { journalManager, JournalManager } from './journal.js';
import { scriptRunner, ScriptRunner } from './scriptRunner.js';
import { t } from '../core/i18n.js';

/** SaveData di disk membawa bab/journal/scriptRunner di luar skema resmi. */
export type LoadedSaveData = SaveData & {
  chapterManager?: unknown;
  journal?: unknown;
  scriptRunner?: {
    objectiveId?: string;
    objectiveText?: string;
    doneObjectives?: string[];
    objectiveTexts?: Record<string, string>;
  } | null;
};

/** Bagian Game yang dibutuhkan alur save: semuanya callbacks sederhana. */
export interface SaveFlowHost {
  /** Toast singkat ke pemain. */
  notify(label: string, message: string, durationMs?: number): void;
  /** Kembali dari layar save/load ke permainan. */
  returnFromOverlay(): void;
  /** Mulai permainan baru saat save tidak bisa dipakai. */
  startNewGame(): Promise<void>;
  /** Masuk mode bermain setelah state dipulihkan. */
  startPlaying(): void;
  /** Kembali ke menu utama (mis. save gagal dideserialisasi). */
  backToMenu(): void;
}

/** Dependensi yang bisa diganti di tes; bawaan memakai singleton asli. */
export interface SaveFlowDeps {
  save: SaveManager;
  state: GameStateManager;
  chapters: ChapterManager;
  journal: JournalManager;
  runner: ScriptRunner;
}

const defaultDeps = (): SaveFlowDeps => ({
  save: saveManager,
  state: gameState,
  chapters: chapterManager,
  journal: journalManager,
  runner: scriptRunner
});

export class SaveFlow {
  private readonly host: SaveFlowHost;
  private readonly deps: SaveFlowDeps;

  constructor(host: SaveFlowHost, deps: SaveFlowDeps = defaultDeps()) {
    this.host = host;
    this.deps = deps;
  }

  /**
   * Payload tersimpan adalah superset GameState (hari/jam datar, playtime,
   * bab/journal/scriptRunner) yang dibaca jalur muat lama; bentuk SaveData
   * resmi dilengkapi checksum oleh SaveManager saat menulis.
   */
  buildSaveData(): Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'> & Record<string, unknown> {
    return {
      ...this.deps.state.getState(),
      chapterManager: this.deps.chapters.serialize(),
      journal: this.deps.journal.serialize(),
      scriptRunner: this.deps.runner.serialize(),
      savedAt: Date.now()
    } as unknown as Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'> & Record<string, unknown>;
  }

  async saveToSlot(slotId: string): Promise<void> {
    try {
      await this.deps.save.saveToSlot(slotId, this.buildSaveData());
      this.host.notify(t('ui.save'), t('ui.gameSaved'));
      this.host.returnFromOverlay();
    } catch (err) {
      console.error('[game] save to slot gagal', err);
      this.host.notify(t('ui.save'), t('ui.saveFailed'));
    }
  }

  /** Autosave per bab (awal & akhir): state penuh ke slot `autosave`. */
  async autoSave(): Promise<void> {
    try {
      await this.deps.save.autoSave(this.buildSaveData());
      this.host.notify(t('ui.autosave'), t('ui.autosaved'), 2500);
    } catch (err) {
      console.warn('[game] autosave gagal', err);
    }
  }

  async load(data: LoadedSaveData): Promise<void> {
    if (!data) return;
    if (!data.currentChapter) {
      // Save lama tanpa bab (autosave sisa "permainan baru"). Memuatnya akan
      // menaruh pemain dalam status bermain tanpa naskah: objektif basi,
      // chapterEnd langsung memicu ending. Kembalikan ke alur permainan baru.
      console.warn('[game] save tanpa bab: memulai permainan baru');
      await this.host.startNewGame();
      return;
    }
    // Struktur + checksum diverifikasi di sini (satu-satunya jalur muat):
    // save korup/terpotong jangan pernah masuk deserialize yang bisa
    // melempar di tengah jalan dan meninggalkan state setengah jadi.
    if (!this.deps.save.isValidSaveData(data)) {
      console.warn('[game] save gagal validasi (struktur/checksum): memulai permainan baru');
      await this.host.startNewGame();
      return;
    }
    try {
      this.deps.state.deserialize(JSON.stringify(data));
    } catch (error) {
      // Jangan lanjut dengan state setengah jadi: beri tahu pemain dan
      // kembali ke menu supaya bisa memilih save lain.
      console.warn('[game] failed to deserialize save:', error);
      this.host.notify(t('ui.load'), t('ui.loadFailed'), 5000);
      this.host.backToMenu();
      return;
    }
    if (data.chapterManager) this.deps.chapters.deserialize(data.chapterManager);
    if (data.journal) this.deps.journal.deserialize(data.journal);
    await this.deps.runner.loadChapter(data.currentChapter);
    // loadChapter mereset objektif; pulihkan dari save supaya tujuan yang
    // sedang berjalan (dan penandanya) tetap sama seperti saat disimpan.
    this.deps.runner.deserialize(data.scriptRunner);
    if (!this.deps.state.get('currentChapter')) {
      // loadChapter menelan errornya sendiri; kalau bab gagal dimuat jangan
      // berpura-pura sedang bermain.
      console.warn('[game] gagal memuat bab', data.currentChapter, '- memulai permainan baru');
      await this.host.startNewGame();
      return;
    }
    this.host.startPlaying();
  }
}
