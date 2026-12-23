import { describe, it, expect, vi, afterEach } from 'vitest';
import { findPhotoTrace, loadPhotoTraces, TRACE_MAX_DIST, type PhotoTrace } from './traces.js';

const traces: PhotoTrace[] = [
  { id: 't1', scene: 'rumah_dimas', anchor: 'laci', textId: 'satu', textEn: 'one' },
  { id: 't2', scene: 'rumah_dimas', anchor: 'cermin', textId: 'dua', textEn: 'two' },
  { id: 't3', scene: 'kedai_kopi', anchor: 'meja_rudi', textId: 'tiga', textEn: 'three' }
];
const anchors: Record<string, [number, number, number]> = {
  laci: [0, 1, -2],
  cermin: [5, 1, 0],
  meja_rudi: [0, 1, -2]
};
const camera = { x: 0, y: 1, z: 0 };
const forward = { x: 0, y: 0, z: -1 };

describe('findPhotoTrace', () => {
  it('menemukan jejak di depan kamera pada scene yang sama', () => {
    expect(findPhotoTrace(traces, 'rumah_dimas', anchors, camera, forward)?.id).toBe('t1');
  });

  it('mengabaikan scene lain, anchor hilang, dan jarak terlalu jauh', () => {
    expect(findPhotoTrace(traces, 'pasar', anchors, camera, forward)).toBeNull();
    expect(findPhotoTrace(traces, 'rumah_dimas', { laci: [0, 1, -2] }, camera, forward)?.id).toBe('t1');
    const far = { x: 0, y: 1, z: TRACE_MAX_DIST + 5 };
    expect(findPhotoTrace(traces, 'rumah_dimas', anchors, far, forward)).toBeNull();
  });

  it('mengabaikan anchor di luar kerucut pandangan', () => {
    const backward = { x: 0, y: 0, z: 1 };
    expect(findPhotoTrace(traces, 'rumah_dimas', anchors, camera, backward)).toBeNull();
  });

  it('memilih yang paling tepat di tengah pandangan', () => {
    const anchorsBoth: Record<string, [number, number, number]> = {
      laci: [0, 1, -2],
      cermin: [1, 1, -2]
    };
    expect(findPhotoTrace(traces, 'rumah_dimas', anchorsBoth, camera, forward)?.id).toBe('t1');
    const anchorsNear: Record<string, [number, number, number]> = {
      laci: [0, 1, -3.5],
      cermin: [0, 1, -1.5]
    };
    expect(findPhotoTrace(traces, 'rumah_dimas', anchorsNear, camera, forward)?.id).toBe('t2');
  });

  it('menormalkan vektor pandangan yang tidak unit', () => {
    expect(findPhotoTrace(traces, 'rumah_dimas', anchors, camera, { x: 0, y: 0, z: -7 })?.id).toBe('t1');
  });
});

describe('loadPhotoTraces', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('membaca dan menormalkan katalog jejak', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        traces: [
          { id: 't1', scene: 'rumah_dimas', anchor: 'laci', text_id: 'satu', text_en: 'one' },
          { id: '', scene: 'x', anchor: 'y' }
        ]
      })
    })));
    await expect(loadPhotoTraces()).resolves.toEqual([
      { id: 't1', scene: 'rumah_dimas', anchor: 'laci', textId: 'satu', textEn: 'one' }
    ]);
  });

  it('gagal fetch atau bentuk aneh menghasilkan daftar kosong', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    await expect(loadPhotoTraces()).resolves.toEqual([]);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ traces: 'x' }) })));
    await expect(loadPhotoTraces()).resolves.toEqual([]);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    await expect(loadPhotoTraces()).resolves.toEqual([]);
  });
});
