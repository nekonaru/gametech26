/**
 * Bagian "interior" dari builders.ts - dipecah agar mudah dinavigasi.
 * Konsumen mengimpor semuanya lewat barrel src/render/scenes.ts.
 */
import * as THREE from 'three';
import { Kit, palette, mat, anchor, boxGeo, cylGeo, sphereGeo, torusGeo, box, cylinder, floor, wall, ceiling, lampAt, tree, table, chair, shelf, poster, benchRow, crate, rug, addGroupProxy, radioBox, pictureFrame, hangingLamp, ceilingFan, banner, sachetStrip, sack, woodPile, bucket, doorPanel, phoneDevice } from '../kit.js';
import { car, bush, bottle, wallBoard, coffeeMachine, cupStack, jar, lampPost, markerPost, pane, groundDisc, distantBackdrop, trimRing, roofHip, roomShell, sealPerimeter } from '../props.js';
import { addFireFlicker, figure } from '../dynamics.js';
import { addExternalProp, getConcretePbrMaterial, addPbrCrates } from './shared.js';

export function buildKedai(kit: Kit): void {
  roomShell(kit, 13, 10, 3.2, { floorColor: palette.floorStone, doorZ: true });
  addPbrCrates(kit, 5.2, -3.6, 0.3);
  addExternalProp(kit, 'kenney-lounge-sofa.glb', 4.6, 1.6, -Math.PI / 2);
  addExternalProp(kit, 'kenney-chair-modern.glb', 3.2, -1.4, 2.4);
  addExternalProp(kit, 'kenney-lamp-floor.glb', 5.8, 0.4, 0);

  // --- Bar: meja bar, mesin espresso, etalase kue, dan barista ---
  box(kit, 4.5, 1.1, 0.8, palette.woodDark, -3.5, 0.55, -3.4, true);
  box(kit, 4.5, 0.1, 1.0, palette.metal, -3.5, 1.15, -3.4, false);
  coffeeMachine(kit, -4.4, 1.2, -3.5, 0);
  cupStack(kit, -2.6, 1.2, -3.5, 5);
  jar(kit, -1.9, 1.2, -3.5, 0xc9b48a);
  jar(kit, -1.9, 1.2, -3.0, 0x8a5a3a);
  shelf(kit, -4.8, -4.4, 2.4, 2.2);
  jar(kit, -5.4, 1.98, -4.4, 0xc9b48a);
  jar(kit, -4.7, 1.98, -4.4, 0x7a9a5a);
  cupStack(kit, -4.0, 1.98, -4.4, 4);
  radioBox(kit, -5.6, 0.1, -4.3, 0.4);
  figure(kit, -2.4, -4.25, { shirt: 0x6d5f52, pants: 0x2f2f33 }); // barista

  // Menu harian tertulis di papan gelap dinding kanan.
  wallBoard(kit, 6.32, 2.2, -2.0, 2.4, 1.2, -Math.PI / 2);

  // --- Meja tamu ---
  for (const tx of [-1.5, 1.1]) {
    table(kit, tx, 0.6, 1.3, 0.8);
    chair(kit, tx, 1.5, Math.PI);
    chair(kit, tx, -0.3, 0);
  }

  // Meja Rudi: dua gelas dan kotak korek api ditinggal begitu saja.
  table(kit, 3.7, 0.6, 1.4, 0.9);
  chair(kit, 3.7, 1.5, Math.PI);
  chair(kit, 3.7, -0.3, 0);
  rug(kit, 3.7, 0.7, 2.6, 2.2, palette.fabric);
  cupStack(kit, 3.4, 0.82, 0.5, 2);
  box(kit, 0.15, 0.04, 0.1, 0xc23a3a, 4.05, 0.84, 0.75, false);
  phoneDevice(kit, 3.15, 0.82, 0.7, 0.5);
  // Rudi benar-benar duduk di kursi mejanya menghadap pintu: saat dialog
  // bab b02 pemain berbicara tatap muka dengannya, bukan dengan suara
  // tanpa rupa. Kaus biru-abu adalah warna khas Rudi di scene lain.
  figure(kit, 3.7, -0.3, { seated: true, rotY: 0, shirt: 0x4a5b6b, pants: 0x2f2f33 });

  // --- Foto kenangan di dinding kiri ---
  pictureFrame(kit, -6.32, 1.9, 1.4, 0.7, 0.55, Math.PI / 2);
  pictureFrame(kit, -6.32, 1.9, -1.4, 0.7, 0.55, Math.PI / 2);

  // --- Pencahayaan & ornamen ---
  poster(kit, -6.32, 2.0, 3.4, 1.1, 0.8, 0x94a7b3, Math.PI / 2);
  poster(kit, 3.0, 2.1, -4.82, 1.4, 0.9, palette.paper, 0);
  for (const tx of [-1.5, 1.1, 3.7]) {
    hangingLamp(kit, tx, 3.2, 0.6, palette.lamp, 1.05, 0.55);
  }
  ceilingFan(kit, 0, 3.2, 2.6);
  lampAt(kit, -3.5, 2.6, -3.2, 0xffd9a0, 0.95, 9);
  // Lampu kecil dekat pintu: ruang depan yang dulu gelap kini terang
  // saat pemain masuk dan menghampiri meja Rudi.
  lampAt(kit, 0, 2.7, 3.6, 0xffd9a0, 0.65, 8);
  // Sorot lembut di belakang bahu Rudi: menjaga siluet kepala & kaus
  // biru-abunya menonjol dari arah pintu tanpa membuat meja silau.
  lampAt(kit, 3.7, 2.2, -0.55, 0xffd9a0, 0.7, 5);
  bucket(kit, 5.9, 4.2);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('pintu_keluar', 0, 1.3, 4.8);
  A('meja_rudi', 4.25, 0.95, 0.85);
  A('gelas', 3.4, 0.95, 0.5);
  A('korek_api', 4.05, 0.95, 0.75);
  A('foto_kedai', -6.1, 1.9, 1.4);
  A('foto_sungai', -6.1, 1.9, -1.4);
}

export function buildBus(kit: Kit): void {
  // Koridor sempit tertutup di kedua ujung: pemain tidak melihat ruang kosong
  // di belakang bus, dan setiap jendela menunjukkan pemandangan, bukan tembok.
  floor(kit, 3.0, 12, palette.floorRoad);
  box(kit, 3.2, 0.15, 12, palette.metal, 0, 2.6, 0, false);
  box(kit, 0.15, 2.4, 12, palette.metal, -1.55, 1.35, 0, true);
  box(kit, 0.15, 2.4, 12, palette.metal, 1.55, 1.35, 0, true);
  box(kit, 3.2, 2.5, 0.15, palette.metal, 0, 1.35, -6, true);
  box(kit, 3.2, 2.5, 0.15, palette.metal, 0, 1.35, 6, true);
  pane(kit, 1.7, 1.0, 0.1, 0xd6e8f2, 0, 1.75, 5.9, { emissive: 0x2a3d4a });

  // Karpet lorong memberi arah pandang dari pintu belakang ke kabin sopir.
  box(kit, 1.3, 0.03, 11, palette.fabric, 0, 0.03, 0, false);

  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 6; i++) {
      const z = -4.6 + i * 1.8;
      box(kit, 0.5, 0.12, 1.2, palette.fabricRed, side * 1.0, 0.46, z, true);
      box(kit, 0.14, 0.72, 1.2, palette.fabricRed, side * 1.32, 0.82, z, false);
      box(kit, 0.42, 0.4, 1.2, palette.metal, side * 1.05, 0.2, z, false);
      pane(kit, 0.1, 1.0, 1.3, 0xd6e8f2, side * 1.45, 1.7, z, { emissive: 0x2a3d4a });
    }
  }

  // Rel pegangan atas dan cincin strap: ciri khas kabin bus yang langsung
  // dikenali bahkan sebelum membaca prompt.
  for (const sx of [-0.9, 0.9]) {
    const rail = new THREE.Mesh(cylGeo(0.035, 0.035, 10.6, 6), mat(palette.metal));
    rail.rotation.x = Math.PI / 2;
    rail.position.set(sx, 2.2, 0);
    kit.group.add(rail);
  }
  for (let i = 0; i < 5; i++) {
    const z = -4 + i * 2;
    for (const sx of [-0.9, 0.9]) {
      const stem = new THREE.Mesh(boxGeo(0.03, 0.18, 0.03), mat(palette.metal));
      stem.position.set(sx, 2.08, z);
      kit.group.add(stem);
      const strap = new THREE.Mesh(torusGeo(0.09, 0.02, 5, 10), mat(0x2b2b2f));
      strap.position.set(sx, 1.9, z);
      kit.group.add(strap);
    }
  }

  // --- Kabin sopir ---
  box(kit, 1.4, 0.9, 0.6, palette.metal, 0, 0.5, -5.4, true);
  box(kit, 1.2, 0.3, 0.5, 0x2b2b2f, 0, 1.05, -5.4, false);
  const wheel = new THREE.Mesh(torusGeo(0.23, 0.045, 6, 14), mat(0x1f1f22));
  wheel.position.set(-0.5, 1.15, -5.05);
  wheel.rotation.x = Math.PI / 2 - 0.55;
  kit.group.add(wheel);
  cylinder(kit, 0.035, 0.035, 0.4, palette.metal, -0.5, 0.98, -5.15, false);
  box(kit, 0.5, 0.14, 0.5, palette.fabricRed, -0.5, 0.5, -4.6, true);
  box(kit, 0.5, 0.6, 0.12, palette.fabricRed, -0.5, 0.85, -4.85, false);
  box(kit, 0.24, 0.3, 0.2, palette.metal, 0.5, 1.2, -5.3, false);   // kotak karcis
  figure(kit, -0.5, -4.55, { rotY: Math.PI, seated: true, shirt: 0x3a4a6b, pants: 0x2b2b33 });

  // --- Pintu lipat penumpang di sisi kanan depan ---
  box(kit, 0.1, 2.2, 1.6, palette.woodDark, 1.5, 1.15, -3.4, false);
  for (const dz of [-0.37, 0.37]) {
    box(kit, 0.07, 1.9, 0.68, palette.metal, 1.44, 1.0, -3.4 + dz, false);
    pane(kit, 0.06, 0.7, 0.5, 0xd6e8f2, 1.42, 1.5, -3.4 + dz, { emissive: 0x2a3d4a });
  }

  // Lantai kabin dan lampu plafon.
  lampAt(kit, 0, 2.4, -2.5, 0xdfe7ff, 0.55, 8);
  lampAt(kit, 0, 2.4, 2.5, 0xdfe7ff, 0.55, 8);

  // Barang yang tertinggal di kursi penumpang.
  phoneDevice(kit, -1.0, 0.53, 0.8, 0.6);
  for (const dx of [-0.06, 0.06]) {
    const bud = new THREE.Mesh(boxGeo(0.05, 0.04, 0.06), mat(0xf0f0ea));
    bud.position.set(-1.0 + dx, 0.54, -1.0 + (dx > 0 ? 0.08 : -0.02));
    kit.group.add(bud);
  }
  const wire = new THREE.Mesh(boxGeo(0.02, 0.01, 0.3), mat(0xf0f0ea));
  wire.position.set(-1.0, 0.54, -1.18);
  kit.group.add(wire);
  box(kit, 0.24, 0.012, 0.32, palette.paper, 1.0, 0.54, -1.0, false);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('kursi', -1.0, 0.7, 0.8);
  A('jendela', 1.4, 1.7, 0.8);
  A('hp_chat', -1.0, 0.62, 0.8);
  A('earphone', -1.0, 0.62, -1.05);
  A('foto_halaman', 1.0, 0.62, -1.0);
  A('sopir', -0.5, 1.1, -4.55);
  A('pintu_bus', 1.4, 1.3, -3.4);
}

export function buildWarung(kit: Kit): void {
  roomShell(kit, 9, 8, 2.9, { floorColor: palette.floorStone, doorZ: true });

  // --- Loket Mak Yah ---
  box(kit, 3.6, 1.0, 0.7, palette.wood, -2.2, 0.5, -3.0, true);
  box(kit, 3.7, 0.06, 0.8, 0x9c8b63, -2.2, 1.03, -3.0, false);
  jar(kit, -3.4, 1.06, -3.0, 0xc9b48a);
  jar(kit, -2.7, 1.06, -3.0, 0x8a5a3a);
  jar(kit, -2.0, 1.06, -3.0, 0x7a9a5a);
  cylinder(kit, 0.19, 0.21, 0.3, 0xd8d8d0, -1.1, 1.22, -3.0, false);  // rice cooker
  figure(kit, -2.2, -3.85, { shirt: 0x7a4038, pants: 0x3a3a42 });      // Mak Yah

  shelf(kit, 3.6, -3.7, 2.6, 2.1);
  radioBox(kit, 3.0, 2.14, -3.7, 0.2);                                 // radio warung
  sack(kit, 4.5, -3.1, 0.4);
  sack(kit, 4.0, -3.0, 0.36, 0x8a7f66);
  sachetStrip(kit, -2.2, 2.4, -3.25, 8);
  wallBoard(kit, -4.4, 2.1, -1.0, 1.6, 1.0, Math.PI / 2, 0x5a3a2a);

  // --- Meja warga: dua warga duduk menghadap nasi bungkus ---
  table(kit, 0.4, 1.4, 1.8, 0.9);
  chair(kit, -0.7, 1.4, Math.PI / 2);
  chair(kit, 1.5, 1.4, -Math.PI / 2);
  figure(kit, -0.7, 1.4, { rotY: Math.PI / 2, seated: true, shirt: 0x6b7a52 });
  figure(kit, 1.5, 1.4, { rotY: -Math.PI / 2, seated: true, shirt: 0x7a5a4a });
  box(kit, 0.24, 0.16, 0.24, palette.paper, 0.6, 0.9, 1.3, false);
  box(kit, 0.24, 0.16, 0.24, palette.paper, 0.3, 0.9, 1.55, false);
  box(kit, 0.3, 0.02, 0.22, palette.paper, 0.0, 0.83, 1.4, false);

  // --- Meja pojok tempat Joy duduk termenung ---
  table(kit, 2.6, -0.6, 1.2, 0.7);
  chair(kit, 2.6, 0.3, Math.PI);
  figure(kit, 2.6, 0.3, { rotY: Math.PI, seated: true, shirt: 0x8a4038 });
  bottle(kit, 2.25, 0.82, -0.6);
  cylinder(kit, 0.1, 0.09, 0.03, palette.paper, 2.9, 0.83, -0.7, false);

  // --- Sisi lain: foto, ember, dan kotak barang ---
  pictureFrame(kit, 4.4, 2.0, 1.2, 0.5, 0.6, -Math.PI / 2);
  bucket(kit, 4.0, 3.3);
  crate(kit, -4.0, 3.3, 0.6);
  crate(kit, -3.3, 3.5, 0.5, palette.woodDark);
  lampAt(kit, 0, 2.5, 0, 0xffdca8, 1.0, 9);
  hangingLamp(kit, 0.4, 2.9, 1.4, 0xffdca8, 0.7, 0.5);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('pintu_warung', 0, 1.3, 3.85);
  A('mak_yah', -2.2, 1.2, -3.7);
  A('meja_warga', 0.4, 1.0, 1.4);
  A('nasi_bungkus', 0.6, 1.0, 1.3);
  A('joy', 2.6, 1.1, 0.35);
  A('radio_warung', 3.0, 2.35, -3.7);
}

export function buildGubuk(kit: Kit): void {
  // Halaman tanah terbuka: gubuk kini berdiri di tengah halaman, sehingga
  // mobil, jalan setapak, dan siluet desa di kejauhan ikut terlihat dari
  // dalam: bukan ruang tertutup tanpa konteks sama sekali.
  floor(kit, 34, 34, palette.floorDirt);
  groundDisc(kit, 150, 0x55504a, -0.16);
  distantBackdrop(kit, { radius: 120, houses: 4, trees: 18, hills: 7, color: 0x39412f });

  // Jalan setapak dari halaman menuju mulut gubuk.
  const path = new THREE.Mesh(boxGeo(3, 0.04, 16), mat(0x4a4034));
  path.position.set(0, 0.02, 10);
  kit.group.add(path);

  // --- Pondok: lantai kayu, tiga dinding, sisi depan terbuka ---
  const W = 9;
  const D = 7;
  const H = 2.9;
  floor(kit, W, D, palette.floorWood, 0.02);
  wall(kit, W, H, 0.2, 0, -D / 2, palette.wallDark);
  wall(kit, 0.2, H, D, -W / 2, 0, palette.wallDark);
  wall(kit, 0.2, H, D, W / 2, 0, palette.wallDark);
  // Dinding depan bersayap: celah tengah selebar pintu jadi akses masuk-keluar.
  wall(kit, 3, H, 0.2, -3, D / 2, palette.wallDark);
  wall(kit, 3, H, 0.2, 3, D / 2, palette.wallDark);
  box(kit, 3, 0.5, 0.2, palette.wallDark, 0, H - 0.25, D / 2, false);
  for (const sx of [-1.5, 1.5]) {
    cylinder(kit, 0.09, 0.11, H, palette.woodDark, sx, H / 2, D / 2 - 0.1, true);
  }
  ceiling(kit, W, D, H + 0.07, palette.wallDark);
  trimRing(kit, W, D, H, palette.woodDark);
  roofHip(kit, 0, 0, W, D, H + 0.15, 1.7, 0x6b4536);

  // --- Meja briefing & penghuni ---
  table(kit, 0, -1.2, 2.4, 1.1, 0.8, palette.wood);
  chair(kit, -1.4, 0.2, 0);
  chair(kit, 0, 0.2, 0);
  chair(kit, 1.4, 0.2, 0);
  // Peta operasi terbentang di atas meja, ditimbang amplop dan pensil.
  box(kit, 1.3, 0.02, 0.8, palette.paper, -0.2, 0.83, -1.3, false);
  box(kit, 0.24, 0.03, 0.16, palette.paper, 0.85, 0.85, -1.5, false);
  cylinder(kit, 0.012, 0.012, 0.24, 0xc9b48a, 0.4, 0.85, -1.0, false);
  for (const p of [[-0.6, -1.5], [0.1, -1.0], [-0.1, -1.6]]) {
    box(kit, 0.3, 0.01, 0.2, 0x8a9a7a, p[0], 0.845, p[1], false);
  }

  figure(kit, -1.9, -0.4, { rotY: Math.PI / 2, shirt: 0x4a5b6b });       // Rudi
  figure(kit, 1.4, 0.2, { seated: true, shirt: 0x6d5f52 });              // pekerja
  figure(kit, -2.6, 1.6, { rotY: Math.PI / 4, shirt: 0x7a6a4a, hat: true });
  figure(kit, 2.6, 1.4, { rotY: -Math.PI / 3, shirt: 0x5a6a5a });

  crate(kit, -3.4, 2.2, 0.8);
  crate(kit, -2.7, 2.5, 0.7, palette.woodDark);
  sack(kit, 3.6, -2.6, 0.42);
  sack(kit, 3.2, -2.4, 0.38, 0x8a7f66);
  woodPile(kit, -3.9, -2.8, 2);
  hangingLamp(kit, 0, H + 0.05, -1.2, 0xffcf8a, 1.1, 0.7);
  poster(kit, 0, 2.0, -D / 2 + 0.11, 1.6, 1.0, 0x8a7f66, 0);

  // --- Halaman luar ---
  car(kit, 3.2, 7.5, Math.PI / 2, 0x6a655c);
  lampPost(kit, -8, 9, 4, 0xffd9a0, 0.6);
  markerPost(kit, -2.2, 8.5);
  markerPost(kit, 2.2, 12);
  bush(kit, -7, 4.5, 0.7);
  bush(kit, 8, -3, 0.8);
  bush(kit, -9, -6, 0.6);
  bucket(kit, -4.6, 3.9);
  for (let i = 0; i < 5; i++) {
    tree(kit, -14 + i * 7, -14 - (i % 3) * 3, 4 + (i % 3));
  }

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('meja_gubuk', 0, 0.95, -1.2);
  A('peta_kertas', -0.2, 0.95, -1.3);
  A('amplop', 0.85, 0.95, -1.5);
  A('rudi', -1.9, 1.2, -0.4);
  A('pekerja', 1.4, 1.15, 0.2);
  A('mobil', 1.1, 1.2, 3.6);
  A('jalan_keluar', -0.6, 1.1, 5.6);

  // Batas halaman: pagar pohon di tepi lantai 34x34 supaya pemain tidak
  // berjalan keluar ke void di balik siluet desa.
  sealPerimeter(kit, kit.bounds, { style: 'trees', seed: 3 });
}

export function buildBalai(kit: Kit): void {
  roomShell(kit, 16, 11, 3.6, { floorColor: palette.floorStone, doorZ: true });
  addPbrCrates(kit, -6.6, 3.8, -0.25);

  // Panel bawah beton di dinding belakang: permukaan PBR kedua dari aset CC0.
  const concretePanel = new THREE.Mesh(boxGeo(10, 1.1, 0.12), getConcretePbrMaterial());
  concretePanel.position.set(0, 0.55, -5.35);
  kit.group.add(concretePanel);
  benchRow(kit, -1.0, 4, 3.2);
  benchRow(kit, 2.4, 4, 3.2);
  addExternalProp(kit, 'kenney-bookcase-open.glb', 6.9, -4.6, 0);

  // Mimbar + papan tulis: pusat perhatian ruang rapat.
  box(kit, 3.2, 0.9, 1.0, palette.woodDark, 0, 0.45, -4.4, true);
  box(kit, 3.3, 0.06, 1.1, palette.wood, 0, 0.93, -4.4, false);
  box(kit, 0.34, 0.03, 0.24, palette.paper, 0.5, 0.98, -4.4, false);   // laporan
  box(kit, 0.3, 0.03, 0.2, palette.paper, -0.4, 0.98, -4.35, false);
  chair(kit, 0, -3.6, Math.PI);
  box(kit, 6.5, 2.4, 0.12, 0x2f3d33, -6.5, 1.9, -5.4, false);
  poster(kit, -6.5, 1.9, -5.3, 6.0, 2.0, 0x3b4a3f, 0);
  poster(kit, 6.5, 2.0, -5.4, 2.2, 1.5, palette.paper, 0);

  // Spanduk rapat melintang di atas papan tulis.
  banner(kit, -2.5, 3.0, -5.2, 7.5, 0, palette.fabricRed);

  // Papan "daftar pencarian" di dinding kanan dekat pintu.
  wallBoard(kit, 7.85, 1.8, 2.6, 2.0, 1.5, -Math.PI / 2, 0x2f3d33);
  for (let i = 0; i < 4; i++) {
    poster(kit, 7.7, 2.35 - (i % 2) * 0.5, 2.0 + Math.floor(i / 2) * 0.7, 0.4, 0.5, palette.paper, -Math.PI / 2);
  }

  // Meja tamu undangan + buku tamu di dekat pintu.
  table(kit, -5.6, 4.2, 1.4, 0.7, 0.78, palette.wood);
  chair(kit, -5.6, 3.4, Math.PI);
  box(kit, 0.3, 0.02, 0.22, palette.paper, -5.6, 0.83, 4.2, false);
  cupStack(kit, -5.1, 0.82, 4.3, 3);

  // --- Penghuni rapat ---
  for (const [fx, fz] of [[-1.6, -1.0], [1.6, -1.0], [4.8, -1.0], [-4.8, 2.4], [-1.6, 2.4]] as Array<[number, number]>) {
    figure(kit, fx, fz, { seated: true, shirt: 0x6b7a52 });
  }
  figure(kit, -2.5, -3.0, { rotY: Math.PI / 4, shirt: 0x7a4038 });    // Ibu Joy
  figure(kit, 3.0, 4.0, { rotY: -2.6, shirt: 0x4a5b6b, hat: true });   // teman lama
  figure(kit, -0.9, -3.6, { rotY: Math.PI, shirt: 0x55606b });

  lampAt(kit, 0, 3.2, 0, 0xe9edff, 1.2, 13);
  lampAt(kit, -4, 3.2, 2, 0xe9edff, 0.8, 10);
  lampAt(kit, 4, 3.2, 2, 0xe9edff, 0.8, 10);
  ceilingFan(kit, -4, 3.6, -2.5);
  ceilingFan(kit, 4, 3.6, -2.5);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('pintu_balai', 0, 1.3, 5.3);
  A('daftar_pencarian', 7.5, 1.7, 2.6);
  A('laporan_kehilangan', 0.5, 1.25, -4.4);
  A('ibu_joy', -1.8, 1.3, -3.0);
  A('teman_lama', 3.8, 1.3, 4.0);
  A('kumpul_warga', 3.2, 1.2, -1.0);
  A('dimas_singgah', 0, 1.1, 4.2);
}

export function buildMimpi(kit: Kit): void {
  // Lantai sengaja diangkat sedikit dari near-hitam supaya preset `mimpi`
  // punya sesuatu untuk menerangi; nuansa ungu dingin tetap dipertahankan.
  floor(kit, 50, 50, 0x23233a);
  groundDisc(kit, 150, 0x12121e, -0.16);

  for (let i = 0; i < 14; i++) {
    const a = i * 0.9;
    const r = 4 + i * 1.4;
    box(kit, 2.5, 0.3, 2.5, i % 2 ? 0x2b2b3d : 0x34344a, Math.cos(a) * r, 1.2 + (i % 4) * 0.8, Math.sin(a) * r, false);
  }

  // Lorong pintu yang berjajar tanpa tembok: setiap ambang mengarah ke ruang
  // yang sama sekali berbeda, ciri khas mimpi yang tidak mau selesai.
  for (let i = 0; i < 7; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    doorPanel(kit, side * (2.4 + (i % 3) * 1.6), -3 - i * 1.6, side > 0 ? -Math.PI / 2 : Math.PI / 2);
  }

  // Bingkai foto yang melayang tanpa dinding.
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + 0.4;
    pictureFrame(kit, Math.cos(a) * 7.5, 2.0 + (i % 3) * 0.7, Math.sin(a) * 7.5 - 3, 0.8, 1.0, -a + Math.PI / 2);
  }

  const glow = new THREE.PointLight(0xff5a2a, 1.4, 30);
  glow.position.set(0, 6, -6);
  kit.group.add(glow);
  addFireFlicker(glow, 1.4);

  // Bulan yang terlalu dekat: satu bola cahaya tanpa wajah.
  const moon = new THREE.Mesh(
    sphereGeo(3.2, 16, 12),
    mat(0xffd9a0, { emissive: 0xffb454 })
  );
  moon.position.set(-16, 18, -34);
  kit.group.add(moon);
  const moonLight = new THREE.PointLight(0xbfd0ff, 0.6, 70);
  moonLight.position.copy(moon.position);
  kit.group.add(moonLight);

  box(kit, 3, 5, 0.3, 0x101018, 0, 2.5, -12, true);
  box(kit, 3.4, 5.4, 0.1, 0x34344a, 0, 2.7, -12.2, false);

  // Pintu besar di ujung lorong = tujuan bab mimpi (b14). Anchor menaruh
  // penanda interaksi persis di ambangnya, bebas dari tabrakan geometry.
  anchor(kit, 'gerendel_pintu', 0, 1.05, -11.35);

  for (let i = 0; i < 10; i++) {
    const a = i * 2.3;
    const shard = new THREE.Mesh(
      boxGeo(0.12, 2.4, 0.5),
      mat(i % 2 ? 0x2b2b3d : 0x34344a)
    );
    shard.position.set(Math.cos(a) * (10 + (i % 4) * 2), 1.2, Math.sin(a) * (10 + (i % 4) * 2));
    shard.rotation.y = a;
    kit.group.add(shard);
  }

  // Mimpi berpagar reruntuhan melayang: batas ±25 (lantai 50x50) ditutup
  // balok gelap supaya ruang mimpi terasa tertutup dan klaustrofobik.
  sealPerimeter(kit, kit.bounds, { style: 'dream', seed: 53 });
}

export function buildPenjara(kit: Kit): void {
  roomShell(kit, 12, 9, 3.2, { floorColor: palette.floorStone, wallColor: 0x8a8578 });

  // Sel: meja kayu, bangku, dan sekat besi di seberang ruangan.
  table(kit, 0, -1.0, 2.2, 1.0, 0.78, palette.woodDark);
  chair(kit, -1.2, 0.2, 0);
  chair(kit, 1.2, -2.2, Math.PI);
  box(kit, 8, 2.6, 0.1, palette.glass, 0, 1.6, -3.5, false);
  for (let i = 0; i < 11; i++) {
    cylinder(kit, 0.05, 0.05, 2.8, palette.metal, -4 + i * 0.8, 1.4, -3.6, false);
  }
  // Palang jendela: sekat yang mengingatkan ini bukan kamar biasa.
  for (const wx of [-1.44, 1.44]) {
    for (let i = -2; i <= 2; i++) {
      cylinder(kit, 0.04, 0.04, 1.4, palette.metal, wx + i * 0.28, 1.7, -4.35, false);
    }
    box(kit, 1.5, 0.07, 0.07, palette.metal, wx, 1.1, -4.35, false);
    box(kit, 1.5, 0.07, 0.07, palette.metal, wx, 2.3, -4.35, false);
  }

  // Tempat tidur: rangka besi dua tingkat dengan kasur tipis.
  const bunk = new THREE.Group();
  for (const by of [0.45, 1.35]) {
    const slab = new THREE.Mesh(boxGeo(1.0, 0.12, 1.9), mat(0x55504a));
    slab.position.set(0, by, 0);
    bunk.add(slab);
    const mattress = new THREE.Mesh(boxGeo(0.92, 0.1, 1.8), mat(palette.fabric));
    mattress.position.set(0, by + 0.11, 0);
    bunk.add(mattress);
    const pillow = new THREE.Mesh(boxGeo(0.5, 0.1, 0.3), mat(palette.paper));
    pillow.position.set(0, by + 0.2, -0.7);
    bunk.add(pillow);
  }
  for (const sx of [-0.5, 0.5]) {
    for (const sz of [-0.95, 0.95]) {
      const post = new THREE.Mesh(cylGeo(0.05, 0.05, 2.0, 6), mat(palette.metal));
      post.position.set(sx, 1.0, sz);
      bunk.add(post);
    }
  }
  bunk.position.set(-4.4, 0, -2.4);
  bunk.rotation.y = Math.PI / 2;
  kit.group.add(bunk);
  addGroupProxy(kit, bunk, 1.2, 1.8, 2.1);

  // Kamar mandi seadanya: ember dan lubang air di pojok.
  bucket(kit, 4.6, 3.2, 0x4a4a44);
  const drain = new THREE.Mesh(cylGeo(0.3, 0.3, 0.04, 12), mat(0x3a3a3e));
  drain.position.set(4.6, 0.03, 3.2);
  kit.group.add(drain);

  // Goresan di dinding dan kertas yang diselipkan.
  for (let i = 0; i < 7; i++) {
    const scratch = new THREE.Mesh(boxGeo(0.03, 0.4 + (i % 3) * 0.2, 0.02), mat(0x55504a));
    scratch.position.set(-5.6 + i * 0.16, 1.6 + (i % 4) * 0.2, -3.4);
    kit.group.add(scratch);
  }
  poster(kit, 5.7, 1.9, 1.2, 0.5, 0.7, palette.paper, -Math.PI / 2);
  box(kit, 0.26, 0.02, 0.3, palette.paper, 0.6, 0.83, -1.2, false);
  phoneDevice(kit, -0.6, 0.82, -0.9, 0.4);

  // Lampu yang berdenyut di atas meja.
  lampAt(kit, 0, 2.8, -1.0, 0xe8ecf5, 1.1, 10);
  const cage = new THREE.Mesh(
    sphereGeo(0.2, 8, 6),
    mat(0xe8ecf5, { emissive: 0xe8ecf5, transparent: true, opacity: 0.85 })
  );
  cage.position.set(0, 2.8, -1.0);
  kit.group.add(cage);
}
