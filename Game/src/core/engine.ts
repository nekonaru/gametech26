import * as THREE from 'three';
import { EventBus, eventBus } from './events.js';
import { SettingsManager, settingsManager, DEFAULT_SETTINGS } from './settings.js';
import { I18nManager, i18n } from './i18n.js';
import { SaveManager, saveManager } from './save.js';
import { AudioManager, audioManager } from './audio.js';
import { InputManager, inputManager } from './input.js';
import { BOOT_AUDIO_SAMPLES } from './audioSamples.js';
import { PostProcessManager } from '../render/postprocess.js';


/**
 * Keputusan tangga resolusi adaptif: turun saat FPS di bawah 75 persen target,
 * naik saat di atas 93 persen target. Target mengikuti batas FPS pemain supaya
 * layar yang memang dikunci 30 FPS tidak terus diturunkan sampai 240p.
 */
export function nextAdaptiveIndex(fps: number, index: number, maxIndex: number, maxFps: number): number {
  const target = maxFps > 0 ? maxFps : 60;
  if (fps < target * 0.75 && index < maxIndex) return index + 1;
  if (fps > target * 0.93 && index > 0) return index - 1;
  return index;
}

export class Engine {
  public readonly canvas: HTMLCanvasElement;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly eventBus: EventBus;
  public readonly settings: SettingsManager;
  public readonly i18n: I18nManager;
  public readonly save: SaveManager;
  public readonly audio: AudioManager;
  public readonly input: InputManager;
  public readonly postProcess: PostProcessManager;

  private animationId: number | null = null;
  private running = false;
  /**
   * Handler terikat disimpan sebagai field: addEventListener dan
   * removeEventListener harus menerima fungsi yang sama, kalau tidak
   * removeEventListener diam-diam gagal dan engine lama tetap hidup.
   */
  private readonly boundOnResize = () => this.onResize();
  private readonly boundOnBeforeUnload = () => this.onBeforeUnload();
  /** Konteks WebGL bisa hilang saat GPU reset. Hentikan loop, lalu izinkan
   *  three memulihkan dan Game memutuskan kapan melanjutkan. */
  private readonly boundOnContextLost = (event: Event): void => {
    event.preventDefault();
    this.stop();
    this.eventBus.emit('engine:contextLost', {});
  };
  private readonly boundOnContextRestored = (): void => {
    this.eventBus.emit('engine:contextRestored', {});
  };
  /** rAF butuh referensi fungsi yang sama tiap frame; .bind() tiap frame bikin closure baru. */
  private readonly boundAnimate = () => this.animate();
  private unsubscribeSettings: (() => void) | null = null;

  isRunning(): boolean {
    return this.running;
  }

  private lastTime = 0;
  private lastRenderedTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.eventBus = eventBus;
    this.settings = settingsManager;
    this.i18n = i18n;
    this.save = saveManager;
    this.audio = audioManager;
    this.input = inputManager;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      DEFAULT_SETTINGS.graphics.fov,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      500
    );

    this.postProcess = new PostProcessManager(this.renderer, this.scene, this.camera, this.settings);
  }

  async initialize(): Promise<void> {
    await this.i18n.initialize(this.settings.get('language'));
    await this.save.initialize();
    await this.audio.initialize();
    // Boot minimal: hanya SFX reaktif kecil (±165 KB). Ambience, musik, dan
    // SFX tiap bab diminta `loadChapter` via ensureAudio di latar. Sengaja
    // tidak di-await: boot tidak boleh tertahan unduhan; selama file belum
    // sampai, sintesis tetap dipakai dan begitu buffer datang, play()
    // berikutnya memakai rekaman.
    void this.audio.loadAudioBatch(BOOT_AUDIO_SAMPLES).catch(() => undefined);

    this.setupRenderer();
    this.setupCamera();
    this.setupEventListeners();
    this.input.initialize(
      this.canvas,
      this.settings.get('controls').keyBindings,
      this.settings.get('controls').runToggle
    );
    this.unsubscribeSettings = this.settings.subscribe(() => this.onSettingsChanged());
    // Terapkan settings yang tersimpan SEKALI saat boot: volume audio,
    // mute-on-blur, dan ukuran joystick hanya aktif setelah pemain mengubah
    // sesuatu bila ini tidak dipanggil (reload dengan volume 0.3 tetap 0.8).
    this.onSettingsChanged();
    this.save.startPlaytimeTracking();
  }

  private setupRenderer(): void {
    const gfx = this.settings.get('graphics');
    this.renderer.setSize(this.canvas.clientWidth, this.canvas.clientHeight, false);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.autoClear = true;
    this.renderer.shadowMap.enabled = false;
    this.applyQualityTier();

    this.applyResolution();
    this.postProcess.setVertexJitter(gfx.vertexJitter);
    this.postProcess.setDithering(gfx.dithering);
    this.postProcess.setColorQuantization(gfx.colorQuantization);
    this.postProcess.setScanlines(gfx.scanlines);
    this.postProcess.setGrain(gfx.grain);
    this.postProcess.setFogDistance(gfx.fogDistance);
    this.postProcess.setBrightness(gfx.brightness);
  }

  /**
   * Klasik mempertahankan rantai PS1 sekarang. Remaster memakai tone mapping
   * sinematik dan bayangan senter; perubahan berlaku tanpa reload.
   */
  private applyQualityTier(): void {
    const remaster = this.settings.get('graphics').quality === 'remaster';
    this.renderer.toneMapping = remaster ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
    this.renderer.toneMappingExposure = remaster ? 1.15 : 1.0;
    this.renderer.shadowMap.enabled = remaster;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.postProcess.setRemaster(remaster);
    this.eventBus.emit('engine:qualityTier', { remaster });
  }

  private setupCamera(): void {
    const gfx = this.settings.get('graphics');
    this.camera.fov = gfx.fov;
    this.camera.aspect = this.canvas.clientWidth / this.canvas.clientHeight;
    this.camera.updateProjectionMatrix();
  }

  private setupEventListeners(): void {
    window.addEventListener('resize', this.boundOnResize);
    window.addEventListener('beforeunload', this.boundOnBeforeUnload);
    this.canvas.addEventListener('webglcontextlost', this.boundOnContextLost);
    this.canvas.addEventListener('webglcontextrestored', this.boundOnContextRestored);
  }

  private onResize(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.postProcess.setSize(width, height);
  }

  private onBeforeUnload(): void {
    this.save.stopPlaytimeTracking();
  }

  private onSettingsChanged(): void {
    const gfx = this.settings.get('graphics');
    const audio = this.settings.get('audio');
    const controls = this.settings.get('controls');

    // Berlaku langsung, tanpa reload: mode lari dan pengait tombol yang diubah
    // di layar Pengaturan harus dipakai frame berikutnya juga.
    this.input.setRunToggle(controls.runToggle);
    this.input.setGamepadBindings(controls.gamepadBindings);
    this.input.rebind(controls.keyBindings);
    this.input.setJoystickSize(controls.joystickSize);
    this.input.setJoystickSide(controls.joystickPosition);

    this.camera.fov = gfx.fov;
    this.camera.updateProjectionMatrix();
    this.applyQualityTier();

    this.applyResolution();
    this.postProcess.setVertexJitter(gfx.vertexJitter);
    this.postProcess.setDithering(gfx.dithering);
    this.postProcess.setColorQuantization(gfx.colorQuantization);
    this.postProcess.setScanlines(gfx.scanlines);
    this.postProcess.setGrain(gfx.grain);
    this.postProcess.setFogDistance(gfx.fogDistance);
    this.postProcess.setBrightness(gfx.brightness);

    this.audio.setMasterVolume(audio.master);
    this.audio.setCategoryVolume('music', audio.music);
    this.audio.setCategoryVolume('sfx', audio.sfx);
    this.audio.setCategoryVolume('ambience', audio.ambience);
    this.audio.setCategoryVolume('dialogBlip', audio.dialogBlip);
    this.audio.setMuteOnBlur(audio.muteOnBlur);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.animate();
  }

  stop(): void {
    this.running = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private animate(): void {
    if (!this.running) return;
    this.animationId = requestAnimationFrame(this.boundAnimate);

    // Jaring pengaman: frame berikutnya sudah dijadwalkan di baris atas, jadi
    // satu error di tengah frame hanya membuat satu frame terlewat: bukan
    // membekukan permainan selamanya (gejala "kunci mouse lalu semua macet").
    try {
      const currentTime = performance.now();
      // Batas FPS (Pengaturan > Grafis > Maks FPS): frame dilewati bila
      // terlalu cepat; lastTime tidak disentuh supaya akumulasi delta pada
      // frame yang benar-benar jalan tetap utuh.
      const maxFps = this.settings.get('graphics').maxFps;
      if (maxFps > 0 && currentTime - this.lastRenderedTime < 1000 / maxFps - 4) return;
      this.lastRenderedTime = currentTime;
      const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
      this.lastTime = currentTime;
      this.sampleAdaptiveFps(deltaTime);

      this.update(deltaTime);
      this.render(deltaTime);
    } catch (error) {
      this.reportFrameError(error);
    }
  }

  private frameErrors = 0;
  private lastFrameErrorLog = 0;
  /** Anak tangga resolusi adaptif: 0 = pakai setelan, naik = lebih rendah. */
  private adaptiveIndex = 0;
  private adaptiveFrames = 0;
  private adaptiveTime = 0;
  private static readonly ADAPTIVE_STEPS = [720, 480, 360, 240] as const;

  /** Resolusi efektif: setelan pemain, diturunkan adaptif bila diaktifkan. */
  private applyResolution(): void {
    const gfx = this.settings.get('graphics');
    const steps = Engine.ADAPTIVE_STEPS;
    const res = gfx.adaptiveQuality && this.adaptiveIndex > 0
      ? steps[Math.min(this.adaptiveIndex - 1, steps.length - 1)]
      : gfx.internalResolution;
    this.postProcess.setResolution(res);
  }

  private sampleAdaptiveFps(deltaTime: number): void {
    const gfx = this.settings.get('graphics');
    if (!gfx.adaptiveQuality) {
      // Opsi dimatikan: buang riwayat tangga supaya saat dinyalakan lagi
      // mulai dari resolusi setelan, bukan sisa penurunan lama.
      this.adaptiveIndex = 0;
      this.adaptiveFrames = 0;
      this.adaptiveTime = 0;
      return;
    }
    this.adaptiveFrames++;
    this.adaptiveTime += deltaTime;
    if (this.adaptiveTime < 2) return;
    const fps = this.adaptiveFrames / Math.max(0.001, this.adaptiveTime);
    this.adaptiveFrames = 0;
    this.adaptiveTime = 0;
    const next = nextAdaptiveIndex(fps, this.adaptiveIndex, Engine.ADAPTIVE_STEPS.length, gfx.maxFps);
    if (next !== this.adaptiveIndex) {
      this.adaptiveIndex = next;
      this.applyResolution();
    }
  }

  private reportFrameError(error: unknown): void {
    this.frameErrors++;
    const now = performance.now();
    if (now - this.lastFrameErrorLog < 2000) return;
    this.lastFrameErrorLog = now;
    console.error(
      `[engine] frame #${this.frameErrors} gagal: frame dilewati, permainan tetap berjalan:`,
      error
    );
  }

  update(deltaTime: number): void {
    this.input.update();
    this.eventBus.emit('engine:update', { deltaTime });
  }

  render(deltaTime: number): void {
    this.postProcess.render(deltaTime);
  }

  async dispose(): Promise<void> {
    this.stop();
    window.removeEventListener('resize', this.boundOnResize);
    window.removeEventListener('beforeunload', this.boundOnBeforeUnload);
    this.canvas.removeEventListener('webglcontextlost', this.boundOnContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.boundOnContextRestored);
    this.unsubscribeSettings?.();
    this.unsubscribeSettings = null;
    this.input.dispose();
    await this.audio.dispose();
    this.postProcess.dispose();
    this.renderer.dispose();
    this.eventBus.clear();
  }
}

let engineInstance: Engine | null = null;

export function createEngine(canvas: HTMLCanvasElement): Engine {
  engineInstance = new Engine(canvas);
  return engineInstance;
}

export function getEngine(): Engine | null {
  return engineInstance;
}