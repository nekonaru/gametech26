/**
 * Cermin nurani: menerjemahkan variabel cerita `nurani` (0..4) dan
 * `keyakinan` (0..9) menjadi nuansa atmosfer tanpa satu angka pun di layar.
 *
 * Tiga saluran halus: ketebalan kabut/asap, kehangatan tepi layar, dan
 * kekuatan lapisan bisikan. Nilai bawaan (0, 0) sengaja tidak ekstrem supaya
 * permainan awal tetap terbaca, lalu bergeser pelan seiring keputusan pemain.
 *
 * Modul murni supaya bisa diuji di environment node.
 */

export interface ConscienceTone {
  /** Pengali opasitas kabut/asap, 0..2 (1 = lebih tipis, 2 = paling pekat). */
  smoke: number;
  /** Kehangatan tepi layar, 0..1 (0 dingin keabu-abuan, 1 hangat bara). */
  warmth: number;
  /** Pengali volume bisikan, 0..2 (1 = bawaan). */
  whisper: number;
}

const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

/** Normalisasi variabel cerita ke 0..1 memakai batas di vars.json. */
export function conscienceTone(nurani: number, keyakinan: number): ConscienceTone {
  const n = clamp01(nurani / 4);
  const k = clamp01(keyakinan / 9);
  return {
    // Nurani gelap menebalkan asap; nurani terang menjernihkannya.
    smoke: 0.85 + 0.5 * (1 - n) + 0.15 * k,
    // Tepi layar menghangat saat nurani dan keyakinan bertumbuh.
    warmth: 0.25 + 0.5 * n + 0.25 * k,
    // Bisikan menguat saat nurani rendah atau keyakinan tinggi.
    whisper: 0.9 + 0.4 * (1 - n) + 0.3 * k
  };
}
