/**
 * Rekap "Sebelumnya" saat pemain menekan Lanjutkan pada save yang sudah lama
 * tidak dimainkan: objektif terakhir dan tiga petunjuk jurnal terbaru.
 *
 * Payload save adalah superset SaveData (lihat buildSaveData): `scriptRunner`
 * menyimpan teks objektif dan `journal` menyimpan catatan yang teksnya sudah
 * dilokalkan saat ditulis. Modul murni supaya bisa diuji di environment node.
 */

export interface ContinueRecap {
  objective: string;
  notes: string[];
}

/** Usia save minimal agar rekap tampil: kembali esok hari, bukan tiap muat. */
export const RECAP_MIN_AGE_MS = 6 * 60 * 60 * 1000;

/**
 * Bangun rekap dari payload save mentah. Null bila save masih baru, tidak
 * punya waktu simpan yang valid, atau tidak berisi objektif maupun catatan.
 */
export function buildContinueRecap(
  save: Record<string, unknown>,
  now: number,
  minAgeMs = RECAP_MIN_AGE_MS
): ContinueRecap | null {
  const savedAt = typeof save.savedAt === 'number'
    ? save.savedAt
    : Date.parse(String(save.createdAt ?? ''));
  if (!Number.isFinite(savedAt) || now - savedAt < minAgeMs) return null;

  const runner = save.scriptRunner as { objectiveText?: unknown } | undefined;
  const objective = typeof runner?.objectiveText === 'string' ? runner.objectiveText.trim() : '';

  const journal = save.journal as { notes?: unknown } | undefined;
  const notes = Array.isArray(journal?.notes)
    ? journal.notes
        .map(note => (
          note && typeof note === 'object' && typeof (note as { text?: unknown }).text === 'string'
            ? (note as { text: string }).text
            : ''
        ))
        .filter(text => text !== '')
        .slice(-3)
    : [];

  if (!objective && notes.length === 0) return null;
  return { objective, notes };
}
