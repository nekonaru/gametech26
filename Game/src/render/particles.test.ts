import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ParticleSystem } from './particles.js';
import type { SettingsManager } from '../core/settings.js';

function fakeCanvas(): Record<string, unknown> {
  const gradient = { addColorStop: () => undefined };
  const ctx = {
    fillStyle: '',
    fillRect: () => undefined,
    createRadialGradient: () => gradient
  };
  return {
    width: 0,
    height: 0,
    getContext: () => ctx
  };
}

function makeSystem(): { system: ParticleSystem; scene: THREE.Scene } {
  const scene = new THREE.Scene();
  const system = new ParticleSystem(scene, {} as unknown as SettingsManager);
  return { system, scene };
}

function positions(points: THREE.Points): Float32Array {
  return points.geometry.getAttribute('position').array as Float32Array;
}

describe('ParticleSystem', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: () => fakeCanvas() });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('createParticleSystem menempatkan partikel di sekitar posisi dengan lifetime teracak', () => {
    const { system, scene } = makeSystem();
    const points = system.createParticleSystem('standar', {
      count: 3,
      size: 2,
      color: 0xffffff,
      opacity: 0.8,
      sizeAttenuation: true,
      position: new THREE.Vector3(10, 20, 30),
      spread: new THREE.Vector3(4, 6, 8),
      lifetime: 4,
      texture: new THREE.Texture()
    });
    expect(scene.children).toContain(points);
    expect(system.get('standar')).toBe(points);
    const pos = positions(points);
    // Math.random 0.5: semua partikel tepat di pusat.
    expect([pos[0], pos[1], pos[2]]).toEqual([10, 20, 30]);
    const lifetimes = points.geometry.getAttribute('lifetime').array as Float32Array;
    expect(lifetimes[0]).toBeCloseTo(3);
    expect(points.userData.velocity).toBeInstanceOf(THREE.Vector3);
    expect(points.userData.loop).toBe(false);
    expect((points.material as THREE.PointsMaterial).map).toBeTruthy();
  });

  it('update standar: hidup bergerak oleh velocity, mati tanpa loop tenggelam, dengan loop lahir ulang', () => {
    const { system } = makeSystem();
    const points = system.createParticleSystem('s', {
      count: 1, size: 1, color: 0xffffff, opacity: 1, sizeAttenuation: true,
      position: new THREE.Vector3(0, 0, 0), spread: new THREE.Vector3(0, 0, 0),
      velocity: new THREE.Vector3(2, 0, 0), lifetime: 1
    });
    // lifetime awal 0.75 (random 0.5): 0.25 detik pertama masih hidup.
    system.update(0.25);
    expect(positions(points)[0]).toBeCloseTo(0.5);
    system.update(1);
    expect(positions(points)[1]).toBe(-1000);

    const looped = system.createParticleSystem('l', {
      count: 1, size: 1, color: 0xffffff, opacity: 1, sizeAttenuation: true,
      position: new THREE.Vector3(5, 5, 5), spread: new THREE.Vector3(2, 2, 2),
      lifetime: 1, loop: true
    });
    const versionBefore = (looped.geometry.getAttribute('position') as THREE.BufferAttribute).version;
    system.update(2);
    expect(positions(looped)[1]).toBeCloseTo(5);
    expect((looped.geometry.getAttribute('position') as THREE.BufferAttribute).version).toBeGreaterThan(versionBefore);
  });

  it('kabut: naik perlahan dan lahir ulang dari bawah saat melewati puncak area', () => {
    const { system } = makeSystem();
    const area = new THREE.Box3(new THREE.Vector3(-5, 0, -5), new THREE.Vector3(5, 2, 5));
    const fog = system.createFogParticles('kabut', { count: 2, color: 0xaaaaaa, opacity: 0.5, area, density: 1 });
    const pos = positions(fog);
    const alphas = fog.geometry.getAttribute('alpha').array as Float32Array;
    // Satu partikel didorong melewati puncak, alpha satunya dibuat redup.
    pos[1] = 3;
    alphas[1] = 0.005;
    const alphaVersion = (fog.geometry.getAttribute('alpha') as THREE.BufferAttribute).version;
    system.update(0.016);
    expect(pos[1]).toBe(0);
    expect(pos[0]).toBeCloseTo(0);
    expect(alphas[1]).toBeGreaterThan(0.01);
    expect((fog.geometry.getAttribute('alpha') as THREE.BufferAttribute).version).toBeGreaterThan(alphaVersion);
    expect((fog.material as THREE.PointsMaterial).opacity).toBe(0.5);
  });

  it('bara: hidup melayang menyusut, mati lahir ulang di posisi dasar', () => {
    const { system } = makeSystem();
    const embers = system.createEmberParticles('bara', {
      count: 1,
      position: new THREE.Vector3(1, 2, 3),
      spread: 2,
      height: 3,
      color1: new THREE.Color(1, 0, 0),
      color2: new THREE.Color(0, 0, 1)
    });
    const pos = positions(embers);
    const velocities = embers.geometry.getAttribute('velocity').array as Float32Array;
    const sizes = embers.geometry.getAttribute('size').array as Float32Array;
    const sizeBefore = sizes[0]!;
    system.update(0.1);
    expect(pos[1]).toBeGreaterThan(2);
    expect(sizes[0]).toBeCloseTo(sizeBefore * 0.99);

    // Habiskan umur: lahir ulang tepat di y dasar dengan kecepatan naik baru.
    const velocityVersion = (embers.geometry.getAttribute('velocity') as THREE.BufferAttribute).version;
    system.update(10);
    expect(pos[1]).toBe(2);
    expect(velocities[1]).toBeGreaterThanOrEqual(1);
    expect((embers.geometry.getAttribute('velocity') as THREE.BufferAttribute).version).toBeGreaterThan(velocityVersion);
  });

  it('hujan: butir jatuh dan muncul kembali di puncak area', () => {
    const { system } = makeSystem();
    const area = new THREE.Box3(new THREE.Vector3(-5, 0, -5), new THREE.Vector3(5, 10, 5));
    const rain = system.createRain('hujan', { count: 2, area, speed: 10 });
    const pos = positions(rain);
    pos[1] = 0.1;
    const rainVersion = (rain.geometry.getAttribute('position') as THREE.BufferAttribute).version;
    system.update(1);
    // Butir pertama jatuh melewati tanah: lahir ulang di puncak.
    expect(pos[1]).toBe(10);
    expect((rain.geometry.getAttribute('position') as THREE.BufferAttribute).version).toBeGreaterThan(rainVersion);
  });

  it('remove, get, setVisible, dan dispose mengelola registri', () => {
    const { system, scene } = makeSystem();
    const points = system.createParticleSystem('s', {
      count: 1, size: 1, color: 0xffffff, opacity: 1, sizeAttenuation: true,
      position: new THREE.Vector3(), spread: new THREE.Vector3(1, 1, 1)
    });
    system.setVisible('s', false);
    expect(points.visible).toBe(false);
    system.setVisible('tidak_ada', false);
    system.remove('tidak_ada');

    const geometryDispose = vi.spyOn(points.geometry, 'dispose');
    const materialDispose = vi.spyOn(points.material as THREE.Material, 'dispose');
    system.remove('s');
    expect(geometryDispose).toHaveBeenCalled();
    expect(materialDispose).toHaveBeenCalled();
    expect(scene.children).toHaveLength(0);
    expect(system.get('s')).toBeUndefined();

    system.createParticleSystem('a', {
      count: 1, size: 1, color: 0xffffff, opacity: 1, sizeAttenuation: true,
      position: new THREE.Vector3(), spread: new THREE.Vector3(1, 1, 1)
    });
    system.dispose();
    expect(system.get('a')).toBeUndefined();
    expect(scene.children).toHaveLength(0);
  });

  it('update pada sistem kosong aman', () => {
    const { system } = makeSystem();
    expect(() => system.update(1)).not.toThrow();
  });
});
