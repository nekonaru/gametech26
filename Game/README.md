# Asap yang Tak Padam

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../LICENSE)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-live-brightgreen)](https://nekonaru.github.io/gametech26/)
[![CI](https://github.com/nekonaru/gametech26/actions/workflows/ci.yml/badge.svg)](https://github.com/nekonaru/gametech26/actions/workflows/ci.yml)

Game horor naratif psikologis orang pertama bergaya PS1, berbahasa Indonesia dan Inggris (ID/EN). Dibangun dengan Vite + Three.js + TypeScript. Kode di repositori ini berada di bawah [Lisensi MIT](../LICENSE).

## Menjalankan

> **Penting: jangan klik dua kali `index.html`.** Game ini adalah situs web, bukan file HTML mandiri. Browser memblokir modul JavaScript dan file data pada protocol `file:`, jadi layar akan berhenti di "Memuat aset". Harus dijalankan lewat server HTTP seperti di bawah ini.

Cara paling cepat, klik dua kali **`MAINKAN.bat`**. Server menyala di `http://localhost:8000` dan browser terbuka sendiri. Tidak perlu `npm install` selama folder `dist` sudah ada.

Kalau terminal lebih disukai:

```bash
npm install
npm run dev      # server pengembangan, http://localhost:3000
npm run build    # cek tsc lalu bundel ke dist/
node serve.cjs   # sajikan dist tanpa dependensi, http://localhost:8000
npm run preview  # sajikan dist memakai Vite, http://localhost:4173
```

`DEV.bat` menjalankan mode pengembangan. `node serve.cjs` memakai modul bawaan Node, jadi tetap jalan tanpa `node_modules`.

Hasil `npm run build` berupa situs statis di folder `dist/`. Seluruh pemuatan data (babak, locale, aset) memakai helper `src/core/paths.ts` yang berpatok pada `BASE_URL`, jadi `dist/` bisa disajikan dari root domain maupun subfolder (misalnya GitHub Pages di `/gametech26/`). Build Pages memakai `vite build --base=/<nama-repo>/` (nama repo dibaca dinamis dari `github.event.repository.name`), jadi menamai ulang repositori tidak memerlukan perubahan apa pun; diotomatiskan oleh workflow `.github/workflows/deploy-pages.yml`.


## Kontrol

Desktop:

| Aksi | Tombol |
|---|---|
| Bergerak | W A S D |
| Melihat | Mouse (klik layar untuk pointer lock) |
| Interaksi | E |
| Senter | F |
| Ponsel | Q |
| Jurnal dan Papan Petunjuk | Tab |
| Jeda | Esc |
| Lanjut dialog | Klik, Spasi, atau Enter |
| Pilihan dialog | 1 sampai 4 |

Mobile: joystick sentuh di sisi kiri untuk bergerak (dorong ke tepi = lari), geser sisi kanan untuk menoleh, tap untuk berinteraksi, dan tombol aksi di tepi kanan untuk lari, interaksi, senter, ponsel, jurnal, inventaris, dan jeda.

## Struktur proyek

- `src/shell.ts` gerbang boot 3 KB (tombol MULAI + impor dinamis game); `src/main.ts` entry game yang tunda-muat
- `src/core` events, i18n, settings, save IndexedDB, audio (rekaman + sintesis fallback + lazy-load per bab), input, achievements
- `src/render` material PSX, post process PS1 dengan dithering, kamera, partikel, pencahayaan, 19 pembangun adegan
- `src/game` state, script runner op JSON, dialog, interaksi, jurnal, manajer babak, tension, ending, main
- `src/ui` boot, menu, pengaturan, simpan muat, HUD, jurnal, papan petunjuk, ponsel, dialog, galeri, puzzle, ending, prolog
- `public/data` data babak (41 file), clue, ending, variabel, item, patrol, resep, echo, jadwal, ledger aset
- `public/locales` terjemahan ID dan EN, termasuk terjemahan per babak
- `docs/chapter-spec.md` kontrak penulisan babak untuk penulis naskah
- `docs/ASSET_SOURCES.md` ledger aset eksternal berlisensi terbuka
- `tools/` 7 suite audit, auto-play, visual regression, Lighthouse budget

## Yang sudah selesai

- 41 babak (B1 sampai B30 termasuk B5B, B10ALT, B12B, B15-ALT, B24ALT, B25ALT, B26ALT, B29ALT, B27ALT, B28ALT, dan B30ALT) seluruhnya dibaca dari JSON di `public/data/chapters`
- 27 ending dan epilog, matriks syarat diuji untuk semua cabang (ending 1 sampai 27)
- Bab B26 sampai B30 memakai puzzle ketukan, roda sandi, kabel, QTE, jadwal NPC, dan pesan ponsel
- Mode foto ponsel dan kamera, kualitas adaptif FPS, remap tombol gamepad, filter galeri, pencarian riwayat dialog, dan layar Kredit
- Takarir suara untuk langkah, bisikan, telepon, dan suara penting lain, dengan penunjuk arah dan sakelar di Aksesibilitas
- Bab B25 dengan puzzle cermin, op kebisingan yang menarik patrol, dan ending 16
- Aset eksternal CC0 pertama: karakter KayKit beranimasi untuk patrol dan tekstur PBR Poly Haven, semuanya tercatat di `asset-ledger.json`
- Polish v7: kerucut pandang patrol dan cincin sembunyi, SMAA plus OutputPass dan kerucut volumetrik senter khusus Remaster, landing dip dan kick FOV kamera, antrean toast, dan enam view regresi visual
- Polish v9: precache offline service worker, pencapaian echo, crafting, dan foto, avatar pembicara dialog, sakelar Kurangi Gerakan, panel beton PBR di balai, dan ambang coverage 75 persen
- Polish v11: pintu bereasing cubic, langkah kaki patrol spasial, palet protanopia dan tritanopia, furnitur Kenney CC0 di kedai, dan ambang coverage 82 persen
- Polish v12: sinkron tempo jalan patrol, warna nama pembicara dialog dan riwayat, rak buku Kenney CC0 di balai, pengetikan penuh handler utama, dan ambang coverage 83 persen
- Polish v13: bab cabang B27ALT, B28ALT, dan B30ALT lewat pilihan pintu ketiga, pengetikan serialize dan handler pendukung, warning lint turun ke 18
- Polish v14: bab cabang B24ALT dan B25ALT, data puzzle diketikan penuh, LOD pohon individual, warning lint turun ke 1
- Polish v15: ending 21 Gang Belakang Kedai dan ending 22 Fajar di Tepi Hutan dari bab cabang, zoom pengguna diizinkan di viewport
- Polish v16: ending 23 Radio di Gubuk Belakang dan ending 24 Di Ladang Joy, penanda Sedang dimainkan dan navigasi keyboard di Pilih Babak
- Polish v17: ending 25 Memutar dari Kedai, ending 26 Jalan Memutar, dan ending 27 Menunggu di Tepi melengkapi ending semua bab cabang
- Polish v18: operasi skrip diketikan penuh sampai lint nol warning, kartu galeri bisa dipilih keyboard, cache service worker naik ke v3
- Polish v19: dependensi naik (three 0.187, vite 8.4.2, vitest 5.1.2, lighthouse 13.8, typescript-eslint 8.75), alt teks foto ponsel
- Polish v20: label dropdown Pengaturan dilokalisasi penuh, foto ponsel bisa diperbesar lewat penampil di tab Kamera
- Polish v21: ringkasan progres bab selesai di Pilih Babak dan hapus foto dari penampil ponsel
- Polish v22: sisa string hardcoded dilokalisasi (tab Data Pengaturan, prompt rebind tombol, tombol puzzle Bergerak/Beraksi)
- Polish v23: puzzle seret (jigsaw, kalender, evidence) bisa dimainkan penuh lewat keyboard
- Polish v24: tes state dan loader ending ditambah, state dan endings masuk gerbang coverage, ambang naik ke 86 persen baris dan 90 persen fungsi
- Polish v25: manajer chapter masuk gerbang coverage dengan tes alur lengkap, ambang naik ke 88 persen baris dan 92 persen fungsi
- Polish v26: jurnal masuk gerbang coverage dengan tes definisi, clue, catatan, dan loader, ambang naik ke 89 persen baris dan 93 persen fungsi
- Polish v27: ponsel masuk gerbang coverage dengan tes pesan, panggilan, senter, radio, dan jadwal, ambang naik ke 90 persen baris dan 94 persen fungsi
- Polish v28: bayang kejaran masuk gerbang coverage dengan tes mode, gerak, kontak, dan dispose, ambang baris naik ke 91 persen
- Polish v29: direktur tegangan masuk gerbang coverage dengan tes peluruhan, kondisi event, siklus napas, dan jumpscare, ambang naik ke 92 persen baris dan 95 persen fungsi
- Polish v30: audioKeys dan i18n masuk gerbang coverage, ambang baris naik ke 93 persen
- Polish v31: save manager masuk gerbang coverage lewat IndexedDB palsu dan fallback localStorage, ambang tetap 93/95 pada ruang lebih luas
- Polish v32: dialogue manager masuk gerbang coverage dengan tes ketikan dan timer, ambang baris naik ke 94 persen
- Polish v33: interaction manager masuk gerbang coverage dengan tes target kamera, oklusi, dan prompt dinamis, ambang tetap 94/95 pada ruang lebih luas
- Polish v34: ambience director masuk gerbang coverage dengan tes timer suara jauh, gemuruh, dan detak jantung pada 100 persen terukur
- Polish v35: helper path aset masuk gerbang coverage, ambang tetap 94/95 pada ruang lebih luas
- Polish v36: audio manager masuk gerbang coverage lewat WebAudio palsu, ambang baris naik ke 95 persen
- Polish v37: input manager masuk gerbang coverage lewat target event palsu, ambang naik ke 96 persen baris dan fungsi
- Polish v38: particle system masuk gerbang coverage lewat canvas palsu dan geometri three, ambang tetap 96/96 pada ruang lebih luas
- Polish v39: kamera FPS masuk gerbang coverage dengan tes gerak, stamina, tabrakan, batas dunia, dan animasi pandangan, ambang tetap 96/96
- Polish v40: lighting manager masuk gerbang coverage dengan tes preset, transisi, dan kerlipan horor, ambang tetap 96/96 pada ruang lebih luas
- Polish v41: pustaka tekstur prosedural masuk gerbang coverage lewat canvas palsu universal, ambang tetap 96/96
- Polish v42: semua scene dibangun lewat factory dalam unit test dan masuk gerbang coverage, ambang tetap 96/96
- Polish v43: manajer post-processing masuk gerbang coverage dengan tes pass, resolusi, fog, dan tegangan, ambang tetap 96/96
- Polish v44: stealth director dinaikkan ke 98,97 persen baris dengan tes karakter, noise, event deteksi, dan zona sembunyi, ambang tetap 96/96
- Polish v45: audit P0 dan P1 awal diperbaiki (musik Mixkit dihapus, impor save divalidasi dan di-escape, serve.cjs dikurung di dist, kualitas adaptif mengikuti batas FPS, boot tanpa Web Audio, profil ending global, Pilih Babak tanpa save parsial), 311 tes
- Polish v46: cache service worker berversi dengan notice update, anomali save A-03 sampai A-06, deploy menunggu CI, CSP dengan hash script inline, Actions dipin ke SHA, preconnect font mati dan PixelFont dihapus, 314 tes
- Polish v47: impor save memilih slot tujuan dengan konfirmasi timpa, peringatan saat penyimpanan jatuh ke localStorage
- Polish v48: bab yang gagal dimuat menawarkan Coba lagi atau Kembali, tidak lagi kembali ke menu diam-diam
- Polish v49: tingkat stealth (Cerita, Normal, Tegang) mengalikan laju deteksi patrol tanpa mengubah cabang cerita, 316 tes
- Polish v50: tekstur eksternal Poly Haven diperkecil ke 512 px (2,85 MB menjadi 336 kB) lewat tools/_resize-textures.mjs, hash ledger aset diperbarui, 316 tes
- Polish v51: model karakter patrol KayKit hanya menyimpan animasi Idle dan Walking_A (3,6 MB menjadi 390 kB), hash ledger diperbarui, 316 tes
- Polish v52: bara_jauh memakai berkas audio yang sama dengan distant_glow (byte identik), duplikat 36 kB dihapus
- Polish v53: logika dispose scene dipindah ke src/render/dispose.ts dan diuji (geometri, material, tekstur dilepas; cache dan sprite dipertahankan), 322 tes
- Polish v54: takarir suara untuk suara penting (langkah, bisikan, telepon) dengan penunjuk arah dan sakelar Aksesibilitas, 330 tes
- Polish v55: peta bayangan senter 512 di perangkat sentuh, 1024 hanya di Remaster desktop
- Polish v56: rekap "Sebelumnya" saat Lanjutkan dari save lama (objektif dan tiga catatan jurnal terakhir), 335 tes
- Polish v57: mesh statis scene digabung per material, draw item 8706 menjadi 5709 (34 persen), regresi visual lulus
- Polish v58: builders scene 1858 baris dipecah ke src/render/scenes/builders/ (rumah, hutan, desa, interior, shared), registri tinggal 40 baris
- Polish v59: rig senter dipindah ke src/game/flashlight.ts dan diuji (bayangan 1024 desktop, 512 sentuh/klasik, kerucut volumetrik), 344 tes
- Polish v60: asap, kehangatan tepi layar, dan bisikan mengikuti variabel nurani dan keyakinan lewat conscienceTone, tanpa angka di layar, 348 tes
- Polish v61: peta jejak pilihan 27 ending di galeri, diturunkan dari syarat endings.json, cabang terkunci disamarkan, 356 tes
- Polish v62: alur save/load dipindah ke src/game/saveFlow.ts dengan dependensi yang bisa diganti dan delapan tes unit, main.ts turun 65 baris, 364 tes
- Polish v63: builder scene menerima cuplikan cerita; foto keluarga jatuh di rumah sesudah konfrontasi dini, 365 tes
- Polish v64: papan bukti punya deduksi, hubungkan dua petunjuk untuk membuka kesimpulan yang tersimpan di jurnal, 372 tes
- Polish v65: mode demo lomba lewat ?demo=1 (bab dan durasi dari public/data/demo.json, hitung mundur HUD, reset otomatis, tanpa menulis save), 377 tes
- Polish v66: foto bisa menyingkap jejak tersembunyi di dekat anchor scene (10 jejak di 4 scene), tercatat di jurnal, 384 tes
- Polish v67: logo baru (lentera dengan asap tanda tanya) menggantikan lilin di seluruh aset merek, ikon PWA, favicon, og-image, dan gerbang awal, 384 tes
- Polish v68: logo tampil di gerbang, layar muat, peringatan konten, dan menu; favicon lentera di tile gelap; versi disuntik dari package.json (satu sumber)
- Bab B24 dengan puzzle radio Morse dan keypad telepon, dilengkapi ending 15
- Layar Muat bisa mengimpor save tervalidasi, dan HUD memiliki tombol Pengaturan cepat
- Bab B23 dengan rekaman echo yang diputar lewat tab Rekaman di ponsel, efek persepsi keyakinan rendah, dan dua ending baru
- New Game Plus dari menu utama membawa variabel, echo, dan ending yang sudah terbuka
- Bab B21 dengan scene `lorong_bayang` dan mekanik bayang pengikut lewat op `startChase` dan `stopChase`, otomatis nonaktif pada Mode Naratif dan Horor Lembut
- Bab B22 dengan patroli, meter deteksi, zona sembunyi, dan pilihan dialog terkunci yang menampilkan alasan
- Crafting resep dari `public/data/recipes.json` lewat panel Rakit di inventaris
- Sistem Jejak Silang (echo), ponsel masuk panggilan, jurnal clue, dan papan petunjuk dengan penarikan kartu
- Variabel sesuai GDD: nurani 0 sampai 4, empati 0 sampai 3, investigasi 0 sampai 7 (dihitung dari poin clue, clue bonus bernilai 0), keyakinan 0 sampai 9, percaya Dimas, dan flag percabangan
- 12 tipe puzzle: dial laci (B4), struk robek (B13), kalender dinding (B13), papan petunjuk (B18), jalan berputar (B19), timing cincin (B20), Morse dan keypad (B24), cermin (B25), ketukan (B26), roda sandi (B27), dan kabel (B28). Semua punya tombol Bantuan dan Lewati
- Tombol Bantuan terkunci selama dua menit pertama, sesuai GDD
- Simpan IndexedDB: tiga slot manual, autosave, dan checkpoint; pengaturan di localStorage; pencapaian di profil global
- Pencapaian global: "Detektif" (semua puzzle tanpa Lewati), "Gema Pertama", "Tangan Terampil", dan "Saksi Bisu", lengkap dengan notifikasi dan tampilan di Galeri Ending
- Pilih Babak dari menu utama untuk mengulang babak yang sudah terbuka
- Ringkasan Hari menampilkan jumlah poin clue dan daftar clue yang terlewat
- Terjemahan penuh ID/EN, seluruh teks diambil dari i18n, tidak ada teks keras di kode (diaudit 145 rujukan `t()` di kode, 357 kunci locale id/en yang simetris)
- Gaya PS1: vertex snapping, dithering, kuantisasi warna, kabut, dan gerak snap; resolusi internal diatur di Pengaturan (bawaan seukuran tampilan), mode Remaster menambah SMAA, ACES, dan bayangan senter
- Desktop dan mobile controls, layar peringatan konten, manifest PWA
- Penanda interaksi 3 bentuk (npc di atas kepala, wall bersayap, ground chevron + pilar), dibedakan lewat geometri/tekstur bukan warna
- Bundle game tunda-muat: halaman awal hanya cangkang ±10 KB, chunk game diimpor dinamis sesudah tombol MULAI
- Regresi visual di CI: 12 view kanvas dibanding baseline JPEG (ambang 1,5%, dapur dan balai 4%)
- Audio rekaman bebas lisensi (Mixkit Sound Effects) untuk 33 kunci suara, dengan sintesis prosedural sebagai fallback offline; musik trek sepenuhnya sintesis. Boot hanya memuat 8 SFX kecil; ambience, musik, dan SFX tiap bab diminta `loadChapter` via `ensureAudio` di latar

## Aset dan lisensi

- SFX dan ambience di `public/assets/audio` diambil dari [Mixkit](https://mixkit.co) di bawah Mixkit Sound Effects Free License: bebas dipakai, tanpa atribusi wajib. Musik latar tidak memakai rekaman: Mixkit Stock Music secara eksplisit melarang pemakaian di video game, jadi `music_trek_*` dimainkan oleh sintesis prosedural `audio.ts`
- Pemetaan kunci suara ke ID Mixkit beserta langkah pemrosesan (loudnorm, crossfade loop) tercatat di `tools/_build-audio.ps1`, jadi bisa diunduh ulang kapan saja
- `AudioManager` memuat rekaman itu ke buffer dengan kunci yang sama milik resep sintesis, sehingga pemanggilan yang ada tidak perlu diubah; bila unduhan gagal, permainan tetap berjalan memakai sintesis
- Kode berada di bawah Lisensi MIT; lihat `../LICENSE`

## Penyimpangan dan pekerjaan yang belum ada

- Tidak ada file audio per babak. 33 rekaman umum dipakai lintas babak, dimuat malas per bab di latar; sintesis prosedural dipakai untuk musik dan sebagai fallback bila unduhan gagal atau belum tiba
- Aset 3D dan tekstur eksternal berlisensi CC0 ada di `public/assets/external/` (model KayKit dan tekstur Poly Haven), semuanya tercatat di `public/data/asset-ledger.json` dan divalidasi CI; folder `assets/audio/` hanya berisi audio Mixkit. Font eksternal belum dipakai, UI memakai font sistem monospace
- Ikon PWA lengkap: `favicon-32.png` + `favicon.ico` (16/32/48), PNG 192 dan 512 untuk purpose any maupun maskable, Apple touch icon 180 px, serta `og-image.png` 1200x630 untuk pratinjau tautan. Sumber gambar di folder `brand/` pada repo root (`Main@2x.png` adalah master)
- Konfirmasi dan pilihan destruktif memakai dialog dalam game (`confirmAction`), bukan dialog bawaan browser
- Pencapaian global memakai profil localStorage, belum tersinkron antar perangkat

## Audit dan pengujian

- `npm run audit` menjalankan seluruh suite validator dalam satu perintah: referensi konten & posisi prop (`validate-content`), kunci teks id/en (`validate-locales`), jalur keluar bab (`verify-keluar`, `audit-keluar`), jalur `chapterEnd` tiap bab (`audit-chapter-exit`), objektif yang bisa mundur (`audit-objective-guards`), dan siklus dialog (`scan-dialog-loops`)
- `tools/validate-locales.mjs` memastikan setiap kunci `text`/`prompt`/`label` di naskah tersedia di bahasa Indonesia dan Inggris, serta kedua bahasa saling simetris, tidak ada kunci mentah yang tampil di layar
- `tools/audit-objective-guards.mjs` melaporkan operasi `objective` tanpa syarat `if` pada jalur yang bisa diulang pemain; ScriptRunner menolak id yang sudah digantikan supaya objektif maju terus
- `tools/auto-play.js` adalah harness smoke-test tanpa pointer: memajukan simulasi sendiri, membuka dialog/puzzle, dan kini mengingat pemakaian interaktif per cakupan bab+objektif. Salin ke `dist/tools/` kalau diuji terhadap build
- `npm test` menjalankan 322 unit test Vitest (state, settings, events, endings, endingsProfile, engine, audio keys, jadwal, crafting, stealth, echo, achievements, chapter, journal, phone, chase, tension, i18n, save, dialogue, interaction, ambience, paths, audio, input, particles, camera, lighting, textures, scenes, postprocess); `npm run test:coverage` melaporkan coverage modul inti dengan ambang baris 96 persen
- `tools/visual-regression.mjs` memfoto 12 view kanvas dan membandingkannya dengan baseline JPEG memakai pixelmatch; `UPDATE_BASELINE=1` menulis ulang baseline bila perubahan visual disengaja, `VISUAL_ONLY=<berkas>` membatasi pada satu view
- `npm run lighthouse` menguji skor kategori + bobot byte terhadap budget (`LH_RUNS=3` di CI)
- `tools/screenshot-sink.cjs` menerima screenshot in-page (POST base64 ke port 8099) untuk dokumentasi visual
