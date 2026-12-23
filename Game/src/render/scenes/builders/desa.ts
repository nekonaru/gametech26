/**
 * Bagian "desa" dari builders.ts - dipecah agar mudah dinavigasi.
 * Konsumen mengimpor semuanya lewat barrel src/render/scenes.ts.
 */
import * as THREE from 'three';
import { Kit, setSceneBounds, palette, mat, anchor, boxGeo, cylGeo, coneGeo, sphereGeo, box, cylinder, floor, lampAt, scatterTrees, table, chair, poster, benchRow, crate, addGroupProxy, radioBox, hangingLamp, signBoard, banner, motorbike, bicycle, scarecrow, haystack, basket, sack, woodPile, bucket, phoneDevice, shoesPair, firePit } from '../kit.js';
import { bush, bottle, footprints, wallBoard, lampPost, gateArch, hutSmall, markerPost, pane, groundDisc, distantBackdrop, windowPanel, roofHip, sealPerimeter } from '../props.js';
import { addFireFlicker, figure } from '../dynamics.js';
import { getWoodPbrMaterial, powerLine, ashPile } from './shared.js';

export function buildJalan(kit: Kit): void {
  floor(kit, 70, 70, palette.floorGrass);
  groundDisc(kit, 150, 0x4b5a3a, -0.16);
  distantBackdrop(kit, { radius: 130, houses: 9, trees: 20, hills: 8, color: 0x35402f });

  // Jalan + bahu jalan, supaya jalan punya tepi dan tidak sekadar pita hitam
  // yang melayang di atas rumput.
  const road = new THREE.Mesh(boxGeo(6, 0.05, 60), mat(palette.floorRoad));
  road.position.set(0, 0.03, 0);
  kit.group.add(road);
  kit.colliders.push(road);

  // Peti kayu bertekstur PBR di bahu kiri: permukaan hero pertama dari aset
  // eksternal CC0. Geometri dari cache bersama, material ditandai cached.
  const crateMat = getWoodPbrMaterial();
  const crate1 = new THREE.Mesh(boxGeo(0.95, 0.95, 0.95), crateMat);
  crate1.position.set(-4.3, 0.48, -1.8);
  crate1.rotation.y = 0.35;
  kit.group.add(crate1);
  const crate2 = new THREE.Mesh(boxGeo(0.7, 0.7, 0.7), crateMat);
  crate2.position.set(-4.25, 1.3, -1.75);
  crate2.rotation.y = -0.2;
  kit.group.add(crate2);
  for (const side of [-1, 1]) {
    box(kit, 1.4, 0.12, 60, 0x9b968b, side * 3.7, 0.06, 0, false);
    // Parit berumput di tepi bahu.
    for (let i = 0; i < 7; i++) {
      const z = -26 + i * 8;
      bush(kit, side * (4.6 + (i % 3) * 0.3), z, 0.55);
    }
  }

  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 6; i++) {
      const z = -22 + i * 9;
      const w = 5 + (i % 3);
      const h = 2.8 + (i % 2) * 0.7;
      const x = side * (8 + (i % 3));
      const face = x - side * (w / 2); // dinding yang menghadap jalan

      box(kit, w, h, 5, i % 2 ? palette.plaster : palette.wall, x, h / 2, z, true);

      // Atap limasan menggantikan lempeng datar; tanpa ini setiap rumah
      // terbaca sebagai kubus kotak polos.
      roofHip(kit, x, z, w, 5, h, 1.7, i % 2 ? 0x8a4a3a : 0x6b4536);

      // Kusen dan daun pintu menghadap jalan.
      box(kit, 0.2, 2.1, 1.2, palette.wood, face - side * 0.04, 1.05, z + 1.3, false);
      box(kit, 0.14, 1.95, 1.0, palette.woodDark, face - side * 0.09, 0.98, z + 1.3, false);

      // Dua jendela menghadap jalan.
      windowPanel(kit, face - side * 0.05, 1.7, z - 1.6, 1.1, 0.9, 'x');
      windowPanel(kit, face - side * 0.05, 1.7, z - 0.1, 1.1, 0.9, 'x');

      // Teras: emper kayu di depan rumah supaya pintu tidak menempel di tanah.
      box(kit, 1.6, 0.12, 1.6, palette.woodDark, face - side * 0.8, 0.06, z + 1.3, false);
    }

    // Tiang listrik dan kabel yang melengkung di antaranya.
    const poles: number[] = [];
    for (let i = 0; i < 8; i++) {
      const z = -26 + i * 7;
      cylinder(kit, 0.08, 0.1, 3.4, palette.woodDark, side * 3.6, 1.7, z, true);
      box(kit, 0.5, 0.12, 0.2, palette.metal, side * 3.2, 3.3, z, false);
      poles.push(z);
    }
    for (let i = 0; i < poles.length - 1; i++) {
      powerLine(kit, side * 3.2 - 0.18, 3.34, poles[i], poles[i + 1]);
      powerLine(kit, side * 3.2 + 0.18, 3.34, poles[i], poles[i + 1]);
    }
  }

  // --- Gerbang desa di kedua ujung jalan ---
  gateArch(kit, 0, 22, 0, 7);
  gateArch(kit, 0, -22, 0, 7);

  // --- Pos jaga & papan pengumuman ---
  hutSmall(kit, -5.6, 9.5, 2.6, 2.6, 2.4, Math.PI / 2, 0x7a7264);
  lampPost(kit, -3.95, 7.6, 3.4, 0xffd9a0, 0.55);
  signBoard(kit, 4.4, 9.0, -Math.PI / 2, palette.wood, 1.7, 1.1);

  // --- Kerucun cahaya lampu pos yang jatuh ke aspal ---
  const lampHead = new THREE.Mesh(
    boxGeo(0.34, 0.14, 0.22),
    mat(palette.lamp, { emissive: palette.lamp })
  );
  lampHead.position.set(-3.0, 3.24, -5);
  kit.group.add(lampHead);
  box(kit, 0.5, 0.1, 0.2, palette.metal, -3.3, 3.3, -5, false);
  const beam = new THREE.Mesh(
    coneGeo(1.5, 3.1, 14, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe6b0,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  beam.position.set(-3.0, 1.6, -5);
  kit.group.add(beam);
  const beamLight = new THREE.PointLight(0xffe6b0, 0.8, 9);
  beamLight.position.set(-3.0, 3.0, -5);
  kit.group.add(beamLight);
  addFireFlicker(beamLight, 0.8);

  // --- Teras rumah: barang harian yang ditinggal di depan pintu ---
  box(kit, 0.45, 0.06, 0.6, palette.woodDark, 5.25, 1.0, 5.0, false);
  radioBox(kit, 5.1, 1.03, 5.0, -Math.PI / 2);
  shoesPair(kit, 5.1, 5.5, 0.4);
  bucket(kit, 5.1, 6.3);
  const broomHandle = new THREE.Mesh(cylGeo(0.03, 0.03, 1.5, 6), mat(palette.wood));
  broomHandle.position.set(5.2, 0.78, 4.2);
  broomHandle.rotation.z = 0.22;
  kit.group.add(broomHandle);
  const broomHead = new THREE.Mesh(coneGeo(0.16, 0.4, 7), mat(0x8a7f66));
  broomHead.position.set(5.37, 0.19, 4.2);
  kit.group.add(broomHead);
  bottle(kit, -3.4, 0, 1.5);
  woodPile(kit, -5.6, 4.0, 2);

  // --- Pohon tumbang: tunggul berserat dan batang yang rebah ke parit ---
  const stump = new THREE.Mesh(cylGeo(0.34, 0.42, 1.5, 7), mat(palette.woodDark));
  stump.position.set(6.9, 0.75, -17.5);
  kit.group.add(stump);
  for (let i = 0; i < 5; i++) {
    const splinter = new THREE.Mesh(coneGeo(0.1, 0.5, 4), mat(palette.wood));
    splinter.position.set(6.9 + Math.cos(i * 1.3) * 0.2, 1.7, -17.5 + Math.sin(i * 1.3) * 0.2);
    kit.group.add(splinter);
  }
  const fallen = new THREE.Mesh(cylGeo(0.28, 0.34, 5.5, 7), mat(palette.woodDark));
  fallen.rotation.z = Math.PI / 2;
  fallen.rotation.y = 0.4;
  fallen.position.set(8.2, 0.3, -14.5);
  kit.group.add(fallen);

  // --- Jejak kaki basah di sepanjang bahu jalan ---
  footprints(kit, -2.4, 6.5, Math.PI, 10);

  // --- Warga & sosok ---
  figure(kit, -5.0, 18.5, { rotY: -0.6, shirt: 0x6b7a52 });
  figure(kit, -5.7, 18.0, { rotY: -0.2, shirt: 0x7a5a4a, hat: true });
  figure(kit, -4.6, 19.1, { rotY: -1.0, shirt: 0x55606b });
  figure(kit, 4.6, -3.0, { rotY: 2.4, shirt: 0x7a4038 });
  figure(kit, 5.2, -3.7, { rotY: 2.0, shirt: 0x4a5b6b });
  figure(kit, 1.2, -20, { rotY: Math.PI, shadow: true });

  scatterTrees(kit, 8, 24, 0.7, 13);

  // Rumput instanced: satu draw call untuk ratusan helai di kedua bahu jalan.
  // Posisi deterministik dari hash indeks supaya build identik tiap run.
  const tuftGeo = coneGeo(0.14, 0.55, 5);
  const tuftMat = mat(0x55663c);
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, 180);
  const tuftMatrix = new THREE.Matrix4();
  const tuftQuat = new THREE.Quaternion();
  const tuftEuler = new THREE.Euler();
  const tuftPos = new THREE.Vector3();
  const tuftScale = new THREE.Vector3();
  for (let i = 0; i < 180; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const h1 = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 78.233) * 12543.21) % 1;
    tuftPos.set(side * (4.1 + h1 * 4.5), 0.24, -28 + h2 * 52);
    tuftEuler.set((h1 - 0.5) * 0.25, h2 * Math.PI, (h2 - 0.5) * 0.25);
    tuftQuat.setFromEuler(tuftEuler);
    const s = 0.7 + h1 * 0.8;
    tuftScale.set(s, s * (0.8 + h2 * 0.7), s);
    tuftMatrix.compose(tuftPos, tuftQuat, tuftScale);
    tufts.setMatrixAt(i, tuftMatrix);
  }
  tufts.instanceMatrix.needsUpdate = true;
  kit.group.add(tufts);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('gerbang_desa', 0, 1.4, 21.5);
  A('gerbang_pulang', 0, 1.4, -21.5);
  A('pos_patroli', -3.8, 1.3, 9.5);
  A('papan_pengumuman', 4.0, 1.3, 9.0);
  A('kerucut_cahaya', -2.8, 1.6, -5);
  A('pohon_patah', 6.2, 1.3, -17.5);
  A('ember', 5.1, 0.9, 6.3);
  A('sapu_abu', 5.2, 1.0, 4.2);
  A('sepatu_teras', 5.1, 0.9, 5.5);
  A('radio_warung', 5.1, 1.3, 5.0);
  A('botol_air', -3.4, 0.9, 1.5);
  A('jejak_kaki', -2.4, 0.9, 4.2);
  A('semak_parit', -4.9, 0.9, 3.2);
  A('warga_berkumpul', -4.3, 1.3, 18.3);
  A('warga_dua', 4.0, 1.3, -3.0);
  A('sosok_raka', 0.4, 1.3, -20);
  A('jalan_ke_hutan', 0.8, 1.1, -19);
  A('jalan_pulang', -0.8, 1.1, 19);

  // Desa berpagar rumah di timur-barat dan pepohonan di utara-selatan.
  // Batas dikunci x±15 (di belakang deret rumah) dan z±27 (melewati gerbang
  // desa) supaya jalan beraspal berujung di rerimbunan, bukan di void.
  setSceneBounds(kit, -15, 15, -27, 27);
  sealPerimeter(kit, kit.bounds, { style: 'village', sides: ['e', 'w'], seed: 17 });
  sealPerimeter(kit, kit.bounds, { style: 'trees', sides: ['n', 's'], seed: 19 });
}

export function buildLadang(kit: Kit): void {
  floor(kit, 70, 70, palette.floorGrass);
  groundDisc(kit, 150, 0x4b5a3a, -0.16);
  distantBackdrop(kit, { radius: 125, houses: 5, trees: 18, hills: 8, color: 0x3a4232 });

  for (let i = -6; i <= 6; i++) {
    const row = new THREE.Mesh(boxGeo(1.1, 0.45, 44), mat(palette.leafDark));
    row.position.set(i * 2.2, 0.22, -4);
    kit.group.add(row);
  }

  // Jejak pijakan yang terinjak-injak di antara barisan tanaman.
  const trail: Array<[number, number]> = [[0, 6], [5, -1], [10, -8], [15, -13]];
  for (let i = 0; i < trail.length - 1; i++) {
    const [x0, z0] = trail[i];
    const [x1, z1] = trail[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const seg = new THREE.Mesh(boxGeo(1.6, 0.05, len + 1), mat(0x55504a));
    seg.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2);
    seg.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    kit.group.add(seg);
  }

  // --- Pondok Joy di ujung petak ---
  box(kit, 4.5, 2.6, 4, palette.wallDark, 16, 1.3, -16, true);
  roofHip(kit, 16, -16, 4.5, 4, 2.6, 1.5, 0x6b4536);
  box(kit, 1.0, 1.9, 0.15, palette.wood, 16, 0.95, -14.0, true);
  cylinder(kit, 0.05, 0.05, 0.1, palette.metal, 16.35, 1.0, -13.92, false);
  windowPanel(kit, 14.4, 1.6, -13.96, 0.9, 0.7, 'z');
  cylinder(kit, 0.5, 0.6, 1.2, 0x6a655c, 12, 0.6, -14, true);
  phoneDevice(kit, 14.5, 0.0, -12.5, 0.8);

  // --- Lahan: jagung, orang-orangan sawah, dan tumpukan jerami ---
  scarecrow(kit, 5.0, -6.0, 0.4);
  scarecrow(kit, -8.5, -13.0, -0.7);
  haystack(kit, -7.5, 6.5, 1.5);
  haystack(kit, 9.5, 4.5, 1.2);
  basket(kit, 3.4, 7.4, 0.4);
  basket(kit, 3.9, 7.8, 0.34, 0x8a7f66);
  sack(kit, -6.0, 4.6, 0.44);
  markerPost(kit, 4.6, 0.8);
  markerPost(kit, 11.5, -8.6);

  // --- Sisa unggun yang masih mengepul: asap naik memudar ke langit ---
  firePit(kit, -9.5, -11, 0.9);
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      sphereGeo(0.5 + i * 0.28, 7, 6),
      mat(0x6a6a70, { transparent: true, opacity: 0.16 - i * 0.02 })
    );
    puff.position.set(-9.5 + i * 0.4, 1.2 + i * 1.1, -11 - i * 0.3);
    kit.group.add(puff);
  }

  footprints(kit, 7.0, 3.0, 2.6, 9);
  woodPile(kit, 13.5, -13.0, 3);
  bucket(kit, 17.6, -14.2);
  scatterTrees(kit, 10, 30, 1.9, 22);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('pondok_joy', 16, 1.3, -13.4);
  A('ponsel', 14.5, 0.9, -12.5);
  A('jalur_asap', -9.5, 1.5, -11);
  A('bekas_diri', 7.0, 0.9, 3.5);
  A('bekas_jalur', 7.5, 1.0, -1.5);
  A('jalan_pulang', 0, 1.1, 14);

  // Ladang berpagar semak: batas mengikuti konten (pondok Joy di x≈18,
  // jejak di z≈-13) sehingga barisan tanaman tidak berujung di lantai
  // kosong sejauh 20 meter.
  setSceneBounds(kit, -15, 21, -22, 19);
  sealPerimeter(kit, kit.bounds, { style: 'hedge', seed: 23 });
}

export function buildPasar(kit: Kit): void {
  floor(kit, 40, 40, palette.floorDirt);
  groundDisc(kit, 150, 0x55504a, -0.16);
  distantBackdrop(kit, { radius: 110, houses: 8, trees: 14, hills: 7, color: 0x35402f });

  for (let i = 0; i < 6; i++) {
    const x = -10 + (i % 3) * 8;
    const z = -6 + Math.floor(i / 3) * 9;
    box(kit, 3.6, 0.9, 2.2, palette.wood, x, 0.45, z, true);
    // Kain peneduh berbentuk limasan, bukan lempeng datar.
    roofHip(kit, x, z, 4.2, 2.8, 2.4, 0.7, i % 2 ? palette.fabricRed : palette.fabric);
    for (const dx of [-1.8, 1.8]) {
      box(kit, 0.1, 2.4, 0.1, palette.woodDark, x + dx, 1.2, z - 1.2, true);
      box(kit, 0.1, 2.4, 0.1, palette.woodDark, x + dx, 1.2, z + 1.2, true);
    }
    box(kit, 1.0, 0.5, 0.8, palette.paper, x - 0.8, 1.15, z, false);
    box(kit, 0.8, 0.4, 0.7, palette.leaf, x + 0.7, 1.1, z, false);
    basket(kit, x - 1.3, z + 0.7, 0.34);
    basket(kit, x + 1.3, z - 0.7, 0.3, 0x8a7f66);
    figure(kit, x, z - 1.6, { rotY: 0, shirt: i % 2 ? 0x7a4038 : 0x4a5b6b });
    hangingLamp(kit, x, 2.5, z, 0xffdca8, 0.5, 0.35);
  }

  // Lorong pasar: petak dagang dan barang yang ditumpuk di pinggir.
  crate(kit, -15, 12, 0.7);
  crate(kit, -14.2, 12.4, 0.6, palette.woodDark);
  sack(kit, 14, -12, 0.45);
  sack(kit, 13.4, -11.6, 0.4, 0x8a7f66);
  bucket(kit, 15, 11);
  motorbike(kit, -15, -13, 0.7);
  signBoard(kit, 0, 15, Math.PI, palette.wood, 2.4, 1.0);
  for (const bx of [-4.5, 4.5]) {
    cylinder(kit, 0.1, 0.12, 3.6, palette.woodDark, bx, 1.8, 13.5, true);
  }
  banner(kit, 0, 3.1, 13.5, 9, 0, palette.fabricRed);
  lampPost(kit, -16, 4, 4);
  lampPost(kit, 16, -4, 4);
  scatterTrees(kit, 6, 18, 3.2, 17);

  // --- Lorong & pinggir pasar --------------------------------------------
  // Lorong dari gerbang ke lapak dibumbui barang dan orang supaya tidak terasa
  // kosong saat pemain berjalan sendirian.
  bicycle(kit, -15.4, -10.6, 1.2);
  bucket(kit, -14.4, -11.4);
  crate(kit, -15.6, 10.4, 0.6, palette.woodDark);
  crate(kit, -15.0, 11.0, 0.5);
  basket(kit, 15.4, 10.4, 0.5, 0x8a7f66);
  sack(kit, 15.0, -11.4, 0.42);
  bottle(kit, 14.2, 0.28, 9.6);
  bottle(kit, -13.6, 0.28, 8.2, 0xc7d9e4);

  // Kandang ayam di sudut: rangka, jeruji, dan atap seng.
  for (const dx of [-0.55, 0.55]) {
    for (const dz of [-0.55, 0.55]) {
      cylinder(kit, 0.05, 0.05, 0.9, palette.woodDark, 14.6 + dx, 0.45, -13.8 + dz, true);
    }
  }
  box(kit, 1.3, 0.08, 1.3, 0x8a6a4a, 14.6, 0.1, -13.8, false);
  box(kit, 1.3, 0.08, 1.3, 0x8a6a4a, 14.6, 0.9, -13.8, false);
  for (let i = 0; i < 5; i++) {
    box(kit, 0.04, 0.7, 0.04, palette.metal, 14.05, 0.5, -14.35 + i * 0.28, false);
    box(kit, 0.04, 0.7, 0.04, palette.metal, 15.15, 0.5, -14.35 + i * 0.28, false);
  }
  box(kit, 1.5, 0.06, 1.5, 0x6d5f52, 14.6, 1.1, -13.8, false);

  // Pengunjung yang lalu-lalang.
  figure(kit, -6.5, 11.5, { rotY: 0.6, shirt: 0x7a4038 });
  figure(kit, 7.2, 12.4, { rotY: -0.9, shirt: 0x4a5b6b });
  figure(kit, -12.5, -6.0, { rotY: 2.1, shirt: 0x6d5f52 });

  // Jejak kaki di tanah lorong dari gerbang masuk.
  footprints(kit, 0, 10.5, Math.PI, 7, 0x241f1a);

  // Gerbang bendera melintasi lorong: tiang di kiri-kanan jalur dan tali
  // dengan bendera kecil supaya pemain berjalan melewatinya saat masuk.
  for (const px of [-3.4, 3.4]) {
    cylinder(kit, 0.09, 0.12, 3.7, palette.woodDark, px, 1.85, 7, true);
  }
  box(kit, 6.8, 0.03, 0.03, 0x4a4038, 0, 3.6, 7, false);
  for (let i = 0; i < 7; i++) {
    const color = i % 3 === 0 ? 0xc23a3a : i % 3 === 1 ? 0xd8b23a : 0x4a7a5a;
    box(kit, 0.3, 0.36, 0.02, color, -2.85 + i * 0.95, 3.4, 7, false);
  }

  // Barang, kendaraan, dan orang di lorong gerbang.
  crate(kit, -6.2, 7.4, 0.65, palette.woodDark);
  crate(kit, -6.6, 8.0, 0.55);
  crate(kit, 6.4, 7.2, 0.6, palette.woodDark);
  sack(kit, 6.0, 7.9, 0.42, 0x9c8b63);
  motorbike(kit, 8.6, 5.4, 1.1);
  chair(kit, -7.6, 9.4, 0.4);
  table(kit, -8.4, 8.6, 1.2, 0.7, 0.72);
  bucket(kit, -8.9, 9.6);
  basket(kit, 5.6, 9.4, 0.44, 0x8a7f66);
  bottle(kit, -4.4, 0.28, 6.4, 0xc7d9e4);
  bottle(kit, 4.2, 0.28, 8.6);

  figure(kit, -3.4, 5.6, { rotY: 2.7, shirt: 0x6d5f52 });
  figure(kit, 3.6, 4.2, { rotY: -2.2, shirt: 0x7a4038 });

  // Titik penanda interaktif: sengaja ditaruh tepat di atas benda aslinya
  // (penjual, lapak, keranjang, gerbang pasar) supaya penanda tidak melayang
  // di ruang kosong.
  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('pedagang', 6, 1.5, 1.4);
  A('jalan_pasar', 0, 1.5, 12.5);
  A('lapak_sayur', -2, 1.3, 4.4);
  A('keranjang', -3.3, 1.3, 3.7);
  A('spanduk_pasar', 0, 2.2, 13.5);

  // Pasar berpagar peti dagangan & drum: tepi lantai 40x40 (±20) tidak
  // lagi berupa garis rumput aneh di balik lapak terakhir.
  sealPerimeter(kit, kit.bounds, { style: 'market', seed: 41 });
}

export function buildProyek(kit: Kit): void {
  floor(kit, 40, 40, palette.floorDirt);
  groundDisc(kit, 150, 0x55504a, -0.16);
  distantBackdrop(kit, { radius: 115, houses: 5, trees: 14, hills: 7, color: 0x39412f });

  // Tiga dinding berdiri: belakang, barat, dan timur. Bangunan dibiarkan
  // tanpa atap dan muka selatan hanya setinggi dada supaya terbaca sebagai
  // proyek yang sedang berjalan, sekaligus memberi tembokan nyata yang
  // menggantikan kerangka lama yang dulu bisa ditembus pemain dari mana
  // pun. Pagar & setapak di bawah menata satu-satunya jalan masuk.
  box(kit, 12, 3.0, 0.4, palette.plaster, 0, 1.5, -8, true);
  box(kit, 0.4, 3.0, 8, palette.plaster, -6, 1.5, -4, true);
  box(kit, 0.4, 3.0, 8, palette.plaster, 6, 1.5, -4, true);
  // Dinding yang belum diplester: bata terlihat di bagian bawah.
  box(kit, 11.6, 1.2, 0.1, 0x8a4a3a, 0, 0.6, -7.75, false);
  box(kit, 0.1, 1.2, 7.6, 0x8a4a3a, -5.75, 0.6, -4, false);
  box(kit, 0.1, 1.2, 7.6, 0x8a4a3a, 5.75, 0.6, -4, false);
  // Muka selatan setinggi dada: dua segmen bata dengan gerbang kerja
  // (x 1..4) yang menyambung halaman ke tumpukan semen di dalam gedung.
  box(kit, 7, 2.0, 0.4, 0x8a4a3a, -2.5, 1.0, -2, true);
  box(kit, 2, 2.0, 0.4, 0x8a4a3a, 5, 1.0, -2, true);

  // Perancah menyatu dengan dinding belakang, bukan berdiri di tengah
  // halaman. Dua deret tiang di dalam garis bangunan, palang atas di atas
  // tinggi dinding, dan papan pijakan dua tingkat hanya menutupi zona
  // kerja: halaman selatan kini terbuka sebagai jalur yang jelas.
  for (let i = 0; i < 5; i++) {
    const px = -5 + i * 2.5;
    box(kit, 0.15, 4.2, 0.15, palette.metal, px, 2.1, -6.4, true);
    box(kit, 0.15, 4.2, 0.15, palette.metal, px, 2.1, -7.6, true);
  }
  box(kit, 12, 0.15, 0.4, palette.metal, 0, 4.05, -6.4, false);
  box(kit, 12, 0.15, 0.4, palette.metal, 0, 4.05, -7.6, false);
  for (const y of [1.4, 2.8]) {
    box(kit, 12, 0.08, 0.1, palette.metal, 0, y, -6.4, false);
    box(kit, 12, 0.08, 0.1, palette.metal, 0, y, -7.6, false);
    box(kit, 0.1, 0.08, 1.5, palette.metal, -5, y, -7, false);
    box(kit, 0.1, 0.08, 1.5, palette.metal, 5, y, -7, false);
  }
  box(kit, 11, 0.1, 1.5, 0x8a6a4a, 0, 2.85, -7, false);   // papan pijakan
  box(kit, 11, 0.1, 1.5, 0x8a6a4a, 0, 1.45, -7, false);

  // Material: peti semen, karung, dan ember.
  for (let i = 0; i < 8; i++) {
    crate(kit, -4 + (i % 4) * 0.9, -3 + Math.floor(i / 4) * 0.9, 0.6, 0x8a6a4a);
  }
  for (let i = 0; i < 5; i++) {
    sack(kit, 6.6 + (i % 2) * 0.5, -2 + i * 0.5, 0.42, 0x9c8b63);
  }
  cylinder(kit, 1.6, 1.9, 1.2, 0x9c8b63, 7, 0.6, 4, true);
  bucket(kit, -5.4, 7.6);
  bucket(kit, -4.9, 7.9, palette.woodDark);
  woodPile(kit, 8, -6, 3);

  // Papan peringatan & spanduk proyek: spanduk kini melengkapi pagar zona
  // kerja menghadap halaman, bukan tersembunyi di dalam gedung.
  signBoard(kit, 4.5, 10, Math.PI, 0xc9a227, 1.8, 0.9);
  for (const bx of [-7.8, -1.2]) {
    cylinder(kit, 0.1, 0.12, 3.2, palette.metal, bx, 1.6, 1.05, true);
  }
  banner(kit, -4.5, 2.55, 1.1, 6.4, 0, 0xc9a227);

  figure(kit, 7.9, 1.3, { rotY: -1.9, shirt: 0xc9a227, hat: true });
  figure(kit, -3.4, 6.0, { rotY: 0.8, shirt: 0x4a5b6b, hat: true });
  figure(kit, -1.3, -5.6, { rotY: 2.8, shirt: 0x6d5f52 });

  lampAt(kit, 0, 3.4, -4.6, 0xffe6b0, 0.8, 12);
  lampPost(kit, 3.6, 6.5, 4.2);
  lampPost(kit, -14, 12, 4.5);
  scatterTrees(kit, 5, 18, 5.1, 16);

  // --- Area kerja dekat spawn (1.2, 11) ---------------------------------
  // Depan lokasi tadinya kosong dan gelap; isi dengan bahan, alat, dan batas
  // proyek supaya pemain langsung merasa berdiri di tengah bangunan.
  hutSmall(kit, -11, 9.5, 3.4, 3, 2.4, Math.PI / 2, 0x55453a, 0x6b4536); // pos jaga
  lampAt(kit, -11, 2.5, 8.1, 0xffd9a0, 0.75, 11);
  lampPost(kit, 13, 12, 4.5);
  ashPile(kit, -7.6, 11.4);

  // Gundukan pasir dan ember bekas adukan.
  cylinder(kit, 0.12, 2.1, 1.5, 0x9c8b63, -8.4, 0.75, 6.6, true);
  bucket(kit, -7.2, 7.6);
  bucket(kit, -6.8, 8.0, 0x8a6a4a);

  // Tumpukan bata yang disusun sedikit miring.
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      box(kit, 0.42, 0.19, 0.2, 0x8a4a3a, -7.4 + (r % 2) * 0.16 + c * 0.46, 0.1 + r * 0.19, 9.4, false);
    }
  }

  // Bundel besi bertulang di atas tumpuan kayu.
  for (let i = 0; i < 6; i++) {
    box(kit, 0.06, 0.06, 5.2, 0x6d5f52, 9.2 + (i % 3) * 0.14, 0.3 + Math.floor(i / 3) * 0.12, 5.4, false);
  }
  for (const pz of [3.4, 7.4]) {
    box(kit, 0.9, 0.2, 0.4, palette.woodDark, 9.5, 0.1, pz, false);
  }

  // Material yang belum terpakai ditutup terpal biru.
  box(kit, 3.0, 1.4, 2.4, 0x4a5b6b, -9.8, 0.7, 2.4, true);
  box(kit, 3.2, 0.1, 2.6, 0x3d4a57, -9.8, 1.45, 2.4, false);

  // Tangga kayu bersandar di perancah, terlihat dari gerbang kerja.
  for (const dx of [-0.34, 0.34]) {
    box(kit, 0.09, 3.5, 0.09, 0x8a6a4a, 4.2 + dx, 1.75, -5.9, false);
  }
  for (let i = 0; i < 7; i++) {
    box(kit, 0.78, 0.07, 0.07, 0x8a6a4a, 4.2, 0.45 + i * 0.5, -5.9, false);
  }

  // Pagar proyek: patok dan pita merah-putih di sisi kanan.
  for (const pz of [2, 6, 10]) markerPost(kit, 13, pz, 1.0, palette.woodDark);
  for (let i = 0; i < 2; i++) {
    box(kit, 0.03, 0.1, 4, 0xc23a3a, 13, 1.0, 4 + i * 4, false);
    box(kit, 0.03, 0.1, 4, 0xd8d3c8, 13, 0.8, 4 + i * 4, false);
  }

  // Jejak kaki menuju bangunan: jejak yang tidak diakui siapa pun.
  footprints(kit, 1.2, 10.4, Math.PI, 9, 0x241f1a);
  footprints(kit, -5.2, 3.0, Math.PI * 1.15, 6, 0x241f1a);

  // --- Jalur & pagar zona kerja -------------------------------------------
  // Pagar kayu memisahkan halaman selatan (bebas dilalui) dari gedung di
  // utara. Gerbangnya sengaja lebar dan lurus dengan setapak papan dari
  // titik turun bus: pemain punya jalan sungguhan ke pintu kerja, bukan
  // kerangka yang ditembus. Ujung timur pagar dibiarkan terbuka menuju
  // pos mandor.
  box(kit, 7, 1.0, 0.08, 0x74563c, -4.5, 0.5, 1.05, true);
  box(kit, 2, 1.0, 0.08, 0x74563c, 5, 0.5, 1.05, true);
  for (const [fx, fw] of [[-4.5, 7], [5, 2]] as Array<[number, number]>) {
    box(kit, fw, 0.09, 0.02, 0xc23a3a, fx, 0.82, 1.1, false);
    box(kit, fw, 0.09, 0.02, 0xd8d3c8, fx, 0.62, 1.1, false);
  }
  for (const px of [-8, -1, 4, 6]) markerPost(kit, px, 1.05, 1.25);

  // Setapak papan: dari spawn (1.2, 11) lurus ke gerbang, lalu menyerong
  // lewat pintu kerja menuju tumpukan semen dan kaki perancah.
  for (let i = 0; i < 8; i++) {
    box(kit, 1.1, 0.06, 1.0, 0x8a6a4a, 1.2, 0.03, 10.2 - i * 1.15, false);
  }
  for (const wz of [0.2, -0.9, -2, -3.1, -4.2]) {
    box(kit, 1.1, 0.06, 1.0, 0x8a6a4a, 2.5, 0.03, wz, false);
  }
  // Anak cabang setapak ke arah mandor di ujung timur pagar.
  for (let i = 0; i < 5; i++) {
    box(kit, 1.0, 0.06, 0.9, 0x8a6a4a, 3 + i * 1.05, 0.03, 1.65, false);
  }
  box(kit, 1.0, 0.06, 0.9, 0x8a6a4a, 7.2, 0.03, 0.6, false);

  // Puing di jalur masuk: bata copot, kerikil, dan puing ringan. Setapak
  // papan (|x - 1.2| < 0.9) dan garis pagar (z < 1.5) dibiarkan bersih.
  for (let i = 0; i < 16; i++) {
    const rx = -5 + ((i * 37) % 11);
    const rz = 1 + ((i * 53) % 10);
    if (Math.abs(rx - 1.2) < 0.9 || rz < 1.5) continue;
    box(kit, 0.26 + (i % 3) * 0.14, 0.13, 0.24, i % 4 === 0 ? 0x8a4a3a : 0x6f6a61, rx, 0.07, rz, false);
  }

  // Sak semen menumpuk di kiri jalur.
  sack(kit, -2.2, 6.5, 0.42, 0x9c8b63);
  sack(kit, -2.7, 6.9, 0.4, 0x9c8b63);
  sack(kit, -2.4, 6.2, 0.36, 0x8a7f66);

  // Papan bersandar di tiang perancah.
  for (let i = 0; i < 4; i++) {
    box(kit, 0.9, 3.0, 0.08, i % 2 ? 0x8a6a4a : 0x74563c, 5.6 + i * 0.16, 1.5, 8.6 + i * 0.1, false);
  }

  // Genangan air bekas hujan di tanah proyek.
  box(kit, 2.4, 0.03, 1.6, 0x2b3238, -3.2, 0.03, 10.2, false);
  box(kit, 1.5, 0.03, 1.1, 0x2b3238, 4.6, 0.03, 9.4, false);

  // Pekerja tambahan & sampah bekas kerja supaya lokasi terasa dipakai.
  figure(kit, -6.4, 9.0, { rotY: 2.4, shirt: 0x6d5f52, hat: true });
  figure(kit, 8.6, 8.6, { rotY: -2.6, shirt: 0x4a5b6b });
  bottle(kit, -12.2, 0.28, 5.4);
  bottle(kit, 11.6, 0.28, 9.4, 0xc7d9e4);
  crate(kit, 12.4, 3.2, 0.55, 0x8a6a4a);

  // Titik penanda interaktif proyek bangunan.
  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('mandor', 7.4, 1.5, 0.9);
  A('jalan_proyek', 4.5, 1.5, 11.5);
  A('tumpukan_semen', -2.6, 1.1, -2.5);
  A('perancah', 1.2, 1.3, -5.4);
  A('spanduk_proyek', -4.5, 2.3, 1.15);

  // Pagar zona: material bangunan & terpal bekas menutup tepi halaman 40x40
  // supaya lokasi proyek terasa berbatas, bukan mengambang di tanah kosong.
  sealPerimeter(kit, kit.bounds, { style: 'construction', seed: 43 });
}

export function buildTerminal(kit: Kit): void {
  floor(kit, 40, 40, palette.floorRoad);
  groundDisc(kit, 150, 0x4a4741, -0.16);
  distantBackdrop(kit, { radius: 115, houses: 7, trees: 14, hills: 7, color: 0x35402f });

  // Bangunan peron: kanopi, tiang, dan dinding informasi.
  box(kit, 14, 0.2, 6, palette.wallDark, 0, 3.0, -6, false);
  for (let i = 0; i < 5; i++) {
    cylinder(kit, 0.14, 0.16, 3.0, palette.metal, -6 + i * 3, 1.5, -8.6, true);
    cylinder(kit, 0.14, 0.16, 3.0, palette.metal, -6 + i * 3, 1.5, -3.4, true);
  }
  benchRow(kit, -6, 4, 3.4, palette.metal);
  box(kit, 6, 1.4, 0.4, palette.wall, 0, 0.7, 8, true);
  poster(kit, 0, 2.4, 7.9, 4.5, 1.2, palette.paper, 0);
  wallBoard(kit, -4.5, 1.9, 7.75, 4.2, 1.4, Math.PI, 0x1f2a33);
  wallBoard(kit, 4.5, 1.9, 7.75, 4.2, 1.4, Math.PI, 0x1f2a33);

  // Loket tiket: dinding loket, kaca, dan lubang antrean.
  box(kit, 3.2, 1.2, 0.6, palette.woodDark, -12, 0.6, -2, true);
  box(kit, 3.0, 2.4, 0.14, palette.wallDark, -12, 1.2, -2.35, false);
  pane(kit, 2.4, 0.8, 0.1, 0xd6e8f2, -12, 1.6, -2.3, { emissive: 0x2a3d4a });
  box(kit, 0.8, 0.3, 0.12, palette.metal, -12, 1.05, -1.68, false);
  chair(kit, -12.6, -1.3, 0);

  // Dua bus yang tertahan di jalur masuk.
  for (const [bx, bz, brot] of [[-10, 8, 0.2], [10, -8, Math.PI + 0.15]] as Array<[number, number, number]>) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(boxGeo(2.6, 2.4, 9), mat(0x9a9ba0));
    body.position.y = 1.5;
    g.add(body);
    const stripe = new THREE.Mesh(boxGeo(2.66, 0.4, 9.06), mat(0x3a6ea5));
    stripe.position.y = 1.0;
    g.add(stripe);
    for (let i = 0; i < 5; i++) {
      for (const sx of [-1.33, 1.33]) {
        const win = new THREE.Mesh(boxGeo(0.1, 0.8, 1.4), mat(0xd6e8f2, { emissive: 0x2a3d4a }));
        win.position.set(sx, 1.9, -3 + i * 1.5);
        g.add(win);
      }
    }
    for (const sz of [-3, 1, 3]) {
      for (const sx of [-1.2, 1.2]) {
        const wheel = new THREE.Mesh(cylGeo(0.42, 0.42, 0.24, 10), mat(0x17171a));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.42, sz);
        g.add(wheel);
      }
    }
    const door = new THREE.Mesh(boxGeo(0.1, 1.7, 1.0), mat(0x2b2b2f));
    door.position.set(1.34, 1.0, -4.0);
    g.add(door);
    g.position.set(bx, 0, bz);
    g.rotation.y = brot;
    kit.group.add(g);
    addGroupProxy(kit, g, 2.8, 2.7, 9.2);
  }

  figure(kit, -5.1, -6.0, { seated: true, shirt: 0x6b7a52 });
  figure(kit, -1.7, -6.0, { seated: true, shirt: 0x7a5a4a });
  figure(kit, 1.7, -6.0, { seated: true, shirt: 0x4a5b6b });
  figure(kit, -1.5, 4.5, { rotY: 3.0, shirt: 0x55606b });

  bucket(kit, 6.6, -1.6);
  signBoard(kit, 8, 6, -Math.PI / 2, palette.wood, 2.2, 1.0);
  lampPost(kit, -16, 0, 4.5);
  lampPost(kit, 16, 2, 4.5);
  lampAt(kit, 0, 2.85, -6, 0xdfe7ff, 0.7, 12);

  // Terminal berpagar peti kargo & drum: peron tidak lagi berakhir di
  // tanah lapang tanpa pagar.
  sealPerimeter(kit, kit.bounds, { style: 'depot', seed: 47 });
}
