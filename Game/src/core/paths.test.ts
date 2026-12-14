import { afterEach, describe, expect, it, vi } from 'vitest';
import { assetUrl } from './paths.js';

describe('assetUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('menempelkan path relatif ke base deployment', () => {
    vi.stubEnv('BASE_URL', '/gametech26/');
    expect(assetUrl('data/clues.json')).toBe('/gametech26/data/clues.json');
    expect(assetUrl('assets/audio/wind.mp3')).toBe('/gametech26/assets/audio/wind.mp3');
  });

  it('base tanpa garis miring akhir tetap menghasilkan satu pemisah', () => {
    vi.stubEnv('BASE_URL', '/gametech26');
    expect(assetUrl('data/clues.json')).toBe('/gametech26/data/clues.json');
  });

  it('garis miring di awal path dibuang', () => {
    vi.stubEnv('BASE_URL', '/');
    expect(assetUrl('/data/clues.json')).toBe('/data/clues.json');
    expect(assetUrl('///locales/id.json')).toBe('/locales/id.json');
    expect(assetUrl('locales/id.json')).toBe('/locales/id.json');
  });
});
