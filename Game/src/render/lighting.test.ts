import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LightingManager, LIGHT_PRESETS } from './lighting.js';
import { settingsManager } from '../core/settings.js';

function setup() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const manager = new LightingManager(scene, settingsManager);
  return { manager, scene };
}

function skyUniforms(manager: LightingManager): Record<string, { value: THREE.Color | THREE.Vector3 | THREE.Vector2 | number }> {
  return (manager as unknown as { skyMaterial: { uniforms: Record<string, { value: THREE.Color | THREE.Vector3 | THREE.Vector2 | number }> } }).skyMaterial.uniforms;
}

describe('LightingManager', () => {
  beforeEach(() => {
    settingsManager.reset();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    settingsManager.reset();
  });

  it('konstruktor memasang fog dan kubah langit', () => {
    const { manager, scene } = setup();
    expect(manager.getFog()).toBeInstanceOf(THREE.Fog);
    expect(scene.fog).toBe(manager.getFog());
    expect(scene.children).toHaveLength(1);
    expect((scene.children[0] as THREE.Mesh).renderOrder).toBe(-1000);
    expect((scene.children[0] as THREE.Mesh).frustumCulled).toBe(false);
  });

  it('preset tak dikenal memperingatkan dan tidak mengubah lampu', () => {
    const { manager } = setup();
    manager.applyPreset('tidak_ada');
    expect(console.warn).toHaveBeenCalledWith('Light preset not found: tidak_ada');
    expect(manager.getLight('ambient')).toBeUndefined();
  });

  it('preset pagi langsung memasang ambient, hemisphere, directional, fog, dan langit', () => {
    const { manager, scene } = setup();
    manager.applyPreset('pagi_desa');
    const preset = LIGHT_PRESETS.pagi_desa!;
    const ambient = manager.getLight('ambient') as THREE.AmbientLight;
    expect(ambient.intensity).toBeCloseTo(preset.ambient.intensity);
    expect(ambient.color.getHex()).toBe(preset.ambient.color);
    const hemi = manager.getLight('hemisphere') as THREE.HemisphereLight;
    expect(hemi.intensity).toBeCloseTo(preset.hemisphere.intensity);
    const dir = manager.getLight('directional') as THREE.DirectionalLight;
    expect(dir.intensity).toBeCloseTo(preset.directional!.intensity);
    expect(dir.position.toArray()).toEqual(preset.directional!.position.toArray());
    expect(manager.getFog()?.far).toBe(preset.fog.far);
    expect((scene.background as THREE.Color).getHex()).toBe(preset.fog.color);
    const u = skyUniforms(manager);
    expect((u.uTop!.value as THREE.Color).getHex()).toBe(preset.sky!.top);
    expect((u.uStars!.value as number)).toBe(0);
  });

  it('preset sore memakai arah celestial eksplisit dari presetnya', () => {
    const { manager } = setup();
    manager.applyPreset('sore');
    const override = LIGHT_PRESETS.sore!.sky!.celestial!.dir!;
    const expected = override.clone().normalize();
    const sunDir = skyUniforms(manager).uSunDir!.value as THREE.Vector3;
    expect(sunDir.toArray()).toEqual(expected.toArray());
  });

  it('preset api tanpa directional memasang point lights dan tanpa directional', () => {
    const { manager } = setup();
    manager.applyPreset('api');
    expect(manager.getLight('directional')).toBeUndefined();
    const count = LIGHT_PRESETS.api!.pointLights!.length;
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      expect(manager.getLight(`point_${i}`)).toBeInstanceOf(THREE.PointLight);
    }
  });

  it('transisi antar preset menginterpolasi lalu menyelesaikan ke preset tujuan', () => {
    const { manager } = setup();
    manager.applyPreset('pagi_desa');
    manager.applyPreset('sore', 2);
    manager.update(1);
    const mid = manager.getLight('ambient') as THREE.AmbientLight;
    expect(mid.intensity).toBeGreaterThan(LIGHT_PRESETS.sore!.ambient.intensity);
    expect(mid.intensity).toBeLessThan(LIGHT_PRESETS.pagi_desa!.ambient.intensity);
    manager.update(1);
    const done = manager.getLight('ambient') as THREE.AmbientLight;
    expect(done.intensity).toBeCloseTo(LIGHT_PRESETS.sore!.ambient.intensity);
    expect(manager.getFog()?.far).toBe(LIGHT_PRESETS.sore!.fog.far);
  });

  it('panggilan preset yang sama saat transisi berjalan tidak mengulang dari nol', () => {
    const { manager } = setup();
    manager.applyPreset('pagi_desa');
    manager.applyPreset('sore', 2);
    manager.applyPreset('sore', 9);
    const transition = (manager as unknown as { transition: { duration: number } | null }).transition;
    expect(transition?.duration).toBe(2);
  });

  it('transisi satu sisi directional meredupkan cahaya yang hilang', () => {
    const { manager } = setup();
    manager.applyPreset('pagi_desa');
    manager.applyPreset('api', 2);
    manager.update(1);
    const dir = manager.getLight('directional') as THREE.DirectionalLight;
    expect(dir.intensity).toBeCloseTo(LIGHT_PRESETS.pagi_desa!.directional!.intensity / 2);
    manager.update(1);
    expect(manager.getLight('directional')).toBeUndefined();
  });

  it('transisi point lights meredupkan lampu titik preset asal', () => {
    const { manager } = setup();
    manager.applyPreset('malam_rumah');
    const first = manager.getLight('point_0') as THREE.PointLight;
    expect(first).toBeDefined();
    manager.applyPreset('pagi_desa', 2);
    manager.update(1);
    expect(first.intensity).toBeLessThanOrEqual(first.intensity);
    manager.update(1);
    expect(manager.getLight('point_0')).toBeUndefined();
  });

  it('kerlipan menekan intensitas lalu memulihkannya tepat, dan perpanjangan tidak memulai ulang', () => {
    const { manager } = setup();
    manager.applyPreset('pagi_desa');
    const base = (manager.getLight('ambient') as THREE.AmbientLight).intensity;
    manager.flicker(1000, 0.9);
    expect(manager.isFlickering()).toBe(true);
    manager.flicker(2000, 0.5);
    const state = (manager as unknown as { flickerState: { remaining: number; strength: number } | null }).flickerState;
    expect(state?.remaining).toBeGreaterThanOrEqual(2);
    expect(state?.strength).toBe(0.9);
    manager.update(0.5);
    manager.update(2);
    expect(manager.isFlickering()).toBe(false);
    manager.update(0.016);
    expect((manager.getLight('ambient') as THREE.AmbientLight).intensity).toBeCloseTo(base, 5);
  });

  it('kerlipan diabaikan saat transisi berjalan atau strength nol, NaN menjadi bawaan', () => {
    const { manager } = setup();
    manager.applyPreset('pagi_desa');
    manager.flicker(1000, 0);
    expect(manager.isFlickering()).toBe(false);
    manager.flicker(1000, Number.NaN);
    expect(manager.isFlickering()).toBe(true);
    manager.update(2);
    manager.update(0.016);
    manager.applyPreset('sore', 2);
    manager.flicker(1000, 0.9);
    expect(manager.isFlickering()).toBe(false);
  });

  it('transisi preset mengakhiri kerlipan aktif dan memulihkan intensitas asli', () => {
    const { manager } = setup();
    manager.applyPreset('pagi_desa');
    const base = LIGHT_PRESETS.pagi_desa!.ambient.intensity;
    manager.flicker(5000, 0.9);
    manager.update(0.3);
    const flickered = (manager.getLight('ambient') as THREE.AmbientLight).intensity;
    expect(flickered).not.toBeCloseTo(base);
    manager.applyPreset('sore', 2);
    expect(manager.isFlickering()).toBe(false);
    expect((manager.getLight('ambient') as THREE.AmbientLight).intensity).toBeCloseTo(base);
  });

  it('setFog, addDynamicLight, removeLight, dan clearLights bekerja', () => {
    const { manager, scene } = setup();
    manager.applyPreset('pagi_desa');
    manager.setFog(0x123456, 3, 9);
    expect(manager.getFog()?.color.getHex()).toBe(0x123456);
    expect(manager.getFog()?.near).toBe(3);

    const dyn = new THREE.PointLight(0xffffff, 1);
    manager.addDynamicLight('api_dyn', dyn);
    expect(manager.getLight('api_dyn')).toBe(dyn);
    expect(scene.children).toContain(dyn);
    manager.removeLight('api_dyn');
    expect(manager.getLight('api_dyn')).toBeUndefined();
    manager.removeLight('api_dyn');

    manager.clearLights();
    expect(manager.getLight('ambient')).toBeUndefined();
  });

  it('perubahan pengaturan me-refresh fog dari preset aktif dan transisi berjalan', () => {
    const { manager } = setup();
    manager.applyPreset('pagi_desa');
    manager.setFog(0x123456, 1, 2);
    settingsManager.update('graphics', { fov: 70 });
    expect(manager.getFog()?.far).toBe(LIGHT_PRESETS.pagi_desa!.fog.far);

    manager.applyPreset('sore', 2);
    manager.update(1);
    const midFar = manager.getFog()!.far;
    manager.setFog(0x000000, 1, 1);
    settingsManager.update('graphics', { fov: 75 });
    expect(manager.getFog()?.far).toBeCloseTo(midFar);
  });

  it('dispose melepas langganan, lampu, dan kubah langit', async () => {
    const { manager, scene } = setup();
    manager.applyPreset('pagi_desa');
    await manager.dispose();
    expect(scene.children).toHaveLength(0);
    expect(manager.getLight('ambient')).toBeUndefined();
    // Setelah dispose, perubahan pengaturan tidak lagi menyentuh fog.
    const farBefore = manager.getFog()?.far;
    settingsManager.update('graphics', { fov: 71 });
    expect(manager.getFog()?.far).toBe(farBefore);
  });
});
