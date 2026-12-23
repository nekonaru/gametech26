import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createFlashlight } from './flashlight.js';

describe('createFlashlight', () => {
  it('menyalakan bayangan 1024 hanya di Remaster desktop', () => {
    const desktop = createFlashlight({ remaster: true, coarsePointer: false });
    expect(desktop.light.castShadow).toBe(true);
    expect(desktop.light.shadow.mapSize.x).toBe(1024);

    const touch = createFlashlight({ remaster: true, coarsePointer: true });
    expect(touch.light.castShadow).toBe(true);
    expect(touch.light.shadow.mapSize.x).toBe(512);
  });

  it('tanpa Remaster tidak ada bayangan dan tetap 512', () => {
    const classic = createFlashlight({ remaster: false, coarsePointer: false });
    expect(classic.light.castShadow).toBe(false);
    expect(classic.light.shadow.mapSize.x).toBe(512);
  });

  it('menyiapkan senter dan kerucut tersembunyi menghadap depan', () => {
    const { light, cone } = createFlashlight({ remaster: true, coarsePointer: false });
    expect(light.visible).toBe(false);
    expect(light.target.position.z).toBeLessThan(0);
    expect(cone.visible).toBe(false);
    expect(cone.position.z).toBeLessThan(0);
    expect(cone.renderOrder).toBe(5);
    const material = cone.material as THREE.ShaderMaterial;
    expect(material.transparent).toBe(true);
    expect(material.depthWrite).toBe(false);
  });
});
