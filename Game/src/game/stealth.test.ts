import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StealthDirector, HideZone, PatrolRoute } from './stealth.js';
import { gameState } from './state.js';

type StealthInternals = {
  routes: Map<string, PatrolRoute>;
  hideZones: HideZone[];
};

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
    gameState.reset();
    gameState.update({ jam: '08:00' });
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
});
