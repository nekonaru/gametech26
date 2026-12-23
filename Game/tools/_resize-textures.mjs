#!/usr/bin/env node
/**
 * Build helper: downscale the external JPG textures to 512 px.
 *
 * The game targets a PS1 look with NearestFilter magnification, so 1K
 * textures only cost download time and memory. Box filter (average of the
 * source block) keeps normal maps smooth. Idempotent: files already at or
 * below the target are skipped. Run from  Game/:  node tools/_resize-textures.mjs
 * then update the sha256 values in public/data/asset-ledger.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import jpeg from 'jpeg-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'public', 'assets', 'external', 'textures');
const TARGET = 512;

for (const name of fs.readdirSync(DIR).sort()) {
  if (!name.endsWith('.jpg')) continue;
  const file = path.join(DIR, name);
  const img = jpeg.decode(fs.readFileSync(file), { useTArray: true });
  if (img.width <= TARGET) {
    console.log(`skip  ${name} (${img.width}px)`);
    continue;
  }
  const factor = Math.ceil(img.width / TARGET);
  const width = Math.floor(img.width / factor);
  const height = Math.floor(img.height / factor);
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = 0; dy < factor; dy++) {
        for (let dx = 0; dx < factor; dx++) {
          const sx = x * factor + dx;
          const sy = y * factor + dy;
          if (sx >= img.width || sy >= img.height) continue;
          const i = (sy * img.width + sx) * 4;
          r += img.data[i];
          g += img.data[i + 1];
          b += img.data[i + 2];
          n++;
        }
      }
      const o = (y * width + x) * 4;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = 255;
    }
  }
  // Normal maps band more easily, so keep them at higher quality.
  const quality = name.includes('nor') ? 90 : 85;
  const encoded = jpeg.encode({ data: out, width, height }, quality).data;
  fs.writeFileSync(file, encoded);
  console.log(`resize ${name}: ${img.width}px -> ${width}px, ${encoded.length} bytes`);
}
