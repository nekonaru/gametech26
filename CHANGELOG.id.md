## v68.0.0

Logo kini tampil di tempat yang semestinya, favicon terbaca di 16 px, dan versi diambil dari package.json alih-alih string yang disunting manual.

## Peningkatan

- **Logo di seluruh shell.** Gerbang awal, layar muat, peringatan konten, dan menu utama menampilkan lockup lentera; favicon dan ICO memakai lentera saja di tile gelap membulat supaya tanda terbaca di 16 px.
- **Satu sumber versi.** Vite menyuntik versi package.json ke index.html (%APP_VERSION%) dan bundle (__APP_VERSION__), menggantikan string manual, termasuk v49 yang basi di menu utama.

## v67.0.0

Logo baru: lentera dengan asap melengkung jadi tanda tanya menggantikan lilin di ikon, aset PWA, dan layar awal.

## Peningkatan

- **Master merek baru.** brand/Main@2x.png kini satu-satunya sumber; simbol, varian mono, ikon aplikasi, ikon maskable, lockup bertumpuk, favicon (16/32/48 plus ico), ikon PWA 192/512, Apple touch icon, og-image 1200x630, dan judul transparan untuk gerbang awal dibuat darinya.
- **Terpasang.** Gerbang awal menampilkan logo alih-alih teks biasa, index.html dan manifest menunjuk favicon PNG, dan brand/README.md mendokumentasikan master, palet, serta aturannya.

## v66.0.0

Foto kini bisa menyingkap jejak tersembunyi: memotret dari jarak dekat mencatat detail ke jurnal.

## Peningkatan

- **Investigasi foto.** capturePhoto memeriksa anchor scene saat ini terhadap kamera ketika foto diambil; jejak dalam 4 m dan 45 derajat dari pandangan ditulis sekali ke jurnal dan ditampilkan sebagai toast. public/data/traces.json berisi sepuluh jejak pengamatan di empat scene, dengan teks ID/EN.
- **Tes.** Tujuh tes unit mencakup filter scene, batas jarak dan sudut, pemilihan target terbaik, dan normalisasi loader.

## v65.0.0

Mode demo lomba: ?demo=1 memainkan bab yang dikonfigurasi selama sepuluh menit, menampilkan hitung mundur, dan mengulang otomatis tanpa menyentuh save.

## Peningkatan

- **Paket demo.** public/data/demo.json memilih bab dan durasi (bawaan b01, 10 menit); HUD menampilkan hitung mundur, waktu habis memuat ulang halaman untuk pengunjung berikutnya, dan menyimpan dinonaktifkan supaya sesi lomba tidak menimpa progres asli.
- **Tes.** Lima tes unit mencakup cadangan parsing konfigurasi, batas menit, dan format hitung mundur.

## v64.0.0

Papan bukti kini punya deduksi: hubungkan dua petunjuk untuk membuka kesimpulan, yang tersimpan ke jurnal.

## Peningkatan

- **Papan deduktif.** Papan menampilkan petunjuk pemain di dua pemilih; pasangan yang cocok dari public/data/deductions.json (lima kesimpulan yang bersandar pada teks petunjuk) membuka kesimpulan, sedangkan pasangan salah diberi petunjuk singkat. Kesimpulan yang dibuka ditulis sekali ke jurnal, jadi bertahan sesudah reload.
- **Tes.** Tujuh tes unit mencakup pasangan tak berurutan, tautan ganda, data rusak, normalisasi loader, dan jalur gagal.

## v63.0.0

Ruang yang dikunjungi ulang kini bisa berubah mengikuti cerita: builder scene menerima cuplikan cerita, dan rumah menampilkan foto keluarga yang jatuh sesudah konfrontasi dini.

## Peningkatan

- **Scene sadar cerita.** SceneFactory.build menerima cuplikan StoryView (konfrontasi, Joy, nurani, keyakinan, kepercayaan) dari variabel permainan; builder yang peduli memakainya untuk detail kecil tanpa menyentuh naskah atau save. buildRumah meletakkan foto keluarga tertelungkup di meja bila konfrontasiDini aktif, dengan tes scene yang memastikan variasi itu.

## v62.0.0

Alur save/load pindah dari kelas Game 2900 baris ke modul sendiri yang teruji.

## Peningkatan

- **Modul SaveFlow.** buildSaveData, simpan slot, autosave, dan muat (validasi, deserialize, pulihkan bab) kini di src/game/saveFlow.ts dengan dependensi yang bisa diganti; delapan tes unit mencakup save korup, deserialize gagal, bab gagal dimuat, dan jalur sukses.
- **Game lebih kecil.** main.ts berkurang sekitar 65 baris dan jalur muat masuk gerbang coverage.

## v61.0.0

Galeri ending kini punya peta jejak pilihan: pohon cabang dari syarat asli tiap ending, dengan cabang yang belum terbuka disamarkan.

## Peningkatan

- **Jejak pilihan.** buildChoiceTrail mengelompokkan 27 ending menurut variabel yang benar-benar membedakan mereka (cakupan dulu, lalu jumlah nilai), tidak pernah mengulang key di satu jalur, dan galeri merendernya sebagai pohon bersarang di mana node tanpa ending terbuka tampil samar.
- **Tes.** 8 tes unit mencakup pembelahan, variabel yang tidak ada, determinisme, batas kedalaman, dan penyamaran, total 356 tes.

## v60.0.0

Asap, kehangatan tepi layar, dan volume bisikan kini bergeser mengikuti nilai nurani dan keyakinan cerita, tanpa angka di layar.

## Peningkatan

- **Cermin nurani.** conscienceTone memetakan nurani (0..4) dan keyakinan (0..9) ke skala opasitas kabut, kehangatan vignette, dan volume bisikan; shader vignette mendapat uniform kehangatan dan ambience director hanya menskalakan lapisan bisikan.

## v59.0.0

Senter pemain kini modul sendiri yang teruji, bukan kode pemasangan inline di main.ts.

## Peningkatan

- **Modul senter.** createFlashlight di src/game/flashlight.ts membangun spotlight, setelan bayangan Remaster, dan kerucut volumetrik, dengan tiga tes unit untuk desktop, sentuh, dan mode klasik.

## v58.0.0

Berkas builders scene 1858 baris dipecah per keluarga scene, registrinya tinggal peta pendek.

## Peningkatan

- **Builders dipecah.** Builder rumah, hutan, desa, dan interior kini di src/render/scenes/builders/ (rumah, hutan, desa, interior) dengan helper bersama di shared.ts; ekspor publik lewat scenes.ts tidak berubah.

## v57.0.0

Mesh statis scene digabung per material, memangkas draw call sekitar sepertiga dengan tampilan yang terverifikasi tidak berubah.

## Peningkatan

- **Geometri statis digabung.** SceneFactory menggabungkan mesh opaque anak langsung yang berbagi material, mengecualikan collider, sprite, benda bergerak, dan prop yang bisa diambil di dekat anchor; geometri gabungan memakai transform lokal dan geometri cache asli tetap disimpan.
- **Terukur.** Draw item di 19 scene turun dari 8706 ke 5709 (34 persen), dan regresi visual lulus di 12 view.

## v56.0.0

Melanjutkan save lama kini diawali rekap singkat: objektif terakhir dan tiga catatan jurnal terbaru.

## Peningkatan

- **Rekap Lanjutkan.** Bila save lebih tua dari enam jam, pemuatan scene pertama menampilkan toast "Sebelumnya" berisi objektif dan maksimal tiga catatan terbaru, disusun helper murni (src/game/recap.ts) dengan tes unit.

## v55.0.0

Peta bayangan senter turun ke 512 di perangkat sentuh, menjaga tampilan Remaster tetap ringan di GPU ponsel.

## Peningkatan

- **Bayangan lebih ringan di ponsel.** Resolusi bayangan 1024 hanya di Remaster desktop; perangkat pointer kasar memakai 512.

## v54.0.0

Suara penting kini muncul sebagai takarir dengan penunjuk arah, jadi pemain tuli atau yang bermain tanpa suara tetap tahu ada langkah patrol, bisikan, dan telepon.

## Peningkatan

- **Takarir suara.** AudioManager meneruskan setiap suara yang diputar (key dan posisi spasial) ke pendengar; katalog takarir memetakan suara penting ke teks ID/EN, dan HUD menampilkannya singkat dengan arah relatif kamera.
- **Sakelar dan tes.** Pengaturan Aksesibilitas menambah Takarir Suara (aktif bawaan), matematika arah diuji unit, dan total suite 330 tes.

## v53.0.0

Pembongkaran scene kini di helper yang teruji, jadi jalur dispose yang mencegah pertumbuhan memori GPU antar scene tercakup unit test.

## Peningkatan

- **Pembuangan teruji.** disposeObject3D pindah dari main.ts ke src/render/dispose.ts dengan enam tes: geometri, material, dan tekstur dilepas, sedangkan resource ber-cache dan geometri sprite bersama milik three dipertahankan.
- **Terverifikasi.** Lint, 322 tes, audit konten, dan build lulus.

## v52.0.0

Dua berkas audio yang byte-identik kini satu: bara_jauh memakai distant_glow, menghapus duplikat dari build.

## Peningkatan

- **Satu berkas, dua key.** AUDIO_SAMPLES memetakan bara_jauh ke distant_glow (isi identik), mp3 duplikat dihapus, dan skrip build audio serta ASSET_SOURCES.md mencatat alias itu.

## v51.0.0

Model karakter patrol membuang 74 animasi yang tidak dipakai, memangkas unduhannya dari 3,6 MB ke 390 kB.

## Peningkatan

- **Model karakter lebih kecil.** kaykit_rogue_hooded.glb hanya menyimpan Idle dan Walking_A (dua klip yang diputar game), dipangkas dengan gltf-transform; skin, joint, mesh, dan tekstur tidak berubah dan hash ledger aset diperbarui.
- **Terverifikasi.** Lint, 316 tes, audit konten, build, dan regresi visual lulus.

## v50.0.0

Tekstur eksternal diperkecil ke 512 px, memangkas sekitar 2,5 MB unduhan dengan tampilan PS1 yang sama.

## Peningkatan

- **Tekstur lebih kecil.** Enam JPG Poly Haven kini 512 px (total 336 kB, sebelumnya 2,85 MB), dibuat ulang oleh tools/_resize-textures.mjs; hash ledger aset dan ASSET_SOURCES.md ikut diperbarui.
- **Terverifikasi.** Lint, 316 tes, audit konten, dan build lulus.

## v49.0.0

Kesulitan stealth kini bisa diatur: Cerita, Normal, atau Tegang mengalikan kecepatan meter deteksi patrol tanpa mengubah cabang cerita.

## Peningkatan

- **Setelan tingkat stealth.** Tab aksesibilitas menawarkan kecepatan deteksi Cerita (0,5x), Normal (1x), dan Tegang (1,5x), divalidasi saat muat dan impor sehingga nilai asing kembali ke Normal.
- **Tingkat teruji.** Tes stealth memastikan selisih deteksi per tingkat dan tes settings memastikan sanitasi enum, untuk total 316 tes.

## v48.0.0

Bab yang gagal dimuat kini menanyakan pemain untuk mencoba lagi alih-alih kembali ke menu diam-diam.

## Peningkatan

- **Pemulihan muat bab.** Saat bab gagal dimuat, dialog menawarkan Coba lagi atau Kembali; coba lagi mengulang muat bab yang sama dan kembali membuka menu utama.

## v47.0.0

Impor save kini membiarkan pemain memilih slot tujuan, dan penyimpanan yang diblokir diberitahukan alih-alih membatasi save diam-diam.

## Peningkatan

- **Pemilih slot impor.** Dialog impor mendaftar slot 1 sampai 5 beserta status kosong atau terisi, meminta konfirmasi sebelum menimpa slot terisi, dan tidak lagi selalu menulis ke slot 1.
- **Peringatan storage fallback.** Saat IndexedDB diblokir, permainan menampilkan toast bahwa progres hanya tersimpan di localStorage browser ini.
- **Status fallback teruji.** Tes save memastikan isUsingFallback pada jalur IndexedDB maupun localStorage.

## v46.0.0

Update offline kini aman antar versi, jalur save dan data diperketat, dan deploy hanya mempublikasikan build yang lolos CI.

## Perbaikan bug

- **Cache service worker berversi.** Nama cache membawa hash index.html hasil build, data dan locales memakai network-first, cache lama dibuang saat activate, dan worker baru menunggu sampai pemain diberi tahu versi baru tersedia alih-alih reload di tengah permainan.
- **Kasus tepi save manager.** getAllSaves memvalidasi entri IndexedDB seperti jalur fallback, slot rusak ditandai di layar muat alih-alih hilang, put selesai saat transaksi commit dan menolak saat abort, open IndexedDB yang blocked jatuh ke fallback dengan bersih, dan deserialize gagal membatalkan muat dengan pesan alih-alih melanjutkan dengan state setengah jadi.
- **Deploy menunggu CI.** Workflow Pages kini hanya berjalan setelah workflow CI di main sukses, jadi build merah tidak pernah dipublikasikan.

## Peningkatan

- **Rantai pasok dipin.** Setiap GitHub Action dipin ke SHA commit.
- **Rujukan mati dihapus.** Preconnect Google Fonts dan keluarga PixelFont yang tidak dipakai hilang.
- **Content security policy ditambahkan.** CSP ketat disuntik saat build, dengan hash SHA-256 untuk satu script inline dan tanpa unsafe-inline untuk script.
- **Tiga tes save baru.** Mencakup IndexedDB blocked, abort transaksi, dan penandaan slot rusak, untuk total 314 tes.

## v45.0.0

Blocker rilis dari audit sudah beres: musik tanpa lisensi dihapus, save impor tidak bisa lagi menyuntik HTML, dan server lokal tetap di dalam dist.

## Perbaikan bug

- **Musik tanpa lisensi dihapus.** Mixkit Stock Music tidak diizinkan untuk video game, jadi tiga rekaman musik dihapus dan music_trek_* kini dimainkan lewat sintesis prosedural yang sudah ada.
- **Impor save diperketat.** Save impor dibatasi ukurannya dan divalidasi per field (hari, jam, sudut pandang, array clue dan inventaris, posisi), dan teks slot di-escape sebelum dirender, menutup jalur XSS yang terbukti.
- **Server lokal dikurung.** serve.cjs kini hanya menyajikan dist, menolak path traversal dan URL rusak tanpa crash, dan tidak lagi membocorkan file proyek.
- **Kualitas adaptif mengikuti batas FPS.** Resolusi tidak lagi jatuh ke 240p saat pemain membatasi FPS di 30, dan tangganya direset saat opsi adaptif dimatikan.
- **Boot tetap jalan tanpa Web Audio.** Permainan mulai tanpa suara alih-alih menggantung saat AudioContext tidak tersedia atau diblokir.
- **Ending bertahan global.** Ending yang terbuka kini disimpan di profil di luar slot save, jadi galeri dan New Game Plus bertahan setelah reload dan game baru, dan save lama dimigrasikan saat boot.
- **Pilih Babak tidak lagi menulis save parsial.** Slot chapter-select bisa terpilih tombol Lanjutkan dengan state jurnal dan naskah yang hilang; selectChapter kini hanya memuat bab dan mengandalkan autosave bab.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** endingsProfile.ts bergabung ke gerbang dengan 100 persen terukur, sementara ambang tetap 96 persen baris dan 96 persen fungsi. Coverage terukur 97,95 persen baris dan 97,17 persen fungsi.
- **Lima belas tes baru.** Mencakup keputusan tangga adaptif, init audio tanpa Web Audio, profil ending, dan perilaku save Pilih Babak, untuk total 311 tes.

## v44.0.0

Direktur stealth naik dari cakupan sebagian ke hampir penuh, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Modul terjaga terlemah diperkuat.** stealth.ts kini terukur 98,97 persen baris dan 96 persen fungsi, naik dari 73,33 persen baris, sementara ambang tetap 96 persen baris dan 96 persen fungsi. Coverage terukur 97,93 persen baris dan 97,13 persen fungsi.
- **Alur stealth teruji.** Lima belas tes baru mencakup penanganan gagal muat dan error jaringan, penjaga start untuk patrol tak dikenal dan ganda, tukar karakter KayKit dengan crossfade idle dan walk, penjaga swap, kapsul cadangan saat pemuatan gagal, jepitan radius dan kedaluwarsa noise, langkah kaki spasial, event warned, spotted, dan lost, laju deteksi berlari, berjalan, dan jongkok, pembekuan saat pause dan dialog, radius serta penonaktifan zona sembunyi, pemasangan cincin per scene, penjaga id tak dikenal, pelacakan kerucut pandang, dan dispose template karakter. Total 296 tes.

## v43.0.0

Manajer post-processing bergabung ke gerbang coverage dengan cakupan penuh terukur, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** postprocess.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi terukur, ambang tetap 96 persen baris dan 96 persen fungsi pada ruang lingkup lebih luas, dan coverage terukur 97,17 persen baris dan 96,53 persen fungsi.
- **Alur post-processing teruji.** Sepuluh tes baru mencakup penyiapan pass klasik dan remaster, batas resolusi internal, pengaktifan efek dan kecerahan, penerusan jitter verteks, batas jarak fog linear dan yang diabaikan, render dengan waktu dan tegangan yang dijepit, pergantian scene dan kamera, serta dispose. Total 281 tes.

## v42.0.0

Setiap builder scene kini berjalan di unit test, dan seluruh lapisan scene bergabung ke gerbang coverage dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** Lapisan scenes (builders, kit, props, dynamics, dan factory) kini dihitung ke gerbang dengan 97,00 persen baris terukur, sementara ambang tetap 96 persen baris dan 96 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 97,13 persen baris dan 96,45 persen fungsi.
- **Build scene teruji.** Lima tes baru membangun setiap scene terdaftar lewat factory dengan asersi grup tak kosong, collider, dan batas valid, memverifikasi ruang fallback scene tak dikenal, menjalankan tick dinamis dan update figur pada scene yang dibangun, serta menjalankan animasi pickup dan pembuangan tick. Total 271 tes.

## v41.0.0

Pustaka tekstur prosedural bergabung ke gerbang coverage dengan cakupan penuh terukur, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** textures.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi terukur, sementara ambang tetap 96 persen baris dan 96 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 97,25 persen baris dan 97,36 persen fungsi.
- **Tekstur teruji.** Enam tes baru menghasilkan setiap pola lewat konteks canvas palsu universal dan memverifikasi cache serta setelan tekstur untuk soft dot, gradasi api, diamond, wall diamond, dan berkas cahaya. Total 266 tes.

## v40.0.0

Manajer lighting bergabung ke gerbang coverage dengan cakupan hampir penuh terukur, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** lighting.ts kini dihitung ke gerbang dengan 92,30 persen baris terukur, sementara ambang tetap 96 persen baris dan 96 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 96,83 persen baris dan 97,24 persen fungsi.
- **Alur lighting teruji.** Lima belas tes baru mencakup penyiapan kubah langit dan fog, preset langsung dengan dan tanpa cahaya directional, arah celestial eksplisit, transisi preset dengan interpolasi titik tengah, penjaga preset sama saat transisi, redup satu sisi directional dan point light, siklus kerlipan horor dan pemulihannya, lampu dinamis, refresh fog dari pengaturan, dan dispose. Total 260 tes.

## v39.0.0

Pengontrol kamera FPS bergabung ke gerbang coverage dengan cakupan hampir penuh terukur, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** camera.ts kini dihitung ke gerbang dengan 92,09 persen baris terukur, sementara ambang tetap 96 persen baris dan 96 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 97,21 persen baris dan 97,28 persen fungsi.
- **Alur kamera teruji.** Dua puluh tes baru mencakup rotasi mouse dan sentuh dengan sensitivitas dan invert-Y, gerak dan normalisasi diagonal, kuras dan pulih stamina lari, crouch, gravitasi dan pendaratan, tabrakan dinding dan collider nonaktif, penjepitan batas dunia, pemulihan NaN dan jatuh, langkah kaki dan kick FOV, head bob dan napas, guncangan trauma, animasi pandangan wake dan generik, menghadap target, penjaga teleport, tinggi pemain, dan dispose. Total 245 tes.

## v38.0.0

Sistem partikel bergabung ke gerbang coverage dengan cakupan penuh terukur, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** particles.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi terukur, sementara ambang tetap 96 persen baris dan 96 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 97,20 persen baris dan 97,03 persen fungsi.
- **Alur partikel teruji.** Tujuh tes baru mencakup pembuatan partikel standar dan gerak lifetime, lahir ulang loop dan tenggelam tanpa loop, naik dan lahir ulang kabut dengan pemulihan alpha, gerak dan lahir ulang bara, jatuh dan putaran hujan, serta pencatatan remove, visibilitas, dan dispose. Total 225 tes.

## v37.0.0

Manajer input bergabung ke gerbang coverage dengan cakupan hampir penuh terukur, dan kedua ambang naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** input.ts kini dihitung ke gerbang dengan 99,17 persen baris terukur, dan ambang naik ke 96 persen baris dan 96 persen fungsi. Coverage terukur 96,94 persen baris dan 96,93 persen fungsi.
- **Alur input teruji.** Dua puluh satu tes baru mencakup pemetaan tombol dan deteksi tepi, latch lari sekali tekan, rebind tombol yang sedang dipegang, permintaan dan penolakan pointer lock, sumbu dan tombol gamepad dengan lepas saat cabut, joystick dan menoleh dua jari dengan tap-untuk-interaksi, lepas saat blur dan visibilitas, pengaktifan look, vektor gerak, langganan, dan dispose. Total 218 tes.

## v36.0.0

Manajer audio bergabung ke gerbang coverage lewat konteks WebAudio palsu, dan ambang baris naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** audio.ts kini dihitung ke gerbang dengan 99,75 persen baris terukur, dan ambang baris naik ke 95 persen sementara fungsi tetap 95 persen pada ruang lingkup lebih luas. Coverage terukur 96,31 persen baris dan 96,54 persen fungsi.
- **Alur audio teruji.** Delapan belas tes baru mencakup inisialisasi konteks dan bisu blur, pemuatan rekaman dengan deduplikasi inflight, pemutaran dengan rekaman dan buffer sintesis untuk setiap keluarga resep, panner spasial, penggantian loop, stop fade, penjepitan volume, posisi listener bentuk modern dan legacy, semua tipe suara prosedural, suspend dan resume, serta dispose. Total 197 tes.

## v35.0.0

Helper path aset bergabung ke gerbang coverage, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** paths.ts kini dihitung ke gerbang dengan 100 persen baris terukur, sementara ambang tetap 94 persen baris dan 95 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 95,23 persen baris dan 96,18 persen fungsi.
- **URL aset teruji.** Tiga tes baru mencakup base deployment dengan dan tanpa garis miring akhir serta pembuangan garis miring awal pada path aset. Total 179 tes.

## v34.0.0

Direktur ambience bergabung ke gerbang coverage dengan cakupan penuh terukur, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** ambience.ts kini dihitung ke gerbang dengan 100 persen baris, cabang, dan fungsi terukur, sementara ambang tetap 94 persen baris dan 95 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 95,22 persen baris dan 96,16 persen fungsi.
- **Alur ambience teruji.** Tujuh tes baru mencakup pembekuan saat quiet dan dokumen tersembunyi, waktu dan pemilihan suara jauh pertama, penanganan tegangan NaN, penjadwalan gemuruh dan jepitannya saat tegangan rendah, serta awal, jarak, volume tegangan maksimum, dan mati detak di bawah 0,45. Total 176 tes.

## v33.0.0

Manajer interaksi bergabung ke gerbang coverage dengan cakupan baris penuh terukur, dengan ambang tetap pada ruang lingkup lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** interaction.ts kini dihitung ke gerbang dengan 100 persen baris terukur, sementara ambang tetap 94 persen baris dan 95 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 95,11 persen baris dan 96,14 persen fungsi.
- **Alur interaksi teruji.** Sepuluh tes baru mencakup pemilihan target arah kamera, penyaringan kondisi, jarak, dan kerucut pandang, oklusi oleh geometri dunia dan collider nonaktif, pembaruan goal dan prompt dinamis, konsumsi sekali pakai, penjaga dialog dan rantai sibuk, serta registrasi lewat event. Total 169 tes.

## v32.0.0

Manajer dialog bergabung ke gerbang coverage dengan cakupan penuh terukur, dan ambang baris naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** dialogue.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi terukur, dan ambang baris naik ke 94 persen sementara fungsi tetap 95 persen pada ruang lingkup yang lebih luas. Coverage terukur 94,70 persen baris dan 96,24 persen fungsi.
- **Alur dialog teruji.** Sepuluh tes baru mencakup progres dan penyelesaian ketikan, lanjut-untuk-lompati, riwayat showText dan resolusi promise, emisi dan resolusi pilihan, pembersihan akhir dialog, pengaturan kecepatan teks, dan teks kosong. Total 159 tes.

## v31.0.0

Manajer simpan bergabung ke gerbang coverage lewat IndexedDB palsu dan fallback localStorage, dengan ambang tetap pada ruang lebih luas.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** save.ts kini dihitung ke gerbang dengan 100 persen baris terukur, sementara ambang tetap 93 persen baris dan 95 persen fungsi pada ruang lingkup lebih luas. Coverage terukur 94,36 persen baris dan 95,98 persen fungsi.
- **Alur simpan teruji.** Sebelas tes baru mencakup simpan slot dan pilihan lanjutkan, penolakan save tanpa bab, entri fallback korup, round-trip ekspor dan impor dengan penolakan tamper checksum, validasi struktur termasuk save lama tanpa checksum, penghapusan, autosave, pelacakan playtime idempoten, operasi store IndexedDB dengan penolakan gagal, dan IndexedDB terblokir yang jatuh ke localStorage. Total 149 tes.

## v30.0.0

Pengumpul kunci audio dan manajer lokalisasi bergabung ke gerbang coverage, dan ambang baris naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** audioKeys.ts (sudah bercoverage penuh terukur) dan i18n.ts (100 persen baris terukur) kini dihitung ke gerbang, dan ambang baris naik ke 93 persen sementara fungsi tetap 95 persen pada ruang lingkup yang lebih luas. Coverage terukur 93,65 persen baris dan 95,75 persen fungsi.
- **Alur i18n teruji.** Sembilan tes baru mencakup pemuatan dan cache locale, fallback HTTP dan jaringan, inisialisasi dengan locale bawaan pilihan, registrasi gabung dalam, pergantian locale, kunci hilang dan non-string, interpolasi parameter, dan langganan. Total 138 tes.

## v29.0.0

Direktur tegangan bergabung ke gerbang coverage dengan cakupan penuh terukur, dan kedua ambang naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** tension.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi terukur, dan ambang naik ke 92 persen baris dan 95 persen fungsi. Coverage terukur 93,08 persen baris dan 95,84 persen fungsi.
- **Alur tegangan teruji.** Lima belas tes baru mencakup penjepitan tegangan dan emisi hanya-saat-berubah, tegangan dasar per bab, peluruhan ke lantai, penekanan naratif dan nonaktif, siklus napas, penyaringan kondisi untuk bab, POV, waktu, flag, dan tegangan maksimum, setiap payload execute bawaan, penjagaan jumpscare horor lembut, dan round-trip serialisasi. Total 129 tes.

## v28.0.0

Direktur bayang kejaran bergabung ke gerbang coverage dengan cakupan penuh terukur, dan ambang baris naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** chase.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi terukur, dan ambang baris naik ke 91 persen sementara fungsi tetap 94 persen pada ruang lingkup yang lebih luas. Coverage terukur 92,24 persen baris dan 95,15 persen fungsi.
- **Alur kejaran teruji.** Delapan tes baru mencakup pemblokiran mode naratif dan horor lembut, penjepitan kecepatan, penggantian saat mulai ulang, gerak tanpa melewati pemain, satu kejut kontak dengan cooldown dan kembali ke asal, idempotensi stop, dan dispose. Total 114 tes.

## v27.0.0

Manajer ponsel bergabung ke gerbang coverage dengan cakupan baris penuh, dan gerbang naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** phone.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi terukur, dan ambang naik ke 90 persen baris dan 94 persen fungsi. Coverage terukur 91,75 persen baris dan 95,04 persen fungsi.
- **Alur ponsel teruji.** Sembilan tes baru mencakup pesan dan status terbaca, panggilan masuk yang dijawab dan ditolak melewati timer panggilan, penjagaan senter tanpa barang senter dan drain baterai sampai habis, tuning radio, penjepitan sinyal, pesan jadwal utang dan Rudi, dan round-trip serialisasi. Total 106 tes.

## v26.0.0

Manajer jurnal bergabung ke gerbang coverage dengan cakupan baris penuh, dan gerbang naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** journal.ts kini dihitung ke gerbang dengan 100 persen baris terukur, dan ambang naik ke 89 persen baris dan 93 persen fungsi. Coverage terukur 90,61 persen baris dan 94,24 persen fungsi.
- **Alur jurnal teruji.** Sepuluh tes baru mencakup definisi clue bawaan, event clue ditemukan dan duplikatnya, catatan, pembukaan jurnal dan papan petunjuk, pemuatan definisi fetch dalam dua bentuk payload dengan fallback HTTP dan jaringan, rebuild locale, dan round-trip serialisasi. Total 97 tes.

## v25.0.0

Manajer chapter bergabung ke gerbang coverage dengan cakupan baris penuh, dan gerbang naik lagi.

## Peningkatan

- **Ruang lingkup coverage melebar lagi.** chapter.ts kini dihitung ke gerbang dengan 100 persen baris dan fungsi, dan ambang naik ke 88 persen baris dan 92 persen fungsi. Coverage terukur 89,65 persen baris dan 93,67 persen fungsi.
- **Alur chapter teruji.** Delapan tes baru mencakup event mulai dan selesai bab, membuka bab linear berikutnya, pemilihan bab terkunci dan terbuka, rantai bab berikutnya, sakelar autosave, dan round-trip serialisasi terhadap save lama tanpa flag branch. Total 87 tes.

## v24.0.0

Pendalaman coverage: state dan loader endings bergabung ke modul yang dijaga gerbang, dengan tes yang ditulis untuk menopangnya.

## Peningkatan

- **Ruang lingkup coverage melebar.** state.ts dan endings.ts kini dihitung ke gerbang coverage, dan ambang naik ke 86 persen baris dan 90 persen fungsi. Coverage terukur 88,54 persen baris dan 91,93 persen fungsi.
- **Unit test bertambah.** Enam tes baru mencakup get/set state, echo, playtime dan batas history, plus pemuatan fetch endings, fallback HTTP, pemicu event, dan reset. Total 79 tes.
- **Loader endings teruji.** Jalur sukses fetch, fallback non-OK ke ending built-in, dan pemilihan field data mentah kini benar-benar dijalankan, bukan diasumsikan.

## v23.0.0

Bermain puzzle seret lewat keyboard: kepingan jigsaw, kartu kalender, dan petunjuk evidence kini bisa difokuskan dan ditempatkan tanpa mouse.

## Fitur baru

- **Puzzle seret keyboard.** Kepingan, kartu, petunjuk, slot, dan zona jatuhnya bisa difokuskan sebagai tombol dan diaktifkan dengan Enter atau Spasi, memakai alur klik-untuk-tempatkan yang sudah ada. Zona tanggal dan slot evidence membawa label hari dan kategori.

## v22.0.0

Penyapuan lokalisasi: string Inggris hardcoded terakhir di antarmuka kini mengikuti bahasa terpilih.

## Perbaikan bug

- **Tab Data Pengaturan.** Label dan tombol Ekspor Save, Impor Save, dan Reset Pengaturan kini memakai string locale.
- **Prompt rebind tombol.** Tombol yang sedang mendengarkan kini berbunyi Tekan tombol... dalam bahasa Indonesia, bukan Press key...
- **Tombol puzzle.** Tombol bergerak navigasi dan beraksi timing kini membawa label puzzle.move dan puzzle.act sendiri, bukan berbagi Konfirmasi.
- **Prompt hapus simpan.** String fallback Inggris untuk konfirmasi hapus dihapus demi teks konfirmasi terlokalisasi.

## v21.0.0

Poles kecil ponsel dan Pilih Babak: hapus foto dari penampil, dan lihat progres bab sekilas.

## Fitur baru

- **Hapus foto.** Penampil foto mendapat aksi hapus yang membuang foto saat ini dari foto ponsel tersimpan.
- **Progres bab.** Pilih Babak kini menampilkan berapa bab selesai dari total yang terdaftar.

## v20.0.0

Poles lokalisasi dan ponsel: dropdown Pengaturan kini berbahasa Indonesia penuh, dan foto tersimpan bisa dilihat besar.

## Fitur baru

- **Penampil foto.** Thumbnail foto di tab Kamera ponsel kini berupa tombol yang membuka tampilan besar dengan aksi tutup.

## Peningkatan

- **Label Pengaturan dilokalisasi.** Opsi FPS, sisi joystick, tingkat petunjuk, dan penglihatan warna kini memakai string locale di kedua bahasa, bukan Inggris hardcoded.
- **Tombol foto.** Thumbnail membawa label bernomor dan cincin fokus terlihat.

## v19.0.0

Pembaruan perawatan dependensi: renderer, perkakas build, test runner, dan linter naik ke versi terkini dalam satu kali jalan.

## Peningkatan

- **Dependensi naik.** Three ke 0.187.0 dengan definisi tipe yang selaras, Vite ke 8.4.2, Vitest ke 5.1.2, Lighthouse ke 13.8.0, dan typescript-eslint ke 8.75.0.
- **Ukuran SMAA.** SMAAPass kini menerima ukurannya lewat setSize sesuai three r187, menjaga pass Remaster tetap berukuran sejak konstruksi.

## Perbaikan bug

- **Alt teks foto.** Foto ponsel tersimpan kini membawa label alt bernomor untuk screen reader, bukan alt kosong.

## v18.0.0

Pembersihan nol warning: operasi skrip diketikan penuh, kartu galeri menyusul pilih babak keyboard, dan cache offline naik ke versi 3.

## Fitur baru

- **Galeri keyboard.** Kartu ending terbuka bisa difokuskan dan dibuka dengan Enter atau Spasi, dengan cincin fokus terlihat. Kartu terkunci tetap tidak bisa difokuskan.

## Peningkatan

- **Lint nol warning.** ScriptOperation kini mendeklarasikan field yang dipakai tiap op, sehingga any eksplisit terakhir di basis kode hilang. Eslint melaporkan nol error dan nol warning.
- **Cache offline v3.** Nama cache service worker naik ke asap-cache-v3 supaya entri bab dan audio on-demand yang basi dibuang pada aktivasi berikutnya.

## v17.0.0

Ending cabang kini lengkap: b25alt, b26alt, dan b29alt mengakhiri kisahnya sendiri, menjadikan galeri berisi 27 ending.

## Fitur baru

- **Ending 25 Memutar dari Kedai.** Memutar menjauhi kedai pada b25alt mengakhiri kisah Raka tanpa pintu cermin.
- **Ending 26 Jalan Memutar.** Tinggal di jalan hutan pada b26alt mengakhiri kisah Dimas di dalam hutan kecil.
- **Ending 27 Menunggu di Tepi.** Menunggu di tepi hutan pada b29alt mengakhiri kisah Raka sebelum tengah hari. Setiap bab cabang kini punya ending sendiri.

## v16.0.0

Ending cabang tambahan dan Pilih Babak yang lebih bersahabat: dua ending dari b24alt dan b28alt, penanda sedang dimainkan, dan dukungan keyboard.

## Fitur baru

- **Ending 23 Radio di Gubuk Belakang.** Tinggal bersama radio gubuk pada b24alt mengakhiri kisah Dimas di tengah lagu.
- **Ending 24 Di Ladang Joy.** Tinggal di ladang pada b28alt mengakhiri kisah Dimas di bawah lagu balai. Galeri kini memuat 24 ending.
- **Penanda sedang dimainkan.** Pilih Babak melabeli bab yang sedang berjalan dan menyorot barisnya.
- **Pilih babak keyboard.** Bab terbuka bisa difokuskan dan merespons Enter dan Spasi, dengan cincin fokus terlihat. Bab terkunci tetap tidak bisa difokuskan dengan gemboknya.

## Peningkatan

- **Tes bab.** Tiga unit test kini mencakup ketersediaan pilih babak, penyelesaian, dan penanda current, total 73 tes.

## v15.0.1

Perbaikan pilih babak: bab terkunci kini berikon gembok, bukan terlihat bisa diklik.

## Perbaikan bug

- **Ikon bab terkunci.** Bab yang belum terbuka menampilkan gembok, label Belum terbuka, dan baris yang meredup di Pilih Babak. Bab itu tidak lagi menerima klik, sehingga tidak bisa melempar pemain kembali ke menu utama.
- **Data bab.** Data pilih babak kini membawa flag terbuka eksplisit yang sama dengan penjaga pemilihan (tersedia atau selesai), dicakup dua unit test baru.

## v15.0.0

Paket ending cabang: dua ending baru tersembunyi di bab alternatif, plus perbaikan aksesibilitas viewport.

## Fitur baru

- **Ending 21 Gang Belakang Kedai.** Tinggal di gang belakang pada b27alt mengakhiri kisah Raka tanpa membalas pesan Dimas.
- **Ending 22 Fajar di Tepi Hutan.** Tinggal di tepi hutan pada b30alt mengakhiri kisah Dimas saat fajar. Galeri kini memuat 22 ending.

## Peningkatan

- **Zoom viewport.** Meta viewport tidak lagi memblokir penskalaan pengguna, menghilangkan catatan aksesibilitas Lighthouse terakhir.

## Perbaikan bug

- **Balapan keluar cabang.** Keluar bab cabang kini selesai lewat pilihan dialog, sehingga pilihan ending tidak lagi berlomba dengan chapterEnd yang mengikuti.

## v14.0.0

Paket poles: dua bab cabang lagi melengkapi pola pintu b24 sampai b30, data puzzle diketikan penuh, dan LOD pohon.

## Fitur baru

- **B24ALT Gubuk Belakang Balai.** Pintu balai mendapat pilihan ketiga ke radio gubuk briefing.
- **B25ALT Memutar dari Kedai.** Pintu cermin mendapat pilihan ketiga memutar lewat jalan desa. Total bab kini 41 file JSON.
- **LOD pohon.** Pohon individual menukar dua mahkotanya menjadi satu kerucut di jarak lebih dari 40 meter, collider batang tetap sama.

## Peningkatan

- **Kebersihan lint.** Data puzzle kini berbentuk PuzzleData diketikan, menurunkan warning dari 18 menjadi 1. Sisa satu warning adalah indeks operasi skrip bentuk bebas.

## Perbaikan bug

- **Penjaga field puzzle.** Gambar jigsaw, slot evidence, dan instruksi navigasi kini lewat fallback diketikan, bukan nilai any tak tercek.

## v13.0.0

Paket cabang: tiga bab alternatif baru di balik pilihan pintu b27, b28, dan b30, plus lapisan save diketikan penuh di tempat lain.

## Fitur baru

- **B27ALT Jalan Belakang Warung.** Pintu kedai mendapat pilihan ketiga ke jalan belakang warung Mak Yah.
- **B28ALT Menyeberang Ladang.** Pintu balai mendapat pilihan ketiga menyeberang Ladang Joy menuju tepi hutan.
- **B30ALT Fajar yang Tertunda.** Pulang saat fajar mendapat pilihan berhenti sejenak di tepi hutan. Total bab kini 39 file JSON.

## Peningkatan

- **Kebersihan lint.** Tipe any eksplisit dihapus dari lapisan chapter, journal, phone, tension, endings, state, interaction, dialog, settings, particles, dan script, menurunkan warning dari 55 menjadi 18.

## Perbaikan bug

- **Pemulihan baterai ponsel.** Baterai atau sinyal tersimpan bernilai nol kini pulih sebagai nol, bukan terisi penuh lagi.

## v12.0.0

Penyempurnaan indra: sinkron tempo jalan patrol, nama pembicara berwarna, rak buku Kenney di balai desa, dan gerbang coverage lebih ketat.

## Fitur baru

- **Sinkron tempo jalan.** Animasi jalan patrol mengikuti kecepatan rute dengan skala waktu antar 0,6 dan 1,8.
- **Warna pembicara.** Nama pembicara dialog dan entri riwayat memakai palet hash deterministik yang sama dengan avatar.
- **Rak buku balai.** Rak buku terbuka Kenney dari Furniture Kit CC0 berdiri di dinding belakang balai di samping panel beton.

## Peningkatan

- **Gerbang coverage naik.** Ambang baris kini 83 persen dengan tes dispose stealth, total 70 tes.
- **Kebersihan lint.** Tipe any eksplisit dihapus dari handler utama permainan, menurunkan warning dari 109 menjadi 55.

## Perbaikan bug

- **Fallback ending.** Evaluasi ending saat data ending belum termuat tidak lagi melewatkan objek parsial ke layar ending.

## v11.0.0

Paket indra: pintu bereasing halus, langkah kaki patrol spasial, palet penglihatan warna tambahan, furnitur Kenney, dan gerbang coverage lebih ketat.

## Fitur baru

- **Pintu bereasing.** Pintu berengsel kini berayun dengan easeInOutCubic selama 0,55 detik dan bisa disela di tengah ayunan.
- **Langkah kaki patrol.** Patrol stealth memancarkan langkah spasial mengikuti jarak tempuh dan kedekatan pemain.
- **Palet penglihatan warna.** Palet protanopia dan tritanopia bergabung dengan deuteranopia di Pengaturan Aksesibilitas.
- **Furnitur Kenney.** Sofa lounge, kursi modern, dan lampu lantai dari Furniture Kit CC0 menghiasi sudut kedai kopi.

## Peningkatan

- **Gerbang coverage naik.** Ambang baris kini 82 persen dengan tes kebisingan dan zona sembunyi.
- **Kebersihan lint.** Tipe any eksplisit dihapus dari lapisan save, audio, dialog, ending, dan skrip, menurunkan warning dari 113 menjadi 109.

## Perbaikan bug

- **Sanitasi settings.** Nilai penglihatan warna di luar enum kembali ke normal saat muat dan impor.

## v10.0.0

Paket rasa bermain: stamina lari, ducking musik mengikuti tegangan, LOD patrol, slot simpan lebih informatif, dan gerbang coverage lebih ketat.

## Fitur baru

- **Stamina lari.** Berlari menguras stamina dalam ±6 detik dan pulih saat berjalan, dengan bar HUD yang muncul saat stamina tidak penuh.
- **LOD patrol.** Karakter beranimasi tampil dari dekat dan berganti ke kapsul murah di jarak lebih dari lima belas meter.
- **Detail slot simpan.** Kartu muat kini menampilkan jumlah clue di samping waktu main dan tanggal.

## Peningkatan

- **Ducking musik.** Musik latar meredup seiring tegangan naik, diperiksa empat kali per detik.
- **Gerbang coverage naik.** Ambang baris kini 80 persen dengan tes pemuatan jadwal, crafting, dan data patrol.
- **Kebersihan lint.** Tipe any eksplisit dihapus dari lapisan save, audio, dan skrip, menurunkan warning dari 119 menjadi 113.

## Perbaikan bug

- **Pengetikan slot save.** Parsing slot memakai record bertipe, bukan any.

## v9.0.0

Paket penyempurnaan: precache offline, pencapaian tambahan, avatar dialog, permukaan PBR kedua, dan gerbang kualitas lebih ketat.

## Fitur baru

- **Inti offline.** Service worker memprécache dokumen, locale dasar, dan berkas data kecil saat install, lalu mempertahankan strategi stale while revalidate.
- **Pencapaian tambahan.** Echo pertama, rakit pertama, dan foto pertama kini terbuka dari galeri menu utama.
- **Avatar dialog.** Setiap pembicara mendapat avatar inisial berwana hash di samping namanya.
- **Kurangi gerakan.** Sakelar aksesibilitas baru menenangkan gerak antarmuka dan bob kamera terlepas dari preferensi OS.
- **Panel beton.** Set PBR CC0 Poly Haven kedua mempercantik dinding belakang balai desa.

## Peningkatan

- **Gerbang coverage naik.** Ambang baris kini 75 persen dengan tes pencapaian termasuk.
- **Kebersihan lint.** Tipe any eksplisit dihapus dari lapisan save, audio, dan skrip, menurunkan warning dari 119 menjadi 114.

## Perbaikan bug

- **Sinkronisasi ponsel.** Pesan dan panggilan manager kini mencapai UI ponsel dengan toast untuk pesan baru.
- **Tab ponsel.** Enam tab membungkus menjadi dua baris, bukan menimpa tombol tutup.

## v8.0.0

Paket penguatan: bab cabang, dua belas view regresi visual, gerbang coverage, dan pengetikan inti yang lebih bersih.

## Fitur baru

- **Bab cabang.** B26 dan B29 mendapat rute alternatif lewat B26ALT dan B29ALT, dicapai dari pilihan dialog dan kembali ke alur linear.
- **Gerbang coverage.** CI menjalankan coverage dengan ambang baris dan fungsi untuk modul stealth, crafting, jadwal, echo, events, dan settings.
- **Dua belas view.** Regresi visual kini juga menjaga scene lorong, balai, kedai, jalan, dan penutup.

## Peningkatan

- **Tes unit.** Tiga belas tes baru mencakup jadwal, crafting, deteksi stealth, dan katalog echo dengan fetch yang dimock.
- **Kebersihan lint.** Tipe any eksplisit dihapus dari event bus, i18n, dan lapisan settings, menurunkan warning dari 127 menjadi 119.

## Perbaikan bug

- **Gabungan settings.** Input deep merge kini bertipe record, bukan any, sehingga settings impor tetap tersanitasi.

## v7.0.0

Pembaruan polish: kerucut pandang patrol yang terbaca, rantai Remaster sesungguhnya dengan SMAA dan kerucut volumetrik, rasa kamera, dan cakupan regresi visual lebih luas.

## Fitur baru

- **Kerucut pandang.** Patrol memproyeksikan kerucut tanah yang berubah dari kuning ke merah seiring deteksi naik.
- **Cincin sembunyi.** Zona sembunyi aktif menampilkan cincin berdenyut di scene.
- **Rantai Remaster.** Anti aliasing SMAA dan OutputPass bergabung dengan tone mapping ACES dan bayangan senter yang sudah ada.
- **Kerucut volumetrik.** Kerucut cahaya memudar mengikuti senter di mode Remaster.
- **Enam view regresi.** Scene lorong dan balai bergabung ke baseline visual.

## Peningkatan

- **Rasa kamera.** Hentakan pendaratan dan kick FOV kecil saat berlari diredam bebas framerate.
- **Umpan balik deteksi.** Meter HUD berganti warna pada ambang peringatan dan blip menandai kenaikan setengah jalan.
- **Antrean toast.** Toast tampil satu per satu, bukan bertumpuk.

## Perbaikan bug

- **Hadap patrol.** Karakter berjalan searah hadapnya setelah koreksi yaw 180 derajat yang terverifikasi lewat screenshot.

## v6.0.0

Paket penutup: lima bab baru, tiga puzzle baru, quick time event, kamera ponsel, jadwal, dan sisa polish antarmuka.

## Fitur baru

- **Bab penutup.** Bab b26 sampai b30 menutup arc dengan ending 17 sampai 20 dan fajar terakhir.
- **Tiga puzzle.** Urutan ketukan, pemasangan kabel, dan roda sandi bergabung di layar puzzle.
- **Quick time event.** Op skrip `qte` meminta satu tekanan tombol dalam bilah waktu dan selesai aman saat timeout.
- **Kamera ponsel.** Tab Kamera merekam frame saat ini ke foto simpanan.
- **Jadwal dan pesan.** Jadwal NPC menyapa pemain yang tiba, patrol mematuhi jam aktif, dan `phoneMessage` mengirim pesan masuk.
- **Kualitas adaptif.** Skala resolusi otomatis berbasis FPS menjaga waktu frame tetap stabil di perangkat lemah.
- **Gamepad bisa di-remap.** Tombol interaksi, lari, dan jeda bisa diganti di Pengaturan.
- **Layar Kredit.** Tim dan sumber aset berlisensi terbuka terdaftar dari menu utama.

## Peningkatan

- **Filter galeri.** Ending bisa difilter semua, terbuka, atau terkunci.
- **Pencarian riwayat.** Riwayat dialog bisa dicari berdasarkan pembicara atau teks.
- **Rumput instanced.** Helai rumput bahu jalan digambar sebagai satu instanced draw di scene jalan desa.

## Perbaikan bug

- **Kunci HUD.** Label deteksi dan Pengaturan cepat memakai kunci locale yang benar.

## v5.0.0

Peningkatan visual dengan aset CC0 berlisensi, patrol beranimasi, kualitas Remaster, dan bab cermin baru.

## Fitur baru

- **Patrol beranimasi.** Karakter KayKit dengan klip idle dan jalan menggantikan kapsul patrol, dengan hadap halus dan penyelidikan kebisingan.
- **Kualitas Remaster.** Tingkat tajam opsional menambah tone mapping ACES dan bayangan senter, Klasik PS1 tetap bawaan.
- **Bab cermin.** Bab b25 menambah puzzle cermin, op kebisingan dan persepsi, serta ending 16.
- **Pilot PBR.** Tekstur kayu Poly Haven mempercantik peti di bahu jalan desa.

## Peningkatan

- **Tata kelola aset.** Setiap berkas eksternal tercatat di `asset-ledger.json` berisi lisensi, sumber, dan hash, ditegakkan oleh audit konten.
- **Gerak lebih halus.** Hadap patrol memakai peredaman bebas framerate dan crossfade animasi.

## Perbaikan bug

- **Label HUD.** Deteksi dan Pengaturan cepat kini menampilkan teks terjemahan, bukan kunci mentah.
- **Hadap patrol.** Yaw model karakter dikoreksi agar berjalan searah hadapnya.

## v4.0.0

Pembaruan sistem dengan dua puzzle baru, impor save, Pengaturan cepat, dan pemulihan grafis yang aman.

## Fitur baru

- **Bab kode balai.** Bab b24 menambah puzzle radio Morse dan keypad telepon, serta ending 15.
- **Impor save.** Layar Muat menerima berkas save tervalidasi ke Slot 1.
- **Pengaturan cepat.** Tombol di HUD membuka Pengaturan saat bermain dan kembali ke game saat ditutup.
- **Pemulihan grafis.** Konteks WebGL yang hilang menjeda game dan melanjutkannya dengan aman saat pulih.

## Peningkatan

- **Variasi puzzle.** Layar puzzle kini mendukung delapan tipe dengan aturan Bantuan dan Lewati yang sama.
- **Umpan balik status.** Hasil impor ditampilkan di layar Muat tanpa meninggalkannya.

## Perbaikan bug

- **Jumlah listener.** Tombol Pengaturan cepat memakai satu handler terikat, bukan listener yang menumpuk.

## v3.0.0

Pembaruan naratif dengan rekaman echo, New Game Plus, efek persepsi, dan bab mimpi baru.

## Fitur baru

- **Bab mimpi.** Bab b23 menambah rekaman echo, dua ending, dan tab Rekaman baru di ponsel.
- **New Game Plus.** Selesaikan satu ending untuk membawa variabel, echo, dan ending terbuka ke permainan baru.
- **Persepsi.** Keyakinan rendah mengubah warna dunia dan menambah bisikan jauh, dinonaktifkan oleh setelan aksesibilitas.

## Peningkatan

- **Katalog echo.** Rekaman didefinisikan di `echoes.json` dan divalidasi seperti konten lain.
- **Nilai save.** Jalur permainan baru dan migrasi menjaga konsistensi field state baru.

## Perbaikan bug

- **State menu.** New Game Plus tetap nonaktif sampai satu ending terbuka.

## v2.0.0

Pembaruan pengalaman dan mekanik dengan stealth, crafting, bab baru, dan antarmuka yang lebih jelas.

## Fitur baru

- **Bab stealth.** Bab b22 menambah rute patroli, meter deteksi, zona sembunyi, dan ending 12.
- **Crafting.** Resep dari `recipes.json` bisa dirakit lewat panel baru di inventaris.
- **Pilihan terkunci.** Opsi dialog yang syaratnya belum terpenuhi tetap tampil dengan alasan singkat.
- **Token desain.** Focus ring, token gerak, dan dukungan reduced motion berlaku di seluruh antarmuka.

## Peningkatan

- **Umpan balik deteksi.** HUD menampilkan deteksi dan status sembunyi lewat meter ringkas.
- **Kompatibilitas save.** Save lama mendapat nilai bawaan untuk variabel baru saat dimuat.
- **Interaksi lebih halus.** Tombol punya state aktif dan panel modal memakai animasi masuk yang konsisten.

## Perbaikan bug

- **Identitas dialog.** Pilihan tanpa node tujuan tetap cocok dengan opsi yang benar.
- **Kebersihan listener.** Tombol crafting inventaris memakai satu handler terikat, bukan listener yang menumpuk.

## v1.1.0

Pembaruan konten dan keandalan yang menambah bab baru, mekanik bayang pengikut, dan perbaikan di penyimpanan, input, audio, antarmuka, serta rendering.

## Fitur baru

- **Bab lorong bayang.** Bab b21 menambah scene `lorong_bayang` dan ending 11 dengan dialog Indonesia dan Inggris.
- **Bayang pengikut.** Op skrip `startChase` dan `stopChase` memunculkan bayang yang bereaksi terhadap jarak pemain dan nonaktif di Mode Naratif serta Horor Lembut.
- **Sisi joystick.** Pilihan joystick kiri atau kanan yang tersimpan kini benar-benar mengubah zona kendali sentuh.

## Peningkatan

- **Visual deterministik.** Waktu grain mengikuti delta frame nyata, tick dinamis tidak lagi melewati satu panggilan, dan baseline regresi visual stabil antarjalankan.
- **Loop render lebih ringan.** Kamera, pencahayaan, dan pemeriksaan layar memakai objek scratch atau membatasi baca DOM, dan tekstur bersama tidak dibuang antarscene.
- **Pembongkaran bersih.** Sub-sistem render, listener jendela, dan langganan pengaturan dilepas saat dispose, termasuk listener konteks audio dan global game.
- **Validasi konten lebih aman.** `loadScene` kini mewajibkan id bab yang ada, dan pilihan dialog dengan `onSelect` tanpa node tujuan tetap berjalan.

## Perbaikan bug

- **Penyimpanan.** Kegagalan IndexedDB beralih ke localStorage, dan pemuatan menolak save rusak atau checksum tidak cocok.
- **Input sentuh.** Identifier sentuh terpisah membuat gerak dan menoleh tetap bekerja, dan pengikatan ulang tombol menukar kunci yang bertabrakan.
- **Audio.** Suara prosedural mematuhi opsi spasial dan id sumber unik, serta listener jendela dilepas saat dispose.
- **Ponsel dan antarmuka.** Interval jam ponsel dan listener yang menumpuk dihentikan, listener pengikatan tombol bisa dibatalkan, dan listener skip prologue dilepas saat layar ditutup.
- **Alur skrip.** Rangkaian operasi lama berhenti setelah bab berganti, dan peristiwa tegangan hanya dipancarkan saat nilainya berubah.
