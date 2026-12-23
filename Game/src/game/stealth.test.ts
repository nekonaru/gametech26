import * as THREE from 'three';
import { Loader } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StealthDirector, HideZone, PatrolRoute, StealthContext } from './stealth.js';
import { gameState } from './state.js';
import { eventBus } from '../core/events.js';
import { audioManager } from '../core/audio.js';
import { settingsManager } from '../core/settings.js';

type ActivePatrolInternals = {
  mesh: THREE.LOD;
  isFallback: boolean;
  mixer: THREE.AnimationMixer | null;
  idleAction: THREE.AnimationAction | null;
  walkAction: THREE.AnimationAction | null;
  moving: boolean;
  cone: THREE.Mesh | null;
  index: number;
  waitUntil: number;
};

type StealthInternals = {
  routes: Map<string, PatrolRoute>;
  hideZones: HideZone[];
  active: Map<string, ActivePatrolInternals>;
  characterTemplate: THREE.Object3D | null;
  characterClips: THREE.AnimationClip[];
  characterLoading: Promise<void> | null;
  noise: { x: number; z: number; radius: number; until: number } | null;
  swapToCharacter: (patrol: ActivePatrolInternals) => void;
};

function ctxAt(x: number, z: number, overrides: Partial<StealthContext> = {}): StealthContext {
  return {
    playerPosition: new THREE.Vector3(x, 0, z),
    sceneId: 'uji',
    crouching: false,
    running: false,
    inDialog: false,
    paused: false,
    ...overrides
  };
}

function firstPatrol(d: StealthDirector): ActivePatrolInternals {
  return [...(d as unknown as StealthInternals).active.values()][0]!;
}

/** Template karakter palsu: satu mesh dengan geometri, material, dan peta tekstur. */
function characterTemplate() {
  const map = new THREE.Texture();
  const material = new THREE.MeshStandardMaterial({ map });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.2), material);
  const group = new THREE.Group();
  group.add(mesh);
  return { group, mesh, material, map };
}

function directorWith(
  routes: PatrolRoute[],
  hideZones: HideZone[] = []
): StealthDirector {
  const d = new StealthDirector();
  const internals = d as unknown as StealthInternals;
  internals.routes = new Map(routes.map(r => [r.id, r]));
  internals.hideZones = hideZones;
  return d;
}

const ROUTE: PatrolRoute = {
  id: 'uji',
  scene: 'uji',
  points: [[0, -2], [3, -4]],
  waitMs: 800,
  speed: 0,
  viewDistance: 6
};

const ZONE: HideZone = {
  id: 'sembunyi_uji',
  scene: 'uji',
  position: [0, 0, -2.5],
  radius: 1.5,
  enabled: true
};

describe('stealth', () => {
  beforeEach(() => {
    settingsManager.reset();
    gameState.reset();
    gameState.update({ jam: '08:00' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('deteksi naik saat pemain terlihat patrol', () => {
    const d = directorWith([ROUTE]);
    const parent = new THREE.Group();
    d.startPatrol('uji', parent);
    d.update(1, {
      playerPosition: new THREE.Vector3(0.5, 0, -2.5),
      sceneId: 'uji', crouching: false, running: false, inDialog: false, paused: false
    });
    expect(d.getDetection()).toBeGreaterThan(0);
    expect(gameState.get('variables').deteksi).toBe(d.getDetection());
    d.dispose();
  });

  it('zona sembunyi menekan deteksi dan menandai tersembunyi', () => {
    const d = directorWith([ROUTE], [ZONE]);
    const parent = new THREE.Group();
    d.startPatrol('uji', parent);
    d.attach(parent, 'uji');
    d.update(0.5, {
      playerPosition: new THREE.Vector3(0, 0, -2.5),
      sceneId: 'uji', crouching: true, running: false, inDialog: false, paused: false
    });
    expect(d.isHidden()).toBe(true);
    expect(gameState.get('variables').tersembunyi).toBe(true);
    expect(d.getDetection()).toBe(0);
    d.dispose();
  });

  it('patrol di luar jam aktif tidak mulai', () => {
    const route: PatrolRoute = { ...ROUTE, id: 'pagi', activeHours: ['06:00', '07:00'] };
    const d = directorWith([route]);
    const parent = new THREE.Group();
    d.startPatrol('pagi', parent);
    const active = (d as unknown as { active: Map<string, unknown> }).active;
    expect(active.size).toBe(0);
    d.dispose();
  });

  it('load membaca rute dan zona dari fetch', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ routes: [ROUTE], hideZones: [ZONE] })
    })));
    const d = new StealthDirector();
    await d.load();
    const internals = d as unknown as StealthInternals;
    expect(internals.routes.get('uji')?.scene).toBe('uji');
    expect(internals.hideZones).toHaveLength(1);
    vi.unstubAllGlobals();
    d.dispose();
  });

  it('patrol dalam jam aktif mulai dan berhenti bersih', () => {
    const route: PatrolRoute = { ...ROUTE, id: 'pagi', activeHours: ['07:00', '09:00'] };
    const d = directorWith([route]);
    const parent = new THREE.Group();
    d.startPatrol('pagi', parent);
    const active = (d as unknown as { active: Map<string, unknown> }).active;
    expect(active.size).toBe(1);
    d.stopPatrol('pagi');
    expect(active.size).toBe(0);
    d.dispose();
  });

  it('kebisingan menarik patrol ke titik sumber', () => {
    const route: PatrolRoute = { ...ROUTE, speed: 1.5, waitMs: 0 };
    const d = directorWith([route]);
    const parent = new THREE.Group();
    d.startPatrol('uji', parent);
    d.makeNoise(3, -8, 7);
    d.update(1, {
      playerPosition: new THREE.Vector3(-20, 0, -20),
      sceneId: 'uji', crouching: false, running: false, inDialog: false, paused: false
    });
    const active = (d as unknown as { active: Map<string, { mesh: THREE.Object3D }> }).active;
    const patrol = [...active.values()][0];
    expect(patrol.mesh.position.z).toBeLessThan(-2.5);
    d.dispose();
  });

  it('menonaktifkan zona menyembunyikan cincinnya', () => {
    const d = directorWith([ROUTE], [ZONE]);
    const parent = new THREE.Group();
    d.attach(parent, 'uji');
    const rings = (d as unknown as { rings: Map<string, THREE.Mesh> }).rings;
    expect(rings.get('sembunyi_uji')?.visible).toBe(true);
    d.setHideZone('sembunyi_uji', false);
    expect(rings.get('sembunyi_uji')?.visible).toBe(false);
    d.dispose();
  });

  it('dispose menghentikan patrol dan mereset deteksi', () => {
    const d = directorWith([ROUTE]);
    const parent = new THREE.Group();
    d.startPatrol('uji', parent);
    d.update(1, {
      playerPosition: new THREE.Vector3(0.5, 0, -2.5),
      sceneId: 'uji', crouching: false, running: false, inDialog: false, paused: false
    });
    expect(d.getDetection()).toBeGreaterThan(0);
    d.dispose();
    const active = (d as unknown as { active: Map<string, unknown> }).active;
    expect(active.size).toBe(0);
    expect(d.getDetection()).toBe(0);
    expect(parent.children).toHaveLength(0);
  });

  it('load mengabaikan respons gagal dan menangkap error jaringan', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    const d = new StealthDirector();
    await d.load();
    expect((d as unknown as StealthInternals).routes.size).toBe(0);
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    await d.load();
    expect(warn).toHaveBeenCalled();
    d.dispose();
  });

  it('startPatrol mengabaikan id tak dikenal dan patrol ganda', () => {
    const d = directorWith([ROUTE]);
    const parent = new THREE.Group();
    d.startPatrol('tidak_ada', parent);
    d.startPatrol('uji', parent);
    d.startPatrol('uji', parent);
    expect((d as unknown as StealthInternals).active.size).toBe(1);
    d.dispose();
  });

  it('karakter patrol menggantikan kapsul dan animasi idle/walk berganti', async () => {
    const d = directorWith([{ ...ROUTE, points: [[0, 0], [3, 0]], speed: 1.5, waitMs: 0 }]);
    const internals = d as unknown as StealthInternals;
    const template = characterTemplate();
    internals.characterTemplate = template.group;
    internals.characterClips = [
      new THREE.AnimationClip('Idle', 1, []),
      new THREE.AnimationClip('Walking_A', 1, [])
    ];
    const parent = new THREE.Group();
    d.startPatrol('uji', parent);
    await Promise.resolve();
    const patrol = firstPatrol(d);
    expect(patrol.isFallback).toBe(false);
    expect(patrol.mixer).not.toBeNull();
    expect(patrol.mesh.levels).toHaveLength(2);
    expect(patrol.idleAction?.isRunning()).toBe(true);

    d.update(0.5, ctxAt(-20, -20));
    expect(patrol.moving).toBe(true);
    expect(patrol.walkAction?.timeScale).toBeCloseTo(1.5 / 1.4);

    patrol.mesh.position.set(3, 0, 0);
    d.update(0.5, ctxAt(-20, -20));
    expect(patrol.moving).toBe(false);
    d.dispose();
  });

  it('swapToCharacter berhenti tanpa template atau saat mesh bukan LOD', () => {
    const d = directorWith([ROUTE]);
    const internals = d as unknown as StealthInternals;
    const fake = { mesh: new THREE.LOD() } as unknown as ActivePatrolInternals;
    expect(() => internals.swapToCharacter(fake)).not.toThrow();
    const template = characterTemplate();
    internals.characterTemplate = template.group;
    fake.mesh = new THREE.Group() as unknown as THREE.LOD;
    expect(() => internals.swapToCharacter(fake)).not.toThrow();
    d.dispose();
  });

  it('swapToCharacter memakai klip idle tanpa klip walk bila tidak ada', async () => {
    const d = directorWith([ROUTE]);
    const internals = d as unknown as StealthInternals;
    const template = characterTemplate();
    internals.characterTemplate = template.group;
    internals.characterClips = [new THREE.AnimationClip('Idle', 1, [])];
    d.startPatrol('uji', new THREE.Group());
    await Promise.resolve();
    const patrol = firstPatrol(d);
    expect(patrol.walkAction).toBeNull();
    expect(patrol.idleAction?.isRunning()).toBe(true);
    d.dispose();
  });

  it('kegagalan memuat karakter memakai kapsul cadangan', async () => {
    // FileLoader menyimpan cache permintaan per URL, jadi kegagalan di level
    // fetch bisa menggantung pada run berikutnya. Gagalkan loadAsync langsung.
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const load = vi.spyOn(Loader.prototype, 'loadAsync').mockRejectedValue(new Error('offline'));
    const d = directorWith([ROUTE]);
    d.startPatrol('uji', new THREE.Group());
    await (d as unknown as StealthInternals).characterLoading;
    expect(load).toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
    expect(firstPatrol(d).isFallback).toBe(true);
    d.dispose();
  });

  it('noise dibatasi minimal radius 1 dan kedaluwarsa mengembalikan patrol ke rute', () => {
    const d = directorWith([{ ...ROUTE, speed: 1.5, waitMs: 0 }]);
    const internals = d as unknown as StealthInternals;
    d.startPatrol('uji', new THREE.Group());
    d.makeNoise(0, 0, 0.1);
    expect(internals.noise?.radius).toBe(1);
    internals.noise!.until = 0;
    const before = firstPatrol(d).mesh.position.clone();
    d.update(0.5, ctxAt(-20, -20));
    expect(firstPatrol(d).mesh.position.distanceTo(before)).toBeGreaterThan(0);
    firstPatrol(d).mesh.position.set(3, 0, -4);
    d.update(0.5, ctxAt(-20, -20));
    expect(firstPatrol(d).index).toBe(1);
    d.dispose();
  });

  it('langkah kaki patrol terdengar spasial saat pemain dekat', () => {
    const play = vi.spyOn(audioManager, 'playProcedural').mockReturnValue(null);
    const d = directorWith([{ ...ROUTE, points: [[0, 0], [10, 0]], speed: 6 }]);
    d.startPatrol('uji', new THREE.Group());
    d.update(0.5, ctxAt(1, 0));
    expect(play).toHaveBeenCalledWith('footstep', expect.objectContaining({ spatial: true }));
    d.dispose();
  });

  it('event warned, spotted, dan lost mengikuti ambang deteksi', () => {
    const events: string[] = [];
    const offs = [
      eventBus.on('stealth:warned', () => events.push('warned')),
      eventBus.on('stealth:spotted', () => events.push('spotted')),
      eventBus.on('stealth:lost', () => events.push('lost'))
    ];
    const d = directorWith([ROUTE]);
    d.startPatrol('uji', new THREE.Group());
    for (let i = 0; i < 6; i++) d.update(0.5, ctxAt(0, -2, { running: true }));
    expect(d.getDetection()).toBeGreaterThanOrEqual(0.8);
    for (let i = 0; i < 10 && events.length < 3; i++) d.update(0.5, ctxAt(-20, -20));
    expect(events).toEqual(['warned', 'spotted', 'lost']);
    expect(d.getDetection()).toBeLessThanOrEqual(0.3);
    offs.forEach(off => off());
    d.dispose();
  });

  it('laju deteksi mengikuti mode berlari, berjalan, dan jongkok', () => {
    const measure = (overrides: Partial<StealthContext>) => {
      const d = directorWith([ROUTE]);
      d.startPatrol('uji', new THREE.Group());
      d.update(1, ctxAt(0, -2, overrides));
      const value = d.getDetection();
      d.dispose();
      return value;
    };
    expect(measure({ running: true })).toBeCloseTo(0.36);
    expect(measure({})).toBeCloseTo(0.2);
    expect(measure({ crouching: true })).toBeCloseTo(0.08);
  });

  it('tingkat stealth mengalikan laju deteksi tanpa mengubah cabang', () => {
    const measure = (level: 'cerita' | 'normal' | 'tegang') => {
      settingsManager.update('accessibility', { stealthLevel: level });
      const d = directorWith([ROUTE]);
      d.startPatrol('uji', new THREE.Group());
      d.update(1, ctxAt(0, -2));
      const value = d.getDetection();
      d.dispose();
      return value;
    };
    expect(measure('cerita')).toBeCloseTo(0.1);
    expect(measure('normal')).toBeCloseTo(0.2);
    expect(measure('tegang')).toBeCloseTo(0.3);
  });

  it('pause dan dialog membekukan gerak patrol dan menurunkan deteksi', () => {
    const d = directorWith([{ ...ROUTE, speed: 1.5 }]);
    d.startPatrol('uji', new THREE.Group());
    const start = firstPatrol(d).mesh.position.clone();
    d.update(1, ctxAt(0, -2, { paused: true }));
    d.update(1, ctxAt(0, -2, { inDialog: true }));
    expect(firstPatrol(d).mesh.position.distanceTo(start)).toBe(0);
    expect(d.getDetection()).toBe(0);
    d.dispose();
  });

  it('zona sembunyi nonaktif atau di luar radius tidak menandai tersembunyi', () => {
    const d = directorWith([ROUTE], [{ ...ZONE, radius: 0.5 }]);
    d.attach(new THREE.Group(), 'uji');
    d.update(0.5, ctxAt(0, -2.5));
    expect(d.isHidden()).toBe(false);
    d.setHideZone('sembunyi_uji', false);
    d.update(0.5, ctxAt(0, -2.5));
    expect(d.isHidden()).toBe(false);
    d.dispose();
  });

  it('attach hanya memasang cincin scene ini dan menghormati zona nonaktif', () => {
    const d = directorWith([ROUTE], [
      ZONE,
      { ...ZONE, id: 'lain', scene: 'lain' },
      { ...ZONE, id: 'mati', enabled: false }
    ]);
    const parent = new THREE.Group();
    d.attach(parent, 'uji');
    const rings = (d as unknown as { rings: Map<string, THREE.Mesh> }).rings;
    expect([...rings.keys()].sort()).toEqual(['mati', 'sembunyi_uji']);
    expect(rings.get('mati')?.visible).toBe(false);
    expect(parent.children).toHaveLength(2);
    d.dispose();
  });

  it('stopPatrol dan setHideZone mengabaikan id tak dikenal', () => {
    const d = directorWith([ROUTE], [ZONE]);
    expect(() => d.stopPatrol('tidak_ada')).not.toThrow();
    expect(() => d.setHideZone('tidak_ada', false)).not.toThrow();
    d.dispose();
  });

  it('kerucut pandang mengikuti deteksi dan dispose melepas template karakter', () => {
    const d = directorWith([{ ...ROUTE, viewDistance: 2 }]);
    const internals = d as unknown as StealthInternals;
    const template = characterTemplate();
    internals.characterTemplate = template.group;
    internals.characterClips = [new THREE.AnimationClip('Idle', 1, [])];
    d.startPatrol('uji', new THREE.Group());
    d.update(0.5, ctxAt(0, -2));
    d.update(0.5, ctxAt(0, -2));
    const cone = firstPatrol(d).cone!;
    const mat = cone.material as THREE.MeshBasicMaterial;
    expect(mat.opacity).toBeGreaterThan(0.08);
    const mapDispose = vi.spyOn(template.map, 'dispose');
    const geoDispose = vi.spyOn(template.mesh.geometry, 'dispose');
    d.dispose();
    expect(mapDispose).toHaveBeenCalled();
    expect(geoDispose).toHaveBeenCalled();
    expect(internals.characterTemplate).toBeNull();
    expect(internals.characterClips).toHaveLength(0);
  });
});
