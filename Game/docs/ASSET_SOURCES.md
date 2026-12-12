# Sumber Aset Eksternal

Semua aset di `public/assets/external/` wajib punya entri di
`public/data/asset-ledger.json`. Validator konten menolak berkas tanpa
entri, lisensi di luar allowlist, atau hash yang berubah.

Lisensi yang diizinkan: `CC0-1.0`, `CC-BY-3.0`, `CC-BY-4.0`, `OFL-1.1`, `MIT`.
Lisensi share alike, non komersial, dan store tanpa hak redistribusi ditolak
karena repo ini publik dan `dist/` ikut dikomit.

| Berkas | Sumber | Lisensi |
|--------|--------|---------|
| `models/kaykit_rogue_hooded.glb` | KayKit Adventurers Character Pack 1.0 (GitHub) | CC0-1.0 |
| `textures/wood_planks_diff_1k.jpg` | Poly Haven `wood_planks` 1K | CC0-1.0 |
| `textures/wood_planks_nor_gl_1k.jpg` | Poly Haven `wood_planks` 1K | CC0-1.0 |
| `textures/wood_planks_rough_1k.jpg` | Poly Haven `wood_planks` 1K | CC0-1.0 |
| `textures/concrete_diff_1k.jpg` | Poly Haven `concrete_floor_02` 1K | CC0-1.0 |
| `textures/concrete_nor_gl_1k.jpg` | Poly Haven `concrete_floor_02` 1K | CC0-1.0 |
| `textures/concrete_rough_1k.jpg` | Poly Haven `concrete_floor_02` 1K | CC0-1.0 |
| `models/kenney-lounge-sofa.glb` | Kenney Furniture Kit | CC0-1.0 |
| `models/kenney-chair-modern.glb` | Kenney Furniture Kit | CC0-1.0 |
| `models/kenney-lamp-floor.glb` | Kenney Furniture Kit | CC0-1.0 |
| `models/kenney-bookcase-open.glb` | Kenney Furniture Kit | CC0-1.0 |

Detail hash, penulis, dan modifikasi ada di ledger JSON. Kredit CC BY, bila
kelak ada, ditambahkan ke kolom `attribution` pada ledger dan ditampilkan di
layar Kredit game.
