import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DialogueManager } from './dialogue.js';
import { eventBus, GameEvents } from '../core/events.js';
import { settingsManager } from '../core/settings.js';
import { audioManager } from '../core/audio.js';

describe('DialogueManager', () => {
  beforeEach(() => {
    settingsManager.reset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    settingsManager.reset();
  });

  it('DIALOG_START mengetik teks bertahap dan selesai penuh', () => {
    const m = new DialogueManager();
    const blip = vi.spyOn(audioManager, 'playProcedural');
    eventBus.emit(GameEvents.DIALOG_START, { speaker: 'Dimas', text: 'abcd' });
    expect(m.isActive()).toBe(true);
    expect(m.getCurrentSpeaker()).toBe('Dimas');
    expect(m.isTyping()).toBe(true);
    // Karakter pertama langsung tampil sinkron.
    expect(m.getCurrentText()).toBe('a');
    vi.advanceTimersByTime(1000);
    expect(m.isTyping()).toBe(false);
    expect(m.getCurrentText()).toBe('abcd');
    expect(blip).toHaveBeenCalledWith('blip', expect.objectContaining({ category: 'dialogBlip' }));
  });

  it('continue saat mengetik melompati sisa teks pada tick berikut', () => {
    const m = new DialogueManager();
    eventBus.emit(GameEvents.DIALOG_START, { speaker: 'Raka', text: 'teks panjang sekali' });
    expect(m.getCurrentText()).toBe('t');
    eventBus.emit('dialog:continue', {});
    vi.advanceTimersByTime(100);
    expect(m.isTyping()).toBe(false);
    expect(m.getCurrentText()).toBe('teks panjang sekali');
  });

  it('showText mencatat riwayat dan promise selesai saat ketikan habis', async () => {
    const m = new DialogueManager();
    let resolved = false;
    const promise = m.showText('Joy', 'halo').then(() => { resolved = true; });
    expect(m.getCurrentText()).toBe('h');
    vi.advanceTimersByTime(1000);
    await promise;
    expect(resolved).toBe(true);
    expect(m.getCurrentText()).toBe('halo');
    expect(m.getHistory()).toHaveLength(1);
    expect(m.getHistory()[0]).toMatchObject({ speaker: 'Joy', text: 'halo' });
    m.clearHistory();
    expect(m.getHistory()).toEqual([]);
  });

  it('continue setelah ketikan selesai memanggil resolver yang tersisa dengan aman', async () => {
    const m = new DialogueManager();
    const promise = m.showText('Dimas', 'x');
    vi.advanceTimersByTime(100);
    await promise;
    expect(() => eventBus.emit('dialog:continue', {})).not.toThrow();
  });

  it('skip() mempercepat penyelesaian ketikan', () => {
    const m = new DialogueManager();
    eventBus.emit(GameEvents.DIALOG_START, { text: 'belum selesai ini' });
    expect(m.getCurrentSpeaker()).toBe('');
    m.skip();
    vi.advanceTimersByTime(100);
    expect(m.isTyping()).toBe(false);
    expect(m.getCurrentText()).toBe('belum selesai ini');
  });

  it('showChoices memancarkan ui:showChoices dan selesai lewat event dialog:choice', async () => {
    const m = new DialogueManager();
    const seen: Array<{ choices?: unknown }> = [];
    const off = eventBus.on('ui:showChoices', (data: { choices?: unknown }) => seen.push(data));
    const promise = m.showChoices([{ text: 'Pilih A', next: 'a', important: false }]);
    expect(m.getChoices()).toEqual([{ text: 'Pilih A', next: 'a', important: false }]);
    expect(seen).toHaveLength(1);
    eventBus.emit('dialog:choice', { choice: 'a' });
    await expect(promise).resolves.toBe('a');
    off();
    // Pilihan lewat event dialog:choices juga tersimpan.
    eventBus.emit('dialog:choices', { choices: [{ text: 'B', next: 'b', important: true }] });
    expect(m.getChoices()[0]?.text).toBe('B');
  });

  it('dialog:choice tanpa promise menunggu tidak melempar', () => {
    const _manager = new DialogueManager();
    void _manager;
    expect(() => eventBus.emit('dialog:choice', { choice: 'a' })).not.toThrow();
  });

  it('DIALOG_END membersihkan pembicara, teks, dan pilihan', () => {
    const m = new DialogueManager();
    eventBus.emit(GameEvents.DIALOG_START, { speaker: 'Dimas', text: 'hai' });
    eventBus.emit('dialog:choices', { choices: [{ text: 'A', next: 'a', important: false }] });
    eventBus.emit(GameEvents.DIALOG_END, {});
    expect(m.isActive()).toBe(false);
    expect(m.getCurrentSpeaker()).toBe('');
    expect(m.getCurrentText()).toBe('');
    expect(m.getChoices()).toEqual([]);
  });

  it('kecepatan ketik mengikuti pengaturan teks', () => {
    const m = new DialogueManager();
    settingsManager.update('text', { typeSpeed: 10 });
    eventBus.emit(GameEvents.DIALOG_START, { text: 'abcde' });
    expect(m.getCurrentText()).toBe('a');
    vi.advanceTimersByTime(10);
    expect(m.getCurrentText()).toBe('ab');
    vi.advanceTimersByTime(10);
    expect(m.getCurrentText()).toBe('abc');
  });

  it('teks kosong langsung selesai tanpa ketikan', () => {
    const m = new DialogueManager();
    eventBus.emit(GameEvents.DIALOG_START, { text: '' });
    expect(m.isTyping()).toBe(false);
    expect(m.getCurrentText()).toBe('');
  });
});
