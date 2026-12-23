/**
 * Bagian "shared" dari builders.ts - dipecah agar mudah dinavigasi.
 * Konsumen mengimpor semuanya lewat barrel src/render/scenes.ts.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl } from '../../../core/paths.js';
import { Kit, mat, boxGeo, cylGeo, sphereGeo } from '../kit.js';

const externalPropCache = new Map<string, THREE.Object3D>();
const externalPropLoader = new GLTFLoader();
let woodPbrMaterial: THREE.MeshStandardMaterial | null = null;
let concretePbrMaterial: THREE.MeshStandardMaterial | null = null;

/**
 * Pasang model glTF eksternal secara asinkron. Kegagalan muat hanya berarti
 * prop itu absen di sesi ini; scene tetap utuh dari builder proseduralnya.
 */
export function addExternalProp(kit: Kit, file: string, x: number, z: number, rotY: number, scale = 1): void {
  const place = (template: THREE.Object3D): void => {
    const clone = template.clone(true);
    clone.position.set(x, 0, z);
    clone.rotation.y = rotY;
    clone.scale.setScalar(scale);
    kit.group.add(clone);
  };
  const cached = externalPropCache.get(file);
  if (cached) {
    place(cached);
    return;
  }
  void externalPropLoader
    .loadAsync(assetUrl(`assets/external/models/${file}`))
    .then(gltf => {
      externalPropCache.set(file, gltf.scene);
      place(gltf.scene);
    })
    .catch(() => undefined);
}

export function loadPbrMaterial(diffFile: string, norFile: string, roughFile: string): THREE.MeshStandardMaterial {
  const loader = new THREE.TextureLoader();
  const load = (file: string, srgb: boolean): THREE.Texture => {
    const tex = loader.load(assetUrl(`assets/external/textures/${file}`));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.cached = true;
    return tex;
  };
  const material = new THREE.MeshStandardMaterial({
    map: load(diffFile, true),
    normalMap: load(norFile, false),
    roughnessMap: load(roughFile, false),
    roughness: 1,
    metalness: 0
  });
  // Ditandai cached supaya pembongkaran scene tidak membuang material
  // bersama ini (pola yang sama dengan scenes.ts).
  material.userData.cached = true;
  return material;
}

/** Material kayu PBR CC0 (Poly Haven) dipakai bersama semua peti jalan. */
export function getWoodPbrMaterial(): THREE.MeshStandardMaterial {
  if (!woodPbrMaterial) {
    woodPbrMaterial = loadPbrMaterial('wood_planks_diff_512.jpg', 'wood_planks_nor_gl_512.jpg', 'wood_planks_rough_512.jpg');
  }
  return woodPbrMaterial;
}

/** Material beton PBR CC0 (Poly Haven) untuk panel dinding balai. */
export function getConcretePbrMaterial(): THREE.MeshStandardMaterial {
  if (!concretePbrMaterial) {
    concretePbrMaterial = loadPbrMaterial('concrete_diff_512.jpg', 'concrete_nor_gl_512.jpg', 'concrete_rough_512.jpg');
  }
  return concretePbrMaterial;
}

/** Dua peti PBR di titik lantai tertentu, memakai material bersama di atas. */
export function addPbrCrates(kit: Kit, x: number, z: number, rotY: number): void {
  const material = getWoodPbrMaterial();
  const big = new THREE.Mesh(boxGeo(0.95, 0.95, 0.95), material);
  big.position.set(x, 0.48, z);
  big.rotation.y = rotY;
  kit.group.add(big);
  const small = new THREE.Mesh(boxGeo(0.7, 0.7, 0.7), material);
  small.position.set(x + 0.1, 1.3, z + 0.05);
  small.rotation.y = rotY + 0.4;
  kit.group.add(small);
}

/** Kabel listrik melengkung antar tiang (mengikuti parabola, bukan garis kaku). */
export function powerLine(kit: Kit, x: number, y: number, z0: number, z1: number): void {
  const seg = 8;
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    points.push(new THREE.Vector3(x, y - Math.sin(Math.PI * t) * 0.55, z0 + (z1 - z0) * t));
  }
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: 0x151515 })
  );
  kit.group.add(line);
}

/** Gugusan abu dan tulang kayu yang tersisa setelah api padam. */
export function ashPile(kit: Kit, x: number, z: number): void {
  const mound = new THREE.Mesh(sphereGeo(0.9, 8, 6), mat(0x35302b));
  mound.scale.y = 0.45;
  mound.position.set(x, 0.1, z);
  kit.group.add(mound);
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(cylGeo(0.07, 0.07, 0.9, 5), mat(0x1e1712));
    log.rotation.z = Math.PI / 2 - 0.3;
    log.rotation.y = i * 0.9;
    log.position.set(x + Math.cos(i) * 0.3, 0.28, z + Math.sin(i) * 0.3);
    kit.group.add(log);
  }
}
