/**
 * Takarir suara: teks pendek untuk suara yang membawa informasi gameplay
 * (langkah patrol, bisikan, telepon) plus penunjuk arah relatif kamera.
 *
 * Modul ini murni: tidak menyentuh DOM maupun AudioManager, supaya pemetaan
 * key dan matematika arah bisa diuji di environment node.
 */

export type CaptionDirection = 'front' | 'back' | 'left' | 'right';

/**
 * Key audio yang penting untuk dimengerti pemain tuli atau bermain tanpa
 * suara -> kunci locale takarir. Key lain sengaja tidak ditakarirkan supaya
 * layar tidak penuh oleh suara hiasan.
 */
const CAPTION_KEYS: Record<string, string> = {
  footstep: 'caption.footstep',
  langkah_kering: 'caption.footstep',
  footstep_wet: 'caption.footstep',
  run_fast: 'caption.footstep',
  whisper: 'caption.whisper',
  whisper_wind: 'caption.whisper',
  phone_ring: 'caption.phone',
  dog_bark: 'caption.dog',
  static: 'caption.static',
  radio_berita: 'caption.radio',
  heartbeat: 'caption.heartbeat',
  satwa_kabur: 'caption.animal'
};

/** Kunci locale takarir untuk key audio, atau null bila suara itu hiasan. */
export function captionKeyFor(audioKey: string): string | null {
  return CAPTION_KEYS[audioKey] ?? null;
}

/**
 * Arah suara relatif terhadap pandangan kamera di bidang XZ.
 *
 * `forward` adalah arah kamera dan `toSound` vektor kamera ke sumber suara;
 * keduanya tidak perlu dinormalisasi karena hanya sudut di antara keduanya
 * yang dipakai. Konvensi three.js (y ke atas): sudut positif berarti sumber
 * di sebelah kanan pandangan.
 */
export function captionDirection(
  forward: { x: number; z: number },
  toSound: { x: number; z: number }
): CaptionDirection {
  const cross = forward.x * toSound.z - forward.z * toSound.x;
  const dot = forward.x * toSound.x + forward.z * toSound.z;
  const angle = Math.atan2(cross, dot);
  if (Math.abs(angle) <= Math.PI / 4) return 'front';
  if (Math.abs(angle) >= (3 * Math.PI) / 4) return 'back';
  return angle > 0 ? 'right' : 'left';
}
