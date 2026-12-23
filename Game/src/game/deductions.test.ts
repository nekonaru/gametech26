import { describe, it, expect, vi, afterEach } from 'vitest';
import { DeductionBoard, loadDeductions, pairKey, type Deduction } from './deductions.js';

const data: Deduction[] = [
  { id: 'd1', pair: ['c1', 'c5'], conclusionId: 'satu', conclusionEn: 'one' },
  { id: 'd2', pair: ['c5', 'c7'], conclusionId: 'dua', conclusionEn: 'two' }
];

describe('pairKey', () => {
  it('tidak tergantung urutan', () => {
    expect(pairKey('c1', 'c5')).toBe(pairKey('c5', 'c1'));
  });
});

describe('DeductionBoard', () => {
  it('membuka kesimpulan untuk pasangan yang cocok, urutan bebas', () => {
    const board = new DeductionBoard(data);
    const result = board.link('c5', 'c1');
    expect(result?.deduction.id).toBe('d1');
    expect(result?.isNew).toBe(true);
    expect(board.getFound().map(d => d.id)).toEqual(['d1']);
  });

  it('pasangan kedua kali tidak dianggap baru', () => {
    const board = new DeductionBoard(data);
    board.link('c1', 'c5');
    expect(board.link('c5', 'c1')?.isNew).toBe(false);
    expect(board.getFound()).toHaveLength(1);
  });

  it('menolak pasangan asing, clue sama, atau kosong', () => {
    const board = new DeductionBoard(data);
    expect(board.link('c1', 'c2a')).toBeNull();
    expect(board.link('c1', 'c1')).toBeNull();
    expect(board.link('', 'c1')).toBeNull();
    expect(board.getFound()).toHaveLength(0);
  });

  it('mengabaikan entri data rusak dan bisa direset', () => {
    const board = new DeductionBoard([
      ...data,
      { id: 'rusak', pair: ['c1'] } as unknown as Deduction,
      null as unknown as Deduction
    ]);
    board.link('c1', 'c5');
    board.reset();
    expect(board.getFound()).toHaveLength(0);
  });
});

describe('loadDeductions', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('membaca katalog dari data/deductions.json dan menormalkan nama field', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        deductions: [
          { id: 'd1', pair: ['c1', 'c5'], conclusion_id: 'satu', conclusion_en: 'one' },
          { id: '', pair: ['c1'] }
        ]
      })
    })));
    await expect(loadDeductions()).resolves.toEqual([
      { id: 'd1', pair: ['c1', 'c5'], conclusionId: 'satu', conclusionEn: 'one' }
    ]);
  });

  it('gagal fetch atau bentuk aneh menghasilkan daftar kosong', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    await expect(loadDeductions()).resolves.toEqual([]);

    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ deductions: 'x' }) })));
    await expect(loadDeductions()).resolves.toEqual([]);

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    await expect(loadDeductions()).resolves.toEqual([]);
  });
});
