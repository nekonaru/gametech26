import * as THREE from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getTexture,
  getSoftDotTexture,
  getFlameGradientTexture,
  getDiamondTexture,
  getGoalDiamondTexture,
  getWallDiamondTexture,
  getBeamTexture,
  Pattern
} from './textures.js';

const PATTERNS: Pattern[] = [
  'plain', 'planks', 'grain', 'plaster', 'tile', 'weave',
  'grass', 'dirt', 'asphalt', 'brushed', 'paper', 'foliage', 'roof', 'windowview'
];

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

describe('tekstur prosedural', () => {
  beforeEach(() => {
    vi.stubGlobal('document', { createElement: vi.fn(() => fakeCanvas()) });
  });

  it('semua pola menghasilkan tekstur ter-cache dengan setelan PS1 yang sama', () => {
    const seen = new Set<THREE.Texture>();
    for (const pattern of PATTERNS) {
      const texture = getTexture(pattern);
      expect(texture, pattern).toBeInstanceOf(THREE.CanvasTexture);
      expect(texture.userData.cached).toBe(true);
      expect(texture.wrapS).toBe(THREE.RepeatWrapping);
      expect(texture.wrapT).toBe(THREE.RepeatWrapping);
      expect(texture.colorSpace).toBe(THREE.SRGBColorSpace);
      expect(texture.magFilter).toBe(THREE.NearestFilter);
      expect(texture.anisotropy).toBe(4);
      expect(seen.has(texture)).toBe(false);
      seen.add(texture);
      // Panggilan kedua memakai cache modul.
      expect(getTexture(pattern)).toBe(texture);
    }
    expect(seen.size).toBe(PATTERNS.length);
  });

  it('soft dot ter-cache, clamp, dan filter linear', () => {
    const first = getSoftDotTexture();
    expect(getSoftDotTexture()).toBe(first);
    expect(first.userData.cached).toBe(true);
    expect(first.wrapS).toBe(THREE.ClampToEdgeWrapping);
    expect(first.magFilter).toBe(THREE.LinearFilter);
  });

  it('gradasi api ter-cache dan clamp', () => {
    const first = getFlameGradientTexture();
    expect(getFlameGradientTexture()).toBe(first);
    expect(first.userData.cached).toBe(true);
    expect(first.wrapT).toBe(THREE.ClampToEdgeWrapping);
  });

  it('diamond polos dan goal adalah tekstur berbeda yang masing-masing ter-cache', () => {
    const plain = getDiamondTexture();
    const goal = getGoalDiamondTexture();
    expect(plain).not.toBe(goal);
    expect(getDiamondTexture()).toBe(plain);
    expect(getGoalDiamondTexture()).toBe(goal);
    expect(plain.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(goal.userData.cached).toBe(true);
  });

  it('wall diamond biasa dan goal adalah cache terpisah', () => {
    const plain = getWallDiamondTexture();
    const goal = getWallDiamondTexture(true);
    expect(plain).not.toBe(goal);
    expect(getWallDiamondTexture()).toBe(plain);
    expect(getWallDiamondTexture(true)).toBe(goal);
    expect(goal.userData.cached).toBe(true);
  });

  it('beam ter-cache dan clamp', () => {
    const first = getBeamTexture();
    expect(getBeamTexture()).toBe(first);
    expect(first.userData.cached).toBe(true);
    expect(first.wrapS).toBe(THREE.ClampToEdgeWrapping);
  });
});
