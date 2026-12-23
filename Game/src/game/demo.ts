/**
 * Mode demo / lomba: potongan bab dan batas waktu dari public/data/demo.json.
 *
 * Modul murni (parsing dan format waktu) supaya bisa diuji di environment node;
 * integrasi layar dan timer ada di Game.
 */

export interface DemoConfig {
  /** Id bab yang dimainkan, mis. "b01". */
  chapter: string;
  /** Batas waktu demo dalam menit, 1..120. */
  minutes: number;
}

export const DEFAULT_DEMO: DemoConfig = { chapter: 'b01', minutes: 10 };

/**
 * Baca konfigurasi demo dengan cadangan aman: bab harus id sederhana dan
 * menit angka wajar, jadi berkas rusak tidak membuat demo tanpa batas.
 */
export function parseDemoConfig(raw: unknown): DemoConfig {
  const item = (raw ?? {}) as Record<string, unknown>;
  const chapter = typeof item.chapter === 'string' && /^[a-z0-9_-]{1,32}$/i.test(item.chapter)
    ? item.chapter
    : DEFAULT_DEMO.chapter;
  const minutes = typeof item.minutes === 'number' && Number.isFinite(item.minutes)
    ? Math.min(120, Math.max(1, Math.round(item.minutes)))
    : DEFAULT_DEMO.minutes;
  return { chapter, minutes };
}

/** Hitung mundur mm:ss, tidak pernah negatif. */
export function formatCountdown(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
