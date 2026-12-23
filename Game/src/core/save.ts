export interface SaveData {
  saveVersion: number;
  createdAt: string;
  playtimeSec: number;
  location: {
    hari: number;
    jam: string;
    babak: string;
    sceneId: string;
    pos: [number, number, number];
    yaw: number;
  };
  pov: 'dimas' | 'raka';
  vars: GameVariables;
  flags: Record<string, boolean>;
  clues: string[];
  inventory: string[];
  echo: Record<string, boolean>;
  endingsUnlocked: string[];
  checksum: string;
  id?: string;
  /**
   * Bab yang sedang bermain. Tidak ada bila save ditulis sebelum bab pertama
   * dimuat (mis. autosave sisa "permainan baru"): save begitu tak bisa
   * dilanjutkan.
   */
  currentChapter?: string | null;
}

export interface GameVariables {
  terimaRudi: boolean;
  investigasi: number;
  buktiKalung: boolean;
  buktiCukong: boolean;
  empatiB15: boolean;
  empatiPoin: number;
  nurani: number;
  percayaDimas: number;
  konfrontasiDini: boolean;
  percayaRudi: boolean;
  joyDitemui: boolean;
  b20Pilihan: 'selamatkan_lapor' | 'diam' | 'biarkan' | '';
  keyakinan: number;
}

export const DEFAULT_VARIABLES: GameVariables = {
  terimaRudi: false,
  investigasi: 0,
  buktiKalung: false,
  buktiCukong: false,
  empatiB15: false,
  empatiPoin: 0,
  nurani: 0,
  percayaDimas: 3,
  konfrontasiDini: false,
  percayaRudi: false,
  joyDitemui: false,
  b20Pilihan: '',
  keyakinan: 0
};

export interface SaveSlot {
  id: string;
  label: string;
  data: SaveData | null;
  thumbnail?: string;
  timestamp: number;
  /** Entri tersimpan tapi gagal validasi: tampil di UI sebagai rusak. */
  corrupt?: boolean;
}

const SAVE_VERSION = 1;
/** Batas ukuran JSON impor save (karakter) agar file raksasa ditolak awal. */
const MAX_IMPORT_BYTES = 1_000_000;
const DB_NAME = 'AsapYangTakPadam';
const STORE_NAME = 'saves';
const THUMBNAIL_STORE = 'thumbnails';
const DB_VERSION = 1;
/** Prefix key save di localStorage (cadangan bila IndexedDB diblokir). */
const FALLBACK_PREFIX = 'asap_save_';

export class SaveManager {
  private db: IDBDatabase | null = null;
  /** true bila IndexedDB gagal dibuka: semua operasi pindah ke localStorage. */
  private fallback = false;
  private playtimeStart = Date.now();
  private playtimeAccumulated = 0;
  private saveInterval: number | null = null;

  /**
   * Buka IndexedDB tanpa pernah menolak. Bila diblokir (mode privasi ketat,
   * cookie pihak ketiga, kuota), jangan gagalkan boot: pakai localStorage
   * sebagai cadangan supaya permainan tetap bisa dimainkan dan disimpan.
   */
  async initialize(): Promise<void> {
    if (this.db || this.fallback) return;
    try {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onerror = () => reject(request.error);
        // Versi DB lain menahan upgrade: jangan menggantung, pindah ke fallback.
        request.onblocked = () => reject(new Error('IndexedDB diblokir tab lain'));
        request.onsuccess = () => {
          if (this.fallback) {
            // onblocked sudah menolak promise ini: tutup koneksi yang telat
            // datang supaya tidak menahan upgrade tab lain selamanya.
            request.result.close();
            return;
          }
          this.db = request.result;
          resolve();
        };
        request.onupgradeneeded = (event) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(THUMBNAIL_STORE)) {
            db.createObjectStore(THUMBNAIL_STORE, { keyPath: 'id' });
          }
        };
      });
    } catch {
      this.fallback = true;
      this.db = null;
    }
  }

  async createSave(data: Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'>, slotId: string): Promise<void> {
    const saveData: SaveData = {
      ...data,
      saveVersion: SAVE_VERSION,
      createdAt: new Date().toISOString(),
      checksum: this.generateChecksum(data)
    };
    await this.put(slotId, saveData);
  }

  async autoSave(data: Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'>): Promise<void> {
    await this.createSave(data, 'autosave');
  }

  async saveToSlot(slotId: string, data: Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'>): Promise<void> {
    await this.createSave(data, slotId);
  }

  async getAllSaves(): Promise<SaveSlot[]> {
    await this.initialize();
    if (!this.db) return this.getAllSavesFallback();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        // Validasi sama dengan jalur fallback. Save rusak tidak dibuang
        // diam-diam: ditandai supaya muncul di UI dan bisa dihapus pemain.
        const saves = (request.result as SaveData[])
          .map((save: SaveData) => this.toValidatedSlot(save))
          .filter((slot): slot is SaveSlot => slot !== null)
          .sort((a, b) => b.timestamp - a.timestamp);
        resolve(saves);
      };
      request.onerror = () => reject(request.error);
    });
  }

  /** SaveData -> SaveSlot; null untuk autosave lama tanpa bab (bukan rusak). */
  private toValidatedSlot(save: SaveData): SaveSlot | null {
    // Save lama tanpa bab tidak bisa dilanjutkan, tapi juga bukan rusak:
    // lewati seperti perilaku lama, jangan tampilkan sebagai "Save rusak".
    if (!save || !save.currentChapter) return null;
    if (this.validateSave(save)) return this.toSaveSlot(save);
    let timestamp = 0;
    try {
      timestamp = new Date(save?.createdAt).getTime() || 0;
    } catch {
      timestamp = 0;
    }
    return { id: save?.id || 'unknown', label: '', data: null, timestamp, corrupt: true };
  }

  /** true bila IndexedDB tidak tersedia dan save memakai localStorage. */
  isUsingFallback(): boolean {
    return this.fallback;
  }

  /** Pemetaan SaveData -> SaveSlot (dipakai jalur IndexedDB dan fallback). */
  private toSaveSlot(save: SaveData): SaveSlot {
    const raw = save as unknown as Record<string, unknown> & { location?: { hari?: unknown; jam?: unknown } };
    const where = [raw.hari ?? raw.location?.hari ?? '', raw.jam ?? raw.location?.jam ?? '']
      .filter(part => part !== '' && part !== undefined && part !== null)
      .join(' ');
    const pov = raw.pov ? String(raw.pov).toUpperCase() : '';
    return {
      id: save.id || 'unknown',
      label: where ? `${where}${pov ? ' (' + pov + ')' : ''}` : (raw.currentChapter ? String(raw.currentChapter) : 'save'),
      data: save,
      timestamp: new Date(save.createdAt).getTime()
    };
  }

  /** Baca semua save dari localStorage (bila IndexedDB gagal dibuka). */
  private getAllSavesFallback(): SaveSlot[] {
    const saves: SaveSlot[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(FALLBACK_PREFIX)) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        try {
          const save = JSON.parse(raw) as SaveData;
          const slot = this.toValidatedSlot(save);
          if (slot) saves.push(slot);
        } catch { /* save korup: lewati */ }
      }
    } catch { /* storage mati: daftar kosong */ }
    return saves.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Save yang dipakai tombol "Lanjutkan": save terbaru yang benar-benar bisa
   * dilanjutkan (punya bab). Save tanpa `currentChapter`: misal autosave yang
   * ditulis saat permainan baru sebelum bab pertama dimuat: akan menaruh
   * pemain di dunia kosong, jadi dilewati.
   */
  async getContinueSave(): Promise<SaveSlot | null> {
    const saves = await this.getAllSaves();
    return saves.find(s => !!s?.data?.currentChapter) ?? null;
  }

  async deleteSlot(slotId: string): Promise<void> {
    await this.initialize();
    if (!this.db) {
      try { localStorage.removeItem(FALLBACK_PREFIX + slotId); } catch { /* storage mati: abaikan */ }
      return;
    }
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(slotId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async exportSave(slotId: string): Promise<string | null> {
    const save = await this.get(slotId);
    if (!save) return null;
    return JSON.stringify(save, null, 2);
  }

  /** Impor save dari JSON dengan validasi struktur dan checksum. */
  async importSave(json: string, slotId: string): Promise<boolean> {
    try {
      if (json.length > MAX_IMPORT_BYTES) return false;
      const data = JSON.parse(json) as SaveData;
      if (!this.isValidSaveData(data)) return false;
      await this.put(slotId, data);
      return true;
    } catch {
      return false;
    }
  }

  startPlaytimeTracking(): void {
    // Idempoten: panggilan kedua tanpa stop akan menimpa saveInterval lama
    // (interval bocor) dan menghitung waktu dua kali lipat.
    if (this.saveInterval !== null) return;
    this.playtimeStart = Date.now();
    this.saveInterval = window.setInterval(() => {
      this.playtimeAccumulated += Date.now() - this.playtimeStart;
      this.playtimeStart = Date.now();
    }, 5000);
  }

  stopPlaytimeTracking(): number {
    if (this.saveInterval) {
      clearInterval(this.saveInterval);
      this.saveInterval = null;
      this.playtimeAccumulated += Date.now() - this.playtimeStart;
    }
    // Reset start: tanpa ini sesi berikutnya (lanjut dari menu) masih
    // menghitung rentang sesi lama di akumulasi berikutnya.
    this.playtimeStart = Date.now();
    return Math.floor(this.playtimeAccumulated / 1000);
  }

  private async put(id: string, data: SaveData): Promise<void> {
    await this.initialize();
    if (!this.db) {
      try {
        localStorage.setItem(FALLBACK_PREFIX + id, JSON.stringify({ ...data, id }));
      } catch { /* storage penuh/mati: menyimpan gagal diam-diam, jangan crash */ }
      return;
    }
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      // Selesai saat transaksi commit, bukan saat request sukses: request
      // bisa sukses lalu transaksi abort dan datanya hilang.
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error('save transaction failed'));
      transaction.onabort = () => reject(transaction.error ?? new Error('save transaction aborted'));
      store.put({ ...data, id });
    });
  }

  private async get(id: string): Promise<SaveData | null> {
    await this.initialize();
    if (!this.db) {
      try {
        const raw = localStorage.getItem(FALLBACK_PREFIX + id);
        return raw ? (JSON.parse(raw) as SaveData) : null;
      } catch {
        return null;
      }
    }
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  private generateChecksum(data: Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'>): string {
    const str = JSON.stringify(data);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString(16);
  }

  private validateSave(save: SaveData): boolean {
    if (!save || typeof save !== 'object') return false;
    if (save.saveVersion !== SAVE_VERSION) return false;
    if (typeof save.createdAt !== 'string') return false;
    const raw = save as unknown as Record<string, unknown>;
    if (typeof raw.currentChapter !== 'string' || raw.currentChapter.length === 0) return false;
    if (!this.isStringArray(raw.clues) || !this.isStringArray(raw.inventory)) return false;
    // Field tampilan (dipakai layar Muat lewat innerHTML) harus bertipe aman:
    // file save bisa datang dari mana saja, jadi isinya tidak dipercaya.
    if (raw.pov !== undefined && raw.pov !== 'dimas' && raw.pov !== 'raka') return false;
    if (raw.hari !== undefined && !this.isFiniteNumber(raw.hari)) return false;
    if (raw.jam !== undefined && !this.isShortString(raw.jam)) return false;
    const location = raw.location;
    if (location !== undefined) {
      if (typeof location !== 'object' || location === null) return false;
      const loc = location as Record<string, unknown>;
      if (loc.hari !== undefined && !this.isFiniteNumber(loc.hari)) return false;
      if (loc.jam !== undefined && !this.isShortString(loc.jam)) return false;
      if (loc.pos !== undefined && !(Array.isArray(loc.pos) && loc.pos.length === 3 && loc.pos.every(p => this.isFiniteNumber(p)))) {
        return false;
      }
    }
    if (!this.verifyChecksum(save)) return false;
    return true;
  }

  private isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(item => typeof item === 'string');
  }

  private isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
  }

  private isShortString(value: unknown): value is string {
    return typeof value === 'string' && value.length <= 16;
  }

  /**
   * Hitung ulang checksum dan bandingkan dengan yang tersimpan. Save lama
   * tanpa field `checksum` dilewati (validasi struktur tetap berlaku) supaya
   * progres pemain lama tidak dibuang. `id` ikut dibuang: ditambahkan oleh
   * put() sesudah checksum dibuat.
   */
  private verifyChecksum(save: SaveData): boolean {
    if (typeof save.checksum !== 'string') return true;
    const { saveVersion: _v, createdAt: _c, checksum: _k, id: _id, ...rest } = save;
    return this.generateChecksum(rest) === save.checksum;
  }

  /** Validasi save dari luar (jalur muat permainan): struktur + checksum. */
  isValidSaveData(data: unknown): boolean {
    return this.validateSave(data as SaveData);
  }
}

export const saveManager = new SaveManager();