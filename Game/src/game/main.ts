import * as THREE from 'three';
import { Engine, createEngine } from '../core/engine.js';
import { eventBus, GameEvents } from '../core/events.js';
import { settingsManager } from '../core/settings.js';
import { achievementManager } from '../core/achievements.js';
import { i18n, t } from '../core/i18n.js';
import { saveManager, SaveSlot } from '../core/save.js';
import { SaveFlow, type LoadedSaveData } from './saveFlow.js';
import { audioManager } from '../core/audio.js';
import { inputManager } from '../core/input.js';
import { FPSController } from '../render/camera.js';
import { LightingManager } from '../render/lighting.js';
import { ParticleSystem } from '../render/particles.js';
import { sceneFactory, BuiltScene, updateFigures, updateDynamics, setDrawerOpen, setDrawerSenterVisible, animatePickup, hidePickupInstantly } from '../render/scenes.js';
import { getSoftDotTexture, getDiamondTexture, getGoalDiamondTexture, getWallDiamondTexture, getBeamTexture } from '../render/textures.js';
import { disposeObject3D } from '../render/dispose.js';
import { captionDirection, captionKeyFor, type CaptionDirection } from './captions.js';
import { createFlashlight } from './flashlight.js';
import { conscienceTone } from './conscience.js';
import { buildContinueRecap, type ContinueRecap } from './recap.js';
import { assetUrl } from '../core/paths.js';
import { DemoConfig, formatCountdown, parseDemoConfig } from './demo.js';
import { gameState } from './state.js';
import { endingsProfile } from './endingsProfile.js';
import { scriptRunner, ScriptOperation } from './scriptRunner.js';
import { interactionManager } from './interaction.js';
import { journalManager } from './journal.js';
import { phoneManager, PhoneMessage } from './phone.js';
import { chapterManager } from './chapter.js';
import { isUpdateReady } from '../core/sw.js';
import { tensionDirector } from './tension.js';
import { ChaseDirector, ChaseStartData } from './chase.js';
import { StealthDirector } from './stealth.js';
import { CraftingDirector } from './crafting.js';
import { loadEchoes, EchoEntry } from './echo.js';
import { loadDeductions, Deduction } from './deductions.js';
import { findPhotoTrace, loadPhotoTraces, PhotoTrace } from './traces.js';
import { loadSchedules, isWithinHours, ScheduleEntry } from './schedule.js';
import { QteScreen } from '../ui/qte.js';
import { CreditsScreen } from '../ui/credits.js';
import { ambienceDirector } from './ambience.js';
import { endingManager, EndingResult } from './endings.js';
import { BootScreen, LanguageSelectScreen } from '../ui/boot.js';
import { confirmAction } from '../ui/base.js';
import { TransitionLayer } from '../ui/transitions.js';
import { MainMenuScreen } from '../ui/menu.js';
import { SettingsScreen } from '../ui/settingsUI.js';
import { LoadGameScreen, PauseMenu } from '../ui/loadUI.js';
import { HUD, DaySummaryScreen } from '../ui/hud.js';
import { JournalScreen, EvidenceBoardScreen } from '../ui/journal.js';
import { InventoryScreen } from '../ui/inventory.js';
import { PhoneScreen } from '../ui/phone.js';
import { DialogScreen } from '../ui/dialog.js';
import { GalleryScreen, ChapterSelectScreen, EndingData } from '../ui/gallery.js';
import { PuzzleScreen, PuzzleConfig, PuzzleData } from '../ui/puzzleUI.js';
import { showControlsHint, maybeShowControlsOnce, hideControlsHint } from '../ui/controls.js';
import { EndingScreen } from '../ui/ending.js';
import { PrologueScreen } from '../ui/prologue.js';

type ScreenName =
  | 'boot' | 'language' | 'menu' | 'playing' | 'paused' | 'ending' | 'prologue';

/** Setengah sisi kubus penanda objek interaktif. */
const PROP_HALF = 0.28;
/** Vektor sementara untuk posisi dunia kamera (dihitung tiap frame). */
const _camWorldPos = new THREE.Vector3();
const _camWorldDir = new THREE.Vector3();

/**
 * Palet penanda tujuan.
 *
 * Hanya penanda UTAMA yang memakai emas; tujuan lain dan interaksi biasa memakai
 * netral. Tanpa ini mata pemain tersebar ke beberapa titik kuning sekaligus,
 * padahal hanya satu yang benar-benar menggerakkan alur.
 */
const MARKER_GOLD = 0xffd9a0;
const MARKER_NEUTRAL = 0x9a9a92;

export class Game {
  private engine: Engine | null = null;
  private fpsController: FPSController | null = null;
  private lighting: LightingManager | null = null;
  private particles: ParticleSystem | null = null;
  private chaseDirector: ChaseDirector | null = null;
  private pendingChase: ChaseStartData | null = null;
  private stealthDirector: StealthDirector | null = null;
  private craftingDirector: CraftingDirector | null = null;
  private echoData: Record<string, EchoEntry> = {};
  /** Katalog kesimpulan papan deduksi (public/data/deductions.json). */
  private deductions: Deduction[] = [];
  /** Jejak yang bisa disingkap lewat foto (public/data/traces.json). */
  private photoTraces: PhotoTrace[] = [];
  private schedules: ScheduleEntry[] = [];
  private perceptionTimer = 0;
  private musicDuckTimer = 0;
  private lastMusicLevel = -1;
  private flashlight: THREE.SpotLight | null = null;
  private flashlightCone: THREE.Mesh | null = null;
  /** Mode demo aktif (?demo=1): hitung mundur dan reset otomatis. */
  private demo: { config: DemoConfig; remaining: number; lastShown: number; ended: boolean } | null = null;
  /** Konfigurasi demo yang dibaca sebelum boot; null bila bukan mode demo. */
  private demoConfig: DemoConfig | null = null;

  /** Penangan global yang disimpan supaya dispose() benar-benar bisa melepasnya. */
  private readonly boundHandleGlobalKeys = (event: KeyboardEvent): void => this.handleGlobalKeys(event);
  private offPointerLockChange: (() => void) | null = null;
  private offSettings: (() => void) | null = null;

  private bootScreen: BootScreen | null = null;
  private languageScreen: LanguageSelectScreen | null = null;
  private mainMenu: MainMenuScreen | null = null;
  private settingsScreen: SettingsScreen | null = null;
  private loadScreen: LoadGameScreen | null = null;
  private pauseMenu: PauseMenu | null = null;
  private hud: HUD | null = null;
  private saveFlow: SaveFlow | null = null;
  private daySummary: DaySummaryScreen | null = null;
  private journalScreen: JournalScreen | null = null;
  private inventoryScreen: InventoryScreen | null = null;
  private evidenceBoard: EvidenceBoardScreen | null = null;
  private phoneScreen: PhoneScreen | null = null;
  private dialogScreen: DialogScreen | null = null;
  /**
   * Titik dunia sumber dialog terakhir (benda yang barusan ditekan pemain).
   * Saat lawan bicara bicara, kamera diputar halus menghadap titik ini -
   * Raka di balik pintu, mandor di dekat meja, pedagang di lapaknya.
   * Dibersihkan tiap pindah scene supaya tidak menoleh ke titik basi.
   */
  private dialogFaceTarget: THREE.Vector3 | null = null;
  private galleryScreen: GalleryScreen | null = null;
  private creditsScreen: CreditsScreen | null = null;
  private chapterSelect: ChapterSelectScreen | null = null;
  private puzzleScreen: PuzzleScreen | null = null;
  private qteScreen: QteScreen | null = null;
  private qteActive = false;
  private endingScreen: EndingScreen | null = null;
  private prologueScreen: PrologueScreen | null = null;

  private currentScreen: string | null = null;
  private gameState: ScreenName = 'boot';
  private animationId: number | null = null;
  private lastTime = 0;
  private overlayActive = false;
  private screenVisibilityCache = false;
  private lastScreenVisibilityCheck = 0;
  private nextChapterId: string | null = null;
  private pointerLocked = false;
  /**
   * Berapa lama (detik) gerbang "busy" dilaporkan macet tanpa layar terbuka.
   * Dipakai pemulihan otomatis: flag overlay yang nyangkut membuat WASD dan
   * menoleh mati total tanpa cara apa pun bagi pemain untuk membukanya lagi.
   */
  private controlGateStuckTime = 0;
  private controlGateWarned = false;
  private builtScene: BuiltScene | null = null;
  private propMeshes: THREE.Object3D[] = [];
  /** Vektor kerja updatePropPulse: dialokasikan sekali, bukan tiap frame. */
  private pulseCamPos = new THREE.Vector3();
  private pulseFwd = new THREE.Vector3();
  /** Kartu "Babak Selesai" baru saja tampil: jangan ulangi kartu intro. */
  private skipChapterIntroCard = false;
  private readonly propRaycaster = new THREE.Raycaster();

  async initialize(canvas: HTMLCanvasElement): Promise<void> {
    this.engine = createEngine(canvas);
    await this.engine.initialize();
    await endingManager.loadFromData();
    await journalManager.loadDefinitions();
    await this.migrateEndingProfile();

    this.setupGameSystems();
    this.setupUI();
    // Alur save/load dipisah ke modul sendiri (saveFlow.ts) dan diuji unit;
    // Game menyediakan callback layar serta toast-nya.
    this.saveFlow = new SaveFlow({
      notify: (label, message, durationMs) => this.showToast(label, message, durationMs),
      returnFromOverlay: () => this.returnFromOverlay(),
      startNewGame: () => this.newGame(),
      startPlaying: () => this.startPlaying(),
      backToMenu: () => this.showMainMenu()
    });
    // IndexedDB diblokir (mode privat/kuota): pemain harus tahu progres
    // hanya tersimpan di localStorage dan bisa hilang.
    if (saveManager.isUsingFallback()) {
      this.showToast(t('ui.storageFallback'), t('ui.storageFallbackDesc'), 8000);
    }
    this.setupEventListeners();
    // ?demo=1: baca konfigurasi demo sebelum boot supaya menu bisa dilewati.
    await this.loadDemoConfig();
    this.startBootSequence();
  }

  /**
   * Mode demo / lomba dipasang lewat ?demo=1: bab dan batas waktunya dari
   * public/data/demo.json (bawaan b01, 10 menit).
   */
  private async loadDemoConfig(): Promise<void> {
    if (new URLSearchParams(location.search).get('demo') !== '1') return;
    try {
      const response = await fetch(assetUrl('data/demo.json'));
      this.demoConfig = parseDemoConfig(response.ok ? await response.json() : null);
    } catch {
      this.demoConfig = parseDemoConfig(null);
    }
  }

  /**
   * Profil ending global diisi dari semua save yang ada sekali saat boot:
   * galeri dan NG+ pemain lama tidak boleh kosong sesudah pembaruan.
   */
  private async migrateEndingProfile(): Promise<void> {
    try {
      const saves = await saveManager.getAllSaves();
      endingsProfile.migrate(saves.flatMap(s => s.data?.endingsUnlocked ?? []));
    } catch (error) {
      console.warn('[game] gagal memigrasikan profil ending:', error);
    }
  }

  /** SW versi baru sudah menunggu: pemain yang memutuskan kapan reload. */
  private notifyUpdateAvailable(): void {
    this.showToast(t('ui.updateAvailable'), t('ui.updateAvailableDesc'), 6000);
  }

  private setupGameSystems(): void {
    if (!this.engine) return;

    this.fpsController = new FPSController(this.engine.camera, inputManager, settingsManager);
    this.fpsController.setPlayerHeight(1.72);
    this.engine.scene.add(this.fpsController.getYawObject());

    // Langkah kaki dan pendaratan. Jarak langkah sudah dihitung kamera, di
    // sini tinggal memutar bunyinya dengan nada sedikit berbeda tiap langkah
    // (kaki kiri/kanan) supaya tidak terdengar seperti mesin.
    let stepAlternate = false;
    this.fpsController.setFootstepHandler((_speed, running) => {
      stepAlternate = !stepAlternate;
      audioManager.play(running ? 'run_fast' : 'footstep', {
        category: 'sfx',
        volume: running ? 0.5 : 0.38,
        playbackRate: (stepAlternate ? 1.0 : 0.93) + Math.random() * 0.05
      });
    });
    this.fpsController.setLandingHandler((impact) => {
      audioManager.play('footstep', {
        category: 'sfx',
        volume: 0.3 + 0.5 * impact,
        playbackRate: 0.85 - 0.15 * impact
      });
      this.fpsController?.addShake(0.25 + impact * 0.55);
    });

    this.lighting = new LightingManager(this.engine.scene, settingsManager);
    this.particles = new ParticleSystem(this.engine.scene, settingsManager);
    this.chaseDirector = new ChaseDirector();
    this.stealthDirector = new StealthDirector();
    void this.stealthDirector.load();
    this.craftingDirector = new CraftingDirector();
    void this.craftingDirector.load();
    void loadEchoes().then(data => {
      this.echoData = data;
      this.refreshPhoneEchoes();
    });
    void loadSchedules().then(entries => { this.schedules = entries; });
    void loadDeductions().then(list => { this.deductions = list; });
    void loadPhotoTraces().then(list => { this.photoTraces = list; });

    // Senter: sinar lebih terang dan menjangkau lebih jauh dari versi lama
    // (intensitas 2,6 / jarak 16 / decay 1,3) supaya lorong gelap terbaca
    // tanpa pemain harus menempelkan hidung ke dinding. Rig-nya sendiri ada di
    // flashlight.ts: bayangan Remaster/klasik dan kerucut volumetrik teruji.
    const flashlightRig = createFlashlight({
      remaster: settingsManager.get('graphics').quality === 'remaster',
      coarsePointer: this.isCoarsePointer()
    });
    this.flashlight = flashlightRig.light;
    this.flashlightCone = flashlightRig.cone;
    this.engine.camera.add(this.flashlight);
    this.engine.camera.add(this.flashlight.target);
    this.engine.camera.add(this.flashlightCone);

    interactionManager.setCamera(this.engine.camera);
  }

  private setupUI(): void {
    this.bootScreen = new BootScreen(
      () => this.showLanguageScreen(),
      () => this.exitGame()
    );

    this.languageScreen = new LanguageSelectScreen(
      () => this.showMainMenu()
    );

    this.mainMenu = new MainMenuScreen({
      onStart: () => this.newGame(),
      onContinue: () => this.continueGame(),
      onNewGamePlus: () => void this.newGamePlus(),
      onLoad: () => this.showLoadScreen(),
      onChapters: () => this.showChapterSelect(),
      onSettings: () => this.showSettings(),
      onExit: () => this.exitGame(),
      onGallery: () => this.showGallery(),
      onCredits: () => this.showScreen(this.creditsScreen!)
    });

    this.settingsScreen = new SettingsScreen(() => this.hideSettings());
    this.loadScreen = new LoadGameScreen(
      () => this.hideLoadScreen(),
      (slot) => this.loadGame(slot),
      { onSave: (slotId) => void this.saveToSlotFromUI(slotId) }
    );

    this.pauseMenu = new PauseMenu({
      onResume: () => this.resumeGame(),
      onSave: () => this.showSaveScreen(),
      onLoad: () => this.showLoadScreen(),
      onJournal: () => this.showJournal(),
      onInventory: () => this.showInventory(),
      onBoard: () => this.openEvidenceBoard(),
      onSettings: () => this.showSettings(),
      onControls: () => showControlsHint('manual'),
      onMainMenu: () => this.showMainMenu()
    });

    this.hud = new HUD();
    // Takarir suara: setiap suara yang diputar bisa diberi teks singkat dan
    // penunjuk arah relatif kamera (lihat showSoundCaption).
    audioManager.onCaption((key, position) => this.showSoundCaption(key, position));
    this.daySummary = new DaySummaryScreen(() => this.hideDaySummary());

    this.journalScreen = new JournalScreen(() => this.hideJournal());
    this.inventoryScreen = new InventoryScreen(() => this.returnFromOverlay());
    this.evidenceBoard = new EvidenceBoardScreen(
      () => this.hideEvidenceBoard(),
      (connections) => this.submitEvidenceBoard(connections),
      (deduction) => this.handleDeduction(deduction)
    );

    this.phoneScreen = new PhoneScreen(
      () => this.hidePhone(),
      (index) => {
        const photos = [...gameState.get('photos')];
        if (index < 0 || index >= photos.length) return;
        photos.splice(index, 1);
        gameState.set('photos', photos);
        this.phoneScreen?.setPhotos(photos);
      }
    );
    this.dialogScreen = new DialogScreen(() => this.hideDialog());
    this.galleryScreen = new GalleryScreen(() => this.hideGallery());
    this.creditsScreen = new CreditsScreen(() => this.returnFromOverlay());
    this.chapterSelect = new ChapterSelectScreen(
      () => this.hideChapterSelect(),
      (chapterId) => this.selectChapter(chapterId)
    );
    this.puzzleScreen = new PuzzleScreen();
    this.qteScreen = new QteScreen();

    this.endingScreen = new EndingScreen(
      () => this.showMainMenu(),
      () => this.showGallery(),
      () => this.newGame()
    );
    this.prologueScreen = new PrologueScreen(() => this.endPrologue());
  }

  private setupEventListeners(): void {
    // Versi service worker baru terpasang: beri tahu pemain, jangan reload
    // paksa di tengah permainan. Event bisa datang sebelum main dimuat,
    // jadi status awal diperiksa juga.
    window.addEventListener('sw:updateReady', () => this.notifyUpdateAvailable());
    if (isUpdateReady()) this.notifyUpdateAvailable();
    // Autosave per bab: chapter manager hanya memicu event ini; penulisan
    // state penuh (bab + naskah + jurnal + inventori) dilakukan di sini supaya
    // hasilnya selalu bisa dilanjutkan, lengkap dengan indikator singkat.
    eventBus.on('save:auto', () => { void this.performAutoSave(); });
    eventBus.on<{ text?: unknown }>('hud:objective', (data) => {
      if (data && typeof data.text === 'string') {
        this.hud?.setObjective(t(data.text));
        // Label mengambang pada penanda `goalFor` selalu menampilkan objektif
        // yang sedang berlaku, jadi ikut diperbarui setiap kali berganti.
        this.refreshGoalLabels(data.text);
      }
    });
    eventBus.on<{ show?: unknown; text?: unknown; goal?: unknown }>('hud:interactionPrompt', (data) => {
      if (!data) return;
      this.hud?.setInteractionPrompt(
        data.show ? t(String(data.text)) : '',
        !!data.show,
        !!data.goal
      );
    });
    eventBus.on('ui:openJournal', () => this.showJournal());
    eventBus.on('ui:openSettings', () => this.showSettings());
    eventBus.on('ui:openEvidenceBoard', () => this.openEvidenceBoard());
    // Tombol kontrol layar sentuh (HUD). Memakai penjaga yang sama persis
    // dengan pintasan keyboard supaya tidak ada jalur alternatif yang bisa
    // membuka overlay saat dialog/teka-teki sedang menutup layar.
    eventBus.on<{ action?: unknown }>('hud:touchAction', (data) => {
      const action = String(data?.action ?? '');
      const playing = this.gameState === 'playing';
      if (action === 'run') {
        // Sakelar lari diizinkan di luar dialog (gerak bebas saat bermain).
        if (playing && !gameState.get('inDialog')) {
          this.hud?.setTouchRunActive(inputManager.toggleTouchRun());
        }
        return;
      }
      if (action === 'pause') {
        if (playing && !gameState.get('inDialog') && !this.isModalOpen()) this.pauseGame();
        return;
      }
      if (!playing || gameState.get('inDialog') || this.isModalOpen()) return;
      switch (action) {
        case 'journal':
          this.showJournal();
          break;
        case 'phone':
          this.showPhone();
          break;
        case 'inventory':
          // Tombol yang sama membuka dan menutup, seperti pintasan I.
          if (this.isInventoryOpen()) this.hideInventory();
          else this.showInventory();
          break;
        case 'flashlight':
          eventBus.emit('phone:flashlight', { on: !phoneManager.getFlashlightState().on });
          break;
        case 'interact':
          inputManager.queueInteract();
          break;
      }
    });
    eventBus.on<{ id?: unknown }>('achievement:unlocked', (data) => {
      if (data && typeof data.id === 'string') this.showAchievementToast(data.id);
    });
    eventBus.on('ui:incomingCall', () => this.showPhone());
    eventBus.on('ui:openPhone', () => this.showPhone());
    eventBus.on<{ on?: unknown }>('player:flashlight', (data) => this.setFlashlight(!!data.on));
    eventBus.on<{ pos: [number, number, number]; yaw?: number }>('player:teleport', (data) => this.fpsController?.teleport(new THREE.Vector3(...data.pos), data.yaw));
    eventBus.on<{ kind?: string; duration?: number; eyeHeight?: number; pitch?: number }>('camera:anim', (data) => {
      this.fpsController?.startViewAnim({
        kind: data?.kind,
        duration: data?.duration,
        eyeHeight: data?.eyeHeight,
        pitch: data?.pitch
      });
    });
    eventBus.on<{ chapterId: string }>('chapter:complete', (data) => this.completeChapter(data.chapterId));
    eventBus.on<{ id: string; config: PuzzleConfig }>('puzzle:start', (data) => this.startPuzzle(data.id, data.config));
    // Barang baru masuk inventaris: konfirmasi singkat lewat toast, supaya
    // pemain tahu benda puzzle barusan masuk tas. Prop benda di dunia 3D ikut
    // mengecil dan hilang (animasi pickup), penanda menyelanya ikut padam.
    eventBus.on<{ id?: unknown }>('inventory:added', (data) => {
      if (!data || typeof data.id !== 'string') return;
      const key = `item.${data.id}.name`;
      const name = i18n.hasKey(key) ? t(key) : data.id;
      this.showToast(t('inventory.baru'), name);
      this.hideLootedProp(data.id, true);
      this.syncHotbar();
      // Barang baru bisa membuka tombol kontekstual (mis. senter = F).
      this.refreshKeyHints();
    });
    // Puzzle dibatalkan pemain (tombol Batal / Esc): tutup layar teka-teki
    // tanpa solve maupun skip: timer berhenti di hide(), interaktif yang sama
    // bisa membuka ulang puzzle nanti, tidak ada progres yang hilang.
    eventBus.on('puzzle:cancelled', () => {
      const el = this.puzzleScreen?.element;
      if (el && el.getClientRects().length > 0) this.returnFromOverlay();
    });
    // Senter ditolak karena barangnya belum ada: beri tahu caranya.
    eventBus.on('flashlight:missing', () => {
      this.showToast(t('inventory.title'), t('inventory.noSenter'));
    });
    eventBus.on<{ ending: string }>('ending:reached', (data) => this.showEnding(data.ending));
    eventBus.on<ChaseStartData>('chase:start', (data) => {
      // onEnter bab dipanggil SEBELUM SCENE_LOAD_COMPLETE membangun scene.
      // Tanpa antrean ini perintah startChase di onEnter hilang begitu saja.
      if (!this.builtScene) {
        this.pendingChase = { ...(data ?? {}) };
        return;
      }
      this.chaseDirector?.start(this.builtScene.group, data ?? {});
    });
    eventBus.on('chase:stop', () => {
      this.pendingChase = null;
      this.chaseDirector?.stop();
    });
    eventBus.on<{ id: string }>('patrol:start', (data) => {
      if (this.builtScene) this.stealthDirector?.startPatrol(data?.id ?? '', this.builtScene.group);
    });
    eventBus.on<{ id: string }>('patrol:stop', (data) => {
      this.stealthDirector?.stopPatrol(data?.id ?? '');
    });
    eventBus.on<{ id: string; enabled: boolean }>('hidezone:set', (data) => {
      if (data?.id) this.stealthDirector?.setHideZone(data.id, !!data.enabled);
    });
    eventBus.on<{ pos?: [number, number, number]; radius?: number }>('stealth:noise', (data) => {
      const pos = data?.pos ?? [0, 0, 0];
      this.stealthDirector?.makeNoise(pos[0], pos[2], data?.radius ?? 6);
      audioManager.playProcedural('static', { category: 'sfx', volume: 0.25 });
    });
    eventBus.on('stealth:warned', () => {
      this.hud?.flashHorror(0.35, 500);
      audioManager.playProcedural('blip', { category: 'sfx', volume: 0.18 });
    });
    eventBus.on('stealth:spotted', () => {
      this.hud?.flashHorror(0.6, 900);
      audioManager.playProcedural('whisper', { category: 'ambience', volume: 0.28 });
    });
    eventBus.on<{ id: string }>('craft:run', (data) => {
      if (data?.id && this.craftingDirector?.craft(data.id)) {
        achievementManager.unlock('craft_first');
      }
    });
    eventBus.on<{ id: string }>('echo:give', (data) => {
      if (!data?.id) return;
      gameState.setEcho(data.id, true);
      achievementManager.unlock('echo_first');
      this.refreshPhoneEchoes();
    });
    eventBus.on<{ key?: string; timeoutMs?: number }>('qte:request', (data) => {
      if (!this.qteScreen) return;
      this.qteActive = true;
      void this.qteScreen.present(data?.key ?? 'KeyE', data?.timeoutMs ?? 2500).then(success => {
        this.qteActive = false;
        eventBus.emit('qte:done', { success });
      });
    });
    eventBus.on<{ remaster: boolean }>('engine:qualityTier', (data) => {
      if (this.flashlight) this.flashlight.castShadow = !!data?.remaster;
      this.syncFlashlightCone();
    });
    eventBus.on('phone:capture', () => this.capturePhoto());
    eventBus.on<{ message: PhoneMessage }>('ui:phoneMessage', (data) => {
      if (data?.message) {
        this.phoneScreen?.addMessage(data.message);
        this.showToast(t('phone.title'), data.message.text ?? '', 3500);
      }
    });
    eventBus.on('engine:contextLost', () => {      this.showToast(t('ui.contextLost'), t('ui.contextLostDesc'), 8000);
    });
    eventBus.on('engine:contextRestored', () => {
      this.showToast(t('ui.contextRestored'), t('ui.contextRestoredDesc'), 4000);
      // Hanya lanjut otomatis bila pemain memang sedang bermain dan tidak
      // sedang membuka overlay atau dialog.
      if (this.gameState === 'playing' && !this.overlayActive && !gameState.get('inDialog')) {
        this.engine?.start();
      }
    });
    eventBus.on<{ preset?: unknown; transition?: number }>('lighting:preset', (data) => {
      if (data && typeof data.preset === 'string') {
        this.lighting?.applyPreset(data.preset, data.transition || 0);
        this.maybeDarkHint(data.preset);
      }
    });
    eventBus.on(GameEvents.SCENE_LOAD_START, () => {
      // Bab sedang berpindah: buang target interaksi lama supaya pemain tidak
      // bisa memicu dialog bab sebelumnya selama transisi.
      this.pendingChase = null;
      this.chaseDirector?.stop();
      interactionManager.clear();
      interactionManager.setEnabled(false);
      this.hud?.setInteractionPrompt('', false);
      // Titik menghadap lawan bicara juga basi setelah pindah scene.
      this.dialogFaceTarget = null;
      // Petunjuk gelap diperbolehkan muncul lagi di scene berikutnya.
      this.darkHintShown = false;
    });
    eventBus.on(GameEvents.SCENE_LOAD_COMPLETE, () => {
      this.buildSceneForCurrentChapter();
      // Sinkron visual laci dengan naskah bab: chestOfDrawers selalu lahir
      // tertutup, jadi bab yang sudah mengambil isinya perlu langsung terbuka
      // tanpa animasi (auto-play masuk-keluar scene berulang).
      this.syncDrawerState();
      // Hotbar ikut disegarkan: impor simpanan memulihkan inventaris tanpa
      // mengeluarkan event, dan penanda barang yang sudah diambil disinkronkan
      // oleh registerInteractables().
      this.syncHotbar();
      this.refreshKeyHints();
      this.announceSchedule();
      // Aktifkan lagi interaksi; kalau tidak, permainan tetap nonaktif sampai
      // frame berikutnya (dan tidak ada frame sama sekali bila tab tersembunyi).
      interactionManager.setEnabled(!this.overlayActive && !gameState.get('inDialog'));
      // Rekap "Sebelumnya" baru ditampilkan setelah scene siap, supaya toast
      // tidak tertutup kartu bab atau hilang saat transisi.
      this.showContinueRecap();
    });
    // Interaktif naskah dipakai (baik oleh pemain maupun penggerak otomatis):
    // pintu scene di dekat titik itu ikut terbuka: pintu depan berayun saat
    // seseorang "keluar rumah", bukan membuka dialog di balik daun yang buntu.
    eventBus.on<{ id?: unknown }>('interactable:used', (data) => {
      if (data && typeof data.id === 'string') this.openDoorForUse(data.id);
      // Telusuri laci setelah isinya diambil: senter baru hilang dari bak di
      // momen pemain memeriksanya: konsisten dengan dialog "laci kosong",
      // sementara sebelum itu pemain masih bisa melihat barangnya di dalam
      // laci yang terbuka (bayangan janji "senter di dalam menunggu").
      if (data && data.id === 'laci' && gameState.hasInventory('senter')) {
        setDrawerSenterVisible(false);
      }
      // Catatan: penanda tujuan TIDAK dimatikan saat dipakai. Ia hanya tampil
      // selama objektifnya aktif (goalFor), jadi checklist seperti 3 benda wajib
      // di b01 tetap menyala sampai objektif berpindah.
    });
    // Laci ruang tengah hanya meluncur terbuka setelah kunci angka dipecahkan
    // (b01: dial 0705 dari jam dinding; b04: dial kwitansi): persis seperti
    // narasinya: "kunci sudah terpasang, tapi tutupnya dijaga empat angka".
    eventBus.on<{ id?: unknown }>('puzzle:solved', (data) => {
      if (!data || typeof data.id !== 'string') return;
      const chapter = gameState.get('currentChapter');
      const fromDrawer = (chapter === 'b01' && data.id === 'b01_laci') ||
        (chapter === 'b04' && data.id === 'p1');
      if (fromDrawer) setDrawerOpen(true);
    });
    eventBus.on<{ speaker?: string; text?: string; choices?: unknown[] }>(GameEvents.DIALOG_START, (data) => {
      // Dialog TIDAK melepas kunci kursor lagi: seluruh kontrol dialog memakai
      // keyboard (Spasi lanjut, Esc lewati, W/S + Spasi memilih, 1-4 langsung,
      // H riwayat, P auto-play). Kursor tetap terkunci supaya kamera tidak
      // mendadak bebas saat narasi berjalan; rekam keadaannya untuk kunci ulang.
      this.dialogPointerWasLocked = inputManager.isPointerLocked();
      interactionManager.setEnabled(false);
      this.hud?.setInteractionPrompt('', false);
      this.refreshPointerHint();
      this.faceSpeakerIfNeeded(data);
    });
    eventBus.on(GameEvents.DIALOG_END, () => {
      interactionManager.setEnabled(!this.overlayActive && !gameState.get('inDialog'));
      // Kunci ulang kursor hanya kalau saat dialog dimulai kuncinya masih
      // terpasang: kalau pemain sengaja membuka kursor (tombol `), biarkan.
      if (this.dialogPointerWasLocked) {
        inputManager.requestPointerLockIfActivated();
        this.dialogPointerWasLocked = false;
      }
      this.refreshPointerHint();
    });
    eventBus.on<{ deltaTime: number }>('engine:update', (data) => this.updateGameSystems(data.deltaTime));

    // Percikan horor dari TensionDirector sebelumnya menguap begitu saja
    // karena tidak ada pendengar. Sekarang diterjemahkan jadi umpan balik
    // visual singkat di HUD supaya tegangan terasa oleh pemain.
    eventBus.on<{ text?: unknown }>('ui:sensoryText', (data) => {
      if (data && typeof data.text === 'string') this.hud?.showSensoryText(data.text);
    });
    eventBus.on<{ duration?: number }>('horror:flicker', (data) => {
      const duration = data?.duration || 900;
      this.hud?.flashHorror(0.55, duration);
      // Lampu benar-benar berkedip, bukan hanya vignette HUD. Horor lembut
      // memakai kerlipan pelan supaya tidak mengejutkan pemain peka.
      const soft = settingsManager.get('accessibility').softHorror;
      this.lighting?.flicker(duration, soft ? 0.3 : 0.8);
      this.fpsController?.addShake(soft ? 0.12 : 0.3);
    });
    eventBus.on<{ duration?: number }>('horror:breath', (data) => {
      this.hud?.flashHorror(0.8, data?.duration || 1200);
      this.fpsController?.addShake(0.45);
      audioManager.playProcedural('breath', {
        category: 'ambience', volume: 0.3, spatial: true,
        position: this.relativeToHead(0.7, -0.35, -0.05)
      });
    });
    eventBus.on<{ duration?: number }>('horror:temperature', (data) => this.hud?.flashHorror(0.4, data?.duration || 1500));
    eventBus.on<{ duration?: number }>('horror:jumpscare', (data) => {
      this.hud?.flashHorror(1, Math.min(data?.duration || 700, 900));
      this.fpsController?.addShake(1);
    });
    eventBus.on<{ text?: unknown; duration?: number }>('horror:whisper', (data) => {
      if (data && typeof data.text === 'string') {
        this.hud?.showSensoryText(data.text, data.duration || 4000);
      }
      this.hud?.flashHorror(0.35, 700);
      // Bisikan dari samping kanan kepala: arah terasa salah dan dekat.
      audioManager.playProcedural('whisper', {
        category: 'ambience', volume: 0.3, spatial: true,
        position: this.relativeToHead(0.5, 1.1, 0.1)
      });
      this.fpsController?.addShake(0.2);
    });
    eventBus.on('horror:shadow', () => {
      this.hud?.flashHorror(0.45, 800);
      this.fpsController?.addShake(0.35);
    });
    eventBus.on('horror:footsteps', () => {
      this.hud?.flashHorror(0.3, 700);
      // Tiga langkah mendekat dari belakang, masing-masing lebih dekat dan
      // lebih keras, diputar berurutan tiap 0,9 detik selama durasi peristiwa.
      // Posisi dihitung ulang tiap pemutaran karena pemain bisa bergerak di
      // sela jeda tersebut.
      const approach = [5.5, 3.6, 2.0];
      approach.forEach((back, i) => {
        window.setTimeout(() => {
          if (this.gameState !== 'playing') return;
          audioManager.playProcedural('footstep', {
            category: 'sfx', volume: 0.35 + i * 0.1, spatial: true,
            position: this.relativeToHead(back, 0.3 - i * 0.15, -1.5)
          });
          this.fpsController?.addShake(0.12 + i * 0.06);
        }, i * 900);
      });
    });
    eventBus.on('horror:door', () => {
      this.hud?.flashHorror(0.35, 700);
      this.fpsController?.addShake(0.2);
    });

    // Kamera desktop hanya bergerak saat pointer terkunci; beri petunjuk bila
    // kuncinya lepas (Esc, alt-tab, klik di luar canvas, dst).
    this.offPointerLockChange = inputManager.onPointerLockChange((locked) => {
      this.pointerLocked = locked;
      this.refreshPointerHint();
    });
    window.addEventListener('keydown', this.boundHandleGlobalKeys);
    // Setelan DOM (petunjuk tombol, skala teks, kontras, latar teks) ikut
    // merespons perubahan pemain di Pengaturan tanpa memuat ulang permainan.
    this.offSettings = settingsManager.subscribe(() => {
      this.refreshKeyHints();
      this.applyDomSettings();
      // Aksesibilitas bisa dinyalakan di tengah kejaran: bayang harus segera
      // hilang, bukan menunggu bab berikutnya atau op stopChase dari naskah.
      const access = settingsManager.get('accessibility');
      if (access.narrativeMode || access.softHorror) {
        this.pendingChase = null;
        this.chaseDirector?.stop();
      }
    });
    this.applyDomSettings();
  }

  /**
   * Terapkan setelan yang berwujud di DOM: skala ukuran teks, latar kotak
   * dialog, kontras tinggi, dan palet ramah buta warna. Semua lewat kelas/var
   * di <html> supaya CSS murni yang menerapkannya.
   */
  private applyDomSettings(): void {
    const text = settingsManager.get('text');
    const acc = settingsManager.get('accessibility');
    const root = document.documentElement;
    const scale = Math.max(0.85, Math.min(1.6, text.fontSize / 16));
    root.style.setProperty('--text-scale', String(scale));
    root.classList.toggle('no-text-bg', !text.textBackground);
    root.classList.toggle('high-contrast', !!acc.highContrast);
    root.classList.toggle('cb-friendly', !!acc.colorBlindFriendly || acc.colorVision === 'deuteranopia');
    root.classList.toggle('cb-protanopia', acc.colorVision === 'protanopia');
    root.classList.toggle('cb-tritanopia', acc.colorVision === 'tritanopia');
    root.classList.toggle('reduce-motion', !!acc.reduceMotion);
    // Skala UI: dikompensasi CSS (zoom + ukuran 1/zoom) supaya tepi viewport
    // tetap pas. Batasi 0.85-1.4 karena nilai ekstrem membuat tombol kecil
    // atau layout layar penuh terpotong.
    const uiScale = Math.max(0.85, Math.min(1.4, acc.uiScale || 1));
    root.style.setProperty('--ui-scale', String(uiScale));
  }

  /**
   * Petunjuk senter di tempat gelap: sekali per scene, hanya kalau pemain
   * sudah punya senter dan senter sedang mati. Memakai kanal teks sensory
   * supaya terbaca di tengah layar tanpa menutupi permainan.
   */
  private maybeDarkHint(preset: string): void {
    if (this.darkHintShown) return;
    const dark = preset === 'malam_rumah' || preset === 'hutan_malam' || preset === 'teror';
    if (!dark) return;
    if (!gameState.hasInventory('senter')) return;
    if (phoneManager.getFlashlightState().on) return;
    this.darkHintShown = true;
    // Senter di sentuh dinyalakan lewat tombol, bukan tombol F.
    this.hud?.showSensoryText(
      t(this.isCoarsePointer() ? 'ui.darkHintTouch' : 'ui.darkHint'), 5000);
  }

  /**
   * Petunjuk tombol kontekstual di HUD: hanya tombol yang benar-benar bisa
   * dipakai saat itu (F senter hanya tampil setelah barangnya ada). Bisa
   * dimatikan lewat Pengaturan > Kontrol > "Tampilkan petunjuk tombol".
   */
  private refreshKeyHints(): void {
    if (this.gameState !== 'playing') {
      this.hud?.setKeyHints(null);
      return;
    }
    if (!settingsManager.get('controls').showKeyHints) {
      this.hud?.setKeyHints(null);
      return;
    }
    // Layar sentuh: label keyboard (E/Q/I/Tab) tidak ada artinya dan hanya
    // membanjiri layar sempit. Kendali setara tersedia lewat tombol sentuh.
    if (this.isCoarsePointer()) {
      this.hud?.setKeyHints(null);
      return;
    }
    const items = [
      { key: 'E', label: t('ui.keys.interact') },
      { key: 'Q', label: t('ui.keys.phone') },
      { key: 'I', label: t('ui.keys.inventory') },
      { key: 'Tab', label: t('ui.keys.journal') },
      { key: '`', label: t('ui.keys.lock') },
      { key: 'Esc', label: t('ui.keys.pause') }
    ];
    if (gameState.hasInventory('senter')) items.unshift({ key: 'F', label: t('ui.keys.flashlight') });
    this.hud?.setKeyHints(items);
  }

  private coarsePointer: MediaQueryList | null = null;
  /** Apakah kunci kursor masih terpasang saat dialog terakhir dimulai. */
  private dialogPointerWasLocked = false;
  /** Petunjuk "gelap, pakai senter" hanya muncul sekali per scene. */
  private darkHintShown = false;

  private refreshPointerHint(): void {
    // Satu sumber keadaan "apakah permainan sedang menelan input menoleh".
    // Delta yang terkumpul saat overlay menutup layar harus dibuang, bukan
    // ditumpuk dan dilepas sekaligus begitu overlay ditutup.
    const active = this.gameState === 'playing'
      && !this.overlayActive
      && !gameState.get('inDialog')
      && !gameState.get('inPuzzle');
    inputManager.setLookEnabled(active);

    // MediaQueryList dibuat sekali; properti .matches-nya ikut berubah bila
    // perangkat berpindah mouse <-> sentuh, tanpa membuat objek baru tiap frame.
    const coarse = this.isCoarsePointer();
    const show = !coarse && !this.pointerLocked && active;
    this.hud?.setPointerHint(show);
    // Tombol aksi layar sentuh: hanya saat benar-benar bermain dan tidak ada
    // overlay/dialog yang menutup layar (penjaga sama dengan pointer-hint).
    this.hud?.setTouchControlsVisible(coarse && active);
  }

  /**
   * Apakah perangkat memakai penunjuk kasar (sentuh). MediaQueryList dibuat
   * sekali lalu dipakai ulang: .matches-nya ikut berubah bila perangkat
   * berpindah mouse <-> sentuh, jadi tidak perlu membuat objek baru tiap frame.
   */
  private isCoarsePointer(): boolean {
    if (!this.coarsePointer && typeof matchMedia === 'function') {
      this.coarsePointer = matchMedia('(pointer: coarse)');
    }
    return !!this.coarsePointer?.matches;
  }

  private startBootSequence(): void {
    this.gameState = 'boot';
    const accepted = localStorage.getItem('contentWarningAccepted');
    if (!accepted) {
      this.showScreen(this.bootScreen!);
      return;
    }
    // Bahasa sudah pernah dipilih pada sesi sebelumnya: langsung ke menu.
    // Tanpa ini pemain disuruh memilih bahasa lagi setiap kali membuka game
    // padahal pilihannya sudah tersimpan di pengaturan.
    if (localStorage.getItem('languageChosen')) {
      this.showMainMenu();
      return;
    }
    this.showLanguageScreen();
  }

  private showLanguageScreen(): void {
    this.gameState = 'language';
    this.showScreen(this.languageScreen!);
  }

  private showMainMenu(): void {
    // Mode demo: menu dilewati sekali, langsung masuk bab demo.
    if (this.demoConfig && !this.demo) {
      void this.startDemo(this.demoConfig);
      return;
    }
    this.gameState = 'menu';
    this.overlayActive = false;
    // Quitting from the pause menu has to actually tear gameplay down, otherwise
    // the 3D scene keeps rendering (and chapter ambience keeps looping) behind
    // the menu for as long as the tab stays open.
    this.engine?.stop();
    inputManager.exitPointerLock();
    inputManager.setLookEnabled(false);
    interactionManager.setEnabled(false);
    this.hud?.setPointerHint(false);
    this.hud?.setInteractionPrompt('', false);
    audioManager.stopAll();
    this.mainMenu?.refresh();
    this.showScreen(this.mainMenu!);
  }

  /** Mulai sesi demo: bab dari konfigurasi, hitung mundur, tanpa menulis save. */
  private async startDemo(config: DemoConfig): Promise<void> {
    gameState.reset();
    this.demo = { config, remaining: config.minutes * 60, lastShown: -1, ended: false };
    await this.startChapter(config.chapter);
    if (!this.demo) return;
    if (gameState.get('currentChapter') !== config.chapter) {
      // Bab demo tidak bisa dimuat: jangan biarkan timer berjalan di menu.
      this.demo = null;
      this.demoConfig = null;
      this.hud?.setDemoTimer(null);
      return;
    }
    this.hud?.setDemoTimer(formatCountdown(Math.ceil(this.demo.remaining)));
  }

  /** Hitung mundur demo; dipanggil tiap frame selama bermain. */
  private updateDemoClock(deltaTime: number): void {
    const demo = this.demo;
    if (!demo || demo.ended) return;
    demo.remaining -= deltaTime;
    const seconds = Math.max(0, Math.ceil(demo.remaining));
    if (seconds !== demo.lastShown) {
      demo.lastShown = seconds;
      this.hud?.setDemoTimer(formatCountdown(seconds));
    }
    if (demo.remaining <= 0) this.endDemo();
  }

  /**
   * Waktu demo habis: permainan dihentikan lalu halaman dimuat ulang otomatis
   * (URL ?demo=1 tetap ada, jadi demo kembali ke awal untuk pengunjung
   * berikutnya). Save tidak pernah ditulis selama demo.
   */
  private endDemo(): void {
    const demo = this.demo;
    if (!demo || demo.ended) return;
    demo.ended = true;
    this.demoConfig = null;
    this.hud?.setDemoTimer(null);
    this.engine?.stop();
    audioManager.stopAll();
    this.showToast(t('demo.title'), t('demo.finished'), 6000);
    window.setTimeout(() => location.reload(), 6500);
  }

  /** Warga yang terjadwal di scene ini disapa lewat teks sensorik singkat. */
  private announceSchedule(): void {
    const sceneId = gameState.get('location').sceneId;
    const jam = gameState.get('jam');
    const entry = this.schedules.find(s => s.scene === sceneId && isWithinHours(jam, s.from, s.to));
    if (entry) this.hud?.showSensoryText(t(entry.labelKey), 4000);
  }

  private async newGame(): Promise<void> {
    gameState.reset();
    // Jangan tulis autosave di sini: state masih tanpa bab, dan autosave begitu
    // akan menimpa progres lama sekaligus membuat "Lanjutkan" memuat dunia
    // kosong. Autosave pertama ditulis saat bab pertama dimulai.
    this.gameState = 'prologue';
    this.showScreen(this.prologueScreen!);
  }

  private async newGamePlus(): Promise<void> {
    const current = gameState.getState();
    let variables = { ...current.variables };
    let echo = { ...current.echo };
    let endingsUnlocked = endingsProfile.getAll();
    if (current.endingsUnlocked.length === 0) {
      // Sesudah reload state sesi kosong: ambil keputusan dari save tamat
      // terakhir supaya NG+ tetap membawa pengalaman, bukan mulai dari nol.
      const saves = await saveManager.getAllSaves();
      const last = saves.find(s => s.data && (s.data.endingsUnlocked?.length ?? 0) > 0)?.data;
      if (last) {
        variables = { ...variables, ...last.vars };
        echo = { ...last.echo };
        endingsUnlocked = [...new Set([...endingsUnlocked, ...last.endingsUnlocked])];
      }
    } else {
      endingsUnlocked = [...new Set([...endingsUnlocked, ...current.endingsUnlocked])];
    }
    // New Game Plus membawa keputusan lama, bukan inventaris atau clue:
    // pemain mengulang cerita dengan pengalaman, bukan dengan barang jadi.
    await this.newGame();
    gameState.update({ variables, echo, endingsUnlocked, newGamePlus: true });
    this.showToast(t('menu.ngPlus'), t('menu.ngPlusDesc'), 3500);
  }

  private async endPrologue(): Promise<void> {
    await this.startChapter('b01');
  }

  private async continueGame(): Promise<void> {
    // Sumber yang sama dengan label tombol di menu utama.
    const latest = await saveManager.getContinueSave();
    if (latest?.data) {
      // Rekap dihitung dari payload sebelum dimuat: sesudahnya jurnal dan
      // objektif sudah menyatu dengan state sesi baru.
      this.pendingRecap = buildContinueRecap(latest.data as unknown as Record<string, unknown>, Date.now());
      await this.loadSaveData(latest.data);
    } else {
      await this.newGame();
    }
  }

  private showLoadScreen(): void {
    this.loadScreen?.setMode('load');
    this.loadScreen?.refresh();
    this.showScreen(this.loadScreen!);
  }

  private showSaveScreen(): void {
    this.loadScreen?.setMode('save');
    this.loadScreen?.refresh();
    this.showScreen(this.loadScreen!);
  }

  private async saveToSlotFromUI(slotId: string): Promise<void> {
    if (this.demo) {
      this.showToast(t('demo.title'), t('demo.noSave'), 3000);
      return;
    }
    await this.saveFlow?.saveToSlot(slotId);
  }

  private showSettings(): void {
    this.showScreen(this.settingsScreen!);
  }

  private hideSettings(): void {
    this.returnFromOverlay();
  }

  private hideLoadScreen(): void {
    this.returnFromOverlay();
  }

  private async loadGame(slot: SaveSlot): Promise<void> {
    if (slot.data) await this.loadSaveData(slot.data);
  }

  private async loadSaveData(data: LoadedSaveData): Promise<void> {
    await this.saveFlow?.load(data);
  }

  /** Autosave per bab (awal & akhir): state penuh ke slot `autosave`. */
  private async performAutoSave(): Promise<void> {
    // Mode demo tidak menulis save: progres pemain asli di perangkat ini
    // tidak boleh tertimpa oleh sesi lomba.
    if (this.demo) return;
    await this.saveFlow?.autoSave();
  }

  /** Generic transient toast (save confirmations, warnings, …). */
  private showToast(label: string, message: string, durationMs = 3000): void {
    this.toastQueue.push({ label, message, durationMs });
    this.pumpToastQueue();
  }

  private readonly toastQueue: Array<{ label: string; message: string; durationMs: number }> = [];
  private toastActive = false;
  /** Rekap "Sebelumnya" yang menunggu scene pertama selesai dimuat. */
  private pendingRecap: ContinueRecap | null = null;

  /**
   * Tampilkan rekap sekali sesudah Lanjutkan dari save lama: objektif dan tiga
   * petunjuk terakhir, supaya pemain ingat sedang di mana tanpa membuka jurnal.
   */
  private showContinueRecap(): void {
    const recap = this.pendingRecap;
    if (!recap) return;
    this.pendingRecap = null;
    const lines = [
      ...(recap.objective ? [`${t('ui.recapObjective')}: ${recap.objective}`] : []),
      ...recap.notes.map(note => `- ${note}`)
    ];
    this.showToast(t('ui.recapTitle'), lines.join('\n'), 9000);
  }

  /** Satu toast dalam sekali jalan: pesan tidak pernah bertumpuk di layar. */
  private pumpToastQueue(): void {
    if (this.toastActive) return;
    const next = this.toastQueue.shift();
    if (!next) return;
    this.toastActive = true;
    const toast = document.createElement('div');
    toast.className = 'achievement-toast save-toast';
    const labelEl = document.createElement('div');
    labelEl.className = 'achievement-toast-label';
    labelEl.textContent = next.label;
    const msgEl = document.createElement('div');
    msgEl.className = 'achievement-toast-name';
    msgEl.textContent = next.message;
    toast.append(labelEl, msgEl);
    document.body.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
      this.toastActive = false;
      this.pumpToastQueue();
    }, next.durationMs);
  }

  private exitGame(): void {
    void confirmAction(t('ui.exitConfirm'), {
      title: t('ui.quit'),
      confirmLabel: t('ui.yes'),
      cancelLabel: t('ui.no')
    }).then(ok => {
      if (!ok) return;
      window.close();
      // Browsers refuse window.close() for tabs they did not open themselves, so
      // tell the player how to leave instead of silently doing nothing.
      window.setTimeout(() => {
        if (!window.closed) this.showToast(t('ui.quit'), t('ui.exitFallback'), 6000);
      }, 400);
    });
  }

  private showGallery(): void {
    this.galleryScreen?.setEndings(this.getEndingGalleryData());
    this.showScreen(this.galleryScreen!);
  }

  private hideGallery(): void {
    this.showMainMenu();
  }

  private getEndingGalleryData(): EndingData[] {
    const endings = endingManager.getAllEndings();
    return endings.map(e => ({
      id: e.id,
      name: e.name,
      description: e.description,
      unlocked: gameState.hasEnding(e.id),
      requirements: e.requirements,
      playthroughDate: undefined,
      stats: undefined
    }));
  }

  private async startChapter(chapterId: string): Promise<void> {
    // Layar diredupkan dulu supaya pindah tempat tidak terasa "loncat":
    // pemain melihat hitam sejenak, lalu kartu babak muncul di atasnya.
    await TransitionLayer.fadeOut(450);
    await scriptRunner.loadChapter(chapterId);
    if (gameState.get('currentChapter') !== chapterId) {
      // loadChapter menelan errornya sendiri; jangan masuk mode bermain tanpa
      // naskah (objektif basi, tanpa interaktif, chapterEnd memicu ending).
      console.error('[game] gagal memuat bab', chapterId);
      await TransitionLayer.fadeIn(600);
      // F-06: jangan kembali ke menu diam-diam. Pemain boleh mencoba lagi
      // (mis. fetch bab gagal sementara) atau kembali.
      const retry = await confirmAction(t('ui.loadFailed'), {
        title: t('ui.load'),
        confirmLabel: t('ui.retry'),
        cancelLabel: t('ui.back')
      });
      if (retry) {
        await this.startChapter(chapterId);
        return;
      }
      this.showMainMenu();
      return;
    }
    this.startPlaying();

    // Kartu judul bab: penanda bahwa babak lama sudah tuntas dan tempat baru
    // dimulai. Dilewati kalau baru saja menampilkan kartu "Babak Selesai"
    // supaya pemain tidak disuguhi dua kartu berturut-turut.
    if (!this.skipChapterIntroCard) {
      await this.showChapterIntroCard(chapterId);
    }
    this.skipChapterIntroCard = false;
    // Rangkaian `onSpawn` (animasi bangun b01) dijalankan di balik layar
    // hitam ini, bukan sesudah fade-in: pose merebah harus terjadi saat
    // layar masih gelap, dan startChapter tidak boleh menunggu dialog yang
    // justru menunggu pemain. Fire-and-forget; opDepth-nya yang menjaga
    // penggerak otomatis menunggu sampai pembuka tuntas.
    void scriptRunner.runPendingSpawnOps();
    await TransitionLayer.fadeIn(800);
  }

  /** Naskah + lokasi bab untuk kartu judul (fallback ke nama dari data). */
  private chapterDisplayTitle(chapterId: string): { title: string; subtitle: string } {
    const chapter = chapterManager.getChapters().find(c => c.id === chapterId);
    const titleKey = `${chapterId}.title`;
    const title = i18n.hasKey(titleKey) ? t(titleKey) : (chapter?.name ?? chapterId);
    const day = chapter?.hari ?? gameState.get('hari');
    const pov = (chapter?.pov ?? gameState.get('pov')).toUpperCase();
    return { title, subtitle: `${t('ui.day')} ${day} · ${pov}` };
  }

  private async showChapterIntroCard(chapterId: string): Promise<void> {
    const { title, subtitle } = this.chapterDisplayTitle(chapterId);
    await TransitionLayer.showChapterCard({
      kicker: t('ui.chapter'),
      title,
      subtitle,
      holdMs: 2000
    });
  }

  private startPlaying(): void {
    this.gameState = 'playing';
    this.hideAllScreens();
    this.overlayActive = false;
    this.hud?.show();
    this.updateDayIndicator();
    this.engine?.start();
    this.lastTime = performance.now();
    interactionManager.setEnabled(!gameState.get('inDialog'));
    inputManager.requestPointerLockIfActivated();
    this.refreshPointerHint();
    this.syncHotbar();
    this.refreshKeyHints();
    // Petunjuk tombol tampil sekali di awal permainan (non-modal, menutup
    // diri begitu pemain menekan tombol apa saja).
    maybeShowControlsOnce();
  }

  /**
   * Isi hotbar (baris kotak item di bawah layar) = inventaris sekarang.
   * Dipanggil saat masuk permainan, tiap ganti scene (impor simpan tidak
   * mengeluarkan event), dan tiap barang baru masuk.
   */
  private syncHotbar(): void {
    this.hud?.setHotbar(gameState.get('inventory') ?? []);
  }

  private updateDayIndicator(): void {
    const chapter = chapterManager.getChapters().find(c => c.id === gameState.get('currentChapter'));
    if (!chapter) return;
    const titleKey = `${chapter.id}.title`;
    const babak = i18n.hasKey(titleKey) ? t(titleKey) : chapter.name;
    this.hud?.setDayIndicator(gameState.get('hari'), babak, gameState.get('pov').toUpperCase());
  }

  private updateGameSystems(deltaTime: number): void {
    if (this.gameState !== 'playing') return;

    this.recoverStuckControlGate(deltaTime);
    // Dihitung ulang tiap frame dari state yang selalu ada di sini, supaya
    // "kamera tidak bisa menoleh" tidak pernah bisa tersangkut sampai ada
    // perubahan state yang lupa memanggilnya (geser kunci Esc, tutup dialog,
    // lalu lanjut berjalan). Murah: ketiga pemeriksaannya bawa early-return.
    this.refreshPointerHint();

    const busy = this.overlayActive || gameState.get('inDialog') || this.qteActive;
    interactionManager.setEnabled(!busy);
    this.updateDemoClock(deltaTime);

    // Animasi pandangan (bangun, menghadap lawan bicara) maju tanpa syarat:
    // momen itu justru terjadi saat dialog mengunci WASD dan menoleh.
    this.fpsController?.updateView(deltaTime);
    // Guncangan trauma dan roll menyeberang juga tanpa syarat: peristiwa
    // horor bisa terpicu di tengah dialog dan harus tetap meredap di sana.
    this.fpsController?.updateCameraFx(deltaTime);

    if (!busy) {
      this.fpsController?.update(deltaTime);
      if (inputManager.isJustPressed('interact')) {
        void interactionManager.interact();
      }
      interactionManager.update();
      // Retikel harus bereaksi terhadap target: pemain melihat titik tengah
      // berubah ketika ada benda yang bisa dijangkau dengan tombol interaksi.
      this.hud?.setCrosshairTarget(interactionManager.getCurrentTarget() !== null);
    } else {
      this.hud?.setCrosshairTarget(false);
    }

    this.particles?.update(deltaTime);
    this.lighting?.update(deltaTime);
    tensionDirector.update(deltaTime);
    const tensionNow = tensionDirector.getTension();
    // Musik meredup mengikuti tegangan: horor terasa lebih sunyi saat bahaya,
    // tanpa mengubah volume dasar dari Pengaturan. Diperiksa tiap 0,25 detik.
    this.musicDuckTimer += deltaTime;
    if (this.musicDuckTimer >= 0.25) {
      this.musicDuckTimer = 0;
      const level = 1 - tensionNow * 0.35;
      if (Math.abs(level - this.lastMusicLevel) > 0.03) {
        this.lastMusicLevel = level;
        audioManager.setCategoryVolume('music', settingsManager.get('audio').music * level);
      }
    }
    this.updatePerception(deltaTime, busy);
    this.updatePropPulse();
    // Figur warga bernapas, mengayun lengan, sesekali menoleh, dan saat
    // tegangan tinggi justru menatap pemain. Registri figure dibersihkan
    // tiap ganti scene oleh SceneFactory.build.
    this.engine?.camera?.getWorldPosition(_camWorldPos);
    this.engine?.camera?.getWorldDirection(_camWorldDir);
    if (!busy) this.chaseDirector?.update(deltaTime, _camWorldPos);
    this.stealthDirector?.update(deltaTime, {
      playerPosition: _camWorldPos,
      sceneId: gameState.get('location').sceneId,
      crouching: inputManager.getState().crouch,
      running: inputManager.isRunning(),
      inDialog: gameState.get('inDialog'),
      paused: busy
    });
    this.hud?.setDetection(this.stealthDirector?.getDetection() ?? 0, this.stealthDirector?.isHidden() ?? false);
    this.hud?.setStamina(this.fpsController?.getStamina() ?? 1);
    // Pendengar mengikuti kepala pemain: tanpa ini semua suara spasial
    // (bisikan, langkah di belakang, napas) dihitung relatif titik dunia (0,0,0)
    // dan terdengar arahnya salah dari layar mana pun pemain berdiri.
    audioManager.setListenerPosition(
      [_camWorldPos.x, _camWorldPos.y, _camWorldPos.z],
      [_camWorldDir.x, _camWorldDir.y, _camWorldDir.z, 0, 1, 0]
    );
    updateFigures(performance.now() / 1000, {
      tension: tensionNow,
      playerPos: { x: _camWorldPos.x, z: _camWorldPos.z }
    });
    // Tick dinamis scene: daun pintu yang berayun, awan yang melintas,
    // pohon yang menggoyang tajuk, burung yang menyeberang jendela.
    updateDynamics(performance.now() / 1000);
    // Cermin nurani: asap, tepi layar, dan bisikan bergeser mengikuti
    // keputusan cerita tanpa satu angka pun di layar.
    const storyVars = gameState.get('variables');
    const tone = conscienceTone(storyVars.nurani, storyVars.keyakinan);
    this.particles?.setFogOpacityScale(tone.smoke);
    // Lapisan "dunia di luar sana": suara jauh acak, gema 30 Hz, dan detak
    // jantung yang merapat saat tegangan tinggi.
    ambienceDirector.update(deltaTime, {
      quiet: busy || this.isAnyScreenVisible(),
      tension: tensionNow,
      conscience: tone.whisper
    });
    // Vignette/aberrasi/grain menebal mengikuti tegangan, dan tepi layar
    // menghangat mengikuti nurani.
    this.engine?.postProcess.setTension(tensionNow);
    this.engine?.postProcess.setConscience(tone.warmth);
  }

  /**
   * Takarir untuk suara yang membawa informasi gameplay. Arah dihitung dari
   * kamera ke posisi sumber suara, jadi pemain tahu dari mana langkah atau
   * bisikan datang tanpa harus mendengarnya.
   */
  private showSoundCaption(key: string, position?: [number, number, number]): void {
    if (!settingsManager.get('accessibility').captions) return;
    const localeKey = captionKeyFor(key);
    if (!localeKey) return;
    let direction: CaptionDirection | undefined;
    if (position && this.engine) {
      this.engine.camera.getWorldPosition(_camWorldPos);
      this.engine.camera.getWorldDirection(_camWorldDir);
      const fx = _camWorldDir.x;
      const fz = _camWorldDir.z;
      // Pandangan hampir vertikal: proyeksi XZ tidak stabil, lewati arah.
      if (Math.hypot(fx, fz) > 0.01) {
        direction = captionDirection(
          { x: fx, z: fz },
          { x: position[0] - _camWorldPos.x, z: position[2] - _camWorldPos.z }
        );
      }
    }
    this.hud?.showCaption(t(localeKey), direction);
  }

  private isAnyScreenVisible(): boolean {
    // querySelectorAll + getClientRects memaksa layout tiap frame. Keadaan
    // layar berubah karena aksi pemain, bukan tiap frame, jadi cukup diukur
    // ulang tiap 100 ms. Watchdog gerbang kontrol memakai nilai yang sama.
    const now = performance.now();
    if (now - this.lastScreenVisibilityCheck < 100) return this.screenVisibilityCache;
    this.lastScreenVisibilityCheck = now;
    this.screenVisibilityCache = Array.from(document.querySelectorAll<HTMLElement>('.screen'))
      .some(el => el.getClientRects().length > 0);
    return this.screenVisibilityCache;
  }

  /**
   * Posisi dunia relatif kepala pemain: `back` meter di belakang pandangan,
   * `side` meter ke kanan (negatif = kiri), `up` meter dari garis mata.
   * Semua suara horor spasial memakai ini supaya arahnya benar dari layar
   * mana pun dan dari orientasi pandangan apa pun pemain berdiri.
   */
  private relativeToHead(back: number, side: number, up: number): [number, number, number] {
    this.engine?.camera.getWorldPosition(_camWorldPos);
    this.engine?.camera.getWorldDirection(_camWorldDir);
    // Kanan = forward × up (up = sumbu Y dunia): untuk pandangan ke -Z hasilnya
    // +X, sesuai tangan kanan.
    const rightX = -_camWorldDir.z;
    const rightZ = _camWorldDir.x;
    return [
      _camWorldPos.x + rightX * side - _camWorldDir.x * back,
      _camWorldPos.y + up - _camWorldDir.y * back,
      _camWorldPos.z + rightZ * side - _camWorldDir.z * back
    ];
  }

  /**
   * overlayActive/inDialog adalah satu-satunya yang menonaktifkan fpsController
   * (WASD, lari, dan menoleh). Kalau keduanya tersangkut true padahal tidak ada
   * layar sama sekali yang tampil, pemain terkunci di tempat tanpa tombol
   * apa pun yang bisa memulihkannya. Tidak ada layar + flag sibuk = pasti
   * nyangkut, jadi lepas otomatis setelah tenggang 1,5 detik.
   */
  /**
   * Kamera menghadap lawan bicara selama dialog. Speaker ≠ POV → putar
   * pandangan halus ke sumber dialog (benda yang barusan ditekan pemain:
   * pintu saat Raka mengetuk, meja saat mandor bicara). Speaker = POV atau
   * tanpa sumber → diam; pemain sudah menghadap benda yang diperiksa.
   */
  private faceSpeakerIfNeeded(data?: { speaker?: string }): void {
    const speaker = typeof data?.speaker === 'string' ? data.speaker.trim() : '';
    if (!speaker || !this.dialogFaceTarget) return;
    const pov = String(gameState.get('pov') ?? 'dimas').toLowerCase();
    if (speaker.toLowerCase() === pov) return;
    this.fpsController?.faceToward(this.dialogFaceTarget, 0.55);
  }

  private recoverStuckControlGate(deltaTime: number): void {
    const inDialog = gameState.get('inDialog');
    if (!this.overlayActive && !inDialog) {
      this.controlGateStuckTime = 0;
      this.controlGateWarned = false;
      return;
    }
    if (this.isAnyScreenVisible()) {
      this.controlGateStuckTime = 0;
      this.controlGateWarned = false;
      return;
    }

    this.controlGateStuckTime += deltaTime;
    if (!this.controlGateWarned && this.controlGateStuckTime > 1) {
      this.controlGateWarned = true;
      console.warn('[game] gerbang kontrol sibuk tanpa layar terbuka', {
        overlayActive: this.overlayActive,
        inDialog
      });
    }
    if (this.controlGateStuckTime < 1.5) return;

    console.warn('[game] gerbang kontrol dilepas otomatis: input pemain dikembalikan');
    this.overlayActive = false;
    if (gameState.get('inDialog')) {
      gameState.set('inDialog', false);
      gameState.set('currentDialog', null);
      eventBus.emit(GameEvents.DIALOG_END, {});
    }
    this.controlGateStuckTime = 0;
    this.controlGateWarned = false;
    this.hud?.show();
    interactionManager.setEnabled(true);
    this.refreshPointerHint();
  }

  private handleGlobalKeys(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      if (this.gameState === 'playing' && this.isModalOpen()
        && (this.puzzleScreen?.element.getClientRects().length ?? 0) > 0) {
        // Puzzle terbuka: Esc membatalkan (bukan pause, bukan skip): tutup
        // tanpa menyelesaikan, bisa dibuka ulang dari interaktif yang sama.
        eventBus.emit('puzzle:cancelled', {});
      } else if (this.gameState === 'playing' && !gameState.get('inDialog')) {
        this.pauseGame();
      } else if (this.gameState === 'paused') {
        this.resumeGame();
      }
    } else if (event.code === 'Backquote') {
      // Toggle manual kunci kursor (tombol `): pemain bisa membebaskan kursor
      // (memilih item hotbar lewat angka, menekan tombol UI) lalu mengunci
      // ulang tanpa keluar permainan. Berlaku juga saat dialog berjalan karena
      // semua kontrol dialog tetap bisa dipakai lewat keyboard.
      if (this.gameState === 'playing' && !this.overlayActive && !gameState.get('inPuzzle')) {
        event.preventDefault();
        if (inputManager.isPointerLocked()) inputManager.exitPointerLock();
        else inputManager.requestPointerLock();
        this.refreshPointerHint();
      }
    } else if (event.key === 'Tab') {
      event.preventDefault();
      if (this.gameState === 'playing' && !gameState.get('inDialog') && !this.isModalOpen()) {
        this.showJournal();
      }
    } else if (event.code === 'KeyQ') {
      if (this.gameState === 'playing' && !gameState.get('inDialog') && !this.isModalOpen()) {
        this.showPhone();
      }
    } else if (event.code === 'KeyF') {
      if (this.gameState === 'playing') {
        eventBus.emit('phone:flashlight', { on: !phoneManager.getFlashlightState().on });
      }
    } else if (event.code === 'KeyI') {
      event.preventDefault();
      // I membuka inventaris; tombol yang sama menutupnya kembali ke permainan.
      if (this.isInventoryOpen()) {
        this.hideInventory();
      } else if (this.gameState === 'playing' && !gameState.get('inDialog') && !this.isModalOpen()) {
        this.showInventory();
      }
    } else if (event.code.startsWith('Digit')) {
      // Tombol angka 1-9: pilih slot hotbar dan tampilkan keterangan fungsi
      // item sebagai popup beberapa detik. Saat dialog berjalan, angka tetap
      // dipakai untuk memilih opsi (ditangani oleh dialog.ts).
      if (this.gameState === 'playing' && !gameState.get('inDialog') && !this.isModalOpen()) {
        const digit = parseInt(event.code.slice('Digit'.length), 10);
        if (digit >= 1 && digit <= 9) {
          event.preventDefault();
          this.hud?.selectHotbarSlot(digit - 1);
        }
      }
    }
  }

  private syncFlashlightCone(): void {
    if (!this.flashlightCone) return;
    const remaster = settingsManager.get('graphics').quality === 'remaster';
    this.flashlightCone.visible = remaster && !!this.flashlight?.visible;
  }

  private setFlashlight(on: boolean): void {
    if (this.flashlight) {
      this.flashlight.visible = on;
      this.flashlight.intensity = on ? 4.6 : 0;
    }
    this.syncFlashlightCone();
    const state = phoneManager.getFlashlightState();
    this.hud?.setFlashlightVisible(on, state.battery);
    if (on) {
      audioManager.playProcedural('static', { category: 'sfx', volume: 0.35 });
    }
  }

  /**
   * Layar modal (dialog, ringkasan hari, teka-teki) sedang menutup permainan.
   * Saat terbuka, Escape/tab jurnal tidak boleh membuka overlay lain:
   * showScreen() menyembunyikan layar aktif dan resumeGame() tidak
   * mengembalikannya: ringkasan hari kehilangan rantai bab berikutnya,
   * dan teka-teki yang sedang dikerjakan hilang begitu saja.
   */
  private isModalOpen(): boolean {
    const shown = (el?: HTMLElement | null) => !!el && el.getClientRects().length > 0;
    return shown(this.dialogScreen?.element)
      || shown(this.daySummary?.element)
      || shown(this.puzzleScreen?.element);
  }

  /**
   * Apakah layar inventaris sedang terbuka. Jangan membandingkan
   * `currentScreen` dengan string literal nama kelas: pada build produksi
   * nama kelas ikut diminify (`InventoryScreen` -> `Rn`), jadi perbandingan
   * itu selalu gagal dan tombol I/tombol sentuh tak pernah bisa menutup
   * inventaris. Bandingkan dengan constructor.name milik layar itu sendiri,
   * yang nilainya sama di dev maupun produksi.
   */
  private isInventoryOpen(): boolean {
    const screen = this.inventoryScreen;
    return this.overlayActive
      && !!screen
      && this.currentScreen === screen.constructor.name;
  }

  private pauseGame(): void {
    if (this.gameState !== 'playing') return;
    if (this.isModalOpen()) return;
    this.gameState = 'paused';
    this.engine?.stop();
    inputManager.exitPointerLock();
    interactionManager.setEnabled(false);
    this.hud?.setInteractionPrompt('', false);
    this.showScreen(this.pauseMenu!);
  }

  private resumeGame(): void {
    if (this.gameState !== 'paused') return;
    this.gameState = 'playing';
    this.hideAllScreens();
    this.overlayActive = false;
    this.hud?.show();
    this.engine?.start();
    this.lastTime = performance.now();
    inputManager.requestPointerLockIfActivated();
    this.refreshPointerHint();
  }

  private showJournal(): void {
    const screen = this.journalScreen;
    if (screen) {
      journalManager.getAllClues().forEach(clue => {
        screen.addClue(clue.id, clue.title, clue.description, clue.chapter);
      });
      screen.setNotes(journalManager.getNotes().map(note => note.text));
      // Tab "Misi": tujuan berjalan, langkah selesai, identitas bab/hari.
      // Tombol Tab selalu membuka tab ini lebih dulu supaya pemain langsung
      // melihat apa yang harus dikerjakan.
      const chapterId = gameState.get('currentChapter');
      const chapter = chapterManager.getChapters().find(c => c.id === chapterId);
      screen.setMissions({
        chapterTitle: chapter ? this.chapterDisplayTitle(chapter.id).title : '',
        hari: gameState.get('hari'),
        ...scriptRunner.getMissionLog()
      });
      this.showScreen(screen);
    }
  }

  private hideJournal(): void {
    this.returnFromOverlay();
  }

  private showInventory(): void {
    const screen = this.inventoryScreen;
    if (screen) {
      screen.setItems(gameState.get('inventory') ?? []);
      screen.setRecipes(this.craftingDirector?.getRecipes() ?? [], (id) => {
        if (this.craftingDirector?.craft(id)) {
          screen.setItems(gameState.get('inventory') ?? []);
          this.showToast(t('craft.done'), t('craft.doneDesc'), 2500);
        }
      });
      this.showScreen(screen);
    }
  }

  private hideInventory(): void {
    this.returnFromOverlay();
  }

  private showAchievementToast(id: string): void {
    const def = achievementManager.get(id);
    if (!def) return;
    const toast = document.createElement('div');
    toast.className = 'achievement-toast';
    toast.innerHTML = `
      <div class="achievement-toast-label">${t('ui.achievements')}</div>
      <div class="achievement-toast-name">${t(def.nameKey)}</div>
      <div class="achievement-toast-desc">${t(def.descKey)}</div>
    `;
    document.body.appendChild(toast);
    window.setTimeout(() => toast.remove(), 5000);
  }

  private showEvidenceBoard(): void {
    const clues = journalManager.getAllClues().map(c => c.id);
    this.evidenceBoard?.setClues(clues, id => journalManager.getClue(id)?.title || id);
    // Kesimpulan yang sudah pernah dibuka tetap tampil terbuka sesudah
    // reload: catatan jurnal adalah sumber kebenarannya.
    const notes = journalManager.getNotes().map(note => note.text);
    this.evidenceBoard?.setDeductions(this.deductions, notes);
    this.showScreen(this.evidenceBoard!);
  }

  /** Papan buka hanya kalau ada petunjuk: papan kosong membingungkan pemain. */
  private openEvidenceBoard(): void {
    if (journalManager.getAllClues().length === 0) {
      this.showToast(t('journal.evidenceBoard'), t('ui.boardEmpty'));
      return;
    }
    this.showEvidenceBoard();
  }

  private hideEvidenceBoard(): void {
    this.returnFromOverlay();
  }

  private submitEvidenceBoard(connections: Map<string, string[]>): void {
    let correct = 0;
    let placed = 0;
    connections.forEach((clueIds, category) => {
      clueIds.forEach(clueId => {
        placed++;
        if (journalManager.getClue(clueId)?.category === category) correct++;
      });
    });
    const total = journalManager.getAllClues().length;
    const complete = total > 0 && placed === total && correct === total;

    eventBus.emit('evidenceBoard:submit', { connections, correct, placed, total, complete });

    if (total > 0) {
      const message = complete
        ? t('ui.boardComplete')
        : t('ui.boardProgress', { correct, total });
      this.showToast(t('journal.evidenceBoard'), message, complete ? 5000 : 4000);
    }
    this.returnFromOverlay();
  }

  /**
   * Kesimpulan baru dibuka di papan: catat di jurnal (sekali) dan beri tahu
   * pemain. Catatan jurnal ikut tersimpan di save, jadi kesimpulan tidak
   * hilang saat reload.
   */
  private handleDeduction(deduction: Deduction): void {
    const english = i18n.getLocale() === 'en';
    const text = english ? deduction.conclusionEn : deduction.conclusionId;
    if (!journalManager.getNotes().some(note => note.text === text)) {
      journalManager.addNote(text, 'deduksi');
    }
    this.showToast(t('journal.conclusions'), text, 5000);
  }

  /**
   * Keyakinan rendah mengubah cara dunia terlihat dan terdengar. Tidak aktif
   * saat nilai masih nol, jadi bab awal dan baseline visual tidak berubah.
   */
  private updatePerception(deltaTime: number, busy: boolean): void {
    const access = settingsManager.get('accessibility');
    const keyakinan = gameState.get('variables').keyakinan;
    const uneasy = !access.softHorror && !access.narrativeMode && keyakinan > 0 && keyakinan <= 2;
    document.body.classList.toggle('perception-low', uneasy && !busy);
    this.perceptionTimer += deltaTime;
    if (!uneasy || busy || this.perceptionTimer < 12) return;
    this.perceptionTimer = 0;
    audioManager.playProcedural('whisper', {
      category: 'ambience', volume: 0.14, spatial: true,
      position: this.relativeToHead(0.8, -0.4, -0.05)
    });
  }

  /**
   * Tangkap frame saat ini. Render dipanggil sinkron tepat sebelum toDataURL
   * supaya buffer kanvas belum dibersihkan browser (preserveDrawingBuffer
   * mati demi performa), lalu diperkecil ke lebar 320 piksel.
   */
  private capturePhoto(): void {
    if (!this.engine) return;
    try {
      this.engine.render(0);
      const src = this.engine.canvas;
      const width = 320;
      const height = Math.max(1, Math.round((src.height / Math.max(1, src.width)) * width));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(src, 0, 0, width, height);
      const url = canvas.toDataURL('image/jpeg', 0.72);
      const photos = [...gameState.get('photos'), url].slice(-6);
      gameState.set('photos', photos);
      this.phoneScreen?.setPhotos(photos);
      achievementManager.unlock('photo_first');
      const trace = this.revealPhotoTrace();
      this.showToast(t('ui.photo'), trace ?? t('ui.photoSaved'), trace ? 5000 : 2500);
    } catch (error) {
      console.warn('[phone] gagal mengambil foto:', error);
    }
  }

  /**
   * Foto bisa menyingkap jejak yang tidak terlihat mata: detail di dekat anchor
   * scene ini yang hanya tercatat saat difoto dari jarak dekat dan menghadap ke
   * arahnya. Jejak disimpan sebagai catatan jurnal, jadi tidak hilang saat
   * reload. Mengembalikan teks jejak bila ada yang terbidik.
   */
  private revealPhotoTrace(): string | null {
    if (!this.builtScene || !this.engine) return null;
    this.engine.camera.getWorldPosition(_camWorldPos);
    this.engine.camera.getWorldDirection(_camWorldDir);
    const trace = findPhotoTrace(
      this.photoTraces,
      gameState.get('location').sceneId,
      this.builtScene.anchors,
      { x: _camWorldPos.x, y: _camWorldPos.y, z: _camWorldPos.z },
      { x: _camWorldDir.x, y: _camWorldDir.y, z: _camWorldDir.z }
    );
    if (!trace) return null;
    const text = i18n.getLocale() === 'en' ? trace.textEn : trace.textId;
    if (!text) return null;
    if (!journalManager.getNotes().some(note => note.text === text)) {
      journalManager.addNote(text, 'foto');
    }
    return text;
  }

  private refreshPhoneEchoes(): void {
    const collected = gameState.get('echo') ?? {};
    const entries = Object.entries(this.echoData)
      .filter(([id]) => !!collected[id])
      .map(([, echo]) => ({ title: t(echo.titleKey), body: t(echo.bodyKey) }));
    this.phoneScreen?.setEchoes(entries);
  }

  private showPhone(): void {
    this.refreshPhoneEchoes();
    this.phoneScreen?.setPhotos(gameState.get('photos'));
    this.phoneScreen?.setMessages(phoneManager.getMessages());
    this.phoneScreen?.setCalls(phoneManager.getCalls());
    this.showScreen(this.phoneScreen!);
  }

  private hidePhone(): void {
    this.returnFromOverlay();
  }

  private hideDialog(): void {
    this.returnFromOverlay();
  }

  private showDaySummary(): void {
    const data = {
      hari: gameState.get('hari'),
      cluesFound: journalManager.getInvestigasiPoints(),
      cluesTotal: journalManager.getPointsTotal(),
      cluesMissed: journalManager.getUndiscoveredClues().map(id => journalManager.getClueTitle(id)),
      importantNotes: journalManager.getNotes().slice(-3).map(n => n.text)
    };
    this.daySummary?.setData(data);
    this.showScreen(this.daySummary!);
  }

  private hideDaySummary(): void {
    this.nextChapter();
  }

  private async nextChapter(): Promise<void> {
    const target = this.nextChapterId;
    this.nextChapterId = null;
    if (target) {
      await this.startChapter(target);
      return;
    }
    // The day summary is only ever opened with a pending target chapter. If it is
    // missing the state was reset underneath us (load / chapter select / reload),
    // so fall back to playing instead of forcing an ending on the player.
    console.warn('[game] day summary closed without a pending chapter: resuming play');
    if (this.gameState === 'playing') this.startPlaying();
  }

  private showChapterSelect(): void {
    this.chapterSelect?.setChapters(chapterManager.getChapterSelectData());
    this.showScreen(this.chapterSelect!);
  }

  private hideChapterSelect(): void {
    this.showMainMenu();
  }

  private async selectChapter(chapterId: string): Promise<void> {
    // Redup dulu: memilih bab dari layar menu memotong langsung ke dunia 3D,
    // dan kalau bab ini mulai segar rangkaian `onSpawn` (pose merebah di
    // kasur) harus terjadi di balik layar hitam: bukan sebagai loncatan
    // kamera yang terekspos pemain.
    await TransitionLayer.fadeOut(450);
    await chapterManager.selectChapter(chapterId);
    if (gameState.get('currentChapter') !== chapterId) {
      console.error('[game] gagal memuat bab', chapterId, '- kembali ke menu');
      await TransitionLayer.fadeIn(600);
      this.showMainMenu();
      return;
    }
    this.startPlaying();
    void scriptRunner.runPendingSpawnOps();
    await TransitionLayer.fadeIn(800);
  }

  private startPuzzle(puzzleId: string, config: PuzzleConfig): void {
    if (!config || typeof config !== 'object') return;

    const cfg: PuzzleConfig = { ...config, id: puzzleId, onSkip: () => {}, onSolve: () => {}, onHelp: () => {} };
    if (config.data && typeof config.data === 'object') {
      // translate on a copy so replaying the same puzzle never double translates
      cfg.data = JSON.parse(JSON.stringify(config.data)) as PuzzleData;
    }
    // Callback dari JSON bab berbentuk daftar operasi, bukan fungsi.
    const runOps = (ops: unknown): void => {
      if (Array.isArray(ops)) void scriptRunner.executeOperations(ops as ScriptOperation[]);
    };
    const originalSolve: unknown = config.onSolve;
    const originalSkip: unknown = config.onSkip;
    const originalHelp: unknown = config.onHelp;

    cfg.onSolve = (result: unknown) => {
      runOps(originalSolve);
      achievementManager.markPuzzleSolved(puzzleId);
      eventBus.emit('puzzle:solved', { id: puzzleId, result });
      this.returnFromOverlay();
    };
    cfg.onSkip = () => {
      runOps(originalSkip);
      achievementManager.markPuzzleSkipped(puzzleId);
      // "Lewati" menyelesaikan puzzle lewat jalur onSkip: kabarkan juga
      // supaya efek samping yang mendengar `puzzle:solved` (laci meluncur
      // terbuka) tetap jalan: prestasi tetap tercatat sebagai dilewati.
      eventBus.emit('puzzle:solved', { id: puzzleId, skipped: true });
      this.returnFromOverlay();
    };
    cfg.onHelp = () => runOps(originalHelp);

    if (typeof cfg.title === 'string') cfg.title = t(cfg.title);
    if (typeof cfg.description === 'string') cfg.description = t(cfg.description);
    if (cfg.data && Array.isArray(cfg.data.hints)) {
      cfg.data.hints = cfg.data.hints.map((h: unknown) => t(String(h)));
    }
    this.translatePuzzleData(cfg);

    // Tampilkan layarnya DULU, baru mulai puzzle. Urutan terbalik membuat
    // showScreen() -> hideAllScreens() -> puzzle.hide() -> stopTimer()
    // mematikan timer teka-teki, hitung mundur bantuan, dan interval cincin
    // tepat setelah dijalankan: puzzle terlihat jalan tapi diam/terkunci.
    // Puzzle adalah layar kursor: lepas kunci kursor supaya pemain bisa
    // menggerakkan mouse ke tombol dan potongan puzzle.
    inputManager.exitPointerLock();
    this.showScreen(this.puzzleScreen!);
    this.puzzleScreen?.startPuzzle(cfg);
    const hints = cfg.data && Array.isArray(cfg.data.hints) ? cfg.data.hints : [];
    if (hints.length) this.puzzleScreen?.setHelpText(hints.map((h: unknown) => String(h)).join('\n'));
  }

  private translatePuzzleData(config: PuzzleConfig): void {
    const data = config.data as Record<string, unknown> | null | undefined;
    if (!data || typeof data !== 'object') return;
    const tr = (value: unknown): unknown => (typeof value === 'string' && i18n.hasKey(value) ? t(value) : value);
    const list = (key: string): Array<Record<string, unknown>> =>
      Array.isArray(data[key]) ? data[key] as Array<Record<string, unknown>> : [];

    list('dates').forEach(date => {
      if (date) date.month = tr(date.month);
    });
    list('events').forEach(event => {
      if (!event) return;
      event.title = tr(event.title);
      event.description = tr(event.description);
    });
    list('clues').forEach(clue => {
      if (clue && clue.id) clue.name = journalManager.getClueTitle(String(clue.id)) || clue.name;
    });
    list('categories').forEach(category => {
      if (!category) return;
      const key = `journal.categories.${String(category.id)}`;
      category.name = i18n.hasKey(key) ? t(key) : tr(category.name);
    });
    list('landmarks').forEach(landmark => {
      if (landmark) landmark.name = tr(landmark.name);
    });
    if (Array.isArray(data.instructions)) {
      data.instructions = (data.instructions as unknown[]).map(step => tr(String(step)));
    }
  }

  private showEnding(ending: string | EndingResult): void {
    if (this.gameState === 'ending') return;
    const id = typeof ending === 'string' ? ending : ending?.id;
    if (!id) return;

    const view = typeof ending === 'string'
      ? endingManager.getEnding(ending)
      : ending;
    if (!view) return;

    const isNew = !gameState.hasEnding(id);
    gameState.unlockEnding(id);

    this.gameState = 'ending';
    this.engine?.stop();
    inputManager.exitPointerLock();
    interactionManager.setEnabled(false);
    this.hideAllScreens();
    audioManager.stopAll();

    this.endingScreen?.setEnding(view, isNew);
    this.endingScreen?.show();
    this.refreshPointerHint();
  }

  private completeChapter(chapterId: string): void {
    if (this.gameState !== 'playing') return;

    const chapters = chapterManager.getChapters();
    const index = chapters.findIndex(c => c.id === chapterId);
    if (index < 0) {
      this.evaluateEnding();
      return;
    }

    const current = chapters[index];
    // Bab linear berikutnya: bab cabang (branch) dilewati supaya bab terakhir
    // tidak salah lanjut ke bab cabang yang justru mengakhiri cerita.
    const next = chapterManager.getNextChapterAfter(chapterId);
    this.nextChapterId = next ? next.id : null;

    // Kartu "Babak Selesai" + fade: penyelesaian scene harus terbaca jelas
    // sebagai satu babak yang tuntas, bukan potongan alur yang mendadak
    // berpindah tempat.
    void this.announceChapterComplete(current, next);
  }

  private async announceChapterComplete(
    current: { id: string; name: string; hari: number },
    next: { id: string; name: string; hari: number } | undefined
  ): Promise<void> {
    const { title } = this.chapterDisplayTitle(current.id);
    const nextDisplay = next ? this.chapterDisplayTitle(next.id).title : undefined;

    await TransitionLayer.fadeOut(500);
    await TransitionLayer.showChapterCard({
      kicker: t('ui.chapterComplete'),
      title,
      subtitle: nextDisplay ? `${t('ui.nextChapter')}: ${nextDisplay}` : `${t('ui.day')} ${current.hari}`,
      holdMs: 2400
    });

    // Kartu intro bab berikutnya tidak diulang: pemain baru saja membaca
    // kartu penyelesaian yang sudah menyebutkan judul bab berikutnya.
    this.skipChapterIntroCard = true;

    if (next && next.hari !== current.hari) {
      await TransitionLayer.fadeIn(700);
      this.showDaySummary();
    } else if (next) {
      this.nextChapterId = null;
      await this.startChapter(next.id);
    } else {
      this.nextChapterId = null;
      // Layar diredupkan dulu oleh kartu; angkat sebelum layar ending supaya
      // tidak ada layar hitam yang tertinggal menutupi penutup cerita.
      await TransitionLayer.fadeIn(700);
      this.evaluateEnding();
    }
  }

  private evaluateEnding(): void {
    const ending = endingManager.evaluateEnding() ?? endingManager.getEnding('ending_8');
    if (ending) this.showEnding(ending);
  }

  private buildSceneForCurrentChapter(): void {
    if (!this.engine) return;

    const sceneId = gameState.get('location')?.sceneId || 'rumah_dimas';

    if (this.builtScene) {
      // Bayang kejaran adalah anak builtScene.group; hentikan dulu supaya
      // geometrinya tidak ikut dibuang pembongkaran scene berikutnya, lalu
      // mulai lagi di scene baru dengan posisi asal yang sama.
      const activeChase = this.chaseDirector?.getState();
      if (activeChase) this.pendingChase = activeChase;
      this.chaseDirector?.stop();
      this.stealthDirector?.stopAll();
      this.engine.scene.remove(this.builtScene.group);
      disposeObject3D(this.builtScene.group);
      this.builtScene = null;
      this.propMeshes = [];
    }

    // Cuplikan cerita untuk builder: ruang yang dikunjungi ulang berubah
    // sesuai keputusan (mis. foto keluarga jatuh sesudah konfrontasi dini).
    const storyVars = gameState.get('variables');
    const built = sceneFactory.build(sceneId, {
      konfrontasiDini: storyVars.konfrontasiDini,
      joyDitemui: storyVars.joyDitemui,
      nurani: storyVars.nurani,
      keyakinan: storyVars.keyakinan,
      percayaDimas: storyVars.percayaDimas
    });
    this.engine.scene.add(built.group);
    this.builtScene = built;
    if (this.pendingChase) {
      this.chaseDirector?.start(built.group, this.pendingChase);
      this.pendingChase = null;
    }
    this.stealthDirector?.attach(built.group, sceneId);

    this.fpsController?.setCollisionObjects(built.colliders);
    interactionManager.setWorldObjects(built.colliders);
    this.fpsController?.setWorldBounds(built.bounds);
    this.registerInteractables(built);

    const location = gameState.get('location');
    const pos = location?.pos ?? [0, 0, 0];
    this.fpsController?.teleport(
      new THREE.Vector3(pos[0], pos[1] ?? 0, pos[2]),
      location?.yaw ?? 0
    );

    const lighting = this.currentLighting();
    this.lighting?.applyPreset(lighting.preset, lighting.transition);
    this.maybeDarkHint(lighting.preset);
    this.setupSceneParticles(sceneId);
  }

  /**
   * Sinkronkan visual laci ruang tengah dengan keadaan naskah bab.
   *
   * `chestOfDrawers` dibangun selalu tertutup (state modul direset tiap
   * scene), jadi bab yang sudah mengambil isinya perlu diset terbuka tanpa
   * animasi di sini. Senter hanya tampil di bak laci b01 yang belum diambil -
   * bab lain dan b04 (isi laci = kwitansi) memakai laci polos.
   */
  private syncDrawerState(): void {
    const chapter = gameState.get('currentChapter');
    if (chapter === 'b01') {
      const looted = gameState.getFlag('b01_senter') || gameState.hasInventory('senter');
      setDrawerOpen(looted, true);
      setDrawerSenterVisible(!looted);
    } else if (chapter === 'b04') {
      setDrawerOpen(gameState.get('clues').includes('c1'), true);
      setDrawerSenterVisible(false);
    } else {
      setDrawerOpen(false, true);
      setDrawerSenterVisible(false);
    }
  }

  /**
   * Buka pintu scene yang berdekatan dengan interaktif naskah yang baru
   * dipakai. Titiknya diambil dari penanda interaktif (bila ada) atau anchor
   * scene; semua pintu dalam jarak 3 m ikut terbuka. Pintu keluar tidak punya
   * interaktif sendiri (naskah bab yang menguasainya), jadi inilah satu-satunya
   * cara daun pintu ikut berayun saat pemain menekan E untuk keluar.
   */
  private openDoorForUse(id: string): void {
    const built = this.builtScene;
    if (!built || !built.doors.length) return;
    let at: THREE.Vector3 | null = null;
    const marker = this.propMeshes.find(m => m.userData.interactableId === id);
    if (marker) {
      at = marker.getWorldPosition(new THREE.Vector3());
    } else {
      const a = built.anchors[id];
      if (a) at = new THREE.Vector3(a[0], a[1], a[2]);
    }
    if (!at) return;
    // Rumah kini punya dua pintu kamar yang berjarak hanya 2,8 m, jadi
    // membuka "semua pintu dalam 3 m" akan ikut mengayun pintu sebelahnya.
    // Cukup pintu terdekat saja yang dibuka: benang tanpa efek samping.
    let best: { door: (typeof built.doors)[number]; dist: number } | null = null;
    for (const door of built.doors) {
      // Pintu depan adalah properti tetap rumah: daunnya tidak pernah dibuka
      // atau ditutup oleh logika buka-tutup pintu umum (baik pemain keluar
      // maupun interaktif lain terpakai di dekatnya). Hanya pintu dalam yang
      // bisa dimainkan (pintu kamar) yang ikut bergerak.
      if (door.id === 'pintu_depan') continue;
      const dist = door.center.distanceTo(at);
      if (dist < 3 && (!best || dist < best.dist)) best = { door, dist };
    }
    best?.door.open();
  }

  /**
   * Partikel per scene. Sistem partikel selama ini dibuat sekali lalu tidak
   * pernah dipakai sama sekali: udara berdebu, kabut rendah, dan bara api
   * kini hidup mengikuti tempatnya, dan dibersihkan saat pindah scene supaya
   * tidak menumpuk.
   */
  private setupSceneParticles(sceneId: string): void {
    const particles = this.particles;
    if (!particles) return;
    particles.dispose();

    const box = (min: number[], max: number[]): THREE.Box3 => new THREE.Box3(
      new THREE.Vector3(min[0], min[1], min[2]),
      new THREE.Vector3(max[0], max[1], max[2])
    );

    switch (sceneId) {
      case 'rumah_dimas':
        particles.createParticleSystem('dust', {
          count: 90, size: 0.035, color: 0xd8cbb4, opacity: 0.35,
          sizeAttenuation: true,
          position: new THREE.Vector3(0, 1.4, 0),
          spread: new THREE.Vector3(16, 2.6, 16),
          velocity: new THREE.Vector3(0.012, 0.008, 0.01),
          lifetime: 14, loop: true
        });
        break;

      case 'hutan_kecil':
      case 'tepi_hutan':
      case 'hutan_berputar':
        particles.createFogParticles('ground-mist', {
          // Kabut malam harus lebih gelap dari tanahnya, bukan putih menyala:
          // warna terang pada material tak-terang cahaya menumpuk menjadi
          // kubah-kubah terang saat partikel bertumpuk.
          count: 170, color: 0x4a565e, opacity: 0.22,
          area: box([-40, 0.15, -40], [40, 1.0, 40]),
          density: 0.4, height: 1.0, size: 1.5
        });
        particles.createParticleSystem('spores', {
          count: 70, size: 0.05, color: 0xcfe0c8, opacity: 0.4,
          sizeAttenuation: true,
          position: new THREE.Vector3(0, 1.6, 0),
          spread: new THREE.Vector3(34, 3, 34),
          velocity: new THREE.Vector3(0.02, 0.014, 0.015),
          lifetime: 18, loop: true
        });
        break;

      case 'hutan_api':
        particles.createEmberParticles('embers', {
          count: 260,
          position: new THREE.Vector3(0, 0.4, 0),
          spread: 46, height: 9,
          color1: new THREE.Color(0xffb257),
          color2: new THREE.Color(0xa8321a)
        });
        particles.createFogParticles('smoke', {
          count: 160, color: 0x4a423d, opacity: 0.5,
          area: box([-34, 0.2, -34], [34, 7, 34]),
          density: 0.7, height: 7
        });
        break;

      case 'jalan_desa':
      case 'ladang_joy':
      case 'ladang_joy_pondok':
        particles.createParticleSystem('pollen', {
          count: 110, size: 0.04, color: 0xe8dcae, opacity: 0.45,
          sizeAttenuation: true,
          position: new THREE.Vector3(0, 1.5, 0),
          spread: new THREE.Vector3(44, 3, 44),
          velocity: new THREE.Vector3(0.03, 0.01, 0.02),
          lifetime: 16, loop: true
        });
        break;

      case 'pasar':
      case 'terminal':
      case 'proyek':
        particles.createParticleSystem('dust-out', {
          count: 120, size: 0.045, color: 0xc9bda6, opacity: 0.3,
          sizeAttenuation: true,
          position: new THREE.Vector3(0, 1.2, 0),
          spread: new THREE.Vector3(48, 2.4, 48),
          velocity: new THREE.Vector3(0.025, 0.012, 0.02),
          lifetime: 15, loop: true
        });
        break;

      case 'mimpi':
        particles.createFogParticles('dream-mist', {
          count: 260, color: 0x7b6f8f, opacity: 0.45,
          area: box([-30, 0.1, -30], [30, 5, 30]),
          density: 0.6, height: 5
        });
        break;

      default:
        // Ruang dalam (kedai, warung, balai, gubuk, bus, penjara): debu
        // tipis supaya udaranya terasa berat tanpa menutupi properti.
        particles.createParticleSystem('dust', {
          count: 70, size: 0.03, color: 0xd8cbb4, opacity: 0.28,
          sizeAttenuation: true,
          position: new THREE.Vector3(0, 1.5, 0),
          spread: new THREE.Vector3(14, 2.4, 14),
          velocity: new THREE.Vector3(0.01, 0.007, 0.008),
          lifetime: 14, loop: true
        });
        break;
    }

    // Lapisan cuaca luar ruang menyesuaikan babak: awal cerah berdebu,
    // pertengahan hujan, akhir berkabut tebal. Forest tetap berkabut.
    this.applySceneWeather(particles, sceneId);
  }

  /**
   * Cuaca luar ruang yang menyesuaikan vibes babak. Peta cuaca ringkas:
   * bab awal (b01-b04) cerah/berdebu, pertengahan (b05-b08) hujan, dan bab
   * akhir (b09+) berkabut tebal yang menekan jarak pandang. Hutan tetap
   * berkabut sejak awal karena memang tempat angker. Semua partikel jatuh
   * lurus dan terus-menerus sehingga tidak mengganggu pergerakan pemain.
   */
  private applySceneWeather(particles: ParticleSystem, sceneId: string): void {
    const outdoor = [
      'jalan_desa', 'ladang_joy', 'ladang_joy_pondok', 'pasar', 'terminal', 'proyek',
      'hutan_kecil', 'tepi_hutan', 'hutan_berputar'
    ];
    if (!outdoor.includes(sceneId)) return;

    const chapterId = gameState.get('currentChapter') ?? '';
    const num = parseInt(chapterId.replace('b', ''), 10) || 1;
    const isForest = sceneId.startsWith('hutan') || sceneId === 'tepi_hutan';

    const box = (min: number[], max: number[]): THREE.Box3 => new THREE.Box3(
      new THREE.Vector3(min[0], min[1], min[2]),
      new THREE.Vector3(max[0], max[1], max[2])
    );
    const area = box([-45, 0, -45], [45, 22, 45]);

    // Peta vibes: hutan selalu berkabut; lahan terbuka bab awal cerah,
    // pertengahan hujan, akhir kabut. Kabut di sini memakai butir dingin
    // bergerak pelan, bukan layar penuh, supaya jarak pandang tetap jelas.
    if (isForest || num >= 9) {
      particles.createFogParticles('weather-mist', {
        count: 150, color: 0x53606a, opacity: 0.2,
        area: box([-40, 0.2, -40], [40, 2.2, 40]),
        density: 0.35, height: 2.2, size: 1.8
      });
    }
    if (num >= 5 && num < 9) {
      particles.createRain('weather-rain', {
        // Butir 0.16 dengan opacity 0.55: hujan sempat terlalu samar di
        // scene malam (0.11/0.42 nyaris tak terbaca di layar gelap).
        count: 420, area, color: 0xa8c4dd, speed: 11, size: 0.16, opacity: 0.55
      });
    }
  }

  /**
   * Ambil preset pencahayaan dari naskah bab, lengkap dengan durasi
   * transisinya. Sebelumnya `transition` dibuang sehingga semua perpindahan
   * terjadi mendadak meski naskah minta perlahan 2-3 detik.
   */
  private currentLighting(): { preset: string; transition: number } {
    const script = scriptRunner.getCurrentScript();
    // Tempat dalam satu bab boleh membawa preset sendiri (ruang mimpi b14
    // memakai `mimpi`, bukan `teror` kamar). SCENE_LOAD_COMPLETE membangun
    // ulang scene setelah naskah berjalan: termasuk saat save dipuat ulang -
    // jadi sumber kebenaran pencahayaan harus memperhitungkan lokasi ini,
    // bukan hanya setLighting onEnter bab.
    const sceneId = gameState.get('location')?.sceneId;
    const sceneEntry = sceneId ? script?.scenes?.[sceneId] : undefined;
    if (sceneEntry && typeof sceneEntry.lighting === 'string') {
      return { preset: sceneEntry.lighting, transition: 1 };
    }
    const op = script?.onEnter?.find(o => o.op === 'setLighting');
    const preset = (op && typeof op.preset === 'string') ? op.preset : 'pagi_desa';
    const transition = (op && typeof op.transition === 'number') ? op.transition : 0;
    return { preset, transition };
  }

  private currentLightingPreset(): string {
    return this.currentLighting().preset;
  }

  private registerInteractables(built: BuiltScene): void {
    const script = scriptRunner.getCurrentScript();
    if (!script) return;

    interactionManager.clear();
    this.propMeshes = [];

    built.group.updateMatrixWorld(true);

    const occluders = built.colliders;
    const boxes = occluders
      .map(c => new THREE.Box3().setFromObject(c))
      .filter(b => Number.isFinite(b.min.x) && Number.isFinite(b.max.x));
    const spawn = gameState.get('location')?.pos ?? [0, 0, 0];
    const eye = new THREE.Vector3(spawn[0] ?? 0, (spawn[1] ?? 0) + 1.5, spawn[2] ?? 0);

    // Satu bab bisa punya banyak tempat (rumah, proyek, pasar). Hanya
    // interaktif milik lokasi sekarang yang didaftarkan; sisanya menunggu
    // sampai pemain gotoScene ke tempatnya. Interaktif tanpa `scene` berarti
    // milik scene awal bab.
    const homeScene = script.scene;
    const currentScene = gameState.get('location')?.sceneId ?? homeScene;
    const visible = script.interactables.filter(inter => {
      if ((inter.scene ?? homeScene) !== currentScene) return false;
      if (!inter.condition) return true;
      return scriptRunner.evaluateConditionPublic(inter.condition);
    });

    visible.forEach((inter, index) => {
      // Scene builder menanamkan anchors tepat di atas prop aslinya (kursi,
      // meja, pintu). Anchor diprioritaskan karena sudah pasti bebas hambatan;
      // posisi dari naskah tetap jadi fallback untuk babak lama.
      const authored = inter.position ?? this.defaultSlot(index, visible.length);
      const anchorPos = built.anchors[inter.id];
      const pos = anchorPos
        ? this.sanitizeAnchor(anchorPos, PROP_HALF, boxes, occluders, eye)
        : this.resolvePropPosition(authored, PROP_HALF, boxes, occluders, eye);
      // `goalFor` = tujuan wajib progresi: hanya penanda ini yang tampil emas,
      // hanya selama objektif aktif cocok dengan daftarnya, dan boleh lebih
      // dari satu sekaligus (mis. 3 benda wajib di b01). Interaktif lain
      // dibuat bergaya flavor dan tak pernah menyala; pemain tetap bisa
      // memakainya lewat aim + E.
      const goalFor = Array.isArray(inter.goalFor) ? inter.goalFor
        : typeof inter.goalFor === 'string' ? [inter.goalFor]
        : null;
      const role = goalFor ? 'goal' : 'flavor';
      const dynamicLabel = !!goalFor && !inter.label;
      const labelKey = dynamicLabel
        ? (scriptRunner.getObjective().text || undefined)
        : inter.label;
      // Runtime JSON tidak dijamin; nilai asing jatuh ke gaya ground.
      const surface = inter.surface === 'npc' || inter.surface === 'wall'
        ? inter.surface
        : 'ground';
      const mesh = this.createPropMesh(index, pos, role, labelKey, dynamicLabel, surface);
      mesh.userData.interactableId = inter.id;
      mesh.userData.goalFor = goalFor;
      // Belum disinkronkan: frame pertama updatePropPulse akan menerapkan
      // gaya (warna + label) sesuai status tujuan yang sebenarnya.
      mesh.userData.goalActive = null;
      built.group.add(mesh);
      mesh.updateMatrixWorld(true);
      this.propMeshes.push(mesh);

      interactionManager.registerInteractable({
        id: inter.id,
        mesh,
        prompt: typeof inter.prompt === 'string' && inter.prompt ? inter.prompt : 'ui.interact',
        distance: 3.5,
        once: inter.once,
        goal: () => this.isMarkerGoal(mesh),
        onInteract: async () => {
          // Sumber dialog untuk kamera menghadap lawan bicara.
          this.dialogFaceTarget = mesh.getWorldPosition(new THREE.Vector3());
          scriptRunner.handleInteractableUse(inter.id);
          if (inter.once) {
            this.unregisterPropMesh(mesh);
          }
        }
      });

      // Barang yang sudah diambil pemain (impor simpanan / pulang dari scene
      // lain) tidak boleh muncul lagi: prop-nya disembunyikan tanpa animasi dan
      // penandanya padam. Interaktifnya tetap terdaftar: dialog periksa ulang
      // ("sudah kubawa") masih bisa dipanggil dengan mengarah ke titik itu.
      for (const loot of this.collectGiveItems(inter.onUse)) {
        if (gameState.hasInventory(loot)) this.hideLootedProp(loot, false);
      }
    });

    // Pintu milik scene (mis. pintu kamar yang menutup celah partisi) ikut
    // didaftarkan sebagai interaktif E: asalkan naskah belum memakai id itu.
    // Prompt mengikuti state: Buka saat tertutup, Tutup saat terbuka.
    for (const door of built.doors) {
      if (!door.interactive || interactionManager.getInteractable(door.id)) continue;
      interactionManager.registerInteractable({
        id: door.id,
        mesh: door.target,
        prompt: door.isOpen() ? 'ui.close' : 'ui.open',
        distance: 2.6,
        goal: false,
        onInteract: () => {
          door.toggle();
          const registered = interactionManager.getInteractable(door.id);
          if (registered) registered.prompt = door.isOpen() ? 'ui.close' : 'ui.open';
        }
      });
    }
  }

  private unregisterPropMesh(mesh: THREE.Object3D): void {
    // Buang resource dulu: setelah removeFromParent mesh tidak lagi bagian
    // dari pohon scene, jadi bongkar scene berikutnya tidak akan menemukannya
    // dan geometri/tekstur labelnya bocor selama halaman terbuka.
    disposeObject3D(mesh);
    mesh.removeFromParent();
    this.propMeshes = this.propMeshes.filter(m => m !== mesh);
  }

  /**
   * Semua id barang yang bisa diberikan oleh rantai operasi `onUse` interaktif
   * (termasuk cabang if/then/else). Pemindaian berhenti di sini: jalur yang
   * melewati dialog/puzzle sengaja tidak diikuti supaya wadah seperti laci
   * tidak ikut "terambil" bersama isinya.
   */
  private collectGiveItems(ops: ScriptOperation[] | undefined, out: Set<string> = new Set()): Set<string> {
    if (!Array.isArray(ops)) return out;
    for (const op of ops) {
      if (!op || typeof op !== 'object') continue;
      if (op.op === 'giveItem' && typeof op.id === 'string') out.add(op.id);
      else if (op.op === 'if') {
        this.collectGiveItems(op.then, out);
        this.collectGiveItems(op.else, out);
      }
    }
    return out;
  }

  /**
   * Cari interaktif yang memberikan `itemId` lewat onUse langsungnya, untuk
   * memetakan barang ke prop dunia 3D-nya. Wadah (kotak sekring menyimpan
   * kunci, kompor menghidangkan nasi, laci berisi segalanya) masuk daftar
   * pengecualian: yang hilang hanya isinya, bukan bendanya sendiri.
   */
  private findLootSource(itemId: string): string | null {
    const script = scriptRunner.getCurrentScript();
    if (!script) return null;
    const CONTAINERS = new Set(['kotak_sekring', 'kompor', 'laci']);
    for (const inter of script.interactables) {
      if (!this.collectGiveItems(inter.onUse).has(itemId)) continue;
      if (inter.id === itemId) return inter.id;
      if (CONTAINERS.has(inter.id)) return null;
      return inter.id;
    }
    return null;
  }

  /**
   * Prop kecil yang berada tepat di sekitar anchor interaktif: benda yang
   * diberikan selalu digambar pembuat scene di bawah/near titik jangkarnya.
   * Ukuran dibatasi agar dinding, meja, dan perabot besar tidak pernah ikut;
   * penanda interaksi (ring/marker) dikecualikan lewat silsilah `userData`.
   */
  private collectPickupMeshes(built: BuiltScene, anchorId: string): THREE.Object3D[] {
    const a = built.anchors[anchorId];
    if (!a) return [];
    built.group.updateMatrixWorld(true);
    const target = new THREE.Vector3(a[0], a[1], a[2]);
    const tmp = new THREE.Vector3();
    const out: THREE.Object3D[] = [];
    built.group.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.userData.noPickupHide) return;
      for (let p: THREE.Object3D | null = mesh; p; p = p.parent) {
        if (p.userData.interactableId) return; // penanda, bukan prop
      }
      const geo = mesh.geometry;
      if (!geo) return;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      const scale = Math.max(mesh.scale.x, mesh.scale.y, mesh.scale.z);
      if ((geo.boundingSphere?.radius ?? 99) * scale > 0.45) return;
      mesh.getWorldPosition(tmp);
      if (tmp.distanceTo(target) > 0.55) return;
      out.push(mesh);
    });
    return out;
  }

  /**
   * Sembunyikan prop dunia 3D milik `itemId` dan padamkan penandanya.
   * `animate=true` (pemain baru mengambil) memakai animasi mengecil-terangkat;
   * `animate=false` (sinkronisasi awal scene) langsung hilang tanpa animasi.
   * Interaktifnya TIDAK di-unregister: dialog periksa ulang tetap hidup, hanya
   * visualnya yang kosong.
   */
  private hideLootedProp(itemId: string, animate: boolean): void {
    const built = this.builtScene;
    if (!built) return;
    const sourceId = this.findLootSource(itemId);
    if (!sourceId) return;
    const marker = this.propMeshes.find(m => m.userData.interactableId === sourceId);
    if (marker?.userData.looted) return; // sudah disembunyikan
    if (marker) marker.userData.looted = true;
    const meshes = this.collectPickupMeshes(built, sourceId);
    if (!meshes.length) return;
    if (animate) animatePickup(meshes);
    else hidePickupInstantly(meshes);
  }

  /**
   * Anchor dari scene builder dipercaya apa adanya, tapi tetap diperiksa:
   * kalau titiknya justru berada di dalam benda padat (misal anchor terlalu
   * dekat ke dinding), naikkan ke permukaan teratas agar penanda tidak
   * tenggelam di dalam model.
   */
  private sanitizeAnchor(
    anchorPos: [number, number, number],
    half: number,
    boxes: THREE.Box3[],
    occluders: THREE.Object3D[],
    eye: THREE.Vector3
  ): [number, number, number] {
    let [x, y, z] = anchorPos;
    // Uji dengan titik tengah saja. Dulu kotak penanda (±half) dipakai untuk
    // uji, akibatnya penanda yang cuma berdekatan dengan dinding: bukan
    // berada di dalamnya: ikut terangkat sampai plafon.
    const point = new THREE.Vector3();
    const inside = (): THREE.Box3[] => {
      point.set(x, y, z);
      return boxes.filter(box => box.containsPoint(point));
    };
    for (let i = 0; i < 3; i++) {
      const hits = inside();
      if (!hits.length) break;
      y = Math.max(...hits.map(b => b.max.y)) + half;
    }
    if (y > 3.2) {
      const moved = this.resolvePropPosition([x, y, z], half, boxes, occluders, eye);
      return moved;
    }
    return [x, y, z];
  }

  /**
   * Posisi authored untuk hotspot sering menabrak dinding, tertimbun di
   * lantai, atau berada di belakang tembok sehingga tidak bisa dijangkau.
   * Fungsi ini menaruh prop di permukaan terdekat yang bebas hambatan dan
   * masih terlihat dari titik spawn pemain.
   */
  private resolvePropPosition(
    desired: [number, number, number],
    half: number,
    boxes: THREE.Box3[],
    occluders: THREE.Object3D[],
    eye: THREE.Vector3
  ): [number, number, number] {
    const REACH = 2.1;
    const dx = desired[0] ?? 0;
    const dy = desired[1] ?? 0;
    const dz = desired[2] ?? 0;

    const propBox = (x: number, y: number, z: number): THREE.Box3 => new THREE.Box3(
      new THREE.Vector3(x - half, y - half, z - half),
      new THREE.Vector3(x + half, y + half, z + half)
    );

    const clearLineOfSight = (x: number, y: number, z: number): boolean => {
      if (!occluders.length) return true;
      const target = new THREE.Vector3(x, y + 0.1, z);
      const dir = target.clone().sub(eye);
      const distance = dir.length();
      if (distance < 0.05) return true;
      dir.divideScalar(distance);
      this.propRaycaster.set(eye, dir);
      this.propRaycaster.near = 0;
      this.propRaycaster.far = Math.max(0.05, distance - 0.3);
      return this.propRaycaster.intersectObjects(occluders, false).length === 0;
    };

    const placeAt = (x: number, z: number, y0: number): [number, number, number] | null => {
      let y = Math.max(y0, half);
      for (let i = 0; i < 4; i++) {
        const hits = boxes.filter(b => b.intersectsBox(propBox(x, y, z)));
        if (!hits.length) break;
        const top = Math.max(...hits.map(b => b.max.y));
        const nextY = Math.max(top + half, y + 0.05);
        if (nextY > REACH) return null; // menabrak benda tinggi/tembok
        y = nextY;
      }
      if (boxes.some(b => b.intersectsBox(propBox(x, y, z)))) return null;
      if (y > REACH || y < half * 0.5) return null;
      if (!clearLineOfSight(x, y, z)) return null;
      return [x, y, z];
    };

    const direct = placeAt(dx, dz, dy);
    if (direct) return direct;

    // Mundur ke arah pemain sampai bebas hambatan. Ini menolong posisi yang
    // tertutup dinding atau berada di belakang tembok (misalnya pintu keluar)
    // agar tetap muncul di ruangan dan bisa dilihat pemain.
    const toEyeX = eye.x - dx;
    const toEyeZ = eye.z - dz;
    const toEyeLength = Math.hypot(toEyeX, toEyeZ);
    if (toEyeLength > 0.5) {
      const stepX = (toEyeX / toEyeLength) * 0.15;
      const stepZ = (toEyeZ / toEyeLength) * 0.15;
      const maxSteps = Math.min(Math.floor((toEyeLength - 0.8) / 0.15), 32);
      let x = dx;
      let z = dz;
      for (let i = 0; i < maxSteps; i++) {
        x += stepX;
        z += stepZ;
        const placed = placeAt(x, z, dy);
        if (placed) return placed;
      }
    }

    // Cari posisi terdekat yang bebas, berputar dari posisi yang diinginkan.
    for (let r = 0.4; r <= 3.001; r += 0.4) {
      const steps = Math.max(12, Math.round(r * 16));
      let best: [number, number, number] | null = null;
      let bestDistance = Infinity;
      for (let s = 0; s < steps; s++) {
        const angle = (s / steps) * Math.PI * 2;
        const x = dx + Math.cos(angle) * r;
        const z = dz + Math.sin(angle) * r;
        const placed = placeAt(x, z, dy);
        if (!placed) continue;
        const d = (x - dx) * (x - dx) + (z - dz) * (z - dz);
        if (d < bestDistance) {
          bestDistance = d;
          best = placed;
        }
      }
      if (best) return best;
    }

    // Posisi terakhir: minimal tidak tertimbun di bawah lantai.
    return [dx, Math.max(dy, half), dz];
  }

  private defaultSlot(index: number, total: number): [number, number, number] {
    const spread = Math.min(0.55, 2.6 / Math.max(total, 1));
    const angle = -Math.PI / 2 + (index - (total - 1) / 2) * spread;
    const radius = 2.6;
    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
  }

  /**
   * Penanda interaktif.
   *
   * Dua bagian yang selalu menghadap kamera atau selalu tegak:
   * - `diamond` belah ketupat berongga: penanda utama yang terbaca seperti
   *   penunjuk arah, bukan lingkaran datar yang terlihat seperti geometri debug.
   * - `beam` pilar cahaya tegak: menandai posisi objek dari jauh dan di balik
   *   dinding, sekaligus memberi penanda bobot visual.
   * - `core` gumpalan cahaya lembut di pusat belah ketupat.
   *
   * Warna ditentukan peran, bukan dibekukan di sini: hanya tujuan utama yang
   * emas, sisanya netral (lihat applyMarkerGoalStyle + updatePropPulse).
   *
   * - `goal` (tujuan cerita): belah ketupat besar, pilar cahaya, opsional label
   *   mengambang berisi teks objektif supaya pemain tahu harus ke mana.
   * - `flavor` (interaksi biasa): belah ketupat kecil tanpa pilar, warna
   *   netral, redup: hanya terlihat saat didekati, sehingga ruangan tidak
   *   dipenuhi penanda sekaligus.
   *
   * `surface` membedakan bentuk penanda per jenis target, semuanya lewat
   * geometri/tekstur bukan warna supaya tetap terbaca bagi pemain buta warna:
   * - `npc`: tanpa pilar supaya corong tidak menembus badan figur; anchor
   *   konten sudah setinggi kepala sehingga ketupat melayang tepat di atas
   *   orang yang diajak bicara.
   * - `wall`: tanpa pilar (pangkalnya melayang jauh di atas lantai dan malah
   *   terlihat aneh) plus tekstur bersayap kiri-kanan sebagai penanda objek
   *   yang menempel di permukaan tegak: foto, kalender, spanduk, jendela.
   * - `ground`: gaya penuh untuk objek di meja/lantai, chevron plus pilar
   *   cahaya yang jatuh ke permukaan di bawahnya.
   */
  private createPropMesh(
    index: number,
    pos: [number, number, number],
    role: 'goal' | 'flavor' = 'goal',
    labelKey?: string,
    dynamicLabel = false,
    surface: 'npc' | 'wall' | 'ground' = 'ground'
  ): THREE.Group {
    const group = new THREE.Group();
    const isGoal = role === 'goal';
    // Warna awal; bisa berubah tiap objektif berganti (applyMarkerGoalStyle).
    const tint = isGoal ? MARKER_GOLD : MARKER_NEUTRAL;

    // Belah ketupat berongga: selalu menghadap kamera (billboard) supaya
    // terbaca dari arah mana pun. Berongga agar objek di belakangnya tetap
    // terlihat. Tujuan utama memakai texture berisi chevron panah: pembeda
    // bentuk yang tetap jelas bagi pemain buta warna (bukan cuma beda warna).
    const diamondSize = isGoal ? 0.34 : 0.2;
    const diamond = new THREE.Mesh(
      new THREE.PlaneGeometry(diamondSize, diamondSize),
      new THREE.MeshBasicMaterial({
        map: surface === 'wall'
          ? getWallDiamondTexture(isGoal)
          : isGoal ? getGoalDiamondTexture() : getDiamondTexture(),
        color: tint,
        transparent: true,
        opacity: isGoal ? 0.9 : 0.34,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    diamond.position.y = isGoal ? 0.58 : 0.42;
    group.add(diamond);

    // Pilar cahaya: silinder terbuka yang selalu tegak lurus lantai. Berbeda
    // dengan diamond yang billboard, silinder rotasional simetris sehingga
    // terbaca sebagai pancaran dari sudut mana pun tanpa diputar.
    let beam: THREE.Mesh | null = null;
    let beamHeight = 0;
    // Hanya objek di meja/lantai yang dapat pilar: npc dan wall sengaja
    // tanpa corong sesuai kontrak surface di dokumentasi fungsi ini.
    if (isGoal && surface === 'ground') {
      beamHeight = 0.9;
      beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.3, beamHeight, 20, 1, true),
        new THREE.MeshBasicMaterial({
          map: getBeamTexture(),
          color: tint,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );
      // Pangkal berkas di objek, puncaknya berhenti sedikit di bawah diamond.
      beam.position.y = 0.58 - beamHeight / 2;
      group.add(beam);
    }

    // Inti: gumpalan cahaya lembut (sprite radial), pengganti oktahedron
    // yang terlihat seperti geometri debug. Warnanya mengikuti peran.
    const core = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftDotTexture(),
        color: tint,
        transparent: true,
        opacity: isGoal ? 0.5 : 0.26,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    const coreScale = isGoal ? 0.44 : 0.24;
    core.scale.setScalar(coreScale);
    core.position.y = diamond.position.y;
    group.add(core);

    // Label tujuan: teks objektif melayang di atas penanda utama.
    if (isGoal && labelKey) {
      const sprite = this.makeMarkerLabel(t(labelKey));
      if (sprite) {
        sprite.position.y = 0.92;
        group.add(sprite);
        group.userData.label = sprite;
      }
    }

    group.position.set(pos[0], pos[1], pos[2]);
    group.name = `prop_${index}`;
    group.userData.baseY = pos[1];
    group.userData.role = role;
    group.userData.surface = surface;
    group.userData.diamond = diamond;
    group.userData.beam = beam;
    group.userData.beamHeight = beamHeight;
    group.userData.core = core;
    group.userData.coreBase = coreScale;
    // Label dinamis mengganti isinya tiap objektif berganti.
    group.userData.dynamicLabel = dynamicLabel;
    return group;
  }

  /**
   * Apakah penanda ini WAJIB untuk progresi objektif yang sedang berjalan?
   *
   * Hanya penanda `goalFor` yang cocok dengan objektif aktif yang berperan
   * tujuan (penanda emas yang tampil di dunia). Interaktif lain, termasuk
   * tujuan statis lama, tak lagi pernah menyala: pemain tetap bisa memakainya
   * lewat aim + E, tanpa penanda.
   */
  private isMarkerGoal(marker: THREE.Object3D): boolean {
    const goalFor = marker.userData.goalFor as string[] | null | undefined;
    if (!goalFor || !goalFor.length) return false;
    return goalFor.includes(scriptRunner.getObjective().id);
  }

  /**
   * Ganti warna penanda ketika status tujuan berubah.
   *
   * Emas hanya untuk penanda wajib objektif aktif; penanda lain netral
   * abu-abu (dan memang disembunyikan total oleh updatePropPulse).
   */
  private applyMarkerGoalStyle(marker: THREE.Object3D, isGoal: boolean): void {
    const color = isGoal ? MARKER_GOLD : MARKER_NEUTRAL;
    const diamond = marker.userData.diamond as THREE.Mesh | undefined;
    if (diamond) {
      (diamond.material as THREE.MeshBasicMaterial).color.setHex(color);
    }
    const beam = marker.userData.beam as THREE.Mesh | undefined;
    if (beam) {
      (beam.material as THREE.MeshBasicMaterial).color.setHex(color);
    }
    const core = marker.userData.core as THREE.Sprite | undefined;
    if (core) {
      core.material.color.setHex(color);
    }
  }

  /**
   * Pilih SEMUA penanda wajib objektif aktif (boleh lebih dari satu), lalu
   * urutkan: yang sedang diarahkan lebih dulu, baru yang terdekat. Inilah
   * satu-satunya penanda yang tampil di dunia dan berwarna emas; interaktif
   * lain (termasuk tujuan statis lama) tak pernah menyala karena progresi
   * scene kini ditandai eksplisit lewat `goalFor` di naskah bab.
   *
   * Objek yang sudah diambil (looted) atau marker yatim tersingkir; penanda
   * yang sudah pernah dipakai TIDAK disingkirkan selama objektifnya masih
   * berlaku, karena ia tetap bagian dari checklist (mis. 3 benda wajib di
   * b01) sampai objektif berpindah.
   */
  private findGoalMarkers(targetId: string | null, camPos: THREE.Vector3): number[] {
    const objectiveId = scriptRunner.getObjective().id;
    const dist2 = (m: THREE.Object3D) =>
      (m.position.x - camPos.x) ** 2 + (m.position.z - camPos.z) ** 2;

    const goalIdx: number[] = [];
    const dists: number[] = [];
    for (let i = 0; i < this.propMeshes.length; i++) {
      const m = this.propMeshes[i];
      if (m.userData.looted || !m.parent) continue;
      const goalFor = m.userData.goalFor as string[] | null | undefined;
      if (!goalFor || !goalFor.includes(objectiveId)) continue;
      goalIdx.push(i);
      dists.push(dist2(m));
    }
    if (!goalIdx.length) return goalIdx;

    // Urutkan selection-sort kecil: indeks di-depan = penanda utama (pip
    // kompas + kandidat label), sisanya tetap tampil penuh di dunia.
    const aimed = targetId !== null
      ? goalIdx.findIndex(i => this.propMeshes[i].userData.interactableId === targetId)
      : -1;
    if (aimed > 0) {
      [goalIdx[0], goalIdx[aimed]] = [goalIdx[aimed], goalIdx[0]];
      [dists[0], dists[aimed]] = [dists[aimed], dists[0]];
    }
    for (let a = 1; a < goalIdx.length; a++) {
      let best = a;
      for (let b = a + 1; b < goalIdx.length; b++) if (dists[b] < dists[best]) best = b;
      if (best !== a) {
        [goalIdx[a], goalIdx[best]] = [goalIdx[best], goalIdx[a]];
        [dists[a], dists[best]] = [dists[best], dists[a]];
      }
    }
    return goalIdx;
  }

  /**
   * Kompas HUD: kepala pita = arah pandang, pip emas = penanda utama. Relasi
   * dipakai (bukan bearing absolut) karena pita sudah digulir oleh heading;
   * pip jadi elemen terpisah agar tetap di posisinya walau arah tak berubah.
   */
  private updateCompass(fwd: THREE.Vector3, camPos: THREE.Vector3, marker: THREE.Object3D | null): void {
    const heading = Math.atan2(fwd.x, -fwd.z);
    let goalRel: number | null = null;
    if (marker) {
      const dx = marker.position.x - camPos.x;
      const dz = marker.position.z - camPos.z;
      if (dx * dx + dz * dz > 0.04) {
        const bearing = Math.atan2(dx, -dz);
        let rel = bearing - heading;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        goalRel = rel;
      }
    }
    this.hud?.setCompass(heading, goalRel);
  }

  /**
   * Perbarui label mengambang pada semua penanda tujuan dinamis agar selalu
   * menampilkan objektif yang baru saja ditetapkan.
   */
  private refreshGoalLabels(objectiveText: string): void {
    const key = typeof objectiveText === 'string' ? objectiveText : '';
    for (const marker of this.propMeshes) {
      if (!marker.userData.dynamicLabel) continue;
      const group = marker as THREE.Group;
      const label = group.userData.label as THREE.Sprite | undefined;
      if (!label) {
        if (!key) continue;
        const sprite = this.makeMarkerLabel(t(key));
        if (!sprite) continue;
        sprite.position.y = 0.92;
        group.add(sprite);
        group.userData.label = sprite;
        continue;
      }
      if (!key) {
        label.visible = false;
        continue;
      }
      const canvas = this.renderLabelCanvas(t(key));
      if (!canvas) continue;
      const material = label.material as THREE.SpriteMaterial;
      material.map?.dispose();
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      material.map = texture;
      material.needsUpdate = true;
      const scale = 0.0042;
      label.scale.set(canvas.width * scale, 64 * scale, 1);
      label.userData.baseScale = { w: canvas.width * scale, h: 64 * scale };
    }
  }

  /** Teks label kecil di atas penanda tujuan (sprite billboard). */
  private makeMarkerLabel(text: string): THREE.Sprite | null {
    const canvas = this.renderLabelCanvas(text);
    if (!canvas) return null;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      depthTest: false
    });
    const sprite = new THREE.Sprite(material);
    const scale = 0.0042;
    sprite.scale.set(canvas.width * scale, 64 * scale, 1);
    sprite.userData.baseScale = { w: canvas.width * scale, h: 64 * scale };
    sprite.renderOrder = 20;
    return sprite;
  }

  /** Gambar teks label ke kanvas pil berbingkai emas. */
  private renderLabelCanvas(text: string): HTMLCanvasElement | null {
    if (!text) return null;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Teks objektif bisa panjang; perkecil huruf dulu sebelum memotong.
    const maxW = 460;
    const pad = 44;
    let size = 34;
    let w = 0;
    for (; size >= 16; size -= 2) {
      ctx.font = `600 ${size}px system-ui, sans-serif`;
      w = Math.ceil(ctx.measureText(text).width) + pad;
      if (w <= maxW) break;
    }
    w = Math.min(maxW, w);

    const font = `600 ${size}px system-ui, sans-serif`;
    canvas.width = w;
    canvas.height = 64;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Latar pil gelap agar teks tetap terbaca di atas tekstur ramai.
    const r = 26;
    ctx.fillStyle = 'rgba(8, 7, 7, 0.82)';
    ctx.beginPath();
    ctx.roundRect(2, 6, w - 4, 52, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 205, 120, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffe9bd';
    ctx.fillText(text, w / 2, 33);
    return canvas;
  }

  /**
   * Animasi penanda: denyut, melayang, dan sorotan ketika sedang diarahkan.
   *
   * SEMUA penanda wajib objektif aktif (goalFor, boleh lebih dari satu)
   * menyala emas penuh; di antaranya, yang terdekat/berada di depan kamera
   * menjadi penanda utama untuk pip kompas dan label teks. Interaktif lain,
   * termasuk penanda tujuan objektif yang sedang tidak berlaku, disembunyikan
   * total: pemain menemukannya lewat penglihatan dan prompt E, bukan lewat
   * penanda.
   */
  private updatePropPulse(): void {
    const now = performance.now();
    const targetId = interactionManager.getCurrentTarget()?.id ?? null;
    const camQuat = this.engine?.camera.quaternion;
    const cam = this.engine?.camera;
    // Posisi dunia: camera.position selalu [0,0,0] lokal, nilai sebenarnya
    // ada di matriks dunia (turunan yawObject).
    const camPos = this.pulseCamPos;
    if (cam) {
      cam.updateWorldMatrix(true, false);
      camPos.setFromMatrixPosition(cam.matrixWorld);
    }
    const fwd = this.pulseFwd;
    if (cam) cam.getWorldDirection(fwd);

    // Tanpa penanda di scene, kompas tetap diperbarui (mata angin saja).
    if (!this.propMeshes.length) {
      this.updateCompass(fwd, camPos, null);
      return;
    }

    // Semua penanda wajib objektif aktif (boleh lebih dari satu). Di depan
    // daftar: yang sedang diarahkan, lalu yang terdekat; elemen itulah yang
    // menjadi sasaran pip kompas dan satu-satunya label tujuan mengambang.
    const goalIdx = this.findGoalMarkers(targetId, camPos);
    const primaryIdx = goalIdx.length ? goalIdx[0] : -1;
    const goalSet = new Set(goalIdx);
    this.updateCompass(fwd, camPos, primaryIdx >= 0 ? this.propMeshes[primaryIdx] : null);

    // Hanya SATU label yang tampil tiap frame, dan harus milik penanda
    // utama yang benar-benar terlihat di depan kamera. Penanda wajib lain
    // tetap tampil sebagai belah ketupat emas tanpa teks; interaksi biasa
    // sama sekali tanpa penanda - teksnya muncul lewat prompt E saat pemain
    // mengarahkan pandangan ke objeknya.
    let labelIdx = -1;
    let labelScore = Number.POSITIVE_INFINITY;
    for (let i = 0; i < this.propMeshes.length; i++) {
      if (i !== primaryIdx) continue;
      const marker = this.propMeshes[i];
      if (marker.userData.looted) continue;
      if (!marker.parent || !marker.userData.label) continue;
      if (!this.isMarkerGoal(marker)) continue;
      const active = targetId !== null && marker.userData.interactableId === targetId;
      const dx = marker.position.x - camPos.x;
      const dz = marker.position.z - camPos.z;
      const dist = cam ? Math.hypot(dx, dz) : Number.POSITIVE_INFINITY;
      if (!active && dist >= 9) continue;
      // Penanda yang sudah sangat dekat (≤1,3 m: termasuk yang di-cull
      // karena pemain berdiri tepat di atasnya) tak boleh terpilih: teks di
      // depan mata menutupi pandangan, dan penandanya sendiri justru tak
      // tampil di layar.
      if (dist < 1.3) continue;
      // Bidang pandang horizontal kamera ±88° (fov 75°). Uji tanda semata
      // masih lolos untuk sudut 89°: label jadi terpasang untuk penanda
      // yang ada di luar bingkai. Kini harus benar-benar tampak di layar.
      if (!active && cam && dist > 0) {
        const cosView = (fwd.x * dx + fwd.z * dz) / dist;
        if (cosView < 0.68) continue;
      }
      const score = active ? -1 : dist;
      if (score < labelScore) { labelScore = score; labelIdx = i; }
    }

    for (let i = 0; i < this.propMeshes.length; i++) {
      const marker = this.propMeshes[i];
      // Penanda barang yang sudah diambil: padam permanen (interaktifnya
      // masih bisa dipakai untuk dialog periksa ulang, tapi tidak menyala).
      if (marker.userData.looted) {
        if (marker.visible) marker.visible = false;
        const lootedLabel = marker.userData.label as THREE.Sprite | undefined;
        if (lootedLabel && lootedLabel.visible) lootedLabel.visible = false;
        continue;
      }
      if (!marker.parent) continue;

      const active = targetId !== null && marker.userData.interactableId === targetId;
      // Hanya penanda wajib objektif aktif yang tampil; sisanya (interaksi
      // flavor, penanda tujuan objektif lain) disembunyikan total. Pemain
      // menemukan benda flavor lewat penglihatan dan prompt E, bukan lewat
      // hutan belah ketupat yang memenuhi layar.
      const isGoal = goalSet.has(i);
      const dist = cam
        ? Math.hypot(marker.position.x - camPos.x, marker.position.z - camPos.z)
        : Number.POSITIVE_INFINITY;

      // Berdiri tepat di atas tujuan (spawn di kasur, singgah di ambang):
      // penanda berjarak ~0 menempel di wajah kamera dan inti sprite-nya
      // berskala jarak menutupi seluruh layar. Sembunyikan sampai pemain
      // menjauh: objektif tetap terbaca dari teks HUD dan prompt E.
      if (dist < 1.3) {
        if (marker.visible) marker.visible = false;
        const nearLabel = marker.userData.label as THREE.Sprite | undefined;
        if (nearLabel && nearLabel.visible) nearLabel.visible = false;
        continue;
      }

      // Status tujuan bisa berubah kapan saja (objektif baru); gaya
      // disegarkan hanya saat transisi agar tidak menulis material tiap frame.
      if (marker.userData.goalActive !== isGoal) {
        marker.userData.goalActive = isGoal;
        this.applyMarkerGoalStyle(marker, isGoal);
      }

      if (!isGoal) {
        if (marker.visible) marker.visible = false;
        const hidden = marker.userData.label as THREE.Sprite | undefined;
        if (hidden && hidden.visible) hidden.visible = false;
        continue;
      }
      if (!marker.visible) marker.visible = true;

      const baseY = marker.userData.baseY as number;
      marker.position.y = baseY + Math.sin(now * 0.0021 + i * 1.7) * 0.05;
      const scale = active ? 1.3 + Math.sin(now * 0.006) * 0.05 : 1;
      marker.scale.setScalar(scale);

      // Belah ketupat selalu menghadap kamera (billboard) supaya terbaca dari
      // arah mana pun; pilar cahaya justru harus tetap tegak lurus lantai,
      // jadi tidak ikut diputar.
      const diamond = marker.userData.diamond as THREE.Mesh | undefined;
      if (diamond) {
        if (camQuat) diamond.quaternion.copy(camQuat);
        const diamondMat = diamond.material as THREE.MeshBasicMaterial;
        // Denyut halus: tujuan terasa "hidup" tanpa berkedip agresif.
        const pulse = 0.72 + Math.sin(now * 0.003 + i) * 0.2;
        diamondMat.opacity = active ? 0.98 : pulse;
      }

      const beam = marker.userData.beam as THREE.Mesh | undefined;
      if (beam) {
        const beamMat = beam.material as THREE.MeshBasicMaterial;
        const pulse = 0.32 + Math.sin(now * 0.0026 + i) * 0.1;
        beamMat.opacity = active ? 0.5 : pulse;
      }

      const core = marker.userData.core as THREE.Sprite | undefined;
      if (core) {
        const coreMat = core.material as THREE.SpriteMaterial;
        // Nafas cahaya: kepadatan sprite berdenyut pelan. Sprite radial tidak
        // perlu diputar: putaran hanya memutar gradasinya dan tak terlihat.
        const coreBase = marker.userData.coreBase as number;
        coreMat.opacity = active ? 0.9 : 0.5 + Math.sin(now * 0.003 + i) * 0.16;
        core.scale.setScalar(coreBase * (active ? 1.18 : 1 + Math.sin(now * 0.0024 + i) * 0.05));
      }

      // Label tujuan ikut melayang; hanya tampil untuk tujuan yang sedang
      // menyala, dan tetap dibatasi jarak supaya ruangan tidak dipenuhi teks
      // dari penanda yang jauh.
      const label = marker.userData.label as THREE.Sprite | undefined;
      if (label) {
        const show = i === labelIdx;
        if (label.visible !== show) label.visible = show;
        if (show) {
          const mat = label.material as THREE.SpriteMaterial;
          // Lebar layar dijaga tetap: sprite berskala dunia, jadi tanpa
          // penyusutan label 1,9 m menutupi seluruh layar ketika marker
          // tinggal di depan pemain: dan memudar sebelum menutupi pandangan.
          const base = label.userData.baseScale as { w: number; h: number } | undefined;
          if (base) {
            const shrink = Math.min(1, Math.max(0.34, dist / 3.2));
            label.scale.set(base.w * shrink, base.h * shrink, 1);
          }
          const fade = Math.min(1, Math.max(0, (dist - 0.9) / 0.9));
          mat.opacity = (active ? 1 : 0.82) * fade;
          label.position.y = 0.92 + Math.sin(now * 0.0018 + i) * 0.03;
        }
      }
    }
  }

  private returnFromOverlay(): void {
    if (this.gameState === 'playing') {
      hideControlsHint();
      this.hideAllScreens();
      this.overlayActive = false;
      this.hud?.show();
      this.updateDayIndicator();
      this.engine?.start();
      interactionManager.setEnabled(!gameState.get('inDialog'));
      // Overlay ditutup lewat klik tombol (gesture pengguna): kunci ulang
      // kursor otomatis, terutama setelah puzzle selesai/dibatalkan. Bila
      // browser menolak, hint "klik untuk mengunci" tetap menuntun pemain.
      inputManager.requestPointerLockIfActivated();
      this.refreshPointerHint();
    } else if (this.gameState === 'paused') {
      this.showScreen(this.pauseMenu!);
    } else {
      this.showMainMenu();
    }
  }

  private showScreen(screen: { show(): void } | null | undefined): void {
    hideControlsHint(); // panel petunjuk jangan menumpuk di bawah layar lain
    this.hideAllScreens();
    screen?.show();
    this.overlayActive = true;
    this.currentScreen = screen?.constructor?.name ?? 'screen';
    this.refreshPointerHint();
  }

  private hideAllScreens(): void {
    this.bootScreen?.hide();
    this.languageScreen?.hide();
    this.mainMenu?.hide();
    this.settingsScreen?.hide();
    this.loadScreen?.hide();
    this.pauseMenu?.hide();
    this.hud?.hide();
    this.daySummary?.hide();
    this.journalScreen?.hide();
    this.inventoryScreen?.hide();
    this.evidenceBoard?.hide();
    this.phoneScreen?.hide();
    this.dialogScreen?.hide();
    this.galleryScreen?.hide();
    this.creditsScreen?.hide();
    this.chapterSelect?.hide();
    this.puzzleScreen?.hide();
    this.endingScreen?.hide();
    this.prologueScreen?.hide();
    this.overlayActive = true;
    this.currentScreen = null;
  }

  async dispose(): Promise<void> {
    document.body.classList.remove('perception-low');
    window.removeEventListener('keydown', this.boundHandleGlobalKeys);
    this.offPointerLockChange?.();
    this.offPointerLockChange = null;
    this.offSettings?.();
    this.offSettings = null;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.engine?.stop();
    await this.engine?.dispose();
    // Sub-sistem render punya resource milik sendiri (lampu, partikel,
    // subscription setelan). Tanpa ini dispose() tidak benar-benar selesai.
    this.fpsController?.dispose();
    this.lighting?.dispose();
    this.particles?.dispose();
    this.chaseDirector?.dispose();
    this.stealthDirector?.dispose();
    this.qteScreen?.destroy();
    if (this.flashlightCone) {
      this.flashlightCone.geometry.dispose();
      (this.flashlightCone.material as THREE.Material).dispose();
      this.flashlightCone = null;
    }
  }
}

let gameInstance: Game | null = null;

export async function createGame(canvas: HTMLCanvasElement): Promise<Game> {
  gameInstance = new Game();
  await gameInstance.initialize(canvas);
  // Debug handle for console/QA scripting. Always on in dev; opt-in in a build
  // via localStorage.setItem('asap-debug', '1') before the game boots.
  const debugEnabled = (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV
    || (typeof localStorage !== 'undefined' && localStorage.getItem('asap-debug') === '1');
  if (typeof window !== 'undefined' && debugEnabled) {
    (window as unknown as Record<string, unknown>).__asap = {
      game: gameInstance,
      // sceneFactory ikut terekspos supaya QA bisa membangun adegan tertentu
      // dari console (mis. mengukur draw call renderer.info tanpa masuk bab).
      sceneFactory,
      eventBus,
      gameState,
      scriptRunner,
      interactionManager,
      saveManager,
      journalManager,
      chapterManager,
      endingManager,
      achievementManager
    };
  }
  return gameInstance;
}

export function getGame(): Game | null {
  return gameInstance;
}
