import { describe, it, expect } from 'vitest';
import { buildContinueRecap, RECAP_MIN_AGE_MS } from './recap.js';

const HOUR = 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 23, 12, 0, 0);

function save(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    savedAt: NOW - 12 * HOUR,
    scriptRunner: { objectiveText: 'Cari kotak sekring di rumah.' },
    journal: { notes: [{ text: 'Tagihan listrik menumpuk.' }, { text: 'Ada obeng di dapur.' }] },
    ...overrides
  };
}

describe('buildContinueRecap', () => {
  it('mengambil objektif dan catatan jurnal dari save lama', () => {
    expect(buildContinueRecap(save(), NOW)).toEqual({
      objective: 'Cari kotak sekring di rumah.',
      notes: ['Tagihan listrik menumpuk.', 'Ada obeng di dapur.']
    });
  });

  it('melewati save yang masih baru', () => {
    expect(buildContinueRecap(save({ savedAt: NOW - HOUR }), NOW)).toBeNull();
    expect(buildContinueRecap(save({ savedAt: NOW - RECAP_MIN_AGE_MS + 1 }), NOW)).toBeNull();
    expect(buildContinueRecap(save({ savedAt: NOW - RECAP_MIN_AGE_MS }), NOW)).not.toBeNull();
  });

  it('memakai createdAt bila savedAt tidak ada, dan menolak waktu rusak', () => {
    const denganCreatedAt = save({
      savedAt: undefined,
      createdAt: new Date(NOW - 2 * 24 * HOUR).toISOString()
    });
    expect(buildContinueRecap(denganCreatedAt, NOW)?.objective).toBe('Cari kotak sekring di rumah.');
    expect(buildContinueRecap(save({ savedAt: undefined, createdAt: 'bukan tanggal' }), NOW)).toBeNull();
    expect(buildContinueRecap(save({ savedAt: 'kemarin' }), NOW)).toBeNull();
  });

  it('menyimpan hanya tiga catatan terakhir dan membuang entri rusak', () => {
    const notes = [
      { text: 'satu' },
      { text: 'dua' },
      null,
      { text: 42 },
      { text: 'tiga' },
      { text: 'empat' }
    ];
    expect(buildContinueRecap(save({ journal: { notes } }), NOW)?.notes).toEqual(['dua', 'tiga', 'empat']);
  });

  it('tanpa isi rekap mengembalikan null dan jurnal rusak diabaikan', () => {
    expect(buildContinueRecap(save({ scriptRunner: { objectiveText: '  ' }, journal: { notes: [] } }), NOW)).toBeNull();
    expect(buildContinueRecap(save({ scriptRunner: undefined, journal: undefined }), NOW)).toBeNull();
    expect(buildContinueRecap(save({ journal: { notes: 'bukan array' } }), NOW)?.notes).toEqual([]);
  });
});
