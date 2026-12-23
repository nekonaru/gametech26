import { describe, expect, it } from 'vitest';
import { nextAdaptiveIndex } from './engine.js';

describe('nextAdaptiveIndex', () => {
  it('tidak menurunkan resolusi saat FPS sesuai batas pemain', () => {
    // BUG-05: batas 30 FPS dulu selalu dianggap lambat dan turun ke 240p.
    expect(nextAdaptiveIndex(30, 0, 4, 30)).toBe(0);
    expect(nextAdaptiveIndex(29, 0, 4, 30)).toBe(0);
  });

  it('menurunkan resolusi saat FPS jauh di bawah target', () => {
    expect(nextAdaptiveIndex(20, 0, 4, 30)).toBe(1);
    expect(nextAdaptiveIndex(40, 1, 4, 60)).toBe(2);
  });

  it('menaikkan resolusi saat FPS jauh di atas target', () => {
    expect(nextAdaptiveIndex(60, 2, 4, 30)).toBe(1);
    expect(nextAdaptiveIndex(58, 3, 4, 60)).toBe(2);
  });

  it('memakai target 60 saat batas FPS tak terbatas', () => {
    expect(nextAdaptiveIndex(40, 0, 4, 0)).toBe(1);
    expect(nextAdaptiveIndex(60, 1, 4, 0)).toBe(0);
  });

  it('menghormati batas atas dan bawah tangga', () => {
    expect(nextAdaptiveIndex(5, 4, 4, 60)).toBe(4);
    expect(nextAdaptiveIndex(120, 0, 4, 60)).toBe(0);
  });

  it('zona stabil tidak mengubah indeks', () => {
    expect(nextAdaptiveIndex(50, 2, 4, 60)).toBe(2);
  });
});
