import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { mergeStaticMeshes } from './mergeStatic.js';

function meshFor(material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  return mesh;
}

describe('mergeStaticMeshes', () => {
  it('menggabungkan mesh anak langsung yang berbagi material', () => {
    const root = new THREE.Group();
    const material = new THREE.MeshBasicMaterial();
    const a = meshFor(material);
    a.position.set(1, 0, 0);
    const b = meshFor(material);
    b.position.set(2, 0, 0);
    root.add(a, b);

    expect(mergeStaticMeshes(root, [])).toBe(1);
    expect(root.children).toHaveLength(1);
    const merged = root.children[0] as THREE.Mesh;
    expect(merged.material).toBe(material);
    expect(merged.geometry.attributes.position.count).toBe(
      a.geometry.attributes.position.count + b.geometry.attributes.position.count
    );
  });

  it('membiarkan collider, mesh transparan, sprite, dan grup bersenjata utuh', () => {
    const root = new THREE.Group();
    const material = new THREE.MeshBasicMaterial();
    const collider = meshFor(material);
    const transparent = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ transparent: true }));
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
    const parent = new THREE.Group();
    const child = meshFor(material);
    parent.add(child);
    const dynamic = meshFor(material);
    dynamic.userData.animatedLocal = true;
    root.add(collider, transparent, sprite, parent, dynamic);

    expect(mergeStaticMeshes(root, [collider])).toBe(0);
    expect(root.children).toHaveLength(5);
  });

  it('tidak menggabungkan mesh dengan material atau atribut berbeda', () => {
    const root = new THREE.Group();
    root.add(meshFor(new THREE.MeshBasicMaterial()));
    root.add(meshFor(new THREE.MeshBasicMaterial()));
    // Geometri tanpa normal tidak bisa digabung dengan geometri standar.
    const flat = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial());
    flat.geometry.deleteAttribute('normal');
    root.add(flat);

    expect(mergeStaticMeshes(root, [])).toBe(0);
    expect(root.children).toHaveLength(3);
  });

  it('menjaga bendera bayangan pada hasil gabungan', () => {
    const root = new THREE.Group();
    const material = new THREE.MeshLambertMaterial();
    const cast = meshFor(material);
    cast.castShadow = true;
    const noCast = meshFor(material);
    noCast.castShadow = false;
    root.add(cast, noCast);

    // Beda castShadow = beda kunci, jadi tidak ada yang digabung.
    expect(mergeStaticMeshes(root, [])).toBe(0);

    noCast.castShadow = true;
    expect(mergeStaticMeshes(root, [])).toBe(1);
    expect((root.children[0] as THREE.Mesh).castShadow).toBe(true);
  });

  it('melewati mesh kecil di dekat anchor karena bisa jadi prop yang diambil', () => {
    const root = new THREE.Group();
    const material = new THREE.MeshBasicMaterial();
    const near = meshFor(material);
    near.position.set(1, 0.5, 0);
    const far = meshFor(material);
    far.position.set(5, 0.5, 0);
    root.add(near, far);

    expect(mergeStaticMeshes(root, [], { kasur: [1, 0.5, 0] })).toBe(0);
    expect(root.children).toHaveLength(2);
  });

  it('memakai matriks lokal mesh sehingga posisi tetap benar', () => {
    const root = new THREE.Group();
    root.position.set(10, 0, 0);
    const material = new THREE.MeshBasicMaterial();
    const a = meshFor(material);
    a.position.set(0, 1, 0);
    const b = meshFor(material);
    b.position.set(0, 2, 0);
    root.add(a, b);

    mergeStaticMeshes(root, []);
    const merged = root.children[0] as THREE.Mesh;
    merged.geometry.computeBoundingBox();
    const box = merged.geometry.boundingBox!;
    // Posisi y 1 dan 2 (setengah tinggi 0,5) relatif terhadap root, bukan dunia.
    expect(box.min.y).toBeCloseTo(0.5);
    expect(box.max.y).toBeCloseTo(2.5);
  });
});
