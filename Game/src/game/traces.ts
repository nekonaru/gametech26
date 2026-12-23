/**
 * Jejak foto: detail kecil di scene yang hanya tercatat saat pemain memotret
 * dari jarak dekat dan menghadap ke arahnya. Jejak adalah pengamatan dari
 * properti yang memang ada, bukan fakta plot baru, dan disimpan sebagai
 * catatan jurnal supaya bertahan sesudah reload.
 *
 * Modul murni (pencarian dan normalisasi data) supaya bisa diuji di node.
 */
import { assetUrl } from '../core/paths.js';

export interface PhotoTrace {
  id: string;
  /** Id scene tempat jejak ini bisa difoto, mis. "rumah_dimas". */
  scene: string;
  /** Nama anchor scene yang jadi titik bidik. */
  anchor: string;
  textId: string;
  textEn: string;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Jarak maksimum kamera ke anchor saat memotret (meter). */
export const TRACE_MAX_DIST = 4;
/** cos 45 derajat: anchor harus berada di kerucut pandangan. */
export const TRACE_MIN_DOT = 0.7;

/**
 * Jejak terdekat yang masuk kerucut pandangan, atau null. Dipilih yang
 * paling tepat di tengah pandangan bila beberapa memenuhi syarat.
 */
export function findPhotoTrace(
  traces: PhotoTrace[],
  sceneId: string,
  anchors: Record<string, [number, number, number]>,
  camera: Vec3,
  forward: Vec3
): PhotoTrace | null {
  const len = Math.hypot(forward.x, forward.y, forward.z) || 1;
  const fx = forward.x / len;
  const fy = forward.y / len;
  const fz = forward.z / len;
  let best: { trace: PhotoTrace; score: number } | null = null;

  for (const trace of traces) {
    if (trace.scene !== sceneId) continue;
    const anchor = anchors[trace.anchor];
    if (!anchor) continue;
    const dx = anchor[0] - camera.x;
    const dy = anchor[1] - camera.y;
    const dz = anchor[2] - camera.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > TRACE_MAX_DIST || dist < 0.05) continue;
    const dot = (dx * fx + dy * fy + dz * fz) / dist;
    if (dot < TRACE_MIN_DOT) continue;
    // Tengah pandangan dulu, jarak dekat sebagai penentu kedua.
    const score = dot - dist / 100;
    if (!best || score > best.score) best = { trace, score };
  }
  return best?.trace ?? null;
}

/** Baca katalog jejak dari public/data/traces.json. */
export async function loadPhotoTraces(): Promise<PhotoTrace[]> {
  try {
    const response = await fetch(assetUrl('data/traces.json'));
    if (!response.ok) return [];
    const payload = await response.json() as { traces?: unknown };
    if (!Array.isArray(payload.traces)) return [];
    return payload.traces
      .map(item => {
        const raw = (item ?? {}) as Record<string, unknown>;
        return {
          id: String(raw.id ?? ''),
          scene: String(raw.scene ?? ''),
          anchor: String(raw.anchor ?? ''),
          textId: String(raw.textId ?? raw.text_id ?? ''),
          textEn: String(raw.textEn ?? raw.text_en ?? '')
        };
      })
      .filter(trace => trace.id !== '' && trace.scene !== '' && trace.anchor !== '');
  } catch {
    return [];
  }
}
