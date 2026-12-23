import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Gabungkan mesh statis yang berbagi material menjadi satu mesh per material.
 *
 * Aturan sengaja ketat supaya tidak ada yang bergerak ikut membeku:
 * - hanya anak langsung root yang tanpa anak sendiri (grup bergerak seperti
 *   laci, pintu, pohon, kipas, awan, dan burung tidak pernah ikut),
 * - bukan collider (collider adalah mesh aslinya, lihat kit.ts),
 * - bukan penanda interaktif atau prop yang bisa diambil: mesh kecil di dekat
 *   anchor dipakai collectPickupMeshes untuk animasi ambil, jadi jarak ke
 *   anchor ikut diperiksa,
 * - material tunggal, opaque, dan mesh terlihat,
 * - bukan Sprite/InstancedMesh/SkinnedMesh,
 * - tidak ditandai `animatedLocal`.
 *
 * Geometri diklon, matriks lokalnya dipanggang, lalu digabung per material.
 * Geometri asli tidak dibuang: pemiliknya cache bersama (kit.ts).
 */
export function mergeStaticMeshes(
  root: THREE.Group,
  colliders: THREE.Object3D[],
  anchors: Record<string, [number, number, number]> = {}
): number {
  const blocked = new Set<THREE.Object3D>();
  for (const collider of colliders) {
    collider.traverse(obj => blocked.add(obj));
  }
  const anchorPoints = Object.values(anchors).map(([x, y, z]) => new THREE.Vector3(x, y, z));

  const groups = new Map<string, { material: THREE.Material; meshes: THREE.Mesh[] }>();

  for (const child of root.children) {
    const mesh = child as THREE.Mesh;
    if (child.type === 'Sprite' || (child as unknown as THREE.InstancedMesh).isInstancedMesh) continue;
    if ((child as THREE.SkinnedMesh).isSkinnedMesh) continue;
    if (!mesh.isMesh || !mesh.visible || mesh.children.length > 0) continue;
    if (blocked.has(child) || child.userData.animatedLocal) continue;
    if (child.userData.interactableId || child.userData.noPickupHide) continue;
    // Prop yang bisa diambil dianimasikan per mesh oleh collectPickupMeshes
    // (radius kecil, dekat anchor): jangan gabungkan sampai posisinya hilang.
    if (anchorPoints.some(p => p.distanceTo(child.position) < 1.0)) continue;
    const material = mesh.material;
    if (!material || Array.isArray(material) || material.transparent) continue;

    // Sinyal tangan (depth/shadow) ikut jadi bagian kunci: mesh yang tidak
    // membuang bayangan tidak boleh tiba-tiba membuangnya sesudah digabung.
    const signature = [
      material.uuid,
      mesh.castShadow ? 1 : 0,
      mesh.receiveShadow ? 1 : 0,
      Object.keys(mesh.geometry.attributes).sort().join(',')
    ].join('|');
    const entry = groups.get(signature);
    if (entry) {
      entry.meshes.push(mesh);
    } else {
      groups.set(signature, { material, meshes: [mesh] });
    }
  }

  let merged = 0;
  for (const { material, meshes } of groups.values()) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map(mesh => {
      // Matriks lokal mungkin belum disusun bila pemanggil tidak melewati
      // pembekuan SceneFactory; hitung di sini supaya posisi selalu benar.
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    const geometry = mergeGeometries(geometries, false);
    for (const g of geometries) g.dispose();
    if (!geometry) continue;

    const combined = new THREE.Mesh(geometry, material);
    combined.castShadow = meshes[0]!.castShadow;
    combined.receiveShadow = meshes[0]!.receiveShadow;
    combined.matrixAutoUpdate = false;
    combined.updateMatrix();
    for (const mesh of meshes) root.remove(mesh);
    root.add(combined);
    merged += meshes.length - 1;
  }
  return merged;
}
