import { describe, it, expect } from 'vitest';
import { conscienceTone } from './conscience.js';

describe('conscienceTone', () => {
  it('memberi nilai bawaan yang tenang untuk nurani dan keyakinan nol', () => {
    expect(conscienceTone(0, 0)).toEqual({ smoke: 1.35, warmth: 0.25, whisper: 1.3 });
  });

  it('menipiskan asap dan menghangatkan layar saat nurani bertumbuh', () => {
    const dark = conscienceTone(0, 0);
    const bright = conscienceTone(4, 0);
    expect(bright.smoke).toBeLessThan(dark.smoke);
    expect(bright.warmth).toBeGreaterThan(dark.warmth);
    expect(bright.whisper).toBeLessThan(dark.whisper);
  });

  it('keyakinan tinggi menambah kehangatan dan bisikan', () => {
    const low = conscienceTone(2, 0);
    const high = conscienceTone(2, 9);
    expect(high.warmth).toBeGreaterThan(low.warmth);
    expect(high.whisper).toBeGreaterThan(low.whisper);
  });

  it('memotong nilai di luar rentang dan nilai rusak', () => {
    expect(conscienceTone(99, 99)).toEqual(conscienceTone(4, 9));
    expect(conscienceTone(-3, Number.NaN)).toEqual(conscienceTone(0, 0));
  });
});
