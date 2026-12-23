/**
 * Peta jejak pilihan: pohon cabang 27 ending yang diturunkan dari syarat
 * asli di endings.json, bukan dari bagan buatan tangan.
 *
 * Tiap node membelah daftar ending memakai variabel yang paling banyak
 * membedakan mereka (jumlah nilai berbeda terbanyak), lalu tiap cabang dipecah
 * lagi tanpa mengulang variabel yang sama di jalur yang sama. Ending tanpa
 * variabel pembeda masuk grup "lainnya" atau menjadi daun grup.
 *
 * Modul murni: tanpa DOM, supaya bisa diuji di environment node.
 */

export interface TrailEnding {
  id: string;
  unlocked: boolean;
  requirements: Record<string, unknown>;
}

export interface TrailNode {
  /** Nama variabel pemisah, null untuk daun atau grup daun. */
  key: string | null;
  /** Nilai cabang pada node ini, diisi induk saat menyusun pohon. */
  value: string | null;
  children: TrailNode[];
  /** Diisi hanya bila node berisi tepat satu ending. */
  ending?: TrailEnding;
}

/** Label untuk ending yang tidak punya variabel pemisah tersebut. */
export const TRAIL_OTHER = 'lainnya';

/** Kedalaman maksimum supaya pohon tetap terbaca di layar kecil. */
const MAX_DEPTH = 5;

/** Nilai syarat jadi label pendek: true, 4, "< 4", selamatkan_lapor, ... */
export function valueLabel(value: unknown): string {
  if (typeof value === 'boolean') return String(value);
  if (typeof value === 'number' || typeof value === 'string') return String(value);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const [op, symbol] of [['lt', '<'], ['lte', '<='], ['gt', '>'], ['gte', '>=']] as const) {
      if (typeof record[op] === 'number') return `${symbol} ${record[op]}`;
    }
    return JSON.stringify(value);
  }
  return String(value);
}

function orderOf(value: string): number {
  if (value === 'true') return 0;
  if (value === 'false') return 1;
  if (value === TRAIL_OTHER) return 4;
  return 2;
}

/** Urut nilai cabang: boolean dulu, angka menurut besar, teks alfabetis. */
function compareValues(a: string, b: string): number {
  const byOrder = orderOf(a) - orderOf(b);
  if (byOrder !== 0) return byOrder;
  const na = Number(a);
  const nb = Number(b);
  if (a !== '' && b !== '' && Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
  return a.localeCompare(b);
}

function leaf(ending: TrailEnding): TrailNode {
  return { key: null, value: null, children: [], ending };
}

function group(list: TrailEnding[]): TrailNode {
  return { key: null, value: null, children: list.map(leaf) };
}

function split(list: TrailEnding[], used: Set<string>, depth: number): TrailNode {
  if (list.length === 1) return leaf(list[0]!);
  if (depth >= MAX_DEPTH) return group(list);

  const values = new Map<string, Set<string>>();
  const coverage = new Map<string, number>();
  for (const ending of list) {
    for (const [key, value] of Object.entries(ending.requirements)) {
      if (used.has(key)) continue;
      if (!values.has(key)) values.set(key, new Set());
      values.get(key)!.add(valueLabel(value));
      coverage.set(key, (coverage.get(key) ?? 0) + 1);
    }
  }

  // Utamakan variabel yang dipakai semua ending (sedikit cabang "lainnya"),
  // lalu yang paling banyak membedakan nilai.
  let best: string | null = null;
  let bestScore = 1;
  for (const [key, set] of values) {
    const score = (coverage.get(key) ?? 0) * 10 + set.size;
    if (score > bestScore) {
      best = key;
      bestScore = score;
    }
  }
  if (!best) return group(list);

  const nextUsed = new Set(used).add(best);
  const buckets = new Map<string, TrailEnding[]>();
  for (const ending of list) {
    const label = best in ending.requirements ? valueLabel(ending.requirements[best]) : TRAIL_OTHER;
    if (!buckets.has(label)) buckets.set(label, []);
    buckets.get(label)!.push(ending);
  }

  const node: TrailNode = { key: best, value: null, children: [] };
  for (const [label, bucket] of [...buckets].sort((a, b) => compareValues(a[0], b[0]))) {
    const child = split(bucket, nextUsed, depth + 1);
    child.value = label;
    node.children.push(child);
  }
  return node;
}

/**
 * Susun peta dari daftar ending. Null bila belum ada satu pun yang membawa
 * syarat (mis. endings.json gagal dimuat dan versi bawaan dipakai).
 */
export function buildChoiceTrail(endings: TrailEnding[]): TrailNode | null {
  if (!endings.some(ending => Object.keys(ending.requirements).length > 0)) return null;
  const sorted = [...endings].sort((a, b) => a.id.localeCompare(b.id));
  return split(sorted, new Set(), 0);
}

/** Ada ending terbuka di node ini? Dipakai UI untuk menyamarkan cabang. */
export function hasUnlocked(node: TrailNode): boolean {
  if (node.ending) return node.ending.unlocked;
  return node.children.some(hasUnlocked);
}
