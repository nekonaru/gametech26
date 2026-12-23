import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EndingsProfile } from './endingsProfile.js';

const KEY = 'asap.endings.profile';

describe('EndingsProfile', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('unlock tersimpan dan terbaca instance baru (bertahan reload)', () => {
    const first = new EndingsProfile();
    first.unlock('ending_1');
    first.unlock('ending_1');
    expect(first.getAll()).toEqual(['ending_1']);
    const afterReload = new EndingsProfile();
    expect(afterReload.has('ending_1')).toBe(true);
    expect(afterReload.has('ending_2')).toBe(false);
  });

  it('migrate menggabungkan ending save lama tanpa duplikat atau nilai asing', () => {
    localStorage.setItem(KEY, JSON.stringify({ unlocked: ['ending_1'] }));
    const profile = new EndingsProfile();
    profile.migrate(['ending_1', 'ending_2', '', 42 as unknown as string]);
    expect(profile.getAll().sort()).toEqual(['ending_1', 'ending_2']);
    const stored = JSON.parse(localStorage.getItem(KEY)!) as { unlocked: string[] };
    expect(stored.unlocked.sort()).toEqual(['ending_1', 'ending_2']);
  });

  it('nilai bukan string di storage disaring dan JSON rusak diabaikan', () => {
    localStorage.setItem(KEY, JSON.stringify({ unlocked: ['ending_1', 7, null] }));
    expect(new EndingsProfile().getAll()).toEqual(['ending_1']);
    localStorage.setItem(KEY, '{bukan json');
    expect(new EndingsProfile().getAll()).toEqual([]);
  });

  it('reset mengosongkan memori dan storage', () => {
    const profile = new EndingsProfile();
    profile.unlock('ending_3');
    profile.reset();
    expect(profile.getAll()).toEqual([]);
    expect(new EndingsProfile().getAll()).toEqual([]);
  });

  it('unlock id kosong diabaikan dan storage yang gagal tidak melempar', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => { throw new Error('penuh'); },
      removeItem: () => {},
      clear: () => {},
      key: () => null,
      length: 0
    });
    const profile = new EndingsProfile();
    profile.unlock('');
    expect(profile.getAll()).toEqual([]);
    expect(() => profile.unlock('ending_9')).not.toThrow();
    expect(profile.has('ending_9')).toBe(true);
  });
});
