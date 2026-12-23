import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, Plugin } from 'vite';

/**
 * Versi aplikasi satu sumber: package.json. Disuntik ke bundle sebagai
 * `__APP_VERSION__` dan ke index.html lewat token `%APP_VERSION%`, jadi
 * menaikkan versi tidak lagi perlu menyunting HTML dan menu satu per satu.
 */
const APP_VERSION = (JSON.parse(
  readFileSync(fileURLToPath(new URL('package.json', import.meta.url)), 'utf8')
) as { version: string }).version;

function appVersion(version: string): Plugin {
  return {
    name: 'asap-app-version',
    transformIndexHtml(html) {
      return html.replaceAll('%APP_VERSION%', version);
    }
  };
}

/**
 * Service worker ada di public/ sehingga disalin apa adanya tanpa hash Vite.
 * Suntikkan hash index.html hasil build ke nama cache-nya supaya setiap
 * deploy memakai cache baru dan tidak mencampur aset lama dan baru.
 */
function serviceWorkerVersion(): Plugin {
  return {
    name: 'asap-sw-version',
    apply: 'build',
    writeBundle(options) {
      const outDir = options.dir ?? 'dist';
      const id = createHash('sha256')
        .update(readFileSync(join(outDir, 'index.html')))
        .digest('hex')
        .slice(0, 10);
      const swPath = join(outDir, 'sw.js');
      writeFileSync(swPath, readFileSync(swPath, 'utf8').replace(/__BUILD_ID__/g, id));
    }
  };
}

/**
 * CSP ketat lewat meta. Script inline (catatan protocol file:) diizinkan
 * lewat hash SHA-256 yang dihitung dari isi aslinya, jadi tidak perlu
 * 'unsafe-inline' untuk script.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'asap-csp',
    transformIndexHtml(html) {
      // Parser HTML menormalkan CRLF ke LF sebelum script dieksekusi, jadi
      // hash harus dihitung dari isi yang sudah dinormalkan (Windows CRLF).
      const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        .map(match => `'sha256-${createHash('sha256').update(match[1].replace(/\r\n/g, '\n')).digest('base64')}'`);
      const csp = [
        "default-src 'self'",
        `script-src 'self' ${hashes.join(' ')}`.trim(),
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "connect-src 'self' blob: data:",
        "worker-src 'self'",
        "object-src 'none'",
        "base-uri 'self'"
      ].join('; ');
      return html.replace('<head>', `<head>\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`);
    }
  };
}

export default defineConfig({
  root: '.',
  publicDir: 'public',
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION)
  },
  plugins: [contentSecurityPolicy(), serviceWorkerVersion(), appVersion(APP_VERSION)],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    minify: 'terser',
    terserOptions: {
      compress: {
        // Buang console.log/debug (tidak ada gunanya di build rilis), tapi
        // pertahankan console.warn/error: itu satu-satunya cara pemain bisa
        // melaporkan masalah yang hanya muncul di build produksi.
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.debug', 'console.info', 'console.trace']
      }
    },
    // three.js dipisah ke chunk sendiri lewat code splitting Rolldown (Vite 8);
    // 648 kB mentah (~161 kB gzip) itu normal untuk satu engine 3D, jadi
    // ambang peringatan dinaikkan supaya warning-nya tetap berarti.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Pengganti manualChunks (bentuk objek sudah dihapus di Rolldown):
        // semua modul di node_modules/three masuk satu group chunk.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ }
          ]
        }
      }
    }
  },
  server: {
    port: 3000,
    open: true
  },
  resolve: {
    alias: {
      '@': '/src',
      '@core': '/src/core',
      '@render': '/src/render',
      '@game': '/src/game',
      '@ui': '/src/ui',
      '@puzzles': '/src/puzzles',
      '@data': '/data',
      '@locales': '/locales',
      '@assets': '/assets'
    }
  }
});
