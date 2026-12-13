import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JournalManager } from './journal.js';
import { eventBus, GameEvents } from '../core/events.js';
import { i18n } from '../core/i18n.js';

describe('JournalManager', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it('definisi bawaan termuat: judul, poin, dan fallback id', () => {
    const m = new JournalManager();
    expect(m.getClueTitle('c1')).toBe('Kwitansi Pinjol');
    expect(m.getClueTitle('tidak_ada')).toBe('tidak_ada');
    expect(m.getCluePoints('c7')).toBe(0);
    expect(m.getCluePoints('tidak_ada')).toBe(1);
    expect(m.getPointsTotal()).toBe(7);
    expect(m.getClueCount()).toEqual({ total: 8, discovered: 0 });
  });

  it('event CLUE_FOUND menemukan clue sekali dan memancarkan ui:clueAdded', () => {
    const m = new JournalManager();
    const seen: Array<{ clue?: { id: string } }> = [];
    const off = eventBus.on('ui:clueAdded', (data: { clue?: { id: string } }) => seen.push(data));
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c1' });
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c1' });
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'tidak_ada' });
    off();
    expect(m.hasClue('c1')).toBe(true);
    expect(m.getClue('c1')?.discovered).toBe(true);
    expect(m.getClue('c1')?.discoveredAt).toBeTypeOf('number');
    // Manajer dari tes sebelumnya ikut berlangganan event yang sama.
    expect(seen.length).toBeGreaterThanOrEqual(1);
    expect(seen[0]?.clue?.id).toBe('c1');
    expect(m.getInvestigasiPoints()).toBe(1);
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c2a' });
    expect(m.getAllClues().map(c => c.id)).toEqual(['c1', 'c2a']);
    expect(m.getUndiscoveredClues()).not.toContain('c1');
    expect(m.getUndiscoveredClues()).toContain('c2b');
  });

  it('poin investigasi dari clue bernilai nol tidak bertambah', () => {
    const m = new JournalManager();
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c7' });
    expect(m.getInvestigasiPoints()).toBe(0);
    expect(m.getCluesByCategory('physicalEvidence').map(c => c.id)).toEqual(['c7']);
    expect(m.getCluesByCategory('motive')).toEqual([]);
  });

  it('catatan langsung dan lewat event journal:addNote', () => {
    const m = new JournalManager();
    const seen: Array<{ note?: { text: string } }> = [];
    const off = eventBus.on('ui:noteAdded', (data: { note?: { text: string } }) => seen.push(data));
    m.addNote('langsung', 'b01');
    eventBus.emit('journal:addNote', { text: 'lewat event', chapter: 'b02' });
    eventBus.emit('journal:addNote', {});
    off();
    expect(m.getNotes().map(n => n.text)).toEqual(['langsung', 'lewat event', '']);
    expect(m.getNotesByChapter('b02')).toHaveLength(1);
    expect(m.getNotesByChapter('b99')).toEqual([]);
    expect(seen.length).toBeGreaterThanOrEqual(3);
  });

  it('journal:open dan evidenceBoard:open memancarkan payload lengkap', () => {
    const m = new JournalManager();
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c5' });
    m.addNote('catatan papan', 'b13');
    let journalPayload: { clues?: unknown[]; notes?: unknown[] } | undefined;
    let boardPayload: { boardData?: Array<{ category: string; clues: Array<{ id: string }> }> } | undefined;
    // Tangkap payload pertama saja: manajer lama ikut memancarkan event yang sama.
    const off1 = eventBus.on('ui:openJournal', (data: { clues?: unknown[]; notes?: unknown[] }) => { if (!journalPayload) journalPayload = data; });
    const off2 = eventBus.on('ui:openEvidenceBoard', (data: { boardData?: Array<{ category: string; clues: Array<{ id: string }> }> }) => { if (!boardPayload) boardPayload = data; });
    eventBus.emit('journal:open', {});
    eventBus.emit('evidenceBoard:open', {});
    off1();
    off2();
    // Payload pertama bisa datang dari manajer tes sebelumnya yang ikut
    // berlangganan; semua manajer menerima clue c5 yang sama lewat event.
    expect((journalPayload?.clues?.length ?? 0)).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(journalPayload?.notes)).toBe(true);
    expect(boardPayload?.boardData).toHaveLength(5);
    expect(boardPayload?.boardData?.find(b => b.category === 'motive')?.clues.map(c => c.id)).toContain('c5');
  });

  it('serialize/deserialize round-trip dan null mengosongkan', () => {
    const m = new JournalManager();
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c3' });
    m.addNote('simpan', 'b09');
    const saved = m.serialize();

    const restored = new JournalManager();
    restored.deserialize(saved);
    expect(restored.getClue('c3')?.title).toBe('Pola Kebakaran');
    expect(restored.getNotes()).toHaveLength(1);

    restored.deserialize(null);
    expect(restored.getClueCount().discovered).toBe(0);
    restored.deserialize({});
    expect(restored.getNotes()).toEqual([]);
  });

  it('loadDefinitions memakai daftar array dari fetch dan menyegarkan judul clue', async () => {
    const m = new JournalManager();
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c1' });
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => [
        { id: 'c1', title_id: 'Judul Baru', description_id: 'Desc Baru', chapter: 'B4', category: 'motive', points: 2 },
        { title_id: 'tanpa id dilewati' },
        { id: 'cx', chapter: 'BX' }
      ]
    })));
    await m.loadDefinitions();
    expect(m.getClueTitle('c1')).toBe('Judul Baru');
    expect(m.getClue('c1')?.description).toBe('Desc Baru');
    expect(m.getCluePoints('c1')).toBe(2);
    expect(m.getCluePoints('cx')).toBe(1);
    expect(m.getClueTitle('cx')).toBe('cx');
    expect(m.getClueCount().total).toBe(2);
  });

  it('loadDefinitions menerima bentuk objek { clues }', async () => {
    const m = new JournalManager();
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ clues: [{ id: 'cy', title_id: 'Objek', points: 3 }] })
    })));
    await m.loadDefinitions();
    expect(m.getClueTitle('cy')).toBe('Objek');
    expect(m.getClueCount().total).toBe(1);
  });

  it('ganti locale memicu rebuild definisi tanpa menghilangkan bawaan', async () => {
    const m = new JournalManager();
    eventBus.emit(GameEvents.CLUE_FOUND, { id: 'c3' });
    await i18n.setLocale('en');
    expect(m.getClueTitle('c1')).toBe('Kwitansi Pinjol');
    await i18n.setLocale('id');
    expect(m.getClueTitle('c1')).toBe('Kwitansi Pinjol');
  });

  it('loadDefinitions mempertahankan bawaan bila HTTP gagal atau fetch melempar', async () => {
    const httpFail = new JournalManager();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
    await httpFail.loadDefinitions();
    expect(httpFail.getClueTitle('c1')).toBe('Kwitansi Pinjol');

    const thrown = new JournalManager();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('jaringan putus'); }));
    await thrown.loadDefinitions();
    expect(thrown.getClueCount().total).toBe(8);
  });
});
