/**
 * Papan petunjuk deduktif: pemain menarik benang antara dua clue dan membuka
 * kesimpulan bila pasangannya memang bersambung.
 *
 * Modul murni: data kesimpulan dibaca dari public/data/deductions.json oleh
 * pemanggil, tanpa DOM maupun state game.
 */
import { assetUrl } from '../core/paths.js';

export interface Deduction {
  id: string;
  /** Dua clue yang membentuk kesimpulan; urutan tidak penting. */
  pair: [string, string];
  conclusionId: string;
  conclusionEn: string;
}

/** Baca katalog kesimpulan dari public/data/deductions.json. */
export async function loadDeductions(): Promise<Deduction[]> {
  try {
    const response = await fetch(assetUrl('data/deductions.json'));
    if (!response.ok) return [];
    const payload = await response.json() as { deductions?: unknown };
    if (!Array.isArray(payload.deductions)) return [];
    // Data JSON memakai gaya berkas data lain (conclusion_id), interface
    // TypeScript memakai camelCase: normalisasi di satu tempat.
    return payload.deductions
      .map(item => {
        const raw = (item ?? {}) as Record<string, unknown>;
        const pair = Array.isArray(raw.pair) ? raw.pair : [];
        return {
          id: String(raw.id ?? ''),
          pair: [String(pair[0] ?? ''), String(pair[1] ?? '')] as [string, string],
          conclusionId: String(raw.conclusionId ?? raw.conclusion_id ?? ''),
          conclusionEn: String(raw.conclusionEn ?? raw.conclusion_en ?? '')
        };
      })
      .filter(d => d.id !== '' && d.pair[0] !== '' && d.pair[1] !== '');
  } catch {
    return [];
  }
}

/** Kunci pasangan yang tidak tergantung urutan clue. */
export function pairKey(a: string, b: string): string {
  return [a, b].sort().join('|');
}

export interface LinkResult {
  deduction: Deduction;
  /** true bila kesimpulan ini baru pertama kali dibuka. */
  isNew: boolean;
}

/**
 * Keadaan papan: pasangan yang dikenali dan kesimpulan yang sudah dibuka.
 * Satu instance hidup selama permainan berjalan.
 */
export class DeductionBoard {
  private readonly byPair = new Map<string, Deduction>();
  private readonly found = new Set<string>();

  constructor(private readonly deductions: Deduction[]) {
    for (const d of deductions) {
      if (d && Array.isArray(d.pair) && d.pair.length === 2) {
        this.byPair.set(pairKey(String(d.pair[0]), String(d.pair[1])), d);
      }
    }
  }

  /** Hubungkan dua clue. Null bila pasangan tidak membentuk kesimpulan. */
  link(a: string, b: string): LinkResult | null {
    if (!a || !b || a === b) return null;
    const deduction = this.byPair.get(pairKey(a, b));
    if (!deduction) return null;
    const isNew = !this.found.has(deduction.id);
    this.found.add(deduction.id);
    return { deduction, isNew };
  }

  /** Kesimpulan yang sudah dibuka, urut seperti data aslinya. */
  getFound(): Deduction[] {
    return this.deductions.filter(d => d && this.found.has(d.id));
  }

  reset(): void {
    this.found.clear();
  }
}
