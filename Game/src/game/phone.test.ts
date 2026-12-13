import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhoneManager } from './phone.js';
import { gameState } from './state.js';
import { eventBus } from '../core/events.js';

describe('PhoneManager', () => {
  beforeEach(() => {
    gameState.reset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('addMessage memberi id, timestamp, dan belum dibaca; salinan getMessages aman', () => {
    const m = new PhoneManager();
    const seen: Array<{ message?: { from: string } }> = [];
    const off = eventBus.on('ui:phoneMessage', (data: { message?: { from: string } }) => seen.push(data));
    m.addMessage({ from: 'Rudi', text: 'halo', chapter: 'b01' });
    off();
    const messages = m.getMessages();
    expect(messages).toHaveLength(1);
    expect(messages[0]?.id).toMatch(/^msg_/);
    expect(messages[0]?.timestamp).toBeTypeOf('number');
    expect(messages[0]?.read).toBe(false);
    expect(m.getUnreadCount()).toBe(1);
    expect(seen[0]?.message?.from).toBe('Rudi');
    messages.push({ ...messages[0]!, id: 'palsu' });
    expect(m.getMessages()).toHaveLength(1);
  });

  it('event phone:addMessage masuk dan markAsRead bekerja', () => {
    const m = new PhoneManager();
    eventBus.emit('phone:addMessage', { from: 'Dimas', text: 'lewat event', chapter: 'b02' });
    const msg = m.getMessages()[0]!;
    expect(msg.from).toBe('Dimas');
    m.markAsRead(msg.id);
    expect(m.getMessages()[0]?.read).toBe(true);
    expect(m.getUnreadCount()).toBe(0);
    m.markAsRead('tidak_ada');
    expect(m.getUnreadCount()).toBe(0);
  });

  it('sentar tanpa barang ditolak, dengan senter menyala dan baterai terkuras lalu mati', () => {
    const m = new PhoneManager();
    const missing = vi.fn();
    const states: Array<{ on: boolean; battery: number }> = [];
    const offMissing = eventBus.on('flashlight:missing', missing);
    const offState = eventBus.on('phone:flashlightState', (data: { on: boolean; battery: number }) => states.push(data));

    eventBus.emit('phone:flashlight', { on: true });
    expect(m.getFlashlightState().on).toBe(false);
    expect(missing).toHaveBeenCalled();

    gameState.addInventory('senter');
    eventBus.emit('phone:flashlight', { on: true });
    expect(m.getFlashlightState().on).toBe(true);
    eventBus.emit('engine:update', { deltaTime: 1 });
    expect(m.getFlashlightState().battery).toBeLessThan(1);
    expect(states.at(-1)?.on).toBe(true);

    m.deserialize({ messages: [], calls: [], flashlightOn: true, battery: 0.001, signal: 1 });
    eventBus.emit('engine:update', { deltaTime: 1 });
    expect(m.getFlashlightState()).toEqual({ on: false, battery: 0 });
    expect(states.at(-1)).toEqual({ on: false, battery: 0 });

    eventBus.emit('phone:flashlight', { on: false });
    expect(m.getFlashlightState().battery).toBe(1);
    offMissing();
    offState();
  });

  it('radio tune lewat event dan turnOffRadio mematikan', () => {
    const m = new PhoneManager();
    const seen: Array<{ frequency: string | null }> = [];
    const off = eventBus.on('ambience:radio', (data: { frequency: string | null }) => seen.push(data));
    eventBus.emit('phone:radio', { frequency: '92.3' });
    expect(m.getRadioState()).toEqual({ playing: true, frequency: '92.3' });
    m.turnOffRadio();
    expect(m.getRadioState().playing).toBe(false);
    expect(seen.at(-1)).toEqual({ frequency: null });
    off();
  });

  it('panggilan masuk bisa dijawab dengan timer lalu diakhiri', () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval });
    const m = new PhoneManager();
    const incoming = vi.fn();
    const ended = vi.fn();
    const off1 = eventBus.on('ui:incomingCall', incoming);
    const off2 = eventBus.on('ui:callEnded', ended);
    m.addCall({ from: 'Rudi', chapter: 'b06' });
    expect(m.getCalls()).toHaveLength(1);
    expect(m.getCalls()[0]?.answered).toBe(false);
    expect(incoming).toHaveBeenCalled();

    m.answerCall();
    expect(m.getCalls()[0]?.answered).toBe(true);
    vi.advanceTimersByTime(2000);
    const transcript = m.getCalls()[0]?.transcript.join('\n') ?? '';
    expect(transcript).toContain('Call answered');
    expect(transcript).toContain('1s');
    expect(transcript).toContain('2s');

    m.endCall();
    expect(ended).toHaveBeenCalled();
    expect(m.getCalls()[0]?.transcript.join('\n')).toContain('Call ended');
    // Akhiri lagi: tidak ada panggilan aktif, tetap memancarkan ui:callEnded.
    m.endCall();
    off1();
    off2();
  });

  it('panggilan ditolak membersihkan panggilan aktif', () => {
    const m = new PhoneManager();
    const declined = vi.fn();
    const off = eventBus.on('ui:callDeclined', declined);
    m.addCall({ from: 'Pinjol', chapter: 'b01' });
    m.declineCall();
    expect(declined).toHaveBeenCalled();
    expect(m.getCalls()[0]?.answered).toBe(false);
    // Tolak lagi tanpa panggilan aktif: tidak melempar dan tidak memancarkan ulang.
    declined.mockClear();
    m.declineCall();
    expect(declined).not.toHaveBeenCalled();
    off();
  });

  it('sinyal dijepit 0 sampai 1 dan payload phone:open lengkap', () => {
    const m = new PhoneManager();
    m.setSignalStrength(2);
    expect(m.serialize().signal).toBe(1);
    m.setSignalStrength(-1);
    expect(m.serialize().signal).toBe(0);
    m.setSignalStrength(0.5);
    let payload: { signal?: number; flashlight?: { on: boolean }; radio?: { frequency: string } } | undefined;
    const off = eventBus.on('ui:openPhone', (data: { signal?: number; flashlight?: { on: boolean }; radio?: { frequency: string } }) => { if (data.signal === 0.5) payload = data; });
    eventBus.emit('phone:open', {});
    off();
    expect(payload?.signal).toBe(0.5);
    expect(payload?.flashlight?.on).toBe(false);
    expect(payload?.radio?.frequency).toBe('88.5');
  });

  it('simulateDebtCalls dan simulateRudiMessages menjadwalkan pesan', () => {
    vi.useFakeTimers();
    const m = new PhoneManager();
    m.simulateDebtCalls('b01');
    vi.advanceTimersByTime(4000);
    expect(m.getMessages()).toHaveLength(3);
    expect(m.getMessages().map(x => x.from)).toContain('Pinjol Cepat');

    const m2 = new PhoneManager();
    m2.simulateRudiMessages('b02');
    vi.advanceTimersByTime(3000);
    expect(m2.getMessages()).toHaveLength(2);
    expect(m2.getMessages().every(x => x.from === 'Rudi')).toBe(true);
  });

  it('serialize/deserialize round-trip dan null memakai default', () => {
    const m = new PhoneManager();
    m.addMessage({ from: 'Rudi', text: 'simpan', chapter: 'b01' });
    m.setSignalStrength(0.25);
    const saved = m.serialize();

    const restored = new PhoneManager();
    restored.deserialize(saved);
    expect(restored.getMessages()).toHaveLength(1);
    expect(restored.serialize().signal).toBe(0.25);

    restored.deserialize(null);
    expect(restored.getMessages()).toEqual([]);
    expect(restored.serialize()).toMatchObject({ flashlightOn: false, battery: 1, signal: 1 });
  });
});
