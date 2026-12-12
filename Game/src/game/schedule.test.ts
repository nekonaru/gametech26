import { describe, expect, it, vi } from 'vitest';
import { isWithinHours, loadSchedules, timeToMinutes } from './schedule.js';

describe('jadwal waktu', () => {
  it('mengurai jam dan menit', () => {
    expect(timeToMinutes('07:30')).toBe(450);
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('23:59')).toBe(1439);
  });

  it('rentang normal inklusif awal dan eksklusif akhir', () => {
    expect(isWithinHours('06:00', '06:00', '09:00')).toBe(true);
    expect(isWithinHours('08:59', '06:00', '09:00')).toBe(true);
    expect(isWithinHours('09:00', '06:00', '09:00')).toBe(false);
    expect(isWithinHours('05:59', '06:00', '09:00')).toBe(false);
  });

  it('rentang melewati tengah malam', () => {
    expect(isWithinHours('23:30', '22:00', '02:00')).toBe(true);
    expect(isWithinHours('01:00', '22:00', '02:00')).toBe(true);
    expect(isWithinHours('02:00', '22:00', '02:00')).toBe(false);
    expect(isWithinHours('12:00', '22:00', '02:00')).toBe(false);
  });

  it('memuat jadwal dari fetch yang berhasil', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ schedules: [{ npc: 'rudi', scene: 'balai_desa', from: '06:00', to: '09:00', labelKey: 'schedule.rudiBalai' }] })
    })));
    const entries = await loadSchedules();
    expect(entries).toHaveLength(1);
    expect(entries[0].npc).toBe('rudi');
    vi.unstubAllGlobals();
  });

  it('fetch gagal menghasilkan daftar kosong', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('putus'); }));
    await expect(loadSchedules()).resolves.toEqual([]);
    vi.unstubAllGlobals();
  });
});
