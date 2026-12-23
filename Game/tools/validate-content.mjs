#!/usr/bin/env node
/**
 * Validasi konten game: referensi dialog, kunci locale, operasi script,
 * interactable yang mengarah ke dialog tidak ada, dan posisi prop yang
 * menabrak geometry (dihitung terpisah oleh penempatan prop di game).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const KNOWN_OPS = new Set([
  'dialog', 'choice', 'setFlag', 'addVar', 'if', 'giveClue', 'giveItem', 'removeItem',
  'objective', 'chapterEnd', 'loadScene', 'gotoScene', 'cutscene', 'playSound', 'setLighting', 'wait',
  'cameraAnim',
  'checkpoint', 'startPuzzle', 'echo', 'ending', 'setPOV', 'setTime', 'teleport', 'setEcho',
  'addEmpati', 'addNurani', 'modifyPercayaDimas', 'modifyPercayaRudi', 'setKonfrontasiDini',
  'setEmpatiB15', 'setJoyDitemui', 'setB20Pilihan', 'calculateKeyakinan',
  'startChase', 'stopChase', 'startPatrol', 'stopPatrol', 'setHideZone', 'craft', 'giveEcho', 'setNoise', 'setPerception', 'qte', 'phoneMessage'
]);

const chaptersDir = path.join(root, 'public', 'data', 'chapters');
const localeDir = path.join(root, 'public', 'locales');
const chapterLocaleDir = path.join(localeDir, 'chapters');

// kumpulkan semua kunci locale
const localeKeys = { id: new Set(), en: new Set() };
for (const lang of ['id', 'en']) {
  const file = path.join(localeDir, `${lang}.json`);
  if (!fs.existsSync(file)) continue;
  const flat = (obj, prefix = '') => {
    for (const [k, v] of Object.entries(obj)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key);
      else localeKeys[lang].add(key);
    }
  };
  flat(readJson(file));
}
const flattenKeys = (obj, prefix, out) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flattenKeys(v, key, out);
    else out.add(key);
  }
};
if (fs.existsSync(chapterLocaleDir)) {
  for (const f of fs.readdirSync(chapterLocaleDir)) {
    const data = readJson(path.join(chapterLocaleDir, f));
    for (const lang of ['id', 'en']) {
      if (data[lang]) flattenKeys(data[lang], '', localeKeys[lang]);
    }
  }
}

const files = fs.readdirSync(chaptersDir).filter(f => f.endsWith('.json'));
// loadScene merujuk bab lain: id bab = nama file tanpa ekstensi.
const chapterIds = new Set(files.map((f) => f.replace(/\.json$/, '')));

// Data stealth: rute patrol dan zona sembunyi harus benar-benar ada.
const patrolFile = path.join(root, 'public', 'data', 'patrols.json');
const patrolData = fs.existsSync(patrolFile) ? readJson(patrolFile) : {};
const patrolRouteIds = new Set((patrolData.routes || []).map((r) => r.id));
const hideZoneIds = new Set((patrolData.hideZones || []).map((z) => z.id));

const recipeFile = path.join(root, 'public', 'data', 'recipes.json');
const recipeData = fs.existsSync(recipeFile) ? readJson(recipeFile) : {};
const recipeIds = new Set((recipeData.recipes || []).map((r) => r.id));

const echoFile = path.join(root, 'public', 'data', 'echoes.json');
const echoData = fs.existsSync(echoFile) ? readJson(echoFile) : {};
const echoIds = new Set((echoData.echoes || []).map((e) => e.id));

const scheduleFile = path.join(root, 'public', 'data', 'schedule.json');
const scheduleData = fs.existsSync(scheduleFile) ? readJson(scheduleFile) : { schedules: [] };

// Ledger aset eksternal: setiap berkas di public/assets/external wajib punya
// entri, lisensi masuk allowlist, dan hash cocok. Budget total menjaga
// ukuran unduhan bab tidak membengkak diam diam.
const ASSET_LICENSE_ALLOWLIST = new Set(['CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'OFL-1.1', 'MIT']);
const ASSET_BUDGET_BYTES = 8_000_000;
const ledgerFile = path.join(root, 'public', 'data', 'asset-ledger.json');
const ledger = fs.existsSync(ledgerFile) ? readJson(ledgerFile) : { assets: [] };
const ledgerByFile = new Map((ledger.assets || []).map((a) => [a.file, a]));
const externalDir = path.join(root, 'public', 'assets', 'external');
let externalBytes = 0;
const walkExternal = (dir) => {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkExternal(full));
    else out.push(full);
  }
  return out;
};
for (const full of walkExternal(externalDir)) {
  const rel = path.relative(path.join(root, 'public'), full).split(path.sep).join('/');
  const entry = ledgerByFile.get(rel);
  externalBytes += fs.statSync(full).size;
  if (!entry) {
    note(rel, 'berkas eksternal tanpa entri di asset-ledger.json');
    continue;
  }
  if (!ASSET_LICENSE_ALLOWLIST.has(entry.license)) {
    note(rel, `lisensi "${entry.license}" tidak masuk allowlist`);
  }
  const hash = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').toUpperCase();
  if (entry.sha256 && entry.sha256.toUpperCase() !== hash) {
    note(rel, 'hash berkas berubah dari ledger (perbarui ledger bila disengaja)');
  }
}
if (externalBytes > ASSET_BUDGET_BYTES) {
  note('assets/external', `total aset eksternal ${externalBytes} byte melewati budget ${ASSET_BUDGET_BYTES}`);
}

// Katalog rekaman: blok FILES di src/core/audioSamples.ts. playSound yang
// key-nya tidak ada di sini HANYA boleh yang memang sintesis saja
// (phone_hangup/phone_vibrate: bunyi <1 detik; music_trek_*: Stock Music
// Mixkit dilarang untuk video game, jadi dimainkan sintesis di audio.ts).
// Key lain di luar katalog = typo atau file hilang: permainan jatuh ke
// sintesis generik dan ensureAudio per bab melewatinya diam-diam.
const audioSrc = fs.readFileSync(path.join(root, 'src', 'core', 'audioSamples.ts'), 'utf8');
const filesBlock = (audioSrc.match(/const FILES = \[([\s\S]*?)\] as const/) || [])[1] || '';
const recordedAudio = new Set([...filesBlock.matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]));
const SYNTH_ONLY_AUDIO = new Set([
  'phone_hangup', 'phone_vibrate',
  'music_trek_petang', 'music_trek_hujan', 'music_trek_pulang'
]);
const problems = [];
const note = (file, msg) => problems.push(`[${file}] ${msg}`);

const isLocaleKey = (s) => typeof s === 'string' && /^[a-z0-9_]+(\.[a-z0-9_]+)+$/i.test(s);
const knownSceneIds = new Set();

for (const f of files) {
  const script = readJson(path.join(chaptersDir, f));
  if (script.scene) knownSceneIds.add(script.scene);
  for (const sid of Object.keys(script.scenes || {})) knownSceneIds.add(sid);
  const dialogs = new Set(Object.keys(script.dialogs || {}));

  const checkDialogRef = (id, where) => {
    if (id && !dialogs.has(id)) note(f, `dialog "${id}" tidak ada (dipakai di ${where})`);
  };

  const walkOps = (ops, where) => {
    if (!Array.isArray(ops)) return;
    for (const op of ops) {
      if (!op || typeof op.op !== 'string') { note(f, `operasi tidak valid di ${where}`); continue; }
      if (!KNOWN_OPS.has(op.op)) note(f, `operasi tidak dikenal "${op.op}" di ${where}`);
      if (op.op === 'dialog') checkDialogRef(op.node, where);
      if (op.op === 'loadScene') {
        // Runtime selalu memuat file chapters (scriptRunner.loadChapter);
        // rujukan ke scene dalam bab ini lolos validasi tapi 404 saat bermain.
        // Scene dalam bab yang sama memakai gotoScene.
        if (typeof op.scene !== 'string' || !chapterIds.has(op.scene)) {
          note(f, `loadScene "${op.scene}" bukan id bab yang ada (di ${where})`);
        }
      }
      if (op.op === 'startPatrol' && typeof op.id === 'string' && !patrolRouteIds.has(op.id)) {
        note(f, `startPatrol "${op.id}" tidak ada di patrols.json (di ${where})`);
      }
      if (op.op === 'setHideZone' && typeof op.id === 'string' && !hideZoneIds.has(op.id)) {
        note(f, `setHideZone "${op.id}" tidak ada di patrols.json (di ${where})`);
      }
      if (op.op === 'craft' && typeof op.recipe === 'string' && !recipeIds.has(op.recipe)) {
        note(f, `craft "${op.recipe}" tidak ada di recipes.json (di ${where})`);
      }
      if (op.op === 'giveEcho' && typeof op.id === 'string' && !echoIds.has(op.id)) {
        note(f, `giveEcho "${op.id}" tidak ada di echoes.json (di ${where})`);
      }
      if (op.op === 'gotoScene') {
        const known = script.scenes || {};
        if (typeof op.scene !== 'string' || (op.scene !== script.scene && !known[op.scene])) {
          note(f, `gotoScene "${op.scene}" tidak ada di peta scenes (di ${where})`);
        }
      }
      if (op.op === 'objective' && op.text && isLocaleKey(op.text) && !localeKeys.id.has(op.text)) {
        note(f, `kunci locale objective hilang: "${op.text}"`);
      }
      if (op.op === 'playSound' && typeof op.key === 'string') {
        if (!recordedAudio.has(op.key) && !SYNTH_ONLY_AUDIO.has(op.key)) {
          note(f, `key playSound "${op.key}" tidak ada di katalog rekaman (di ${where})`);
        }
      }
      if (op.op === 'if') { walkOps(op.then, where); walkOps(op.else, where); }
      if (op.op === 'choice' && Array.isArray(op.options)) {
        op.options.forEach((o, i) => { checkDialogRef(o?.next, `${where} choice#${i}`); walkOps(o?.onSelect, `${where} choice#${i}`); });
      }
      if (op.op === 'startPuzzle') {
        const cfg = op.config || {};
        if (cfg.onSolve) walkOps(cfg.onSolve, `${where} puzzle ${op.id} onSolve`);
        if (cfg.onSkip) walkOps(cfg.onSkip, `${where} puzzle ${op.id} onSkip`);
        if (cfg.onHelp) walkOps(cfg.onHelp, `${where} puzzle ${op.id} onHelp`);
      }
      if (op.op === 'qte') {
        walkOps(op.success, `${where} qte success`);
        walkOps(op.fail, `${where} qte fail`);
      }
    }
  };

  walkOps(script.onEnter, 'onEnter');
  walkOps(script.onExit, 'onExit');
  walkOps(script.onSpawn, 'onSpawn');

  for (const inter of script.interactables || []) {
    walkOps(inter.onUse, `interactable ${inter.id}`);
  }

  for (const [id, nodes] of Object.entries(script.dialogs || {})) {
    if (!Array.isArray(nodes)) { note(f, `dialog "${id}" bukan array`); continue; }
    nodes.forEach((node, i) => {
      const where = `dialog ${id}[${i}]`;
      walkOps(node.onEnter, `${where} onEnter`);
      walkOps(node.onExit, `${where} onExit`);
      if (node.autoNext) checkDialogRef(node.autoNext, `${where} autoNext`);
      for (const c of node.choices || []) {
        checkDialogRef(c.next, `${where} choice "${c.text}"`);
        walkOps(c.onSelect, `${where} choice "${c.text}" onSelect`);
      }
      if (node.text && isLocaleKey(node.text) && !localeKeys.id.has(node.text)) {
        note(f, `kunci locale teks hilang: "${node.text}" di ${where}`);
      }
    });
  }

  // peta scene dalam satu bab (perpindahan tempat lewat gotoScene)
  for (const [sceneId, entry] of Object.entries(script.scenes || {})) {
    if (entry.spawn && !entry.spawn.every(Number.isFinite)) {
      note(f, `spawn scene "${sceneId}" tidak valid`);
    }
    if (entry.label && isLocaleKey(entry.label) && !localeKeys.id.has(entry.label)) {
      note(f, `kunci locale label scene "${sceneId}" hilang: "${entry.label}"`);
    }
  }

  // posisi prop
  for (const inter of script.interactables || []) {
    if (inter.scene && inter.scene !== script.scene && !(script.scenes || {})[inter.scene]) {
      note(f, `interactable ${inter.id} berada di scene tak dikenal "${inter.scene}"`);
    }
    // Bentuk penanda: hanya npc, wall, ground yang dikenal mesin render.
    if (inter.surface !== undefined && !['npc', 'wall', 'ground'].includes(inter.surface)) {
      note(f, `surface interactable ${inter.id} tidak dikenal "${inter.surface}"`);
    }
    if (!inter.position) continue;
    const [x, y, z] = inter.position;
    if (![x, y, z].every(Number.isFinite)) note(f, `posisi interactable ${inter.id} tidak valid`);
    // y ≠ 0 itu sah (b13-b15 memang menempatkan prompt pada ketinggian
    // berbeda); dulu setiap nilai non-nol ikut dicatat dan menimbulkan 27
    // keluhan noise yang menutupi masalah sungguhan.
  }
}

// Jadwal NPC: scene harus dikenal bab mana pun dan labelnya punya locale.
for (const entry of scheduleData.schedules || []) {
  if (!knownSceneIds.has(entry.scene)) note('schedule.json', `scene jadwal "${entry.scene}" tidak dikenal bab mana pun`);
  if (!/^\d{2}:\d{2}$/.test(entry.from || '') || !/^\d{2}:\d{2}$/.test(entry.to || '')) {
    note('schedule.json', `jam jadwal ${entry.npc} tidak berformat HH:MM`);
  }
  if (entry.labelKey && !localeKeys.id.has(entry.labelKey)) {
    note('schedule.json', `kunci locale jadwal "${entry.labelKey}" hilang`);
  }
}

// cross-check: kunci locale yang dipakai tapi belum ada (dari locale id vs en)
const missingEn = [...localeKeys.id].filter(k => !localeKeys.en.has(k));
const missingId = [...localeKeys.en].filter(k => !localeKeys.id.has(k));

// --- Larangan em dash (U+2014) -------------------------------------------------
// Aturan penulisan game: narasi, UI, dan kode memakai tanda hubung biasa atau
// tanda baca lain; em dash dilarang di seluruh konten yang dikirim (public/)
// maupun sumber (src/) - termasuk komentar - supaya gaya tulis seragam dan
// tak ada em dash yang tidak sengaja tiba di layar pemain.
const TEXT_EXT = new Set(['.json', '.ts', '.mjs', '.js', '.css', '.html']);
const emDashFiles = [];
const scanEmDash = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules') scanEmDash(full);
    } else if (TEXT_EXT.has(path.extname(entry.name))) {
      if (fs.readFileSync(full, 'utf8').includes('\u2014')) {
        emDashFiles.push(path.relative(root, full));
      }
    }
  }
};
scanEmDash(path.join(root, 'public'));
scanEmDash(path.join(root, 'src'));
for (const f of emDashFiles) note(f, 'em dash (U+2014) dilarang - pakai tanda hubung biasa atau tanda baca lain');

console.log(`Chapter diperiksa : ${files.length}`);
console.log(`Kunci locale id   : ${localeKeys.id.size}`);
console.log(`Kunci locale en   : ${localeKeys.en.size}`);
console.log(`Masalah konten    : ${problems.length}`);
for (const p of problems) console.log('  - ' + p);
if (missingEn.length) console.log(`\nKunci tanpa terjemahan EN (${missingEn.length}):\n  ` + missingEn.slice(0, 40).join('\n  ') + (missingEn.length > 40 ? '\n  ...' : ''));
if (missingId.length) console.log(`\nKunci tanpa terjemahan ID (${missingId.length}):\n  ` + missingId.slice(0, 40).join('\n  ') + (missingId.length > 40 ? '\n  ...' : ''));

// Selama ini file ini selalu exit 0 - masalah konten baru tidak pernah bisa
// menggagalkan apa pun. Kini daftar masalah benar-benar berbobot: audit dan
// CI berhenti bila ada referensi rusak.
if (problems.length) process.exitCode = 1;
