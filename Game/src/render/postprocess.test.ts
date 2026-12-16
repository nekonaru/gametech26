import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PostProcessManager } from './postprocess.js';
import { settingsManager } from '../core/settings.js';
import { applyVertexSnap, clearVertexSnaps, getTrackedSnapMaterials } from './snap.js';

class FakeRenderer {
  domElement = { clientWidth: 1024, clientHeight: 768 };
  getPixelRatio(): number {
    return 1;
  }
  getSize(target: THREE.Vector2): THREE.Vector2 {
    return target.set(1024, 768);
  }
}

class FakeImage {
  src = '';
  width = 0;
  height = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
}

function makeManager() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
  const manager = new PostProcessManager(
    new FakeRenderer() as unknown as THREE.WebGLRenderer,
    scene,
    camera,
    settingsManager
  );
  return { manager, scene, camera };
}

function passUniforms(manager: PostProcessManager, passName: 'ditherPass' | 'vignettePass' | 'brightnessPass') {
  return (manager as unknown as Record<string, { uniforms: Record<string, { value: unknown }> }>)[passName]!.uniforms;
}

describe('PostProcessManager', () => {
  beforeEach(() => {
    vi.stubGlobal('Image', FakeImage as unknown as typeof Image);
    settingsManager.reset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    settingsManager.reset();
  });

  it('konstruktor memasang pass dan menerapkan setelan grafis klasik secara bawaan', () => {
    const { manager } = makeManager();
    const composer = manager.getComposer();
    expect(composer.passes.length).toBeGreaterThanOrEqual(6);
    expect(passUniforms(manager, 'ditherPass').uBrightness).toBeUndefined();
    // Bawaan pengaturan: dithering dan grain menyala, scanlines mati.
    expect(passUniforms(manager, 'ditherPass').uDithering!.value).toBe(1);
    expect(passUniforms(manager, 'ditherPass').uGrain!.value).toBe(1);
    expect(passUniforms(manager, 'ditherPass').uScanlines!.value).toBe(0);
    const internals = manager as unknown as { smaaPass: { enabled: boolean }; outputPass: { enabled: boolean } };
    expect(internals.smaaPass.enabled).toBe(false);
    expect(internals.outputPass.enabled).toBe(false);
    expect(manager.getRenderTarget()).toBeInstanceOf(THREE.WebGLRenderTarget);
  });

  it('mode remaster dari pengaturan mengaktifkan SMAA dan OutputPass', () => {
    settingsManager.update('graphics', { quality: 'remaster', dithering: false, colorQuantization: false, scanlines: true, grain: false, brightness: 1.25 });
    const { manager } = makeManager();
    const internals = manager as unknown as { smaaPass: { enabled: boolean }; outputPass: { enabled: boolean } };
    expect(internals.smaaPass.enabled).toBe(true);
    expect(internals.outputPass.enabled).toBe(true);
    expect(passUniforms(manager, 'ditherPass').uDithering!.value).toBe(0);
    expect(passUniforms(manager, 'ditherPass').uColorQuantization!.value).toBe(0);
    expect(passUniforms(manager, 'ditherPass').uScanlines!.value).toBe(1);
    expect(passUniforms(manager, 'ditherPass').uGrain!.value).toBe(0);
    expect(passUniforms(manager, 'brightnessPass').uBrightness!.value).toBeCloseTo(1.25);
    manager.setRemaster(false);
    expect(internals.smaaPass.enabled).toBe(false);
    manager.setRemaster(true);
    expect(internals.smaaPass.enabled).toBe(true);
  });

  it('setSize dan setResolution menghitung target tanpa melebihi kanvas', () => {
    const { manager } = makeManager();
    manager.setSize(800, 600);
    expect(manager.getRenderTarget().height).toBe(600);
    expect(manager.getRenderTarget().width).toBe(800);
    manager.setResolution(240);
    expect(manager.getRenderTarget().height).toBe(240);
    expect(manager.getRenderTarget().width).toBe(320);
    manager.setResolution(1080);
    expect(manager.getRenderTarget().height).toBe(600);
    manager.setResolution(0);
    expect(manager.getRenderTarget().height).toBe(600);
    const resolution = passUniforms(manager, 'ditherPass').uResolution!.value as THREE.Vector2;
    expect(resolution.toArray()).toEqual([800, 600]);
  });

  it('setter dither dan kawan-kawan menulis uniform yang sama', () => {
    const { manager } = makeManager();
    const u = passUniforms(manager, 'ditherPass');
    manager.setDithering(false);
    manager.setColorQuantization(false);
    manager.setScanlines(true);
    manager.setGrain(false);
    expect(u.uDithering!.value).toBe(0);
    expect(u.uColorQuantization!.value).toBe(0);
    expect(u.uScanlines!.value).toBe(1);
    expect(u.uGrain!.value).toBe(0);
    manager.setBrightness(0.7);
    expect(passUniforms(manager, 'brightnessPass').uBrightness!.value).toBeCloseTo(0.7);
  });

  it('setVertexJitter diteruskan ke snap shader', () => {
    const { manager } = makeManager();
    clearVertexSnaps();
    manager.setVertexJitter(0.5);
    const material = new THREE.MeshBasicMaterial();
    applyVertexSnap(material);
    expect(getTrackedSnapMaterials()).toBe(1);
    clearVertexSnaps();
    expect(getTrackedSnapMaterials()).toBe(0);
  });

  it('setFogDistance memotong far dan menjepit near, nol dan NaN menonaktifkan', () => {
    const { manager, scene } = makeManager();
    scene.fog = new THREE.Fog(0x112233, 30, 200);
    manager.setFogDistance(80);
    expect((scene.fog as THREE.Fog).far).toBe(80);
    expect((scene.fog as THREE.Fog).near).toBe(30);
    manager.setFogDistance(20);
    expect((scene.fog as THREE.Fog).far).toBe(20);
    expect((scene.fog as THREE.Fog).near).toBeCloseTo(18);
    manager.setFogDistance(0);
    expect((scene.fog as THREE.Fog).far).toBe(20);
    manager.setFogDistance(Number.NaN);
    expect((scene.fog as THREE.Fog).far).toBe(20);
  });

  it('setFogDistance mengabaikan FogExp2 dan ketiadaan fog', () => {
    const { manager, scene } = makeManager();
    scene.fog = new THREE.FogExp2(0x112233, 0.02);
    manager.setFogDistance(10);
    expect((scene.fog as THREE.FogExp2).density).toBe(0.02);
    scene.fog = null;
    expect(() => manager.setFogDistance(10)).not.toThrow();
  });

  it('render menstampel waktu yang dijepit dan tegangan ke uniform, lalu mendelegasikan ke composer', () => {
    const { manager, scene } = makeManager();
    scene.fog = new THREE.Fog(0x000000, 5, 100);
    const renderSpy = vi.fn();
    (manager.getComposer() as unknown as { render: () => void }).render = renderSpy;
    manager.setTension(2);
    manager.render(5);
    expect(passUniforms(manager, 'ditherPass').uTime!.value).toBeCloseTo(0.1);
    expect(passUniforms(manager, 'ditherPass').uTension!.value).toBe(1);
    expect(passUniforms(manager, 'vignettePass').uTension!.value).toBe(1);
    expect(renderSpy).toHaveBeenCalledTimes(1);
    manager.setTension(Number.NaN);
    manager.render(-1);
    expect(passUniforms(manager, 'ditherPass').uTime!.value).toBeCloseTo(0.1);
    expect(passUniforms(manager, 'ditherPass').uTension!.value).toBe(0);
  });

  it('setScene dan setCamera meneruskan ke render pass', () => {
    const { manager, scene, camera } = makeManager();
    const scene2 = new THREE.Scene();
    const camera2 = new THREE.PerspectiveCamera(60, 1, 0.1, 50);
    manager.setScene(scene2);
    manager.setCamera(camera2);
    const renderPass = (manager as unknown as { renderPass: { scene: THREE.Scene; camera: THREE.Camera } }).renderPass;
    expect(renderPass.scene).toBe(scene2);
    expect(renderPass.camera).toBe(camera2);
    expect(scene).toBeTruthy();
    expect(camera).toBeTruthy();
  });

  it('dispose membuang composer dan render target', () => {
    const { manager } = makeManager();
    const composerDispose = vi.spyOn(manager.getComposer(), 'dispose');
    const targetDispose = vi.spyOn(manager.getRenderTarget(), 'dispose');
    manager.dispose();
    expect(composerDispose).toHaveBeenCalled();
    expect(targetDispose).toHaveBeenCalled();
  });
});
