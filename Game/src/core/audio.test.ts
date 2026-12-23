import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioManager } from './audio.js';

class FakeParam {
  value = 0;
  cancelScheduledValues(): void {}
  setValueAtTime(): void {}
  linearRampToValueAtTime(): void {}
}

class FakeNode {
  connect(destination: unknown): unknown {
    return destination;
  }
  disconnect(): void {}
}

class FakeGain extends FakeNode {
  gain = new FakeParam();
}

class FakeBuffer {
  constructor(public duration: number, public sampleRate: number, private data: Float32Array) {}
  getChannelData(): Float32Array {
    return this.data;
  }
}

class FakeSource extends FakeNode {
  buffer: unknown = null;
  loop = false;
  playbackRate = new FakeParam();
  onended: (() => void) | null = null;
  started = false;
  stopped = false;
  start(): void {
    this.started = true;
  }
  stop(): void {
    this.stopped = true;
  }
}

class FakePanner extends FakeNode {
  panningModel = '';
  distanceModel = '';
  refDistance = 0;
  maxDistance = 0;
  rolloffFactor = 0;
  positionX = new FakeParam();
  positionY = new FakeParam();
  positionZ = new FakeParam();
}

class FakeListener {
  positionX = new FakeParam();
  positionY = new FakeParam();
  positionZ = new FakeParam();
  forwardX = new FakeParam();
  forwardY = new FakeParam();
  forwardZ = new FakeParam();
  upX = new FakeParam();
  upY = new FakeParam();
  upZ = new FakeParam();
  setPosition = vi.fn();
  setOrientation = vi.fn();
}

class FakeAudioContext {
  state: AudioContextState = 'running';
  currentTime = 0;
  sampleRate = 200;
  destination = new FakeNode();
  listener = new FakeListener();
  sources: FakeSource[] = [];
  gains: FakeGain[] = [];
  panners: FakePanner[] = [];
  failDecode = false;

  createGain(): FakeGain {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  }

  createBuffer(_channels: number, length: number, sampleRate: number): FakeBuffer {
    return new FakeBuffer(length / sampleRate, sampleRate, new Float32Array(length));
  }

  createBufferSource(): FakeSource {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }

  createPanner(): FakePanner {
    const panner = new FakePanner();
    this.panners.push(panner);
    return panner;
  }

  async decodeAudioData(): Promise<FakeBuffer> {
    if (this.failDecode) throw new Error('decode gagal');
    return new FakeBuffer(0.5, this.sampleRate, new Float32Array(100));
  }

  async resume(): Promise<void> {
    this.state = 'running';
  }

  async suspend(): Promise<void> {
    this.state = 'suspended';
  }

  async close(): Promise<void> {
    this.state = 'closed';
  }
}

type Handler = () => void;

function installWindow(contexts: FakeAudioContext[], opts: { webkitOnly?: boolean; modernListener?: boolean } = {}) {
  const windowHandlers = new Map<string, Handler>();
  const documentHandlers = new Map<string, Handler>();
  const removed: Array<[string, Handler]> = [];
  let focused = true;

  class Ctx extends FakeAudioContext {
    constructor() {
      super();
      if (opts.modernListener === false) {
        // Cabang legacy: listener tanpa AudioParam posisi.
        const legacy = { setPosition: vi.fn(), setOrientation: vi.fn() };
        Object.defineProperty(this, 'listener', { value: legacy });
      }
      contexts.push(this);
    }
  }

  const fakeWindow: Record<string, unknown> = {
    addEventListener: (type: string, fn: Handler) => windowHandlers.set(type, fn),
    removeEventListener: (type: string, fn: Handler) => removed.push([type, fn]),
    // Delegasi saat dipanggil supaya fake timers yang dipasang sesudah stub tetap berlaku.
    setTimeout: (...args: unknown[]) => (globalThis.setTimeout as (...a: unknown[]) => unknown)(...args),
    clearTimeout: (...args: unknown[]) => (globalThis.clearTimeout as (...a: unknown[]) => unknown)(...args)
  };
  if (opts.webkitOnly) {
    fakeWindow.webkitAudioContext = Ctx;
  } else {
    fakeWindow.AudioContext = Ctx;
  }

  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', {
    addEventListener: (type: string, fn: Handler) => documentHandlers.set(type, fn),
    removeEventListener: (type: string, fn: Handler) => removed.push([type, fn]),
    hasFocus: () => focused
  });

  return {
    windowHandlers,
    documentHandlers,
    removed,
    setFocused: (value: boolean) => { focused = value; }
  };
}

describe('AudioManager', () => {
  let contexts: FakeAudioContext[];
  let env: ReturnType<typeof installWindow>;

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    contexts = [];
    env = installWindow(contexts);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('tanpa konteks: play dan prosedural mengembalikan null, state closed', () => {
    const m = new AudioManager();
    expect(m.getAudioContext()).toBeNull();
    expect(m.play('wind_low')).toBeNull();
    expect(m.playProcedural('blip')).toBeNull();
    expect(m.createProceduralSound('blip')).toBeNull();
    expect(m.getState()).toBe('closed');
    expect(m.has('wind_low')).toBe(false);
  });

  it('meneruskan takarir key dan posisi ke pendengar onCaption', async () => {
    const m = new AudioManager();
    await m.initialize();
    const heard: Array<{ key: string; position?: [number, number, number] }> = [];
    const off = m.onCaption((key, position) => heard.push({ key, position }));

    m.play('whisper', { position: [1, 2, 3] });
    m.playProcedural('footstep', { spatial: true, position: [4, 5, 6] });
    off();
    m.play('whisper');

    expect(heard).toEqual([
      { key: 'whisper', position: [1, 2, 3] },
      { key: 'footstep', position: [4, 5, 6] }
    ]);
  });

  it('initialize membuat master dan gain kategori, blur/focus menghormati setelan', async () => {
    const m = new AudioManager({ masterVolume: 0.5, sfxVolume: 0.3 });
    await m.initialize();
    await m.initialize();
    expect(contexts).toHaveLength(1);
    expect(m.getAudioContext()).toBe(contexts[0]!);
    expect(m.getCategoryVolume('master')).toBe(0.5);
    expect(m.getCategoryVolume('sfx')).toBe(0.3);
    expect(m.getCategoryVolume('music')).toBe(0.7);

    const ctx = contexts[0]!;
    env.windowHandlers.get('blur')?.();
    expect(ctx.state).toBe('suspended');
    expect(m.getState()).toBe('suspended');
    env.windowHandlers.get('focus')?.();
    expect(ctx.state).toBe('running');

    m.setMuteOnBlur(false);
    env.windowHandlers.get('blur')?.();
    expect(ctx.state).toBe('running');
    env.documentHandlers.get('click')?.();
    expect(ctx.state).toBe('running');
  });

  it('initialize lewat webkitAudioContext bila AudioContext absen', async () => {
    contexts = [];
    env = installWindow(contexts, { webkitOnly: true });
    const m = new AudioManager();
    await m.initialize();
    expect(m.getAudioContext()).toBe(contexts[0]!);
  });

  it('initialize tanpa AudioContext tidak melempar dan permainan tetap tanpa suara', async () => {
    vi.stubGlobal('window', {});
    const m = new AudioManager();
    await expect(m.initialize()).resolves.toBeUndefined();
    expect(m.getAudioContext()).toBeNull();
    expect(m.play('wind_low')).toBeNull();
    expect(m.getState()).toBe('closed');
  });

  it('konstruktor AudioContext yang melempar ditangani tanpa menggagalkan boot', async () => {
    vi.stubGlobal('window', {
      AudioContext: class {
        constructor() {
          throw new Error('diblokir');
        }
      }
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const m = new AudioManager();
    await expect(m.initialize()).resolves.toBeUndefined();
    expect(m.getAudioContext()).toBeNull();
    expect(warn).toHaveBeenCalled();
  });

  it('loadAudio mengunduh sekali, deduplikasi inflight, dan gagal tanpa buffer', async () => {
    const m = new AudioManager();
    await m.initialize();
    const fetchSpy = vi.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(8) }));
    vi.stubGlobal('fetch', fetchSpy);

    const first = m.loadAudio('wind_low', 'wind.mp3');
    const second = m.loadAudio('wind_low', 'wind.mp3');
    await Promise.all([first, second]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(m.has('wind_low')).toBe(true);

    // Sudah terbuffer: tidak fetch ulang.
    await m.loadAudio('wind_low', 'wind.mp3');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('jaringan putus'); }));
    await m.loadAudio('gagal_total', 'gagal.mp3');
    expect(m.has('gagal_total')).toBe(false);
    expect(console.warn).toHaveBeenCalled();
  });

  it('loadAudioBatch dan ensureAudio hanya mengambil yang belum ada dan ada di katalog', async () => {
    const m = new AudioManager();
    await m.initialize();
    vi.stubGlobal('fetch', vi.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(4) })));
    await m.loadAudioBatch({ a: 'a.mp3', b: 'b.mp3' });
    expect(m.has('a')).toBe(true);
    expect(m.has('b')).toBe(true);

    const fetchSpy = vi.mocked(fetch);
    fetchSpy.mockClear();
    await m.ensureAudio(['a', 'c', 'tanpa_url'], { a: 'a.mp3', c: 'c.mp3' });
    expect(m.has('c')).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await m.ensureAudio(['a'], { a: 'a.mp3' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('play memakai rekaman, loop menghentikan kategori yang sama, onended membersihkan', async () => {
    const m = new AudioManager();
    await m.initialize();
    vi.stubGlobal('fetch', vi.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(8) })));
    await m.loadAudio('wind_low', 'wind.mp3');

    vi.useFakeTimers();
    const ended = vi.fn();
    const firstId = m.play('wind_low', { loop: true, category: 'ambience', volume: 0.5, onEnded: ended })!;
    const ctx = contexts[0]!;
    expect(firstId).toBeTruthy();
    expect(ctx.sources).toHaveLength(1);
    const firstSource = ctx.sources[0]!;
    expect(firstSource.loop).toBe(true);

    const secondId = m.play('wind_low', { loop: true, category: 'ambience' })!;
    expect(secondId).not.toBe(firstId);
    vi.advanceTimersByTime(1000);
    expect(firstSource.stopped).toBe(true);

    const secondSource = ctx.sources[1]!;
    secondSource.onended?.();
    expect(ended).not.toHaveBeenCalled();
    const thirdId = m.play('wind_low', { category: 'ambience', onEnded: ended })!;
    ctx.sources[2]!.onended?.();
    expect(ended).toHaveBeenCalledTimes(1);
    expect(thirdId).toBeTruthy();
  });

  it('play sintesis untuk semua keluarga resep dan null untuk kunci asing', async () => {
    const m = new AudioManager();
    await m.initialize();
    const keys = [
      'ambience_morning', 'ambience_pagi', 'ambience_hutan', 'ambience_forest', 'ambience_forest_night',
      'ambience_night', 'ambience_house_night', 'ambience_fire', 'ambience_fire_distant', 'ambience_bus',
      'ambience_cafe', 'ambience_warung', 'ambience_village', 'ambience_hall', 'ambience_house', 'ambience_xyz',
      'rumble', 'wind_low', 'whisper_wind', 'heat_wave',
      'music_trek_petang', 'music_trek_hujan', 'music_trek_pulang',
      'footstep', 'footstep_wet', 'langkah_kering', 'run_fast',
      'heartbeat', 'breath', 'whisper', 'static', 'radio_berita',
      'phone_ring', 'phone_vibrate', 'phone_hangup', 'phone_lainnya',
      'journal_note', 'dog_bark', 'satwa_kabur', 'distant_glow', 'bara_jauh'
    ];
    for (const key of keys) {
      expect(m.play(key), key).toBeTruthy();
    }
    expect(m.play('kunci_asing_xyz')).toBeNull();

    // Sintesis baru dengan loop: cabang fade loop di synthesize ikut berjalan.
    const loopManager = new AudioManager();
    await loopManager.initialize();
    expect(loopManager.play('static', { loop: true })).toBeTruthy();
    // Loop pertama satu resep menguji cabang fade loop sintesis.
    expect(m.play('wind_low', { loop: true })).toBeTruthy();
  });

  it('play spasial memasang panner pada posisi yang diminta', async () => {
    const m = new AudioManager();
    await m.initialize();
    m.play('whisper', { spatial: true, position: [1, 2, 3], playbackRate: 1.5 });
    const ctx = contexts[0]!;
    expect(ctx.panners).toHaveLength(1);
    expect(ctx.panners[0]!.panningModel).toBe('HRTF');
    expect(ctx.panners[0]!.positionX.value).toBe(1);
    expect(ctx.panners[0]!.positionY.value).toBe(2);
    expect(ctx.panners[0]!.positionZ.value).toBe(3);
    expect(ctx.sources[0]!.playbackRate.value).toBe(1.5);
  });

  it('stop fade dan stopAll per kategori', async () => {
    const m = new AudioManager();
    await m.initialize();
    vi.useFakeTimers();
    const a = m.play('static', { category: 'sfx' })!;
    const b = m.play('breath', { category: 'ambience' })!;
    const ctx = contexts[0]!;
    m.stop('tidak_ada');
    m.stopAll('sfx', 0.1);
    vi.advanceTimersByTime(1000);
    expect(ctx.sources[0]!.stopped).toBe(true);
    expect(ctx.sources[1]!.stopped).toBe(false);
    m.stop(b, 0);
    expect(ctx.sources[1]!.stopped).toBe(true);
    expect(a).toBeTruthy();
  });

  it('volume master dan kategori dijepit dan memberitahu subscriber', async () => {
    const m = new AudioManager();
    await m.initialize();
    const seen: number[] = [];
    const off = m.subscribe(config => seen.push(config.masterVolume));
    m.setMasterVolume(2);
    expect(m.getCategoryVolume('master')).toBe(1);
    m.setCategoryVolume('master', -1);
    expect(m.getCategoryVolume('master')).toBe(0);
    m.setCategoryVolume('sfx', 0.25);
    expect(m.getCategoryVolume('sfx')).toBe(0.25);
    expect(seen.length).toBeGreaterThanOrEqual(3);
    off();
    const count = seen.length;
    m.setMasterVolume(0.5);
    expect(seen).toHaveLength(count);
    expect(m.getConfig().masterVolume).toBe(0.5);
  });

  it('posisi listener modern dan legacy', async () => {
    const m = new AudioManager();
    await m.initialize();
    m.setListenerPosition([1, 2, 3], [0, 0, -1, 0, 1, 0]);
    const listener = contexts[0]!.listener;
    expect(listener.positionX.value).toBe(1);
    expect(listener.forwardZ.value).toBe(-1);
    expect(listener.upY.value).toBe(1);

    contexts = [];
    env = installWindow(contexts, { modernListener: false });
    const legacy = new AudioManager();
    await legacy.initialize();
    legacy.setListenerPosition([4, 5, 6]);
    const legacyListener = contexts[0]!.listener as unknown as { setPosition: ReturnType<typeof vi.fn>; setOrientation: ReturnType<typeof vi.fn> };
    expect(legacyListener.setPosition).toHaveBeenCalledWith(4, 5, 6);
    expect(legacyListener.setOrientation).toHaveBeenCalledWith(0, 0, -1, 0, 1, 0);
  });

  it('createProceduralSound menghasilkan buffer untuk keenam tipe', async () => {
    const m = new AudioManager();
    await m.initialize();
    for (const type of ['blip', 'footstep', 'heartbeat', 'static', 'whisper', 'breath'] as const) {
      const buffer = m.createProceduralSound(type, { duration: 0.05 });
      expect(buffer, type).not.toBeNull();
      expect(buffer!.getChannelData(0).length).toBeGreaterThan(0);
    }
    expect(m.createProceduralSound('blip', { frequency: 440 })?.getChannelData(0).length).toBeGreaterThan(0);
  });

  it('playProcedural memprioritaskan rekaman selain blip dan mendukung spasial loop', async () => {
    const m = new AudioManager();
    await m.initialize();
    vi.stubGlobal('fetch', vi.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(8) })));
    await m.loadAudio('footstep', 'footstep.mp3');
    const recorded = (m as unknown as { buffers: Map<string, unknown> }).buffers.get('footstep');
    const id = m.playProcedural('footstep', { spatial: true, position: [0, 1, -2], loop: true, volume: 0.4 });
    expect(id).toBeTruthy();
    const ctx = contexts[0]!;
    expect(ctx.sources[0]!.buffer).toBe(recorded);
    expect(ctx.sources[0]!.loop).toBe(true);
    expect(ctx.panners).toHaveLength(1);
    // Non-spasial: langsung ke local gain tanpa panner.
    expect(m.playProcedural('blip')).toBeTruthy();
    expect(ctx.panners).toHaveLength(1);
  });

  it('suspend dan resume berganti status sesuai konteks', async () => {
    const m = new AudioManager();
    await m.initialize();
    const ctx = contexts[0]!;
    m.suspend();
    expect(ctx.state).toBe('suspended');
    m.suspend();
    expect(ctx.state).toBe('suspended');
    m.resume();
    expect(ctx.state).toBe('running');
    m.resume();
    expect(ctx.state).toBe('running');
  });

  it('play pada konteks suspended memanggil resume', async () => {
    const m = new AudioManager();
    await m.initialize();
    const ctx = contexts[0]!;
    ctx.state = 'suspended';
    m.play('wind_low');
    expect(ctx.state).toBe('running');
  });

  it('dispose melepas listener, menghentikan sumber, dan menutup konteks', async () => {
    const m = new AudioManager();
    await m.initialize();
    m.play('wind_low');
    await m.dispose();
    expect(m.getAudioContext()).toBeNull();
    expect(m.getState()).toBe('closed');
    expect(env.windowHandlers.has('blur')).toBe(true);
    expect(env.removed.some(([type]) => type === 'blur')).toBe(true);
    expect(env.removed.some(([type]) => type === 'click')).toBe(true);
    // Dispose kedua aman.
    await m.dispose();
  });

  it('stop tanpa konteks audio tetap menghentikan sumber', async () => {
    const m = new AudioManager();
    await m.initialize();
    const id = m.play('wind_low')!;
    const ctx = contexts[0]!;
    (m as unknown as { audioContext: unknown }).audioContext = null;
    m.stop(id);
    expect(ctx.sources[0]!.stopped).toBe(true);
  });

  it('setMuteOnBlur yang dinyalakan saat tak fokus langsung membisukan', async () => {
    const m = new AudioManager({ muteOnBlur: false });
    await m.initialize();
    const ctx = contexts[0]!;
    env.setFocused(false);
    m.setMuteOnBlur(true);
    expect(ctx.state).toBe('suspended');
    m.setMuteOnBlur(true);
    expect(ctx.state).toBe('suspended');
  });
});
