/**
 * Bagian "rumah" dari builders.ts - dipecah agar mudah dinavigasi.
 * Konsumen mengimpor semuanya lewat barrel src/render/scenes.ts.
 */
import * as THREE from 'three';
import { Kit, setSceneBounds, palette, mat, anchor, boxGeo, cylGeo, coneGeo, box, cylinder, wall, lampAt, table, chair, shelf, poster, bed, rug, sofa, wardrobe, fridge, stove, kitchenCounter, tvSet, radioBox, calendarSheet, mirrorPanel, pictureFrame, wallClock, envelope, wallet, plate, cup, screwdriver, fuseBox, hangingLamp, doorPanel, chestOfDrawers, phoneDevice, shoesPair } from '../kit.js';
import { bush, groundDisc, distantBackdrop, roofHip, doorwayOnX, roomShell, sealPerimeter } from '../props.js';
import { addDynamicTick } from '../dynamics.js';
import { DEFAULT_STORY_VIEW, type StoryView } from '../storyView.js';

export function buildRumah(kit: Kit, story: StoryView = DEFAULT_STORY_VIEW): void {
  // Jendela rumah kini lubang tembus + diorama pemandangan (windowPortal):
  // kamar dan ruang tamu menghadap utara (-z), teras menghadap selatan (+z).
  // Posisi bawaan shell (±1,32) jatuh di jalur partisi dan di belakang rak,
  // jadi posisi lubangnya ditentukan sendiri di sini.
  roomShell(kit, 11, 9, 3, {
    doorZ: true,
    windows: 0,
    windowCurtains: true,
    // Jendela tembus langsung ke pekarangan: dunia luar dibangun sendiri di
    // akhir buildRumah, tanpa niche diorama.
    exterior: true,
    northWindows: [
      { x: -4.3, w: 1.4, y0: 1.05, y1: 2.25 },  // jendela kamar
      { x: 1.35, w: 1.4, y0: 1.05, y1: 2.25 }   // jendela ruang tamu
    ],
    southWindows: [
      { x: 2.6, w: 1.4, y0: 1.1, y1: 2.3 }      // jendela teras
    ]
  });

  // --- Struktur rumah: DUA kamar terpisah + ruang tamu ---
  // Partisi di x=-1.6 kini punya dua pintu engsel: utara ke kamar Dimas,
  // selatan ke kamar Raka. Segmen dinding disusun mengikuti kedua celah itu
  // sehingga tiap kamar adalah ruangan sendiri dengan pintunya sendiri.
  wall(kit, 0.2, 3, 0.75, -1.6, -4.125, palette.wall);     // segmen ujung utara
  doorwayOnX(kit, -1.6, -3.1, 1.3, 3, 'pintu_kamar');      // pintu kamar Dimas
  wall(kit, 0.2, 3, 1.5, -1.6, -1.7, palette.wall);        // segmen antara pintu
  doorwayOnX(kit, -1.6, -0.3, 1.3, 3, 'pintu_kamar_raka'); // pintu kamar Raka
  wall(kit, 0.2, 3, 0.65, -1.6, 0.675, palette.wall);      // segmen ujung selatan
  box(kit, 0.26, 0.2, 5.5, palette.woodDark, -1.6, 2.88, -1.75, false); // balok di atas partisi
  // Dinding pemisah kedua kamar (z=-1.9): kepala kasur Raka menempel di
  // sisi utaranya, kaki kasur Dimas berhenti di sisi selatannya, jadi
  // kamar tidur lama yang berbagi satu ruang kini terbelah rapi dua kamar.
  wall(kit, 3.9, 3, 0.2, -3.55, -1.9, palette.wall);
  box(kit, 3.9, 0.2, 0.26, palette.woodDark, -3.55, 2.88, -1.9, false); // balok pemisah
  // Dinding selatan kamar Raka memisahkan kamar dari dapur; akses dapur
  // tetap lewat ruang tengah (partisi berhenti di z=1.0, sebelahnya terbuka).
  wall(kit, 3.9, 3, 0.2, -3.55, 1.0, palette.wall);
  // Kotak sekring di sisi ruang tengah partisi: tutupnya butuh obeng.
  fuseBox(kit, -1.465, 1.7, 0.62, Math.PI / 2);
  // Lampu di atas tiap pintu kamar: kedua lorong menyala dari ruang tamu
  // supaya jalurnya terlihat jelas sejak pemain masuk rumah.
  lampAt(kit, -1.2, 2.45, -3.1, palette.lamp, 0.7, 5);
  lampAt(kit, -1.2, 2.45, -0.3, palette.lamp, 0.7, 5);
  lampAt(kit, -3.4, 2.6, -2.4, palette.lamp, 0.7, 8);     // lampu kamar Dimas
  lampAt(kit, -3.4, 2.6, -0.4, palette.lamp, 0.65, 7);    // lampu kamar Raka

  // --- Kamar Dimas (utara) & kamar Raka (selatan) ---
  bed(kit, -3.9, -3.1);                                   // kasur Dimas
  bed(kit, -3.9, -0.7, 0x3a4a6b); // kasur Raka: selimut biru, bukan merah kembar
  // Karpet kecil di lorong antara pintu dan kasur: lantai tiap kamar terasa
  // tertata. Tipis tanpa kolider, pemain melangkahinya begitu saja.
  rug(kit, -2.55, -4.0, 0.9, 0.6, palette.fabricRed);    // kamar Dimas
  rug(kit, -2.7, -1.4, 1.0, 0.8, palette.fabricRed);     // kamar Raka
  box(kit, 0.5, 0.6, 0.5, palette.woodDark, -4.8, 0.3, -3.6, true);   // nakas Dimas
  phoneDevice(kit, -4.8, 0.616, -3.6, 0.4);
  radioBox(kit, -4.8, 0.6, -3.42, 0.2);
  // Nakas Raka: meja kecil berisi buku bacaan tersimpan rapi di sisi
  // tempat tidurnya sendiri, sebangun dengan nakas di kamar sebelah.
  box(kit, 0.45, 0.55, 0.4, palette.woodDark, -4.85, 0.275, -1.3, true);
  box(kit, 0.18, 0.04, 0.13, 0x3a4a6b, -4.85, 0.57, -1.3, false);
  // Laci ruang tengah: badan berongga + daun yang bisa meluncur (lihat
  // chestOfDrawers). Kolidernya satu (addGroupProxy): balok badan yang dulu
  // menumpuk di posisi sama ikut dibuang supaya kapsul tidak tersentak.
  chestOfDrawers(kit, 1.0, -4.05);
  radioBox(kit, 0.35, 0.95, -4.0, 0.1);
  // Tumpukan tagihan: enam lembar bertumpuk, alur pembuka bab pertama.
  for (let i = 0; i < 6; i++) {
    const sheet = box(kit, 0.34 - i * 0.01, 0.02, 0.24, palette.paper,
      1.4, 0.962 + i * 0.022, -4.0, false);
    // Tiap lembar sedikit berputar: tumpukan yang disusun tangan, bukan
    // cetakan mesin yang semua tepinya segaris.
    sheet.rotation.y = (i % 2 ? -1 : 1) * (0.03 + i * 0.02);
  }
  // Rak terbuka dengan papan dan buku: pengganti balok padat yang dulu
  // menutupi separuh jendela dan terbaca sebagai kotak kuning polos.
  shelf(kit, -0.6, -4.1, 1.4, 1.9);
  radioBox(kit, -0.6, 1.94, -4.1, 0);
  wardrobe(kit, 4.6, 1.5, -Math.PI / 2);
  pictureFrame(kit, 2.4, 1.9, -4.35, 0.5, 0.6, 0);
  pictureFrame(kit, 3.3, 1.9, -4.35, 0.45, 0.55, 0);
  mirrorPanel(kit, 5.35, 1.7, 0, 0.8, 1.1, -Math.PI / 2);

  // --- Dapur (dinding depan kiri) ---
  // Lantai keramik & backsplash membatasi zona dapur tanpa dinding yang
  // menghalangi langkah: struktur ruang terbaca dari warna lantainya.
  box(kit, 4.4, 0.04, 1.4, palette.floorStone, -3.1, 0, 3.75, true);
  box(kit, 3.5, 0.5, 0.05, 0x9fb0aa, -2.9, 1.15, 4.37, false);
  kitchenCounter(kit, -3.4, 4.05, 2.4, Math.PI);
  stove(kit, -1.6, 4.05, Math.PI);
  fridge(kit, -5.0, 3.0, Math.PI / 2);
  box(kit, 1.0, 1.5, 0.45, palette.woodDark, -1.0, 0.75, 4.15, true); // lemari makan
  box(kit, 0.9, 0.04, 0.4, palette.paper, -1.0, 1.52, 4.15, false);
  // Belah dua daun + gagang kuningan: kabinet terbaca sebagai lemari yang
  // bisa dibuka, bukan balok kayu polos di dinding dapur.
  box(kit, 0.03, 1.36, 0.02, palette.wood, -1.0, 0.73, 4.385, false);
  box(kit, 0.04, 0.2, 0.04, palette.metal, -1.07, 0.95, 4.39, false);
  box(kit, 0.04, 0.2, 0.04, palette.metal, -0.93, 0.95, 4.39, false);
  cup(kit, -2.4, 0.99, 4.0);                                          // air minum
  box(kit, 0.3, 0.015, 0.22, palette.paper, -3.0, 0.92, 3.95, false); // catatan resep
  const resepPen = cylinder(kit, 0.007, 0.007, 0.13, 0x3a4a6b, -3.0, 0.938, 3.89, false);
  resepPen.rotation.z = Math.PI / 2; // pulpen terguling di atas catatan
  resepPen.rotation.y = 0.5;
  screwdriver(kit, -4.1, 0.94, 4.0, 0.35);                             // obeng rantai b01

  // --- Ruang makan & keluarga ---
  table(kit, 2.6, -2.4, 1.6, 0.9);
  chair(kit, 2.6, -1.6, 0);
  chair(kit, 2.6, -3.2, Math.PI);
  // Permukaan meja ada di y=0.82 (tabletop 0,78 + setengah tebal 0,08):
  // benda kecil diturunkan supaya benar-benar menempel, bukan melayang.
  envelope(kit, 2.0, 0.828, -2.7, 0.15);                               // amplop
  wallet(kit, 3.1, 0.835, -2.7, -0.2);                                 // dompet
  // Keputusan cerita mengubah ruang: sesudah konfrontasi dini dengan Rudi,
  // foto keluarga tidak lagi tergantung rapi melainkan tergeletak
  // tertelungkup di meja. Tanpa penanda interaksi: detail yang dirasakan,
  // bukan UI.
  if (story.konfrontasiDini) {
    const fallenPhoto = box(kit, 0.5, 0.02, 0.36, palette.woodDark, 2.2, 0.83, -2.1, false);
    fallenPhoto.rotation.y = 0.4;
    fallenPhoto.userData.storyVariant = 'konfrontasi';
    const glass = box(kit, 0.42, 0.005, 0.28, 0x9fb6c4, 2.2, 0.845, -2.1, false);
    glass.rotation.y = 0.4;
  }
  // Struk robek jadi dua helai yang merosak: sobekannya yang bikin benda
  // ini terbaca sebagai bukti, bukan sekadar kertas datar.
  const strukA = box(kit, 0.24, 0.012, 0.14, palette.paper, 2.56, 0.826, -2.24, false);
  strukA.rotation.y = -0.14;
  const strukB = box(kit, 0.18, 0.012, 0.1, palette.paper, 2.68, 0.826, -2.1, false);
  strukB.rotation.y = 0.5;
  plate(kit, 2.1, 0.832, -2.2);
  phoneDevice(kit, 3.2, 0.835, -2.35, 0.7);
  sofa(kit, 3.4, 1.6, 0);
  rug(kit, 3.4, 2.7, 2.2, 1.6);
  tvSet(kit, 3.4, 3.6, Math.PI);
  shelf(kit, 4.6, -3.6, 1.6, 2.0);
  hangingLamp(kit, 2.6, 3.0, -2.4, palette.lamp, 1.0, 0.7);
  lampAt(kit, -1.0, 2.6, 1.0, palette.lamp, 0.9, 11);
  // Dinding timur kini bersih: panel pintu palsu diganti bingkai foto,
  // pintu Raka yang sesungguhnya sudah ada di partisi kamar.
  pictureFrame(kit, 5.35, 1.9, -2.5, 0.5, 0.6, -Math.PI / 2);
  doorPanel(kit, -5.35, 1.5, Math.PI / 2);
  shoesPair(kit, 0.5, 4.1, 0.3);
  // Jaket yang tergantung di punggung kursi meja makan.
  box(kit, 0.4, 0.42, 0.16, 0x3a4a6b, 2.6, 0.86, -1.78, false);
  box(kit, 0.14, 0.3, 0.14, 0x3a4a6b, 2.4, 0.7, -1.78, false);

  // Rumah ini milik Dimas: tidak ada tamu yang tinggal di dalamnya.
  // Dulu dua figur (pedagang pasar & mandor proyek) berdiri di ruang tamu;
  // kini ruang tamu kosong, hanya perabot.
  calendarSheet(kit, -1.6, 2.1, 4.35, Math.PI);
  wallClock(kit, 2.4, 2.4, 4.35, Math.PI);
  poster(kit, -4.9, 1.9, -1.0, 0.7, 0.9, palette.paper, Math.PI / 2);

  // --- Jangkar penanda interaksi ---
  // Semua id fisik yang dipakai naskah 8 bab berlatar rumah ini.
  const A = (id: string, x: number, y: number, z: number): void => anchor(kit, id, x, y, z);
  A('kasur', -3.9, 0.75, -3.1);
  A('kasur_dimas', -3.9, 0.75, -3.1);
  A('kamar_dimas', -3.9, 0.9, -3.1);
  A('kasur_raka', -3.9, 0.75, -0.7);
  A('catatan_raka', -3.7, 0.8, -1.6);
  A('lemari', 4.1, 1.3, 1.5);
  A('lemari_dimas', 4.1, 1.3, 1.5);
  A('lemari_makan', -1.0, 1.3, 3.85);
  A('meja_makan', 2.6, 1.05, -2.45);
  A('piring', 2.1, 1.0, -2.2);
  A('amplop', 2.0, 1.0, -2.7);
  A('dompet', 3.1, 1.0, -2.7);
  A('struk_robek', 2.6, 1.0, -2.2);
  A('ponsel', 3.2, 1.0, -2.35);
  A('ponsel_pinjol', 3.2, 1.0, -2.35);
  A('ponsel_rudi', 3.2, 1.0, -2.35);
  A('telepon', -4.8, 0.85, -3.5);
  A('telepon_rudi', -4.8, 0.85, -3.5);
  A('laci', 1.0, 0.7, -3.7);
  A('tumpukan_tagihan', 1.4, 1.15, -3.95);
  A('radio', 0.35, 1.2, -3.95);
  A('radio_kamar', -0.6, 2.1, -4.05);
  A('kompor', -1.6, 1.0, 3.7);
  A('kulkas', -4.7, 1.3, 3.0);
  A('dapur', -3.4, 1.1, 3.7);
  A('air', -2.4, 1.15, 4.0);
  A('catatan_resep', -3.0, 1.1, 3.95);
  A('obeng', -4.1, 1.0, 4.0);
  A('kotak_sekring', -1.25, 1.7, 0.62);
  A('cermin', 5.15, 1.7, 0);
  A('kalender', -1.6, 1.75, 4.2);
  A('kalender_dinding', -1.6, 1.75, 4.2);
  A('foto_keluarga', 2.4, 1.9, -4.2);
  A('foto_orang_tua', 3.3, 1.9, -4.2);
  A('jendela', 1.35, 1.7, -4.2);
  A('jendela_teras', 2.6, 1.7, 4.2);
  A('pintu_depan', 0, 1.3, 4.15);
  A('pintu_keluar', 0, 1.3, 4.15);
  A('gerendel_pintu', 0.7, 1.1, 4.15);
  A('pintu_belakang', -5.1, 1.3, 1.5);
  A('pintu_kamar_dimas', -1.25, 1.3, -3.1);
  A('pintu_raka', -1.25, 1.3, -0.3);
  A('jejak_basah', 0.4, 0.4, 3.5);
  A('bayangan_lorong', -0.6, 1.5, -3.4);
  A('jaket_kursi', 2.6, 1.0, -1.75);

  // --- Dunia luar rumah ---
  // Jendela & pintu depan memandang ke sini: pekarangan dengan tanah,
  // pagar, pohon berayun, dan cakrawala desa: pengganti niche diorama.
  buildExteriorRumah(kit);
}

/**
 * Pekarangan rumah Dimas: dunia yang terlihat dari balik jendela dan pintu.
 *
 * Semula jendela rumah memakai niche diorama tertutup: pemandangan yang
 * "menempel" di balik lubang dan mudah terbaca sebagai kotak. Kini shell
 * rumah memakai opsi `exterior`, lubang jendela tembus apa adanya, dan
 * fungsi ini membangun dunia nyata di sekelilingnya: tanah rumput yang
 * melingkupi rumah, emper teras dan jalur setapak ke pagar, pohon yang
 * berayun (parallax sungguhan saat pemain melangkah), semak di garis dasar
 * dinding, awan yang melintas, burung menyeberang, dan cakrawala desa.
 *
 * Tidak ada lampu tambahan: warna netral diwarnai kabut preset cahaya bab -
 * pagi terang di b01, kabut pekat di bab malam: sehingga eksterior selalu
 * satu bahasa dengan interior.
 */
export function buildExteriorRumah(kit: Kit): void {
  // Tanah pekarangan melingkupi rumah sampai cakrawala. Top -0,02 m: sedikit
  // di bawah lantai dalam (y = 0) supaya tidak pernah menimpa.
  groundDisc(kit, 110, palette.floorGrass, -0.07);

  // Emper teras di depan pintu + jalur setapak menyeberangi halaman.
  box(kit, 3.2, 0.14, 2.4, palette.floorStone, 0, -0.03, 5.8, false);
  box(kit, 1.3, 0.09, 9.6, palette.floorStone, 0, -0.05, 11.8, false);

  // --- Pagar pekarangan ---
  // Tiang + dua rel per sisi; celah gerbang di sisi selatan (muka rumah)
  // searah jalur setapak. Kolider penuh: pemain yang keluar pintu depan
  // berhenti di pagar, bukan menembus ke kekosongan.
  const F = 17;
  const post = (px: number, pz: number): void => {
    cylinder(kit, 0.04, 0.055, 1.1, palette.woodDark, px, 0.55, pz, true);
  };
  for (let i = -F; i <= F + 0.01; i += 2.85) {
    post(i, -F);                           // sisi utara
    if (Math.abs(i) > 1.7) post(i, F);     // sisi selatan (celah gerbang)
  }
  for (let i = -F + 2.85; i < F; i += 2.85) {
    post(-F, i);                           // sisi barat
    post(F, i);                            // sisi timur
  }
  const rail = (w: number, d: number, px: number, pz: number): void => {
    for (const y of [0.42, 0.86]) box(kit, w, 0.06, d, palette.wood, px, y, pz, true);
  };
  rail(2 * F + 0.1, 0.06, 0, -F);                    // utara
  rail(0.06, 2 * F + 0.1, -F, 0);                    // barat
  rail(0.06, 2 * F + 0.1, F, 0);                     // timur
  rail(F - 1.7, 0.06, -(1.7 + F) / 2, F);            // selatan, segmen barat
  rail(F - 1.7, 0.06, (1.7 + F) / 2, F);             // selatan, segmen timur

  // --- Pohon berayun: parallax hidup di balik jendela ---
  // Empat pohon menghadap jendela utara (kamar & ruang tamu), dua menghadap
  // jendela teras; tajuk kerucut berlapis memberi siluet pinus desa.
  const tree = (tx: number, tz: number, s: number, phase: number): void => {
    const g = new THREE.Group();
    g.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(
      cylGeo(0.09 * s, 0.13 * s, 1.6 * s, 6),
      mat(palette.woodDark)
    );
    trunk.position.y = 0.8 * s;
    g.add(trunk);
    kit.colliders.push(trunk);
    const lower = new THREE.Mesh(coneGeo(1.05 * s, 2.5 * s, 7), mat(0x2c3a28));
    lower.position.y = 2.5 * s;
    g.add(lower);
    const upper = new THREE.Mesh(coneGeo(0.72 * s, 1.8 * s, 7), mat(0x33452f));
    upper.position.y = 3.6 * s;
    g.add(upper);
    kit.group.add(g);
    addDynamicTick((t) => {
      g.rotation.z = Math.sin(t * 0.6 + phase) * 0.02;
      g.rotation.x = Math.sin(t * 0.47 + phase * 1.7) * 0.014;
    });
  };
  tree(-4.6, -10.5, 1.3, 0.4);
  tree(1.8, -9.6, 1.1, 1.9);
  tree(-8.5, -8.0, 1.0, 3.4);
  tree(7.6, -9.0, 1.2, 4.7);
  tree(3.0, 10.0, 1.25, 2.6);
  tree(-6.8, 9.4, 1.0, 5.3);

  // Semak di sekeliling dinding: garis dasar rumah yang tidak kosong.
  for (const [bx, bz, br] of [
    [-6.6, -5.4, 0.55], [6.7, -4.6, 0.5], [-6.9, 3.6, 0.6],
    [6.6, 5.4, 0.5], [-4.4, 6.2, 0.45], [4.9, -6.4, 0.55]
  ] as const) {
    bush(kit, bx, bz, br);
  }

  // --- Awan melintas ---
  // Jauh dan tinggi (z ±46, y 15..20): terlihat lewat atas jendela, memberi
  // langit gerak tanpa mengganggu pandangan rendah ke pekarangan.
  const cloud = (cz: number, y: number, w: number, speed: number, off: number): void => {
    const c = new THREE.Mesh(
      boxGeo(w, 0.7, 0.4),
      mat(0xdfeaf0, { emissive: 0x51666f, transparent: true, opacity: 0.85 })
    );
    c.position.set(0, y, cz);
    c.userData.animatedLocal = true; // awan melintas: posisi lokal dianimasikan
    kit.group.add(c);
    addDynamicTick((t) => {
      c.position.x = ((((t * speed + off) % 64) + 64) % 64) - 32;
    });
  };
  cloud(-46, 15, 7, 0.45, 0);
  cloud(-52, 19, 5, 0.32, 21);
  cloud(48, 16, 6, -0.38, 12);
  cloud(55, 20, 4.5, -0.28, 37);

  // --- Burung menyeberang ---
  // Siluet V yang menyeberang tiap ±19 detik di belakang halaman: gerak
  // kecil yang membuat langit terasa ditempati.
  const bird = (cz: number, y: number, phase: number): void => {
    const g = new THREE.Group();
    const wingA = new THREE.Mesh(boxGeo(0.5, 0.05, 0.22), mat(0x141a16));
    wingA.position.x = -0.26;
    const wingB = wingA.clone();
    wingB.position.x = 0.26;
    g.add(wingA, wingB);
    g.position.set(0, y, cz);
    g.visible = false;
    g.userData.animatedLocal = true; // burung menyeberang: sayap mengepak
    kit.group.add(g);
    addDynamicTick((t) => {
      const u = (((t + phase) % 19) + 19) % 19;
      if (u > 5.4) {
        if (g.visible) g.visible = false;
        return;
      }
      g.visible = true;
      const p = u / 5.4;
      g.position.x = (0.5 - p) * 56;
      g.position.y = y + Math.sin(p * Math.PI * 2) * 0.6;
      const flap = Math.sin(t * 8) * 0.5;
      wingA.rotation.z = 0.35 + flap;
      wingB.rotation.z = -0.35 - flap;
    });
  };
  bird(-26, 6.5, 0);
  bird(28, 7.4, 7);

  // --- Cakrawala desa ---
  // Bukit, hutan jauh, dan deret rumah berjendela menyala. Kabut preset
  // melembutkannya sesuai bab: kabut tipis di pagi, hitam pekat di malam.
  distantBackdrop(kit, { radius: 85, houses: 5, trees: 18, hills: 7, color: 0x39452f, seed: 21 });

  // --- Atap rumah tampak dari luar ---
  // Lisplang tepi atap menutup pita pertemuan langit-langit (sisi langit-
  // langit rata dengan muka dinding, jadi dari luar bisa berkedip) sekaligus
  // memberi tepi kayu pada fasad. Atap limasan dipaksa lebih lebar dari
  // langit-langit supaya sudutnya tidak menembus permukaan atap.
  box(kit, 11.08, 0.16, 9.08, palette.woodDark, 0, 3.0, 0, false);
  roofHip(kit, 0, 0, 11.4, 9.4, 3, 1.7, 0x74493a);

  // --- Batas pekarangan ---
  // Pekarangan tidak punya floor() sendiri (hanya groundDisc), sehingga
  // tanpa ini batas jelajah tetap seukuran lantai interior dan pemain
  // terkurung di dalam rumah. Kunci ke pagar kayu (±17) dengan celah
  // setapak di selatan menuju gerbang; ujung setapak (z=19.4) ditutup
  // semak supaya "mau keluar desa" terbaca sebagai jalan buntu alami.
  setSceneBounds(kit, -17, 17, -17, 19.4);
  sealPerimeter(kit, kit.bounds, { style: 'hedge', sides: ['s'], gap: { side: 's', halfWidth: 1.6 }, seed: 59 });
}
