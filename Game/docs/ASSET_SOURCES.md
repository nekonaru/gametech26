# Sumber Aset Eksternal

Semua aset di `public/assets/external/` wajib punya entri di
`public/data/asset-ledger.json`. Validator konten menolak berkas tanpa
entri, lisensi di luar allowlist, atau hash yang berubah.

Lisensi yang diizinkan: `CC0-1.0`, `CC-BY-3.0`, `CC-BY-4.0`, `OFL-1.1`, `MIT`.
Lisensi share alike, non komersial, dan store tanpa hak redistribusi ditolak
karena repo ini publik dan `dist/` ikut dikomit.

| Berkas | Sumber | Lisensi |
|--------|--------|---------|
| `models/kaykit_rogue_hooded.glb` | KayKit Adventurers Character Pack 1.0 (GitHub), animasi dipangkas | CC0-1.0 |
| `textures/wood_planks_diff_512.jpg` | Poly Haven `wood_planks` 1K, diperkecil ke 512 px | CC0-1.0 |
| `textures/wood_planks_nor_gl_512.jpg` | Poly Haven `wood_planks` 1K, diperkecil ke 512 px | CC0-1.0 |
| `textures/wood_planks_rough_512.jpg` | Poly Haven `wood_planks` 1K, diperkecil ke 512 px | CC0-1.0 |
| `textures/concrete_diff_512.jpg` | Poly Haven `concrete_floor_02` 1K, diperkecil ke 512 px | CC0-1.0 |
| `textures/concrete_nor_gl_512.jpg` | Poly Haven `concrete_floor_02` 1K, diperkecil ke 512 px | CC0-1.0 |
| `textures/concrete_rough_512.jpg` | Poly Haven `concrete_floor_02` 1K, diperkecil ke 512 px | CC0-1.0 |
| `models/kenney-lounge-sofa.glb` | Kenney Furniture Kit | CC0-1.0 |
| `models/kenney-chair-modern.glb` | Kenney Furniture Kit | CC0-1.0 |
| `models/kenney-lamp-floor.glb` | Kenney Furniture Kit | CC0-1.0 |
| `models/kenney-bookcase-open.glb` | Kenney Furniture Kit | CC0-1.0 |

Detail hash, penulis, dan modifikasi ada di ledger JSON. Kredit CC BY, bila
kelak ada, ditambahkan ke kolom `attribution` pada ledger dan ditampilkan di
layar Kredit game.

## Audio

- `public/assets/audio/` berisi 32 rekaman SFX dan ambience dari Mixkit Sound
  Effects (Mixkit Sound Effects Free License, tanpa atribusi wajib).
  `bara_jauh` memakai berkas yang sama dengan `distant_glow` (byte identik).
- Musik latar (`music_trek_*`) memakai sintesis prosedural di `audio.ts`. Tiga
  rekaman Stock Music Mixkit dihapus karena halaman lisensi resmi Mixkit
  menyatakan musiknya tidak boleh dipakai di video game.
- Teks lengkap lisensi SFX Mixkit belum berhasil diambil otomatis; konfirmasi
  ulang di https://mixkit.co/license/ sebelum distribusi komersial.
