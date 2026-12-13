import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChaseDirector } from './chase.js';
import { eventBus } from '../core/events.js';
import { settingsManager } from '../core/settings.js';

describe('ChaseDirector', () => {
  beforeEach(() => {
    settingsManager.reset();
  });

  afterEach(() => {
    settingsManager.reset();
    vi.restoreAllMocks();
  });

  it('mode naratif dan horor lembut menonaktifkan bayang', () => {
    const parent = new THREE.Group();
    const d = new ChaseDirector();
    settingsManager.update('accessibility', { narrativeMode: true });
    expect(d.start(parent, { pos: [0, 0, 0] })).toBe(false);
    settingsManager.update('accessibility', { narrativeMode: false, softHorror: true });
    expect(d.start(parent, { pos: [0, 0, 0] })).toBe(false);
    expect(parent.children).toHaveLength(0);
    expect(d.getState()).toBeNull();
  });

  it('mulai normal: posisi, kecepatan dijepit, dan getState', () => {
    const parent = new THREE.Group();
    const d = new ChaseDirector();
    expect(d.start(parent, { pos: [1, 2, 3], speed: 99 })).toBe(true);
    expect(parent.children).toHaveLength(1);
    expect(d.getState()).toEqual({ pos: [1, 2, 3], speed: 3 });

    // Mulai ulang mengganti bayang lama, bukan menumpuk.
    expect(d.start(parent, { pos: [0, 0, 0], speed: 0 })).toBe(true);
    expect(parent.children).toHaveLength(1);
    expect(d.getState()).toEqual({ pos: [0, 0, 0], speed: 0.2 });
  });

  it('mulai tanpa data memakai posisi asal dan kecepatan bawaan', () => {
    const parent = new THREE.Group();
    const d = new ChaseDirector();
    expect(d.start(parent, {})).toBe(true);
    expect(d.getState()).toEqual({ pos: [0, 0, 0], speed: 1.15 });
  });

  it('update tanpa bayang aktif tidak melakukan apa pun', () => {
    const d = new ChaseDirector();
    expect(() => d.update(1, new THREE.Vector3(5, 0, 5))).not.toThrow();
    expect(d.getState()).toBeNull();
  });

  it('update bergerak menuju pemain tanpa melewatinya', () => {
    const parent = new THREE.Group();
    const d = new ChaseDirector();
    d.start(parent, { pos: [0, 0, 0], speed: 1 });
    const jumpscare = vi.fn();
    const off = eventBus.on('horror:jumpscare', jumpscare);
    // Tepat di titik bayang: jarak nol tidak menggerakkan dan cooldown awal menahan kejut.
    d.update(0.1, new THREE.Vector3(0, 0, 0));
    expect(parent.children[0]!.position.x).toBe(0);
    expect(jumpscare).not.toHaveBeenCalled();
    d.update(0.5, new THREE.Vector3(10, 0, 0));
    const group = parent.children[0]!;
    expect(group.position.x).toBeCloseTo(0.5);
    expect(group.position.z).toBeCloseTo(0);
    expect(jumpscare).not.toHaveBeenCalled();
    off();
  });

  it('kontak memicu satu jumpscare lalu bayang kembali ke asal dengan cooldown', () => {
    const parent = new THREE.Group();
    const d = new ChaseDirector();
    d.start(parent, { pos: [0, 0, 0], speed: 1 });
    const seen: Array<{ duration?: number }> = [];
    const off = eventBus.on('horror:jumpscare', (data: { duration?: number }) => seen.push(data));
    // Lewati cooldown awal 2,5 detik sambil mendekati pemain di jarak 0,5.
    d.update(3, new THREE.Vector3(0.5, 0, 0));
    expect(seen).toEqual([{ duration: 600 }]);
    const group = parent.children[0]!;
    expect(group.position.x).toBe(0);
    expect(group.position.z).toBe(0);
    // Masih cooldown: kontak lagi tidak memicu kejut kedua.
    d.update(0.1, new THREE.Vector3(0.5, 0, 0));
    expect(seen).toHaveLength(1);
    off();
  });

  it('stop melepas bayang dari parent dan bisa dipanggil dua kali', () => {
    const parent = new THREE.Group();
    const d = new ChaseDirector();
    d.start(parent, { pos: [2, 0, 2] });
    d.stop();
    expect(parent.children).toHaveLength(0);
    expect(d.getState()).toBeNull();
    expect(() => d.stop()).not.toThrow();
  });

  it('dispose menghentikan bayang dan membuang geometri serta material', () => {
    const parent = new THREE.Group();
    const d = new ChaseDirector();
    d.start(parent, { pos: [0, 0, 0] });
    const internals = d as unknown as {
      bodyGeometry: THREE.BufferGeometry;
      eyeGeometry: THREE.BufferGeometry;
      bodyMaterial: THREE.Material;
      eyeMaterial: THREE.Material;
    };
    const bodyGeo = vi.spyOn(internals.bodyGeometry, 'dispose');
    const eyeGeo = vi.spyOn(internals.eyeGeometry, 'dispose');
    const bodyMat = vi.spyOn(internals.bodyMaterial, 'dispose');
    const eyeMat = vi.spyOn(internals.eyeMaterial, 'dispose');
    d.dispose();
    expect(parent.children).toHaveLength(0);
    expect(bodyGeo).toHaveBeenCalled();
    expect(eyeGeo).toHaveBeenCalled();
    expect(bodyMat).toHaveBeenCalled();
    expect(eyeMat).toHaveBeenCalled();
  });
});
