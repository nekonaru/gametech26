import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SaveManager, SaveData, DEFAULT_VARIABLES } from './save.js';

function payload(overrides: Partial<Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'>> = {}): Omit<SaveData, 'saveVersion' | 'createdAt' | 'checksum'> {
  return {
    playtimeSec: 42,
    location: { hari: 1, jam: '07:00', babak: 'b01', sceneId: 'rumah_dimas', pos: [0, 0, 0], yaw: 0 },
    pov: 'dimas',
    vars: { ...DEFAULT_VARIABLES },
    flags: {},
    clues: ['c1'],
    inventory: ['ponsel'],
    echo: {},
    endingsUnlocked: [],
    currentChapter: 'b01',
    ...overrides
  };
}

type FakeRequest = {
  result: unknown;
  error: unknown;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
  onblocked?: (() => void) | null;
  onupgradeneeded: ((event: { target: { result: unknown } }) => void) | null;
};

type FakeTransaction = {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: unknown;
};

function fakeRequest(exec: (req: FakeRequest) => unknown, after?: () => void, onError?: (error: unknown) => void): FakeRequest {
  const req: FakeRequest = { result: undefined, error: null, onsuccess: null, onerror: null, onupgradeneeded: null };
  queueMicrotask(() => {
    try {
      req.result = exec(req);
      req.onsuccess?.();
      after?.();
    } catch (error) {
      req.error = error;
      req.onerror?.();
      onError?.(error);
    }
  });
  return req;
}

class FakeStore {
  constructor(private map: Map<string, unknown>, private db: FakeDB, private tx: FakeTransaction) {}

  put(value: { id: string }): FakeRequest {
    return fakeRequest(() => {
      if (this.db.failStores) throw new Error('put gagal');
      this.map.set(value.id, value);
      return value.id;
    }, () => {
      if (this.db.abortWrites) {
        // Transaksi abort membatalkan tulisan yang sudah masuk.
        this.map.delete(value.id);
        this.tx.error = new Error('transaksi dibatalkan');
        this.tx.onabort?.();
        return;
      }
      this.tx.oncomplete?.();
    }, (error) => {
      // Request error membatalkan transaksi: promise operasi menunggu
      // callback transaksi, bukan hanya request.
      this.tx.error = error;
      this.tx.onerror?.();
    });
  }

  get(id: string): FakeRequest {
    return fakeRequest(() => {
      if (this.db.failStores) throw new Error('get gagal');
      return this.map.get(id);
    });
  }

  getAll(): FakeRequest {
    return fakeRequest(() => {
      if (this.db.failStores) throw new Error('getAll gagal');
      return [...this.map.values()];
    });
  }

  delete(id: string): FakeRequest {
    return fakeRequest(() => {
      if (this.db.failStores) throw new Error('delete gagal');
      this.map.delete(id);
    });
  }
}

class FakeDB {
  stores = new Map<string, Map<string, unknown>>();
  failStores = false;
  abortWrites = false;
  objectStoreNames = { contains: (name: string): boolean => this.stores.has(name) };

  createObjectStore(name: string): Record<string, never> {
    this.stores.set(name, new Map());
    return {};
  }

  transaction(name: string): FakeTransaction & { objectStore: () => FakeStore } {
    const tx: FakeTransaction = { oncomplete: null, onerror: null, onabort: null, error: null };
    return Object.assign(tx, { objectStore: () => new FakeStore(this.stores.get(name)!, this, tx) });
  }
}

function installFakeIndexedDB() {
  const db = new FakeDB();
  const factory = {
    open: (): FakeRequest => {
      const req: FakeRequest = { result: undefined, error: null, onsuccess: null, onerror: null, onupgradeneeded: null };
      queueMicrotask(() => {
        req.result = db;
        if (!db.stores.has('saves')) {
          req.onupgradeneeded?.({ target: { result: db } });
        }
        req.onsuccess?.();
      });
      return req;
    }
  };
  vi.stubGlobal('indexedDB', factory);
  return db;
}

describe('SaveManager (fallback localStorage)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('saveToSlot lalu getAllSaves dan getContinueSave menemukan slot valid', async () => {
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    const saves = await m.getAllSaves();
    expect(saves).toHaveLength(1);
    expect(saves[0]?.id).toBe('slot-1');
    expect(saves[0]?.label).toBe('1 07:00 (DIMAS)');
    expect(saves[0]?.data?.currentChapter).toBe('b01');
    const cont = await m.getContinueSave();
    expect(cont?.id).toBe('slot-1');
    await m.saveToSlot('slot-2', payload());
    expect(await m.getAllSaves()).toHaveLength(2);
  });

  it('save tanpa bab dilewati getAllSaves dan getContinueSave', async () => {
    const m = new SaveManager();
    await m.saveToSlot('slot-tanpa-bab', payload({ currentChapter: undefined }));
    await m.saveToSlot('slot-berbab', payload());
    const saves = await m.getAllSaves();
    expect(saves.map(s => s.id)).toEqual(['slot-berbab']);
    expect((await m.getContinueSave())?.id).toBe('slot-berbab');
  });

  it('entri fallback korup dilewati tanpa melempar', async () => {
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    localStorage.setItem('asap_save_rusak', '{bukan json');
    localStorage.setItem('lainnya', '{"aman":true}');
    const saves = await m.getAllSaves();
    expect(saves.map(s => s.id)).toEqual(['slot-1']);
    expect(await m.exportSave('rusak')).toBeNull();
  });

  it('export dan import round-trip, tamper checksum dan JSON invalid ditolak', async () => {
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    const json = await m.exportSave('slot-1');
    expect(json).toBeTruthy();
    expect(await m.exportSave('tidak_ada')).toBeNull();

    expect(await m.importSave(json!, 'slot-2')).toBe(true);
    expect((await m.getAllSaves()).map(s => s.id)).toContain('slot-2');

    const tampered = JSON.parse(json!) as Record<string, unknown>;
    tampered.clues = ['lain'];
    expect(await m.importSave(JSON.stringify(tampered), 'slot-3')).toBe(false);
    expect(await m.importSave('{bukan json', 'slot-4')).toBe(false);
  });

  it('isValidSaveData memeriksa versi, timestamp, struktur, dan checksum legacy', async () => {
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    const exported = JSON.parse((await m.exportSave('slot-1'))!) as SaveData;
    expect(m.isValidSaveData(exported)).toBe(true);

    expect(m.isValidSaveData({ ...exported, saveVersion: 99 })).toBe(false);
    expect(m.isValidSaveData({ ...exported, createdAt: 123 })).toBe(false);
    expect(m.isValidSaveData({ ...exported, clues: 'bukan array' })).toBe(false);
    expect(m.isValidSaveData({ ...exported, inventory: undefined })).toBe(false);
    expect(m.isValidSaveData(null)).toBe(false);
    // Save lama tanpa checksum tetap diterima bila struktur valid.
    const legacy = { ...exported } as Record<string, unknown>;
    delete legacy.checksum;
    expect(m.isValidSaveData(legacy)).toBe(true);
  });

  it('menolak save dengan field tampilan bertipe berbahaya atau terlalu besar', async () => {
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    const exported = JSON.parse((await m.exportSave('slot-1'))!) as SaveData;
    // Payload XSS di layar Muat: hari dirender lewat innerHTML.
    const legacy = { ...exported } as Record<string, unknown>;
    delete legacy.checksum;
    expect(m.isValidSaveData({ ...legacy, hari: '<img src=x onerror="window.__pwned=1">' })).toBe(false);
    expect(m.isValidSaveData({ ...legacy, location: { ...exported.location, jam: { toString: () => 'x' } } })).toBe(false);
    expect(m.isValidSaveData({ ...legacy, location: { ...exported.location, pos: [0, 0] } })).toBe(false);
    expect(m.isValidSaveData({ ...legacy, pov: 'admin' })).toBe(false);
    expect(m.isValidSaveData({ ...legacy, clues: [1, 2] })).toBe(false);
    expect(m.isValidSaveData({ ...legacy, inventory: 'ponsel' })).toBe(false);
    // Save lama bertipe benar tetap diterima.
    expect(m.isValidSaveData(legacy)).toBe(true);
    expect(await m.importSave('x'.repeat(1_000_001), 'slot-2')).toBe(false);
  });

  it('deleteSlot fallback menghapus entri', async () => {
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    await m.deleteSlot('slot-1');
    expect(await m.getAllSaves()).toEqual([]);
    expect(localStorage.getItem('asap_save_slot-1')).toBeNull();
  });

  it('autoSave menulis ke slot autosave', async () => {
    const m = new SaveManager();
    await m.autoSave(payload());
    expect((await m.getAllSaves()).map(s => s.id)).toContain('autosave');
  });

  it('pelacakan playtime idempoten dan stop mengembalikan total detik', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval });
    vi.setSystemTime(0);
    const m = new SaveManager();
    m.startPlaytimeTracking();
    vi.advanceTimersByTime(5000);
    m.startPlaytimeTracking(); // kedua: tidak menambah interval baru
    vi.advanceTimersByTime(5000);
    expect(m.stopPlaytimeTracking()).toBe(10);
    expect(m.stopPlaytimeTracking()).toBe(10);
  });
});

describe('SaveManager (IndexedDB palsu)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('initialize membuat store lalu save, baca, ekspor, dan hapus lewat IndexedDB', async () => {
    const db = installFakeIndexedDB();
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload({ pov: 'raka' }));
    expect(db.stores.has('saves')).toBe(true);
    expect(db.stores.has('thumbnails')).toBe(true);

    const saves = await m.getAllSaves();
    expect(saves).toHaveLength(1);
    expect(m.isUsingFallback()).toBe(false);
    expect(saves[0]?.label).toContain('(RAKA)');
    expect((await m.getContinueSave())?.id).toBe('slot-1');

    const json = await m.exportSave('slot-1');
    expect(JSON.parse(json!).currentChapter).toBe('b01');

    await m.deleteSlot('slot-1');
    expect(await m.getAllSaves()).toEqual([]);
    expect(localStorage.length).toBe(0);
  });

  it('kegagalan store menolak promise operasi', async () => {
    const db = installFakeIndexedDB();
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    db.failStores = true;
    await expect(m.getAllSaves()).rejects.toThrow('getAll gagal');
    await expect(m.saveToSlot('slot-2', payload())).rejects.toThrow('put gagal');
    await expect(m.exportSave('slot-1')).rejects.toThrow('get gagal');
    await expect(m.deleteSlot('slot-1')).rejects.toThrow('delete gagal');
  });

  it('IndexedDB gagal dibuka jatuh ke fallback localStorage', async () => {
    const failingFactory = {
      open: (): FakeRequest => {
        const req: FakeRequest = { result: undefined, error: new Error('terblokir'), onsuccess: null, onerror: null, onupgradeneeded: null };
        queueMicrotask(() => req.onerror?.());
        return req;
      }
    };
    vi.stubGlobal('indexedDB', failingFactory);
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    expect((await m.getAllSaves()).map(s => s.id)).toEqual(['slot-1']);
    expect(localStorage.getItem('asap_save_slot-1')).toBeTruthy();
    expect(m.isUsingFallback()).toBe(true);
  });

  it('open yang blocked jatuh ke fallback dan koneksi telat ditutup', async () => {
    let closed = false;
    const blockedFactory = {
      open: (): FakeRequest => {
        const req: FakeRequest = { result: undefined, error: null, onsuccess: null, onerror: null, onblocked: null, onupgradeneeded: null };
        queueMicrotask(() => {
          req.onblocked?.();
          // Koneksi bisa tetap datang setelah blocked: harus langsung ditutup.
          queueMicrotask(() => {
            req.result = { close: () => { closed = true; } };
            req.onsuccess?.();
          });
        });
        return req;
      }
    };
    vi.stubGlobal('indexedDB', blockedFactory);
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    expect(localStorage.getItem('asap_save_slot-1')).toBeTruthy();
    expect(closed).toBe(true);
  });

  it('put menunggu commit transaksi dan menolak saat transaksi abort', async () => {
    const db = installFakeIndexedDB();
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    expect((await m.getAllSaves()).map(s => s.id)).toContain('slot-1');
    db.abortWrites = true;
    await expect(m.saveToSlot('slot-2', payload())).rejects.toThrow('transaksi dibatalkan');
    expect((await m.getAllSaves()).map(s => s.id)).not.toContain('slot-2');
  });

  it('save rusak ditandai di daftar dan dilewati tombol Lanjutkan', async () => {
    const db = installFakeIndexedDB();
    const m = new SaveManager();
    await m.saveToSlot('slot-1', payload());
    db.stores.get('saves')!.set('rusak', { id: 'rusak', saveVersion: 1, createdAt: '2020-01-01T00:00:00.000Z', clues: [], inventory: [], currentChapter: 'b01', pov: '<img onerror=x>' });
    const saves = await m.getAllSaves();
    const corrupt = saves.find(s => s.id === 'rusak');
    expect(corrupt?.corrupt).toBe(true);
    expect(corrupt?.data).toBeNull();
    expect((await m.getContinueSave())?.id).toBe('slot-1');
  });
});
