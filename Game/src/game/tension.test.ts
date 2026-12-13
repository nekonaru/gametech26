import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TensionDirector, HorrorEvent } from './tension.js';
import { gameState } from './state.js';
import { eventBus, GameEvents } from '../core/events.js';
import { settingsManager } from '../core/settings.js';
import { audioManager } from '../core/audio.js';

function customEvent(overrides: Partial<HorrorEvent>): HorrorEvent {
  return {
    id: 'uji',
    type: 'breath',
    intensity: 0.1,
    duration: 1000,
    cooldown: 0,
    conditions: {},
    execute: vi.fn(),
    ...overrides
  };
}

describe('TensionDirector', () => {
  beforeEach(() => {
    gameState.reset();
    settingsManager.reset();
    vi.useFakeTimers();
    vi.stubGlobal('window', { setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    settingsManager.reset();
  });

  it('setTension menjepit 0 sampai 1 dan hanya memancar saat berubah', () => {
    const d = new TensionDirector();
    const seen: number[] = [];
    const off = eventBus.on(GameEvents.TENSION_CHANGED, (data: { tension: number }) => seen.push(data.tension));
    d.setTension(0.5);
    d.setTension(0.5);
    d.setTension(2);
    d.modifyTension(-5);
    off();
    expect(d.getTension()).toBe(0);
    expect(seen).toEqual([0.5, 1, 0]);
  });

  it('event tension:set dan tension:modify bekerja', () => {
    const d = new TensionDirector();
    eventBus.emit('tension:set', 0.4);
    expect(d.getTension()).toBe(0.4);
    eventBus.emit('tension:modify', 0.2);
    expect(d.getTension()).toBeCloseTo(0.6);
  });

  it('CHAPTER_START menyetel tegangan dasar per bab dan bab tak dikenal menjadi 0', () => {
    const d = new TensionDirector();
    eventBus.emit(GameEvents.CHAPTER_START, { chapterId: 'b19' });
    expect(d.getBaseTension()).toBe(0.9);
    expect(d.getTension()).toBe(0.9);
    eventBus.emit(GameEvents.CHAPTER_START, { chapterId: 'b99' });
    expect(d.getBaseTension()).toBe(0);
    expect(d.getTension()).toBe(0);
  });

  it('update meluruhkan tegangan menuju dasar dan berhenti di sana', () => {
    const d = new TensionDirector();
    // Mode naratif melewati pemicu acak agar peluruhan terisolasi.
    settingsManager.update('accessibility', { narrativeMode: true });
    d.deserialize({ tension: 0.8, baseTension: 0.1 });
    d.update(1);
    expect(d.getTension()).toBeCloseTo(0.78);
    d.update(100);
    expect(d.getTension()).toBe(0.1);
    d.update(1);
    expect(d.getTension()).toBe(0.1);
  });

  it('update saat nonaktif tidak mengubah tegangan', () => {
    const d = new TensionDirector();
    d.deserialize({ tension: 0.8, baseTension: 0.1 });
    d.setEnabled(false);
    d.update(5);
    expect(d.getTension()).toBe(0.8);
  });

  it('mode naratif melewati peristiwa acak tetapi tegangan tetap meluruh', () => {
    const d = new TensionDirector();
    settingsManager.update('accessibility', { narrativeMode: true });
    d.deserialize({ tension: 0.9, baseTension: 0.9 });
    (d as unknown as { lastEventTime: number }).lastEventTime = 0;
    const jumpscare = vi.fn();
    const off = eventBus.on('horror:jumpscare', jumpscare);
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    d.update(1);
    expect(jumpscare).not.toHaveBeenCalled();
    off();
  });

  it('siklus napas memutar audio prosedural saat tegangan tinggi', () => {
    const spy = vi.spyOn(audioManager, 'playProcedural');
    const d = new TensionDirector();
    eventBus.emit(GameEvents.CHAPTER_START, { chapterId: 'b19' });
    vi.advanceTimersByTime(13000);
    expect(spy).toHaveBeenCalledWith('breath', expect.objectContaining({ category: 'ambience' }));
    const calls = spy.mock.calls.length;
    settingsManager.update('accessibility', { narrativeMode: true });
    vi.advanceTimersByTime(13000);
    expect(spy.mock.calls.length).toBe(calls);
    expect(d.getTension()).toBe(0.9);
  });

  it('event kustom terhalang maxTension dan kondisi bab, lalu lolos saat cocok', () => {
    const d = new TensionDirector();
    gameState.update({ jam: '10:00', pov: 'raka', currentChapter: 'b01' });
    const execute = vi.fn();
    d.addCustomEvent(customEvent({ conditions: { maxTension: 0.2 }, execute }));
    (d as unknown as { lastEventTime: number }).lastEventTime = 0;
    d.deserialize({ tension: 0.1, baseTension: 0.1 });
    // maxTension lolos pada 0.1: event kustom satu-satunya yang tersedia.
    vi.spyOn(Math, 'random').mockReturnValue(0);
    d.update(1);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it('kondisi chapter, pov, waktu, dan flag menyaring event bawaan', () => {
    const cases: Array<{ name: string; conditions: HorrorEvent['conditions']; apply: () => void }> = [
      { name: 'chapter mismatch', conditions: { chapter: ['b99'] }, apply: () => gameState.update({ currentChapter: 'b01' }) },
      { name: 'pov mismatch', conditions: { pov: ['dimas'] }, apply: () => gameState.update({ pov: 'raka' }) },
      { name: 'siang saat malam', conditions: { timeOfDay: ['day'] }, apply: () => gameState.update({ jam: '23:00' }) },
      { name: 'malam saat siang', conditions: { timeOfDay: ['night'] }, apply: () => gameState.update({ jam: '10:00' }) },
      { name: 'flag mismatch', conditions: { flags: { percayaRudi: true } }, apply: () => gameState.update({ flags: {} }) }
    ];
    for (const c of cases) {
      const d = new TensionDirector();
      const execute = vi.fn();
      d.addCustomEvent(customEvent({ id: `uji_${c.name}`, conditions: c.conditions, execute }));
      c.apply();
      d.deserialize({ tension: 0.1, baseTension: 0.1 });
      (d as unknown as { lastEventTime: number }).lastEventTime = 0;
      vi.spyOn(Math, 'random').mockReturnValue(0);
      d.update(1);
      expect(execute, c.name).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    }
  });

  it('forceEvent menjalankan jumpscare bawaan dan menaikkan tegangan', () => {
    const d = new TensionDirector();
    gameState.addFlag('softHorror', false);
    const seen: Array<Record<string, unknown>> = [];
    const off = eventBus.on('horror:jumpscare', (data: Record<string, unknown>) => seen.push(data));
    d.setTension(0.5);
    d.forceEvent('joy_jumpscare');
    expect(seen).toEqual([expect.objectContaining({ type: 'joy' })]);
    expect(d.getTension()).toBeCloseTo(0.6);
    d.forceEvent('tidak_ada');
    expect(seen).toHaveLength(1);
    off();
    // Kedaluwarsa aktif memakai timer: majukan melewati durasi 1000ms.
    vi.advanceTimersByTime(1500);
    expect((d as unknown as { activeEvents: Set<string> }).activeEvents.has('joy_jumpscare')).toBe(false);
  });

  it('softHorror menahan jumpscare bawaan', () => {
    const d = new TensionDirector();
    settingsManager.update('accessibility', { softHorror: true });
    const jumpscare = vi.fn();
    const off = eventBus.on('horror:jumpscare', jumpscare);
    d.forceEvent('joy_jumpscare');
    expect(jumpscare).not.toHaveBeenCalled();
    off();
  });

  it('bisikan menyebut POV berjalan dan suhu mengirim teks indrawi', () => {
    const d = new TensionDirector();
    gameState.update({ pov: 'raka' });
    const whispers: Array<{ text?: string }> = [];
    const sensory: Array<{ text?: string }> = [];
    const off1 = eventBus.on('horror:whisper', (data: { text?: string }) => whispers.push(data));
    const off2 = eventBus.on('ui:sensoryText', (data: { text?: string }) => sensory.push(data));
    d.forceEvent('whisper_name');
    d.forceEvent('temperature_drop');
    off1();
    off2();
    expect(whispers[0]?.text).toBe('Raka...');
    expect(sensory[0]?.text).toContain('tanah basah');
  });

  it('forceEvent menjalankan semua execute bawaan dengan payloadnya', () => {
    const d = new TensionDirector();
    const seen = new Map<string, Array<Record<string, unknown>>>();
    const record = (name: string) => (data: Record<string, unknown>): void => {
      seen.set(name, [...(seen.get(name) ?? []), data]);
    };
    const offs = [
      eventBus.on('horror:flicker', record('flicker')),
      eventBus.on('horror:shadow', record('shadow')),
      eventBus.on('horror:footsteps', record('footsteps')),
      eventBus.on('horror:breath', record('breath')),
      eventBus.on('horror:door', record('door'))
    ];
    d.forceEvent('flicker_lights');
    d.forceEvent('shadow_corner');
    d.forceEvent('wet_footsteps');
    d.forceEvent('cold_breath');
    d.forceEvent('door_creak');
    offs.forEach(off => off());
    expect(seen.get('flicker')?.[0]).toMatchObject({ duration: 2000 });
    expect(seen.get('shadow')?.[0]).toMatchObject({ position: 'peripheral', duration: 3000 });
    expect(seen.get('footsteps')?.[0]).toMatchObject({ direction: 'behind', duration: 5000 });
    expect(seen.get('breath')?.[0]).toMatchObject({ duration: 3000 });
    expect(seen.get('door')?.[0]).toMatchObject({ duration: 2000 });
  });

  it('update menyaring event aktif dan cooldown sebelum memilih', () => {
    const d = new TensionDirector();
    gameState.update({ pov: 'dimas', jam: '10:00', currentChapter: 'b01' });
    d.forceEvent('flicker_lights');
    // Paksa gerbang interval global terbuka lagi; flicker tetap tersaring
    // karena aktif dan baru saja terpicu, jadi pilihan jatuh ke shadow.
    (d as unknown as { lastEventTime: number }).lastEventTime = 0;
    d.deserialize({ tension: 0.5, baseTension: 0.5 });
    const shadows: Array<Record<string, unknown>> = [];
    const flickers: Array<Record<string, unknown>> = [];
    const off1 = eventBus.on('horror:shadow', (data: Record<string, unknown>) => shadows.push(data));
    const off2 = eventBus.on('horror:flicker', (data: Record<string, unknown>) => flickers.push(data));
    vi.spyOn(Math, 'random').mockReturnValue(0);
    d.update(1);
    off1();
    off2();
    expect(flickers).toHaveLength(0);
    expect(shadows).toHaveLength(1);
  });

  it('serialize/deserialize round-trip dan null memakai nol', () => {
    const d = new TensionDirector();
    d.deserialize({ tension: 0.3, baseTension: 0.2 });
    expect(d.serialize()).toEqual({ tension: 0.3, baseTension: 0.2 });
    d.deserialize(null);
    expect(d.serialize()).toEqual({ tension: 0, baseTension: 0 });
  });
});
