/**
 * Bagian "hutan" dari builders.ts - dipecah agar mudah dinavigasi.
 * Konsumen mengimpor semuanya lewat barrel src/render/scenes.ts.
 */
import * as THREE from 'three';
import { Kit, setSceneBounds, palette, mat, anchor, boxGeo, cylGeo, coneGeo, sphereGeo, torusGeo, box, cylinder, floor, tree, scatterTrees, signBoard, bucket, phoneDevice, firePit } from '../kit.js';
import { bush, footprints, ribbon, lampPost, hutSmall, flameMat, fireRing, markerPost, groundDisc, distantBackdrop, sealPerimeter } from '../props.js';
import { addFireFlicker, figure } from '../dynamics.js';
import { ashPile } from './shared.js';

export function buildForest(kit: Kit, dense: number): void {
  floor(kit, 60, 60, palette.floorGrass);
  groundDisc(kit, 150, 0x4b5a3a, -0.16);
  distantBackdrop(kit, { radius: 115, trees: 28, hills: 7, houses: 0, color: 0x2c3d24 });

  // Jalur setapak yang menghubungkan posisi pita penanda.
  const trail: Array<[number, number]> = [[0, 13], [-1.5, 5], [1.0, -2], [-2.4, -11]];
  for (let i = 0; i < trail.length - 1; i++) {
    const [x0, z0] = trail[i];
    const [x1, z1] = trail[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const seg = new THREE.Mesh(boxGeo(2.4, 0.05, len + 1.2), mat(0x55504a));
    seg.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2);
    seg.rotation.y = Math.atan2(x1 - x0, z1 - z0);
    kit.group.add(seg);
  }

  scatterTrees(kit, dense, 26, 1.1, 5);
  scatterTrees(kit, Math.floor(dense / 2), 26, 2.4, 11);

  // --- Tiga pita penanda pada pohon yang ditumbuhi lumut ---
  const ribbonTrees: Array<[number, number]> = [[-3.5, 6.0], [3.0, -1.0], [-4.5, -8.0]];
  const ribbonColors = [0xc23a3a, 0xe0a02a, 0x3a8a5a];
  ribbonTrees.forEach(([tx, tz], i) => {
    tree(kit, tx, tz, 4.6);
    ribbon(kit, tx + 0.22, 1.5, tz + 0.16, ribbonColors[i]);
  });

  // --- Titik pertemuan jalur: patok dan lingkaran batu ---
  markerPost(kit, 0.6, -0.6);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const stone = new THREE.Mesh(sphereGeo(0.16, 5, 4), mat(0x6a655c));
    stone.position.set(Math.cos(a) * 1.1, 0.1, Math.sin(a) * 1.1 - 0.6);
    kit.group.add(stone);
  }

  // --- Papan peta jalur dan semak tempat bersembunyi ---
  signBoard(kit, -1.6, 8.6, 0.25);
  bush(kit, 5.6, 3.2, 1.15);
  bush(kit, -6.4, -3.5, 0.9);
  bush(kit, 6.8, -7.5, 1.0);

  // Batang tumbang dan reruntuhan batu di pinggir jalur.
  const log = new THREE.Mesh(cylGeo(0.26, 0.3, 3.4, 7), mat(palette.woodDark));
  log.rotation.z = Math.PI / 2;
  log.rotation.y = 0.5;
  log.position.set(6.5, 0.3, 7.5);
  kit.group.add(log);
  for (let i = 0; i < 10; i++) {
    const a = i * 1.7;
    const r = 4 + (i % 5) * 1.4;
    const rock = new THREE.Mesh(sphereGeo(0.3 + (i % 3) * 0.12, 5, 4), mat(0x6a655c));
    rock.position.set(Math.cos(a) * r, 0.16, Math.sin(a) * r);
    kit.group.add(rock);
  }

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('pita_1', -3.28, 1.5, 6.16);
  A('pita_2', 3.22, 1.5, -0.84);
  A('pita_3', -4.28, 1.5, -7.84);
  A('titik', 0.6, 1.1, -0.6);
  A('peta', -1.6, 1.25, 8.6);
  A('semak', 5.6, 1.0, 3.2);
  A('jalur_pulang', 0.4, 1.1, 11.5);

  // Hutan kecil berpagar pepohonan rapat: batas jelajah dikunci di ±24
  // (lebih rapat dari lantai 60x60) supaya rimba terasa sebagai ruang
  // tertutup, bukan ladang rumput tak berujung dengan beberapa pohon.
  setSceneBounds(kit, -24, 24, -24, 24);
  sealPerimeter(kit, kit.bounds, { style: 'trees', seed: 11 });
}

export function buildTepiHutan(kit: Kit): void {
  floor(kit, 60, 60, palette.floorGrass);
  groundDisc(kit, 150, 0x4b5a3a, -0.16);
  distantBackdrop(kit, { radius: 120, houses: 5, trees: 24, hills: 8, color: 0x2c3d24 });

  const path = new THREE.Mesh(boxGeo(5, 0.05, 40), mat(palette.floorDirt));
  path.position.set(0, 0.03, -6);
  kit.group.add(path);
  kit.colliders.push(path);

  for (let i = 0; i < 26; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.5 + ((i * 7) % 12));
    const z = -26 + ((i * 11) % 52);
    tree(kit, x, z, 4 + ((i * 3) % 15) / 10);
  }

  // --- Papan petunjuk arah di mulut jalur ---
  cylinder(kit, 0.07, 0.09, 2.3, palette.woodDark, 1.7, 1.15, 8.0, true);
  const arrows: Array<[number, number, number]> = [
    [1.95, 0.45, -0.35],
    [1.5, 0.1, 0.3],
    [1.9, -0.25, -0.15]
  ];
  arrows.forEach(([, ay, rot], i) => {
    const board = new THREE.Mesh(boxGeo(1.1, 0.24, 0.06), mat(i % 2 ? palette.wood : 0x8a6a4a));
    board.position.set(1.7 + Math.cos(rot) * 0.5, 1.9 + ay, 8.0 + Math.sin(rot) * 0.5);
    board.rotation.y = rot;
    kit.group.add(board);
    const tip = new THREE.Mesh(coneGeo(0.16, 0.3, 4), mat(i % 2 ? palette.wood : 0x8a6a4a));
    tip.rotation.z = -Math.PI / 2;
    tip.rotation.y = rot;
    tip.position.set(1.7 + Math.cos(rot) * 1.1, 1.9 + ay, 8.0 + Math.sin(rot) * 1.1);
    kit.group.add(tip);
  });
  box(kit, 0.28, 0.34, 0.03, palette.paper, 1.62, 1.35, 7.86, false);   // catatan tertempel

  // --- Rumah Rudi dan halamannya di kejauhan ---
  hutSmall(kit, -9.5, -17, 5.5, 4.5, 3.0, 0.5, palette.plaster, 0x6b4536);
  box(kit, 2.2, 0.1, 2.2, palette.woodDark, -7.6, 0.05, -14.6, false);
  figure(kit, -7.0, -13.6, { rotY: 0.9, shirt: 0x4a5b6b });            // Rudi

  // --- Pos patroli di kejauhan: satu lampu yang menyala sendirian ---
  lampPost(kit, 15.5, -18, 4.2, 0xdfe7ff, 0.9);
  figure(kit, 14.6, -17.4, { rotY: -2.2, shirt: 0x3a4a4a, hat: true });

  // --- Sisa-sisa di sepanjang jalur ---
  // Ranting patah.
  const branch = new THREE.Mesh(cylGeo(0.06, 0.09, 1.6, 6), mat(palette.woodDark));
  branch.rotation.z = Math.PI / 2 - 0.2;
  branch.rotation.y = 0.6;
  branch.position.set(2.7, 0.1, -4.2);
  kit.group.add(branch);
  for (const [bx, bz] of [[2.2, -4.6], [3.2, -3.8]]) {
    const twig = new THREE.Mesh(cylGeo(0.03, 0.04, 0.7, 5), mat(palette.woodDark));
    twig.rotation.z = Math.PI / 2;
    twig.rotation.y = bx > 0 ? 1.2 : -0.8;
    twig.position.set(bx, 0.08, bz);
    kit.group.add(twig);
  }

  // Sisa makanan: mangkuk berisi remah dan bungkus.
  cylinder(kit, 0.15, 0.12, 0.08, palette.paper, -2.4, 0.09, -8.0, false);
  for (let i = 0; i < 6; i++) {
    const crumb = new THREE.Mesh(boxGeo(0.05, 0.03, 0.05), mat(0xc9b48a));
    crumb.position.set(-2.4 + Math.cos(i * 2.1) * 0.32, 0.07, -8.0 + Math.sin(i * 2.1) * 0.32);
    kit.group.add(crumb);
  }
  box(kit, 0.2, 0.02, 0.14, 0x7a9a5a, -2.0, 0.07, -8.4, false);

  // Kalung bulan sabit yang tertinggal di tanah.
  const chain = new THREE.Mesh(torusGeo(0.14, 0.015, 5, 14), mat(palette.metal));
  chain.rotation.x = Math.PI / 2;
  chain.position.set(1.6, 0.07, -11);
  kit.group.add(chain);
  const pendant = new THREE.Mesh(torusGeo(0.06, 0.02, 5, 10, Math.PI * 1.4), mat(0xd8c46a));
  pendant.rotation.x = Math.PI / 2;
  pendant.position.set(1.6, 0.07, -10.82);
  kit.group.add(pendant);

  // Foto Joy dan catatan Rudi yang tergeletak di jalur.
  box(kit, 0.26, 0.02, 0.34, palette.paper, -1.8, 0.08, -13, false);
  box(kit, 0.2, 0.04, 0.16, 0x1f1f22, -1.78, 0.1, -13.02, false);
  box(kit, 0.24, 0.02, 0.3, palette.paper, 1.62, 1.5, 7.9, false);

  // Jejak kaki: dua jalur yang berbeda waktu.
  footprints(kit, -1.6, 6.0, Math.PI, 8);
  footprints(kit, 1.4, -6.0, 0, 10, 0x1c1a18);

  // Tanah malam yang menghitam dan genangan embun.
  const darkSoil = new THREE.Mesh(new THREE.CircleGeometry(3.4, 18), mat(0x2a2a26));
  darkSoil.rotation.x = -Math.PI / 2;
  darkSoil.position.set(-2.2, 0.06, -16);
  kit.group.add(darkSoil);
  for (let i = 0; i < 7; i++) {
    const mist = new THREE.Mesh(
      sphereGeo(0.9 + i * 0.2, 7, 6),
      mat(0xa8b6c0, { transparent: true, opacity: 0.1 - i * 0.011 })
    );
    mist.position.set(Math.cos(i * 1.9) * 3.5, 0.7 + (i % 3) * 0.4, -17 + Math.sin(i * 1.9) * 4);
    kit.group.add(mist);
  }

  // Sosok yang berdiri diam di ujung jalur.
  figure(kit, -3.0, -19.5, { rotY: 0.3, shadow: true });

  // Tempat berlindung dan unggun sisa.
  bush(kit, -5.2, 3.4, 1.35);
  bush(kit, 5.8, -2.5, 1.1);
  bush(kit, -6.5, -8.5, 1.2);
  firePit(kit, 6.5, 6.0, 0.85);
  bucket(kit, -4.6, 7.2);
  markerPost(kit, -1.9, 1.5);
  markerPost(kit, 1.9, -20);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('papan_petunjuk', 1.0, 1.3, 8.0);
  A('catatan_rudi', 1.62, 1.6, 7.9);
  A('rumah_rudi', -6.5, 1.5, -14.5);
  A('rudi', -6.2, 1.3, -13.2);
  A('patroli_jauh', 14.0, 1.4, -16.5);
  A('ranting_patah', 2.7, 0.9, -4.2);
  A('sisa_makanan', -2.4, 0.9, -8.0);
  A('kalung_bulan_sabit', 1.6, 0.9, -11);
  A('foto_joy', -1.8, 0.9, -13);
  A('tanah_malam', -2.2, 1.0, -16);
  A('napas_berembun', 2.2, 1.3, -18);
  A('bayangan', -2.2, 1.3, -19.5);
  A('jejak_kaki', -1.6, 0.9, 3.6);
  A('jejak_semalam', 1.4, 0.9, -4.5);
  A('semak_berlindung', -4.4, 1.0, 3.4);
  A('jalan_pulang', 0, 1.1, 12);
  A('pulang', -2.0, 1.1, 9.5);
  A('keputusan_pulang', 2.0, 1.1, 5.5);
  A('cari_dimas', -2.0, 1.1, 2.5);
  A('ujung_lari', 0, 1.1, -24);

  // Tepi hutan berpagar pohon; batas mengikuti konten (z -26..15, x ±18)
  // supaya jalur tanah langsung berujung di rimba.
  setSceneBounds(kit, -18, 18, -26, 15);
  sealPerimeter(kit, kit.bounds, { style: 'trees', seed: 29 });
}

export function buildHutanBerputar(kit: Kit): void {
  floor(kit, 70, 70, palette.leafDark);
  groundDisc(kit, 150, 0x2c3d24, -0.16);
  distantBackdrop(kit, { radius: 130, trees: 30, hills: 8, color: 0x1f2b1a });

  // Cincin pohon konsentris. Dua cincin terluar sengaja membuka celah ke
  // arah +z supaya pemain punya satu arah yang jelas untuk keluar.
  for (let ring = 0; ring < 5; ring++) {
    const radius = 3.5 + ring * 3.4;
    const count = 7 + ring * 3;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.6;
      const gap = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
      if (ring >= 3 && Math.abs(gap) < 0.35) continue;
      tree(kit, Math.cos(a) * radius, Math.sin(a) * radius, 4.5 + ring * 0.4);
    }
  }

  // --- Pusat: tunggul kompas ---
  cylinder(kit, 1.4, 1.6, 0.6, 0x3a3128, 0, 0.3, 0, true);
  cylinder(kit, 0.42, 0.46, 0.16, palette.woodDark, 0, 0.68, 0, false);
  const dial = new THREE.Mesh(cylGeo(0.3, 0.3, 0.05, 12), mat(palette.paper));
  dial.position.set(0, 0.78, 0);
  kit.group.add(dial);
  const needle = new THREE.Mesh(boxGeo(0.04, 0.03, 0.4), mat(0xc23a3a));
  needle.position.set(0, 0.82, 0);
  needle.rotation.y = 0.7;
  kit.group.add(needle);

  // --- Pohon sama: pohon besar berpita yang muncul berulang kali ---
  cylinder(kit, 0.34, 0.46, 6.5, palette.woodDark, 0, 3.25, -7, true);
  const crownA = new THREE.Mesh(coneGeo(2.6, 4.4, 7), mat(palette.leafDark));
  crownA.position.set(0, 8.0, -7);
  kit.group.add(crownA);
  const crownB = new THREE.Mesh(coneGeo(1.8, 3.0, 7), mat(palette.leaf));
  crownB.position.set(0, 10.0, -7);
  kit.group.add(crownB);
  ribbon(kit, 0.36, 1.7, -7, 0xc23a3a);
  ribbon(kit, -0.36, 2.2, -7, 0xc23a3a);

  // --- Api ilusi: lidah api yang menjalar tanpa panas ---
  const illusion = flameMat();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const flame = new THREE.Mesh(
      coneGeo(0.35, 1.2 + (i % 3) * 0.4, 5),
      illusion
    );
    flame.position.set(7 + Math.cos(a) * 1.4, 0.7, -5 + Math.sin(a) * 1.4);
    kit.group.add(flame);
  }
  const flameLight = new THREE.PointLight(0xff7a2f, 1.1, 12);
  flameLight.position.set(7, 1.6, -5);
  kit.group.add(flameLight);
  addFireFlicker(flameLight, 1.1);

  // Jejak kaki di lorong bercelah cincin luar: mulai setelah pohon cincin
  // dalam supaya tidak menembus batang, lurus ke pos patok dan glow keluar.
  // Warna lumut terang supaya terbaca di bawah cahaya bulan.
  footprints(kit, 0, 10.6, 0, 8, 0x4c5438);

  // --- Celah jalan keluar: cahaya pucat di ujung lorong pohon ---
  markerPost(kit, -1.6, 14);
  markerPost(kit, 1.6, 14);
  const exitGlow = new THREE.Mesh(
    boxGeo(3.2, 3.4, 0.2),
    mat(0xdfe7ff, { emissive: 0x7f8fbf, transparent: true, opacity: 0.5 })
  );
  exitGlow.position.set(0, 1.7, 19);
  kit.group.add(exitGlow);
  const exitLight = new THREE.PointLight(0xcfe0ff, 0.9, 16);
  exitLight.position.set(0, 2.2, 16);
  kit.group.add(exitLight);

  // --- Sosok & sisa ---
  figure(kit, -5, -9, { rotY: 0.7, shadow: true });
  figure(kit, 6.5, 9, { rotY: -2.4, shadow: true, scale: 0.95 });
  bush(kit, -8, 4, 1.1);
  bush(kit, 9, -1, 1.0);
  firePit(kit, -7, -6, 0.8);

  const light = new THREE.PointLight(0x88a0ff, 0.7, 16);
  light.position.set(0, 4, 0);
  kit.group.add(light);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('kompas_jalan', 0.4, 1.0, 0.4);
  A('pohon_sama', 1.3, 1.5, -7);
  A('api_ilusi', 6.2, 1.3, -5);
  A('keluar_kebun', 0, 1.3, 15);
  A('sosok_joy', -4.2, 1.3, -9);
  A('bisikan_pertama', 0, 1.3, 4.5);

  // Cincin luar berpagar pohon dengan CELAH di sisi selatan: lorong exit
  // glow (z=19) tetap terbuka secara visual, dan pemain berhenti dengan
  // halus di dekat cahaya (batas tak terlihat di z=20) sebelum trigger E.
  setSceneBounds(kit, -20, 20, -20, 20);
  sealPerimeter(kit, kit.bounds, { style: 'trees', gap: { side: 's', halfWidth: 4 }, seed: 31 });
}

export function buildHutanApi(kit: Kit): void {
  floor(kit, 70, 70, 0x3a3026);
  groundDisc(kit, 150, 0x241d16, -0.16);
  distantBackdrop(kit, { radius: 125, trees: 18, hills: 7, houses: 0, color: 0x2a2018 });

  // Pohon gosong: batang hitam tanpa daun, bertumpuk di sekitar cincin api.
  for (let i = 0; i < 26; i++) {
    const a = i * 1.37;
    const r = 5 + ((i * 17) % 20);
    const h = 3.5 + ((i * 13) % 25) / 10;
    cylinder(kit, 0.13, 0.22, h, 0x1e1712, Math.cos(a) * r, h / 2, Math.sin(a) * r, true);
    if (i % 3 === 0) {
      const limb = new THREE.Mesh(cylGeo(0.07, 0.1, 1.6, 5), mat(0x1e1712));
      limb.rotation.z = 1.0;
      limb.position.set(Math.cos(a) * r, h * 0.7, Math.sin(a) * r);
      kit.group.add(limb);
    }
  }

  // --- Cincin api yang mengelilingi reruntuhan ---
  fireRing(kit, 0, 0, 7);

  // Jejak abu dari titik muncul pemain menuju gugusan barang di utara -
  // tanpanya rimba gelap seragam dan arah "ke mana dulu" hilang. Warna abu
  // pucat sengaja lebih terang dari tanah gosong supaya terbaca di cahaya api.
  footprints(kit, 0, 0.6, Math.PI, 10, 0x7a6f60);

  // Percikan dan bara di antara abu.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = 5 + (i % 4) * 2.5;
    const glow = new THREE.Mesh(
      sphereGeo(0.35, 6, 5),
      mat(palette.ember, { emissive: palette.ember })
    );
    glow.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r);
    kit.group.add(glow);
    const light = new THREE.PointLight(palette.ember, 1.0, 9);
    light.position.set(Math.cos(a) * r, 1.0, Math.sin(a) * r);
    kit.group.add(light);
    addFireFlicker(light, 1.0);
  }

  // --- Batu api dan sisa yang tertinggal ---
  for (let i = 0; i < 8; i++) {
    const a = i * 0.9;
    const stone = new THREE.Mesh(sphereGeo(0.4 + (i % 3) * 0.14, 6, 5), mat(0x4a423a));
    stone.position.set(Math.cos(a) * (2.4 + (i % 3)), 0.2, Math.sin(a) * (2.4 + (i % 3)));
    kit.group.add(stone);
  }
  // Catatan Raka yang diselipkan di sela batu.
  box(kit, 0.5, 0.34, 0.4, 0x4a423a, -3.1, 0.34, -2.4, true);
  box(kit, 0.26, 0.02, 0.32, palette.paper, -3.1, 0.53, -2.4, false);
  // Ponsel Raka yang masih menyala redup.
  phoneDevice(kit, 2.6, 0.05, -3.8, 0.9);
  const screenGlow = new THREE.PointLight(0x8fb6d6, 0.35, 3.5);
  screenGlow.position.set(2.6, 0.5, -3.8);
  kit.group.add(screenGlow);

  // --- Sosok yang menunggu di tepi cincin ---
  figure(kit, -5.2, -7.4, { rotY: 0.6, shadow: true });
  figure(kit, 4.6, 6.8, { rotY: -2.5, shadow: true });

  ashPile(kit, -6.5, 3.5);
  ashPile(kit, 5.5, -6.0);

  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('cincin_api', 0, 1.5, 6.6);
  A('catatan_raka', -3.1, 1.0, -2.4);
  A('ponsel_raka', 2.6, 0.9, -3.8);
  A('bayangan_joy', -4.4, 1.3, -7.4);
  A('suara_dimas', 0, 1.3, 2.5);
  A('pilihan_akhir', 0, 1.3, -5.5);

  // Rimba terbakar berpagar batang gosong; batas ±24 mengikuti sebaran
  // pohon mati supaya api di cincin tengah terasa dikelilingi hutan hangus.
  setSceneBounds(kit, -24, 24, -24, 24);
  sealPerimeter(kit, kit.bounds, { style: 'burnt', seed: 37 });
}
