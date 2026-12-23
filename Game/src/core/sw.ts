/**
 * Pendaftaran service worker, hanya untuk build produksi.
 *
 * Di `vite dev` pendaftaran dimatikan: cache akan menyimpan hasil dev-server
 * (module esm mentah, HMR) yang bisa membingungkan pada sesi berikutnya.
 *
 * Path memakai assetUrl sehingga scope SW ikut base deployment: root saat
 * build lokal, /<nama-repo>/ di GitHub Pages.
 *
 * SW baru sengaja dibiarkan menunggu (tidak skipWaiting): pemain diberi tahu
 * versi baru tersedia dan memuat ulang saat siap, bukan reload paksa di
 * tengah permainan.
 */
import { assetUrl } from './paths.js';

let updateReady = false;

/** true bila versi baru sudah terpasang dan menunggu halaman dimuat ulang. */
export function isUpdateReady(): boolean {
  return updateReady;
}

export function registerServiceWorker(onUpdateReady?: () => void): void {
  if (!import.meta.env.PROD) return;
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(assetUrl('sw.js'))
      .then((registration) => {
        const notify = (): void => {
          // Tanpa controller berarti kunjungan pertama: tidak ada "versi baru".
          if (!navigator.serviceWorker.controller || updateReady) return;
          updateReady = true;
          onUpdateReady?.();
        };
        if (registration.waiting) notify();
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          installing?.addEventListener('statechange', () => {
            if (installing.state === 'installed') notify();
          });
        });
      })
      .catch((err: unknown) => {
        // Bukan fatal: game tetap jalan penuh tanpa dukungan offline.
        console.warn('Service worker gagal didaftarkan:', err);
      });
  });
}
