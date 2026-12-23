/**
 * Registri builder scene. Isi tiap scene tinggal di folder builders/
 * (rumah, hutan, desa, interior) dan helper bersama di shared.ts,
 * sehingga berkas ini hanya memetakan id scene ke fungsinya.
 */
import { buildRumah } from './builders/rumah.js';
import { buildForest, buildTepiHutan, buildHutanBerputar, buildHutanApi } from './builders/hutan.js';
import { buildJalan, buildLadang, buildPasar, buildProyek, buildTerminal } from './builders/desa.js';
import { buildKedai, buildBus, buildWarung, buildGubuk, buildBalai, buildMimpi, buildPenjara } from './builders/interior.js';
import { Kit } from './kit.js';
import type { StoryView } from './storyView.js';
// Permukaan lama tetap sama: semua fungsi builder masih bisa diimpor lewat
// barrel scenes.ts seperti sebelum dipecah.
export * from './builders/shared.js';
export * from './builders/rumah.js';
export * from './builders/hutan.js';
export * from './builders/desa.js';
export * from './builders/interior.js';

export const builders: Record<string, (kit: Kit, story: StoryView) => void> = {
  rumah_dimas: buildRumah,
  kedai_kopi: buildKedai,
  bus: buildBus,
  warung_mak_yah: buildWarung,
  gubuk_briefing: buildGubuk,
  hutan_kecil: (kit) => buildForest(kit, 26),
  jalan_desa: buildJalan,
  // Lorong bayang memakai rupa jalan desa yang sama, tapi spawn, pencahayaan,
  // dan penanda milik bab b21 membuatnya terbaca sebagai tempat tersendiri.
  lorong_bayang: buildJalan,
  ladang_joy: buildLadang,
  ladang_joy_pondok: buildLadang,
  balai_desa: buildBalai,
  tepi_hutan: buildTepiHutan,
  hutan_berputar: buildHutanBerputar,
  hutan_api: buildHutanApi,
  pasar: buildPasar,
  proyek: buildProyek,
  terminal: buildTerminal,
  mimpi: buildMimpi,
  penjara: buildPenjara
};

