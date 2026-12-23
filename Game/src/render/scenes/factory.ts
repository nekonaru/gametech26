/**
 * Bagian "factory" dari scenes.ts - dipecah agar mudah dinavigasi.
 * Konsumen mengimpor semuanya lewat barrel src/render/scenes.ts.
 */
import * as THREE from 'three';
import { BuiltScene, Kit, palette, floor, wall, lampAt } from './kit.js';
import { resetFigures, resetDynamics } from './dynamics.js';
import { builders } from './builders.js';
import { DEFAULT_STORY_VIEW, StoryView } from './storyView.js';
import { mergeStaticMeshes } from './mergeStatic.js';

export class SceneFactory {
  /**
   * Bangun scene. `story` adalah cuplikan variabel cerita: builder yang peduli
   * (mis. rumah Dimas) memakainya untuk detail yang berubah sesuai keputusan,
   * builder lain mengabaikannya.
   */
  build(sceneId: string, story: StoryView = DEFAULT_STORY_VIEW): BuiltScene {
    // Registri figur scene lama ikut dibuang: figur yang tidak lagi ada di
    // scene baru tak boleh terus dianimasikan oleh updateFigures tiap frame.
    // Tick dinamis (pintu bergerak, awan, burung) dibuang demi alasan sama:
    // mesh scene lama sudah dibongkar.
    resetFigures();
    resetDynamics();
    const kit: Kit = {
      group: new THREE.Group(),
      colliders: [],
      anchors: {},
      doors: [],
      bounds: { x0: 0, x1: 0, z0: 0, z1: 0 },
      boundsFixed: false
    };
    const builder = builders[sceneId];

    if (builder) {
      builder(kit, story);
    } else {
      floor(kit, 14, 12, palette.floorWood);
      wall(kit, 14, 3, 0.2, 0, -6);
      wall(kit, 14, 3, 0.2, 0, 6);
      wall(kit, 0.2, 3, 12, -7, 0);
      wall(kit, 0.2, 3, 12, 7, 0);
      lampAt(kit, 0, 2.6, 0);
      console.warn(`SceneFactory: unknown scene "${sceneId}", using fallback room`);
    }

    // Gabungkan mesh statis per material: ratusan kotak kecil berbagi
    // material dan tekstur yang sama, dan satu draw call per material jauh
    // lebih murah daripada satu per mesh. Aturan kelayakannya ada di
    // mergeStaticMeshes (collider, prop yang bisa diambil, dan benda bergerak
    // tidak ikut digabung).

    // Prop statis: matriks lokal disusun sekali lalu dibekukan, karena
    // ratusan mesh per scene tidak perlu menyusun ulang matriks sendiri
    // tiap frame (hemat CPU, terasa di perangkat kelas menengah). Grup tetap
    // bebas bergerak; mesh yang sendiri dianimasikan di tempat (kepala/lengan
    // figur, tirai, awan, burung, prop yang diambil) ditandai `animatedLocal`
    // sehingga dilewati. Mesh beku di bawah grup bergerak tetap mengikuti
    // dengan benar: matriks dunia dihitung ulang oleh induk, sementara
    // matriks lokalnya hanya sekali.
    kit.group.traverse(obj => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj.userData.animatedLocal) return;
      let p: THREE.Object3D | null = obj.parent;
      while (p && p !== kit.group) {
        if (p.userData.animatedLocal) return;
        p = p.parent;
      }
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    });

    mergeStaticMeshes(kit.group, kit.colliders, kit.anchors);

    return {
      group: kit.group,
      colliders: kit.colliders,
      spawn: { pos: [0, 0, 0], yaw: 0 },
      anchors: kit.anchors,
      doors: kit.doors,
      bounds: (kit.boundsFixed || kit.bounds.x1 > kit.bounds.x0)
        ? kit.bounds
        : { x0: -7, x1: 7, z0: -6, z1: 6 }
    };
  }
}

export const sceneFactory = new SceneFactory();
