import { describe, it, expect } from 'vitest';
import { DEFAULT_DEMO, formatCountdown, parseDemoConfig } from './demo.js';

describe('parseDemoConfig', () => {
  it('membaca konfigurasi valid', () => {
    expect(parseDemoConfig({ chapter: 'b05', minutes: 7 })).toEqual({ chapter: 'b05', minutes: 7 });
  });

  it('memakai cadangan untuk berkas kosong atau rusak', () => {
    expect(parseDemoConfig(null)).toEqual(DEFAULT_DEMO);
    expect(parseDemoConfig({ chapter: '../rahasia', minutes: 'banyak' })).toEqual(DEFAULT_DEMO);
    expect(parseDemoConfig({ chapter: '', minutes: Number.NaN })).toEqual(DEFAULT_DEMO);
  });

  it('membatasi menit ke rentang 1..120 dan membulatkan', () => {
    expect(parseDemoConfig({ minutes: 0 }).minutes).toBe(1);
    expect(parseDemoConfig({ minutes: 999 }).minutes).toBe(120);
    expect(parseDemoConfig({ minutes: 9.6 }).minutes).toBe(10);
  });
});

describe('formatCountdown', () => {
  it('menampilkan mm:ss dengan nol di depan', () => {
    expect(formatCountdown(600)).toBe('10:00');
    expect(formatCountdown(59)).toBe('00:59');
    expect(formatCountdown(61)).toBe('01:01');
  });

  it('tidak pernah negatif dan aman untuk nilai rusak', () => {
    expect(formatCountdown(-5)).toBe('00:00');
    expect(formatCountdown(Number.NaN)).toBe('00:00');
  });
});
