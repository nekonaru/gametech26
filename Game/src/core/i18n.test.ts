import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { I18nManager, i18n, t } from './i18n.js';

function fetchOk(data: unknown): void {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => data })));
}

describe('I18nManager', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loadLocale sukses menyimpan sekali dan panggilan kedua memakai cache', async () => {
    const fetchSpy = vi.fn(async () => ({ ok: true, json: async () => ({ salam: 'Halo' }) }));
    vi.stubGlobal('fetch', fetchSpy);
    const m = new I18nManager();
    await m.loadLocale('id');
    await m.loadLocale('id');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(m.t('salam')).toBe('Halo');
  });

  it('loadLocale HTTP gagal dan fetch melempar tidak menyimpan data', async () => {
    const m = new I18nManager();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
    await m.loadLocale('en');
    expect(m.hasKey('salam')).toBe(false);

    const m2 = new I18nManager();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('jaringan putus'); }));
    await m2.loadLocale('en');
    expect(m2.hasKey('salam')).toBe(false);
    expect(console.error).toHaveBeenCalled();
  });

  it('initialize memuat id dan en lalu menyetel locale pilihan', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.includes('en.json') ? { salam: 'Hello' } : { salam: 'Halo' })
    })));
    const m = new I18nManager();
    await m.initialize('en');
    expect(m.getLocale()).toBe('en');
    expect(m.t('salam')).toBe('Hello');
  });

  it('register menggabungkan dalam dan menimpa skalar, lalu memberitahu listener', () => {
    const m = new I18nManager();
    const seen: string[] = [];
    const off = m.subscribe(locale => seen.push(locale));
    m.register('id', { a: { b: 'dalam', c: 'tetap' }, d: 'satu' });
    m.register('id', { a: { b: 'baru' }, d: 'dua' });
    off();
    m.register('id', { e: 'setelah unsubscribe' });
    expect(m.t('a.b')).toBe('baru');
    expect(m.t('a.c')).toBe('tetap');
    expect(m.t('d')).toBe('dua');
    expect(seen).toEqual(['id', 'id']);
  });

  it('setLocale memuat locale yang belum ada dan fail tidak mengganti locale berjalan', async () => {
    fetchOk({ salam: 'Hello' });
    const m = new I18nManager();
    await m.setLocale('en');
    expect(m.getLocale()).toBe('en');
    expect(m.t('salam')).toBe('Hello');

    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
    const m2 = new I18nManager();
    m2.register('id', { salam: 'Halo' });
    await m2.setLocale('en');
    expect(m2.getLocale()).toBe('id');
  });

  it('t mengembalikan kunci untuk kunci hilang dan objek bukan string', () => {
    const m = new I18nManager();
    m.register('id', { a: { b: 'isi', objek: { dalam: 'x' } } });
    expect(m.t('a.b')).toBe('isi');
    expect(m.t('a.tidak_ada')).toBe('a.tidak_ada');
    expect(m.t('a.objek')).toBe('a.objek');
    expect(m.t('tidak.ada.sama.sekali')).toBe('tidak.ada.sama.sekali');
  });

  it('t mengganti parameter dan mempertahankan placeholder tanpa nilai', () => {
    const m = new I18nManager();
    m.register('id', { sapa: 'Halo {nama}, kamu punya {n} pesan {hilang}' });
    expect(m.t('sapa', { nama: 'Dimas', n: 3 })).toBe('Halo Dimas, kamu punya 3 pesan {hilang}');
    expect(m.t('sapa')).toBe('Halo {nama}, kamu punya {n} pesan {hilang}');
  });

  it('hasKey mengikuti data locale berjalan', () => {
    const m = new I18nManager();
    m.register('id', { ada: 'ya' });
    expect(m.hasKey('ada')).toBe(true);
    expect(m.hasKey('tidak')).toBe(false);
  });

  it('t() modul memakai singleton i18n', () => {
    i18n.register('id', { ujiSingleton: { kunci: 'Nilai Singleton' } });
    expect(t('ujiSingleton.kunci')).toBe('Nilai Singleton');
  });
});
