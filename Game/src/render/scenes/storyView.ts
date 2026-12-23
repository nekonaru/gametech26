/**
 * Potret variabel cerita untuk builder scene.
 *
 * Builder tetap murni render: mereka tidak mengimpor gameState, cukup menerima
 * cuplikan kecil ini dari Game saat scene dibangun. Dengan begitu ruang yang
 * dikunjungi ulang bisa berubah sesuai keputusan pemain (foto yang jatuh,
 * barang yang hilang) tanpa mengubah naskah atau save.
 */
export interface StoryView {
  /** Konfrontasi dini dengan Rudi sudah terjadi (b13). */
  konfrontasiDini: boolean;
  /** Joy sudah ditemui pemain. */
  joyDitemui: boolean;
  /** Poin nurani Dimas 0..4. */
  nurani: number;
  /** Poin keyakinan Raka 0..9. */
  keyakinan: number;
  /** Kepercayaan Dimas pada Raka 0..5. */
  percayaDimas: number;
}

/** Cuplikan netral: dipakai tes dan build sebelum ada keputusan. */
export const DEFAULT_STORY_VIEW: StoryView = {
  konfrontasiDini: false,
  joyDitemui: false,
  nurani: 0,
  keyakinan: 0,
  percayaDimas: 3
};
