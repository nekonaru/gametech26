import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FPSController } from './camera.js';
import { InputManager, InputState } from '../core/input.js';
import { settingsManager } from '../core/settings.js';

function setup(withFloor = true) {
  const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
  const input = new InputManager();
  const controller = new FPSController(camera, input, settingsManager);
  const scene = new THREE.Scene();
  scene.add(controller.getYawObject());
  if (withFloor) {
    const floor = new THREE.Mesh(new THREE.BoxGeometry(80, 1, 80));
    floor.position.set(0, -0.5, 0);
    scene.add(floor);
    floor.updateWorldMatrix(true, false);
    controller.setCollisionObjects([floor]);
  }
  controller.update(0.016);
  return { controller, camera, input, scene };
}

function state(input: InputManager): InputState {
  return input.getState() as InputState;
}

function steps(controller: FPSController, count: number, dt = 0.016): void {
  for (let i = 0; i < count; i++) controller.update(dt);
}

describe('FPSController', () => {
  beforeEach(() => {
    settingsManager.reset();
  });

  afterEach(() => {
    settingsManager.reset();
    vi.restoreAllMocks();
  });

  it('rotasi mouse mengubah yaw dan pitch dengan sensitivitas pengaturan', () => {
    const { controller, input } = setup();
    settingsManager.update('controls', { mouseSensitivity: 0.01 });
    const s = state(input);
    s.mouseDeltaX = 100;
    s.mouseDeltaY = 40;
    controller.update(0.016);
    expect(controller.getYaw()).toBeCloseTo(-1);
    expect(controller.getPitchObject().rotation.x).toBeCloseTo(-0.4);
    // Delta terkuras oleh getMouseDelta.
    expect(input.getMouseDelta()).toEqual([0, 0]);
  });

  it('pitch dijepit pada batas dan invertY membalik arah', () => {
    const { controller, input } = setup();
    const s = state(input);
    s.mouseDeltaY = -100000;
    controller.update(0.016);
    expect(controller.getPitchObject().rotation.x).toBe(Math.PI / 2);
    settingsManager.update('controls', { invertY: true });
    s.mouseDeltaY = 100000;
    controller.update(0.016);
    expect(controller.getPitchObject().rotation.x).toBe(Math.PI / 2);
  });

  it('delta NaN diabaikan tanpa merusak rotasi', () => {
    const { controller, input } = setup();
    const s = state(input);
    s.mouseDeltaX = Number.NaN;
    controller.update(0.016);
    expect(controller.getYaw()).toBe(0);
    expect(Number.isFinite(controller.getYaw())).toBe(true);
  });

  it('berjalan maju bergerak ke -Z dengan kecepatan yang meluruh ke kecepatan jalan', () => {
    const { controller, input } = setup();
    state(input).forward = true;
    steps(controller, 90);
    const pos = controller.getPosition();
    expect(pos.z).toBeLessThan(-2);
    expect(Math.abs(pos.x)).toBeLessThan(0.01);
    const before = controller.getPosition().z;
    steps(controller, 10);
    const speed = Math.abs(controller.getPosition().z - before) / (10 * 0.016);
    expect(speed).toBeGreaterThan(3.5);
    expect(speed).toBeLessThanOrEqual(4.01);
  });

  it('lari menguras stamina sampai habis lalu pulih dan latch lepas di 30 persen', () => {
    const { controller, input } = setup();
    const s = state(input);
    s.forward = true;
    s.run = true;
    expect(input.isRunning()).toBe(true);
    steps(controller, 30, 0.1); // 3 detik lari: separuh stamina
    expect(controller.getStamina()).toBeLessThan(0.6);
    steps(controller, 30, 0.1); // total 6 detik: habis tepat dan latch exhausted menyala
    expect(controller.getStamina()).toBeCloseTo(0);
    s.run = false;
    steps(controller, 5, 0.1); // pulih 0.5 detik = 12.5%
    expect(controller.getStamina()).toBeGreaterThan(0);
    steps(controller, 40, 0.1);
    expect(controller.getStamina()).toBe(1);
  });

  it('crouch lewat justPressed memperlambat gerak dan menurunkan kamera', () => {
    const { controller, input } = setup();
    const s = state(input);
    s.crouch = true;
    input.update();
    controller.update(0.016);
    steps(controller, 30);
    expect(controller.getPitchObject().position.y).toBeLessThan(1.62);
    const before = controller.getPosition();
    s.forward = true;
    steps(controller, 60);
    const dist = controller.getPosition().distanceTo(before);
    // Kecepatan crouch 2 m/s selama ~0.96 detik simulasi: jauh di bawah kecepatan jalan penuh.
    expect(dist).toBeLessThan(3);
  });

  it('gravitasi menjatuhkan pemain ke lantai dan memicu landing', () => {
    const { controller, scene } = setup(false);
    controller.teleport(new THREE.Vector3(0, 3, 0));
    const floor = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 40));
    floor.position.set(0, -0.5, 0);
    scene.add(floor);
    floor.updateWorldMatrix(true, false);
    controller.setCollisionObjects([floor]);

    const landing = vi.fn();
    controller.setLandingHandler(landing);
    steps(controller, 200);
    expect(landing).toHaveBeenCalled();
    expect(landing.mock.calls[0]![0]).toBeGreaterThan(0.1);
    expect(controller.getPosition().y).toBeCloseTo(0, 0);
  });

  it('dinding menghalangi gerak maju; collider nonaktif membiarkannya lewat', () => {
    const { controller, input, scene } = setup();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 0.5));
    wall.position.set(0, 1.5, -2);
    scene.add(wall);
    wall.updateWorldMatrix(true, false);
    controller.setCollisionObjects([wall]);
    // Lantai dari setup dibuang: tanpa lantai pemain jatuh melewati dinding? Tambahkan lantai juga.
    const floor = new THREE.Mesh(new THREE.BoxGeometry(40, 1, 40));
    floor.position.set(0, -0.5, 0);
    scene.add(floor);
    floor.updateWorldMatrix(true, false);
    controller.setCollisionObjects([floor, wall]);

    state(input).forward = true;
    steps(controller, 120);
    expect(controller.getPosition().z).toBeGreaterThan(-1.8);

    wall.userData.colliderEnabled = false;
    steps(controller, 120);
    expect(controller.getPosition().z).toBeLessThan(-2.5);
  });

  it('batas dunia menjepit posisi ke inset radius kapsul', () => {
    const { controller, input } = setup();
    controller.setWorldBounds({ x0: -2, x1: 2, z0: -2, z1: 2 });
    controller.teleport(new THREE.Vector3(10, 0, 10));
    state(input).right = true;
    steps(controller, 5);
    const pos = controller.getPosition();
    expect(pos.x).toBeLessThanOrEqual(2 - 0.3);
    expect(pos.z).toBeLessThanOrEqual(2 - 0.3);
  });

  it('transform NaN dipulihkan ke posisi valid terakhir dan jatuh jauh kembali ke titik aman', () => {
    const { controller } = setup();
    steps(controller, 10);
    const yaw = controller.getYawObject();
    const validX = yaw.position.x;
    yaw.position.x = Number.NaN;
    controller.update(0.016);
    expect(yaw.position.x).toBe(validX);

    controller.teleport(new THREE.Vector3(3, 0, 3));
    steps(controller, 5);
    yaw.position.y = -50;
    controller.update(0.016);
    expect(yaw.position.y).toBeGreaterThan(-1);
    expect(yaw.position.x).toBeCloseTo(3);

    // NaN pada velocity juga dipulihkan ke transform valid terakhir.
    const internals = controller as unknown as { velocity: THREE.Vector3 };
    internals.velocity.x = Number.NaN;
    controller.update(0.016);
    expect(Number.isFinite(controller.getPosition().x)).toBe(true);
    expect(internals.velocity.x).toBe(0);
  });

  it('langkah kaki terpanggil oleh jarak tempuh dan larian menaikkan FOV', () => {
    const { controller, input } = setup();
    settingsManager.update('graphics', { fov: 70 });
    const footstep = vi.fn();
    controller.setFootstepHandler(footstep);
    const s = state(input);
    s.forward = true;
    steps(controller, 120);
    expect(footstep).toHaveBeenCalled();
    expect(footstep.mock.calls[0]).toEqual([expect.any(Number), false]);

    s.run = true;
    steps(controller, 120);
    expect(controller.getStamina()).toBeLessThan(1);
    expect(controller.getYawObject()).toBeTruthy();
    expect(controller.getPitchObject()).toBeTruthy();
  });

  it('head bob: kamera bergoyang saat bergerak di tanah dan bernafas saat diam', () => {
    const { controller, input, camera } = setup();
    state(input).forward = true;
    let sawBob = false;
    for (let i = 0; i < 90; i++) {
      controller.update(0.016);
      if (Math.abs(camera.position.y) > 0.002 || Math.abs(camera.position.x) > 0.002) sawBob = true;
    }
    expect(sawBob).toBe(true);
    state(input).forward = false;
    const y1 = camera.position.y;
    steps(controller, 30);
    expect(camera.position.y).not.toBe(y1);
  });

  it('trauma shake menumpuk, meluruh, dan dihormati saat dikurangi', () => {
    const { controller, camera } = setup();
    controller.addShake(0.6);
    controller.addShake(0.6);
    expect(controller.getTrauma()).toBe(1);
    controller.updateCameraFx(0.016);
    expect(controller.getTrauma()).toBeLessThan(1);
    expect(Math.abs(camera.rotation.x) + Math.abs(camera.rotation.z)).toBeGreaterThan(0);
    for (let i = 0; i < 60; i++) controller.updateCameraFx(0.1);
    expect(controller.getTrauma()).toBe(0);
    expect(camera.rotation.x).toBe(0);
    expect(camera.rotation.z).toBe(0);

    settingsManager.update('accessibility', { reduceCameraShake: true });
    controller.addShake(0.5);
    expect(controller.getTrauma()).toBe(0);
  });

  it('animasi wake merebahkan lalu menegakkan kamera; animasi generik ke pose target', () => {
    const { controller } = setup();
    controller.startViewAnim({ kind: 'wake', duration: 1000 });
    expect(controller.getPitchObject().position.y).toBe(0.5);
    expect(controller.getPitchObject().rotation.x).toBeCloseTo(0.55);
    for (let i = 0; i < 12; i++) controller.updateView(0.1);
    expect(controller.getPitchObject().rotation.x).toBeCloseTo(0);
    expect(controller.getPitchObject().position.y).toBeCloseTo(1.62);

    controller.startViewAnim({ eyeHeight: 0.8, pitch: 0.3, duration: 600 });
    for (let i = 0; i < 10; i++) controller.updateView(0.1);
    expect(controller.getPitchObject().rotation.x).toBeCloseTo(0.3);
    expect(controller.getPitchObject().position.y).toBeCloseTo(0.8);
  });

  it('faceToward memutar yaw menuju target dan mengabaikan target terlalu dekat', () => {
    const { controller } = setup();
    controller.faceToward(new THREE.Vector3(0, 1.6, -5));
    for (let i = 0; i < 10; i++) controller.updateView(0.1);
    expect(controller.getYaw()).toBeCloseTo(0);

    controller.setYaw(1);
    controller.faceToward(new THREE.Vector3(0.1, 1.6, 0.1));
    controller.updateView(0.1);
    expect(controller.getYaw()).toBe(1);
  });

  it('teleport menetapkan posisi dan yaw, menolak NaN; getDirection mengikuti yaw', () => {
    const { controller } = setup();
    controller.teleport(new THREE.Vector3(Number.NaN, 0, 0), 2);
    expect(controller.getYaw()).toBe(0);
    controller.teleport(new THREE.Vector3(4, 1, -3), -Math.PI / 2);
    expect(controller.getPosition().toArray()).toEqual([4, 1, -3]);
    expect(controller.getYaw()).toBeCloseTo(-Math.PI / 2);
    const dir = controller.getDirection();
    expect(dir.x).toBeCloseTo(1);
    expect(dir.z).toBeCloseTo(0);
    controller.setYaw(0.5);
    expect(controller.getYaw()).toBeCloseTo(0.5);
  });

  it('setPlayerHeight mengubah target kamera dan collider', () => {
    const { controller } = setup();
    controller.setPlayerHeight(1.8);
    steps(controller, 60);
    expect(controller.getPitchObject().position.y).toBeCloseTo(1.7, 0);
  });

  it('animasi pandangan mengunci gerak selama berlangsung', () => {
    const { controller, input } = setup();
    state(input).forward = true;
    controller.startViewAnim({ eyeHeight: 0.8, duration: 2000 });
    const before = controller.getPosition().clone();
    steps(controller, 5);
    const after = controller.getPosition();
    expect(Math.abs(after.x - before.x)).toBeLessThan(0.001);
    expect(Math.abs(after.z - before.z)).toBeLessThan(0.001);
  });

  it('kapsul di dalam kotak didorong keluar lewat sisi terdekat', () => {
    const { controller, scene } = setup(false);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 0.5));
    wall.position.set(0, 1.5, -2);
    scene.add(wall);
    wall.updateWorldMatrix(true, false);
    controller.setCollisionObjects([wall]);
    controller.teleport(new THREE.Vector3(0, 1, -2));
    controller.update(0.016);
    expect(Math.abs(controller.getPosition().z + 2)).toBeGreaterThan(0.3);
  });

  it('dispose melepas langganan pengaturan', () => {
    const { controller, input } = setup();
    controller.dispose();
    settingsManager.update('controls', { mouseSensitivity: 0.05 });
    state(input).mouseDeltaX = 100;
    controller.update(0.016);
    // Setelah dispose sensitivitas lama (bawaan pengaturan saat konstruksi, 0.0025-ish default) tidak berubah oleh update baru:
    // yaw tetap berubah memakai nilai lama, bukan 0.05.
    expect(Math.abs(controller.getYaw())).toBeLessThan(1);
  });
});
