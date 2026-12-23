import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { disposeObject3D } from './dispose.js';

/**
 * Uji jalur pembuangan scene: resource non-cache harus dibuang, yang ber-cache
 * (dipakai bersama scene berikutnya) harus selamat, dan sprite tidak boleh
 * ikut melepas geometri bersama milik three.
 */
describe('disposeObject3D', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('membuang geometri, material, dan tekstur non-cache', () => {
    const geometry = new THREE.BoxGeometry();
    const map = new THREE.Texture();
    const normalMap = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map, normalMap });
    const mesh = new THREE.Mesh(geometry, material);

    const geoSpy = vi.spyOn(geometry, 'dispose');
    const matSpy = vi.spyOn(material, 'dispose');
    const mapSpy = vi.spyOn(map, 'dispose');
    const norSpy = vi.spyOn(normalMap, 'dispose');

    disposeObject3D(mesh);

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(mapSpy).toHaveBeenCalledTimes(1);
    expect(norSpy).toHaveBeenCalledTimes(1);
  });

  it('melewati geometri yang ditandai cached', () => {
    const geometry = new THREE.BoxGeometry();
    geometry.userData.cached = true;
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    const geoSpy = vi.spyOn(geometry, 'dispose');

    disposeObject3D(mesh);

    expect(geoSpy).not.toHaveBeenCalled();
  });

  it('melewati geometri bersama milik sprite', () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
    const geoSpy = vi.spyOn(sprite.geometry, 'dispose');

    disposeObject3D(sprite);

    expect(geoSpy).not.toHaveBeenCalled();
  });

  it('melewati material dan tekstur yang ditandai cached', () => {
    const map = new THREE.Texture();
    map.userData.cached = true;
    const material = new THREE.MeshBasicMaterial({ map });
    material.userData.cached = true;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
    const matSpy = vi.spyOn(material, 'dispose');
    const mapSpy = vi.spyOn(map, 'dispose');

    disposeObject3D(mesh);

    expect(matSpy).not.toHaveBeenCalled();
    expect(mapSpy).not.toHaveBeenCalled();
  });

  it('membuang setiap material dalam array', () => {
    const a = new THREE.MeshBasicMaterial();
    const b = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [a, b]);
    const aSpy = vi.spyOn(a, 'dispose');
    const bSpy = vi.spyOn(b, 'dispose');

    disposeObject3D(mesh);

    expect(aSpy).toHaveBeenCalledTimes(1);
    expect(bSpy).toHaveBeenCalledTimes(1);
  });

  it('menelusuri objek bersarang dan aman untuk objek tanpa material', () => {
    const group = new THREE.Group();
    const geometry = new THREE.BoxGeometry();
    const material = new THREE.MeshBasicMaterial();
    group.add(new THREE.Group()).add(new THREE.Mesh(geometry, material));
    group.add(new THREE.Object3D());

    const geoSpy = vi.spyOn(geometry, 'dispose');
    const matSpy = vi.spyOn(material, 'dispose');

    expect(() => disposeObject3D(group)).not.toThrow();
    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
  });
});
