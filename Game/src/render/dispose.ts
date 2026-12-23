import * as THREE from 'three';

/**
 * Buang geometri, material, dan tekstur milik objek di bawah `root`.
 *
 * Dipanggil saat scene lama diganti atau prop dilepas. Geometri dan material
 * ber-cache (ditandai `userData.cached` oleh pemiliknya, mis. scenes.ts dan
 * textures.ts) dipakai bersama scene berikutnya, jadi dilewati: membuangnya
 * memaksa upload ulang GPU yang tidak perlu.
 *
 * Sprite memakai SATU geometri bersama level modul di three (Sprite.js):
 * membuangnya menghapus buffer GPU milik seluruh sprite lain dan memaksa
 * upload ulang, jadi geometri sprite juga dilewati.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse(obj => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && obj.type !== 'Sprite' && !mesh.geometry.userData.cached) {
      mesh.geometry.dispose();
    }
    const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
    const disposeMat = (m: THREE.Material | undefined): void => {
      if (!m || typeof m.dispose !== 'function' || m.userData?.cached) return;
      // Material tidak membuang teksturnya sendiri. Label penanda memakai
      // CanvasTexture baru tiap bab, jadi kalau tidak ikut dibuang di sini
      // memorinya tumbuh tiap ganti scene. Pemilik bersama (textures.ts)
      // ditandai `userData.cached` dan dilewati.
      const record = m as unknown as Record<string, unknown>;
      for (const key of ['map', 'alphaMap', 'emissiveMap', 'normalMap']) {
        const tex = record[key] as THREE.Texture | undefined;
        if (tex && !tex.userData?.cached && typeof tex.dispose === 'function') tex.dispose();
      }
      m.dispose();
    };
    if (Array.isArray(material)) {
      material.forEach(disposeMat);
    } else {
      disposeMat(material);
    }
  });
}
