import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SceneFactory } from './scenes/factory.js';
import { builders } from './scenes/builders.js';
import {
  addDynamicTick,
  animatePickup,
  dynamicTicks,
  figureIdle,
  hidePickupInstantly,
  updateDynamics,
  updateFigures
} from './scenes/dynamics.js';

function fakeContext(): object {
  const target: Record<string, unknown> = {};
  return new Proxy(target, {
    get(obj, prop) {
      if (String(prop) in obj) return obj[String(prop)];
      if (String(prop).startsWith('create')) {
        return () => ({ addColorStop: () => undefined });
      }
      return () => undefined;
    },
    set(obj, prop, value) {
      obj[String(prop)] = value;
      return true;
    }
  });
}

function fakeCanvas(): Record<string, unknown> {
  return {
    width: 0,
    height: 0,
    getContext: () => fakeContext()
  };
}

describe('SceneFactory', () => {
  beforeEach(() => {
    vi.stubGlobal('document', {
      createElement: vi.fn(() => fakeCanvas()),
      createElementNS: vi.fn(() => ({
        ...fakeCanvas(),
        style: {},
        addEventListener: () => undefined,
        removeEventListener: () => undefined
      }))
    });
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('setiap builder terdaftar membangun grup dengan collider dan batas valid', () => {
    const factory = new SceneFactory();
    const ids = Object.keys(builders);
    expect(ids.length).toBeGreaterThanOrEqual(19);
    for (const id of ids) {
      const built = factory.build(id);
      expect(built.group.children.length, id).toBeGreaterThan(0);
      expect(built.colliders.length, id).toBeGreaterThan(0);
      expect(Number.isFinite(built.bounds.x0), id).toBe(true);
      expect(built.bounds.x1, id).toBeGreaterThan(built.bounds.x0);
      expect(built.bounds.z1, id).toBeGreaterThan(built.bounds.z0);
      expect(Array.isArray(built.doors), id).toBe(true);
    }
  });

  it('scene tak dikenal memakai ruang fallback dengan peringatan', () => {
    const factory = new SceneFactory();
    const built = factory.build('tempat_hantu');
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('unknown scene'));
    expect(built.colliders.length).toBeGreaterThanOrEqual(5);
    expect(built.bounds).toMatchObject({ x0: -7, x1: 7, z0: -6, z1: 6 });
  });

  it('variasi cerita mengubah detail scene rumah', () => {
    const factory = new SceneFactory();
    const count = (story?: Parameters<SceneFactory['build']>[1]): number => {
      let n = 0;
      factory.build('rumah_dimas', story).group.traverse(obj => {
        if (obj.userData.storyVariant === 'konfrontasi') n++;
      });
      return n;
    };
    expect(count()).toBe(0);
    expect(count({ konfrontasiDini: true, joyDitemui: false, nurani: 0, keyakinan: 0, percayaDimas: 3 })).toBe(1);
  });

  it('tick dinamis scene berjalan dan berubah mengikuti waktu', () => {
    const factory = new SceneFactory();
    const built = factory.build('kedai_kopi');
    let fireLight: THREE.PointLight | null = null;
    built.group.traverse(obj => {
      if (!fireLight && obj instanceof THREE.PointLight) fireLight = obj;
    });
    const values = new Set<number>();
    for (const t of [0, 0.4, 0.9, 1.7, 3.1]) {
      updateDynamics(t);
      if (fireLight) values.add((fireLight as THREE.PointLight).intensity);
    }
    // Lampu api kedai berdenyut mengikuti hashnya sendiri.
    expect(dynamicTicks.length).toBeGreaterThan(0);
    expect(values.size).toBeGreaterThan(1);
  });

  it('figur balai terdaftar dan updateFigures aman pada tegangan tinggi', () => {
    const factory = new SceneFactory();
    factory.build('balai_desa');
    expect(figureIdle.length).toBeGreaterThan(0);
    expect(() => updateFigures(1, { tension: 0.9, playerPos: { x: 0, z: 0 } })).not.toThrow();
    expect(() => updateFigures(5)).not.toThrow();
  });

  it('animasi pickup menyusut lalu sembunyi, dan tick manual bisa dibuang', () => {
    const factory = new SceneFactory();
    factory.build('rumah_dimas');
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3));
    mesh.position.set(0, 1, 0);
    animatePickup([mesh], 0.4);
    updateDynamics(10);
    updateDynamics(10.2);
    expect(mesh.scale.x).toBeLessThan(1);
    updateDynamics(10.5);
    expect(mesh.visible).toBe(false);
    expect(mesh.scale.x).toBe(1);

    const other = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3));
    hidePickupInstantly([other]);
    expect(other.visible).toBe(false);
    expect(() => animatePickup([])).not.toThrow();

    const tick = vi.fn();
    const remove = addDynamicTick(tick);
    updateDynamics(20);
    remove();
    updateDynamics(21);
    expect(tick).toHaveBeenCalledTimes(1);
  });
});
