<div align="center">
  <img src="brand/app-icon.png" width="120" alt="Logo Asap yang Tak Padam: lentera menyala dengan asap membentuk tanda tanya" />
  <h1>Asap yang Tak Padam</h1>
  <p><b>Game horor naratif psikologis 3D yang berjalan di browser.<br/>
  Api bisa padam. Rasa bersalah tidak.</b></p>

  <a href="https://github.com/nekonaru/gametech26/actions"><img src="https://github.com/nekonaru/gametech26/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Three.js-0.186-black?style=flat-square&logo=three.js&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Platform-Web-orange?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/Status-Active-brightgreen?style=flat-square" alt="Status" />
</div>

<br />

> [!NOTE]
> Kamu bisa langsung main di browser lewat [nekonaru.github.io/gametech26](https://nekonaru.github.io/gametech26/), tanpa install apa pun.

---

## Daftar Isi

- [Tentang](#tentang)
- [Fitur](#fitur)
- [Syarat](#syarat)
- [Memainkan](#memainkan)
- [Kontrol](#kontrol)
- [Struktur Proyek](#struktur-proyek)
- [Pengembangan](#pengembangan)
- [Pengujian](#pengujian)
- [Continuous Integration](#continuous-integration)
- [FAQ](#faq)
- [Tim BD Games](#tim-bd-games)
- [Lisensi](#lisensi)

---

## Tentang

**Asap yang Tak Padam** adalah game horor naratif psikologis orang pertama bergaya PS1. Kamu bergantian menjadi **Dimas** dan **Raka** selama 7 hari di sebuah desa: memeriksa benda, mengajak warga bicara, mengumpulkan clue ke jurnal, memecahkan puzzle, dan menentukan salah satu dari **20 ending** lewat pilihan dan nuranimu sendiri.

> _"Api bisa padam. Rasa bersalah tidak."_

Dibangun dengan **Three.js** + **TypeScript** + **Vite**. Seluruh naskah dibaca dari JSON (36 berkas bab, dua bahasa), jadi penulis cerita bisa menambah bab tanpa menyentuh kode.

---

## Fitur

### Cerita dan Konten

| Fitur | Keterangan |
|-------|------------|
| **41 bab JSON** | B1 sampai B30 plus B5B, B10ALT, B12B, B15-ALT, B24ALT, B25ALT, B26ALT, B27ALT, B28ALT, B29ALT, dan B30ALT; dua POV (Dimas/Raka), 9 bab cabang opsional |
| **27 ending + epilog** | Pohon keputusan diuji unit untuk semua cabang, termasuk true ending dan tujuh ending bab cabang |
| **Indonesia + English** | Seluruh teks lewat i18n, simetri ID/EN diaudit otomatis |
| **Pilih Babak & galeri** | Ulangi babak terbuka dari menu utama; bab terkunci berikon gembok dan tidak bisa diklik; galeri ending + 4 pencapaian |

### Gameplay

| Fitur | Keterangan |
|-------|------------|
| **Penanda 3 bentuk** | NPC (ketupat di atas kepala), objek dinding (ketupat bersayap), objek meja/lantai (chevron + pilar cahaya): beda bentuk, bukan cuma warna |
| **Jurnal & papan petunjuk** | Clue, evidence board dengan penarikan kartu, ringkasan hari + daftar clue terlewat |
| **Bayang pengikut** | Bab B21 memakai scene lorong baru dan bayang yang mengikuti pemain lewat op startChase dan stopChase; nonaktif di Mode Naratif dan Horor Lembut |
| **Stealth dan sembunyi** | Bab B22 menghadirkan patroli, meter deteksi, kerucut pandang patrol, cincin zona sembunyi, dan tempat sembunyi; jongkok mengurangi deteksi, lari menaikkannya |
| **Stamina lari** | Lari menguras stamina ±6 detik dan pulih saat berjalan; bar HUD muncul saat tidak penuh |
| **Crafting** | Resep kabel dan baterai menjadi senter darurat lewat panel Rakit di inventaris |
| **Pilihan terkunci** | Opsi dialog yang syaratnya belum terpenuhi tetap tampil dengan alasan singkat |
| **Rekaman echo** | Bab B23 mengumpulkan rekaman lewat ponsel dan membuka dua jalur ending baru |
| **New Game Plus** | Ulangi cerita dengan keputusan lama terbawa setelah menyelesaikan ending |
| **Persepsi** | Keyakinan rendah mengubah warna dan suara dunia, tetap bisa dimatikan lewat aksesibilitas |
| **12 puzzle unik** | Termasuk Morse, keypad, cermin, ketukan, kabel, dan roda sandi, semua punya Bantuan dan Lewati |
| **Impor save** | Layar Muat menerima berkas save tervalidasi ke Slot 1 |
| **Pengaturan cepat** | Tombol di HUD membuka Pengaturan tanpa meninggalkan permainan |
| **Kualitas Remaster** | Mode tajam opsional dengan tone mapping ACES, SMAA, kerucut cahaya senter volumetrik, dan bayangan senter, klasik PS1 tetap bawaan |
| **Aset CC0 terkurasi** | Karakter KayKit beranimasi dan tekstur PBR Poly Haven tercatat di ledger lisensi yang divalidasi CI |
| **Offline dan pencapaian** | Service worker memprécache inti permainan; echo, crafting, dan foto membuka pencapaian baru |
| **Palet buta warna** | Deuteranopia, protanopia, dan tritanopia dari Pengaturan, di samping aksen dan bahaya berkontras |
| **Warna pembicara** | Nama dialog dan riwayat berwarna deterministik per pembicara, selaras dengan avatar inisial |
| **Foto ponsel dan QTE** | Tab Kamera menyimpan foto frame ke save; op qte memberi momen tekan tepat waktu yang otomatis berhasil di Mode Naratif |
| **Jadwal dan pesan** | Jadwal NPC memicu sapaan sensorik dan jam aktif patrol; op phoneMessage menambah pesan masuk |

### Tampilan

| Fitur | Keterangan |
|-------|------------|
| **Gaya PS1** | Vertex snapping, dithering, kuantisasi warna, kabut, grain; resolusi internal bisa diatur di Pengaturan |
| **Audio adaptif** | 33 rekaman Mixkit Sound Effects + sintesis prosedural (termasuk seluruh musik trek); boot hanya memuat 8 SFX kecil, sisanya menyusul per bab |

### Teknis

| Fitur | Keterangan |
|-------|------------|
| **Muat cepat** | Bundle game (±1,1 MB, ±310 KB gzip termasuk three.js) baru diunduh sesudah tombol MULAI ditekan; halaman awal ±10 KB |
| **Simpan fleksibel** | 3 slot manual, autosave, checkpoint (IndexedDB); pengaturan di localStorage |
| **Desktop + mobile** | WASD/mouse pointer-lock, atau joystick sentuh + tombol aksi; manifest PWA |

---

## Syarat

| Dependensi | Versi Minimum | Catatan |
|------------|---------------|---------|
| **Node.js** | 22 | Hanya diperlukan untuk menjalankan dari source atau menyajikan secara lokal |
| **npm** | apa saja | Ikut bersama Node.js |
| **Browser** | modern, dengan WebGL | Chrome/Edge/Firefox terbaru |

> [!TIP]
> Kalau kamu hanya ingin bermain, Node.js tidak diperlukan. Buka versi browser di Opsi A di bawah.

---

## Memainkan

### Opsi A: Main di browser (termudah)

Buka **[https://nekonaru.github.io/gametech26/](https://nekonaru.github.io/gametech26/)**. Game di-deploy otomatis ke GitHub Pages setiap push ke `main`. Tanpa install apa pun.

### Opsi B: Main lokal tanpa install

1. Pastikan folder `Game/dist` sudah ada (ikut terkirim di repo ini)
2. Klik dua kali **`Game/MAINKAN.bat`**. Kalau `dist` belum ada, skrip ini membangunnya sendiri
3. Browser terbuka sendiri di `http://localhost:8000`

Tanpa mouse (atau di luar Windows), dari folder `Game`:

```bash
node serve.cjs   # sajikan dist tanpa dependensi, http://localhost:8000
```

### Opsi C: Jalan dari source (untuk development / membaca kode)

#### 1. Ambil kode proyek

<details>
<summary><b>Sudah install Git</b></summary>

```bash
git clone https://github.com/nekonaru/gametech26.git
cd gametech26/Game
```

</details>

<details>
<summary><b>Belum install Git</b></summary>

1. Buka halaman repositori di GitHub
2. Klik tombol hijau **`Code`**, pilih **`Download ZIP`**
3. Ekstrak ZIP ke folder pilihanmu
4. Buka terminal di dalam folder `Game` hasil ekstrak

</details>

<details>
<summary><b>Belum pernah buka terminal? Mulai di sini</b></summary>

1. Tekan tombol **Windows**, ketik `PowerShell`, tekan **Enter**
2. Jendela biru terbuka. Di situlah perintah diketik
3. Pindah ke folder game, contoh: `cd Downloads\gametech26\Game`
4. Setiap perintah `npm ...` di panduan ini diketik di jendela itu, diikuti **Enter**

</details>

#### 2. Install dependensi dan jalankan

```bash
npm install
npm run dev      # server pengembangan, http://localhost:3000
```

Perintah lain di folder `Game`:

```bash
npm run build    # cek tsc lalu bundel ke dist/
npm run preview  # sajikan dist memakai Vite, http://localhost:4173
```

> [!IMPORTANT]
> **Jangan klik dua kali `index.html`.** Browser memblokir modul JavaScript dan file data pada protocol `file:`, jadi layar akan berhenti. Selalu jalankan lewat server HTTP seperti di atas.

---

## Kontrol

### Desktop

| Aksi | Tombol |
|------|--------|
| Bergerak | W A S D |
| Menoleh | Mouse (klik layar untuk pointer lock) |
| Interaksi | E |
| Senter | F |
| Ponsel | Q |
| Jurnal dan papan petunjuk | Tab |
| Jeda | Esc |
| Lanjut dialog | Klik, Spasi, atau Enter |
| Pilihan dialog | 1 sampai 4 |

### Mobile

| Aksi | Kontrol |
|------|---------|
| Bergerak | Joystick kiri (dorong ke tepi = lari) |
| Menoleh | Geser di sisi kanan |
| Interaksi | Tap |
| Lari, interaksi, senter, ponsel, jurnal, inventaris, jeda | Tombol aksi di tepi kanan |

---

## Struktur Proyek

```
gametech26/
├── .github/workflows/      # CI (lint, test, audit, Lighthouse, auto-play,
│                           #   visual regression) + Deploy Pages + Dependabot
├── brand/                  # logo (simbol, lockup, app icon) + panduan singkat
├── Game/
│   ├── src/
│   │   ├── shell.ts          # gerbang boot 3 KB: tombol MULAI + impor dinamis game
│   │   ├── main.ts           # entry game (dimuat hanya sesudah MULAI)
│   │   ├── core/             # engine, audio (+ lazy-load per bab), i18n,
│   │   │                     #   settings, save IndexedDB, input, achievements
│   │   ├── render/           # material PSX, kamera, partikel, pencahayaan, adegan
│   │   ├── game/             # state, script runner op JSON, dialog, interaksi,
│   │   │                     #   jurnal, manajer babak, tension, ending
│   │   ├── ui/               # boot, menu, HUD, ponsel, dialog, galeri, puzzle
│   ├── public/data/chapters/ # 41 naskah bab JSON (termasuk 9 bab cabang)
│   ├── public/locales/       # teks ID/EN global + per bab (simetri diaudit)
│   ├── public/assets/audio/  # 33 rekaman Mixkit Sound Effects (lisensi SFX gratis)
│   ├── tools/                # 7 suite audit, auto-play, visual regression,
│   │                         #   Lighthouse budget, bangun audio
│   ├── docs/                 # kontrak penulisan babak, sumber aset, desain
│   └── dist/                 # hasil build, ikut terkirim di repo ini
├── LICENSE
└── README.md                 # dokumentasi ini
```

---

## Pengembangan

### Menambah bab baru

Salin pola `b15alt` (bab cabang kecil): satu JSON naskah di `public/data/chapters/`, satu JSON locale di `public/locales/chapters/`, satu baris definisi `branch: true` di `src/game/chapter.ts`. Kontrak lengkapnya ada di `Game/docs/chapter-spec.md`.

---

## Pengujian

### Verifikasi statis

Sebelum setiap push (semuanya juga jalan di CI):

```bash
npm run lint        # eslint, harus 0 errors
npm test            # vitest, 316 test
npm run test:coverage  # coverage modul inti (ambang baris 96% di CI)
npm run audit       # 7 suite validator: referensi konten, simetri locale,
                    #   jalur keluar bab, chapterEnd tiap bab, objektif,
                    #   siklus dialog
npm run lighthouse  # budget bobot + skor (LH_RUNS=3 di CI untuk meredam noise)
```

### Verifikasi runtime

```bash
node tools/auto-play-ci.mjs     # main penuh b01 sampai ending tanpa error/stall
                                #   (butuh Playwright, dipasang otomatis di CI)
node tools/visual-regression.mjs  # 12 view kanvas vs baseline JPEG
UPDATE_BASELINE=1 node tools/visual-regression.mjs  # tulis ulang baseline
                                                    #   bila perubahan visual disengaja
```

---

## Continuous Integration

| Workflow | Fungsi |
|----------|--------|
| `ci.yml` | Lint, test, audit, Lighthouse, auto-play, dan visual regression |
| Deploy Pages | Men-deploy game ke GitHub Pages setiap push ke `main` |
| Dependabot | Pembaruan dependensi |

---

## FAQ

<details>
<summary><b>Layar berhenti di "Memuat aset"?</b></summary>

Kamu membuka `index.html` langsung (protocol `file:`). Browser memblokir modul JavaScript dan file data di situ. Jalankan lewat server HTTP: klik dua kali `Game/MAINKAN.bat`, atau `node serve.cjs` dari folder `Game`.

</details>

<details>
<summary><b>MAINKAN.bat bilang Node.js tidak ditemukan?</b></summary>

Install Node.js 22+ dari [https://nodejs.org](https://nodejs.org), lalu jalankan file bat-nya lagi.

</details>

<details>
<summary><b>Di mana progres tersimpan? Bagaimana mengulang dari nol?</b></summary>

Progres tersimpan di browser (IndexedDB + localStorage), bukan di file. Untuk mulai dari nol, hapus data situs `localhost` (atau domain Pages) di pengaturan browser. Untuk mengulang babak tertentu tanpa menghapus semua, pakai **Pilih Babak** di menu utama.

</details>

<details>
<summary><b>Bab cabang tidak muncul di Pilih Babak?</b></summary>

Sengaja. Bab cabang (`branch: true`, mis. B10ALT, B15-ALT, B26ALT, dan B29ALT) hanya bisa dicapai lewat pilihan cerita di dalam game, bukan dari menu. Menyelesaikannya tetap membuka babak linear berikutnya.

</details>

---

## Tim BD Games

<div align="center">

| [![Nicolas Dwi Dharma](https://github.com/nekonaru.png?size=100)](https://github.com/nekonaru) | &nbsp; | &nbsp; |
|:---:|:---:|:---:|
| **[Nicolas Dwi Dharma](https://github.com/nekonaru)** | **Aigy** | **Nabil** |

*Asap yang Tak Padam dibuat oleh **BD Games**.*

</div>

---

## Lisensi

Kode di bawah [Lisensi MIT](LICENSE). Lihat [`LICENSE`](LICENSE) untuk info lengkap.
