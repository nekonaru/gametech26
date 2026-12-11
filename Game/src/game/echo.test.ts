import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadEchoes } from './echo.js';

describe('katalog echo', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('memetakan entri sukses menjadi record per id', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        echoes: [{ id: 'echo_radio', titleKey: 'echo.radio.title', bodyKey: 'echo.radio.body' }]
      })
    })));
    const result = await loadEchoes();
    expect(result.echo_radio.titleKey).toBe('echo.radio.title');
  });

  it('respons tidak ok menghasilkan katalog kosong', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    expect(await loadEchoes()).toEqual({});
  });

  it('fetch melempar menghasilkan katalog kosong tanpa menolak', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('jaringan putus'); }));
    await expect(loadEchoes()).resolves.toEqual({});
  });
});
