import { describe, it, expect } from 'vitest';
import { buildChoiceTrail, hasUnlocked, valueLabel, TRAIL_OTHER, type TrailEnding } from './choiceTrail.js';

const ending = (id: string, requirements: Record<string, unknown>, unlocked = false): TrailEnding => ({ id, unlocked, requirements });

describe('valueLabel', () => {
  it('meringkas nilai syarat jadi label pendek', () => {
    expect(valueLabel(true)).toBe('true');
    expect(valueLabel(3)).toBe('3');
    expect(valueLabel('selamatkan_lapor')).toBe('selamatkan_lapor');
    expect(valueLabel({ lt: 4 })).toBe('< 4');
    expect(valueLabel({ gte: 2 })).toBe('>= 2');
    expect(valueLabel({ aneh: 1 })).toBe('{"aneh":1}');
  });
});

describe('buildChoiceTrail', () => {
  it('mengembalikan null bila belum ada syarat sama sekali', () => {
    expect(buildChoiceTrail([ending('ending_1', {})])).toBeNull();
    expect(buildChoiceTrail([])).toBeNull();
  });

  it('membelah pada variabel yang paling banyak membedakan', () => {
    const root = buildChoiceTrail([
      ending('ending_1', { terimaRudi: false }),
      ending('ending_2', { terimaRudi: true, b20Pilihan: 'diam' }),
      ending('ending_3', { terimaRudi: true, b20Pilihan: 'biarkan' }),
      ending('ending_4', { terimaRudi: true, b20Pilihan: 'selamatkan_lapor' })
    ])!;
    expect(root.key).toBe('terimaRudi');
    expect(root.children.map(c => c.value)).toEqual(['true', 'false']);
    const trueBranch = root.children[0]!;
    expect(trueBranch.key).toBe('b20Pilihan');
    expect(trueBranch.children.map(c => c.value)).toEqual(['biarkan', 'diam', 'selamatkan_lapor']);
  });

  it('menaruh ending tanpa variabel itu di cabang lainnya', () => {
    const root = buildChoiceTrail([
      ending('ending_1', { x: 1 }),
      ending('ending_2', { x: 2 }),
      ending('ending_3', { y: 5 })
    ])!;
    expect(root.key).toBe('x');
    expect(root.children.map(c => c.value)).toEqual(['1', '2', TRAIL_OTHER]);
  });

  it('tidak mengulang variabel yang sama di satu jalur', () => {
    const root = buildChoiceTrail([
      ending('ending_1', { x: 1, y: 1 }),
      ending('ending_2', { x: 1, y: 2 }),
      ending('ending_3', { x: 2, y: 1 })
    ])!;
    expect(root.key).toBe('x');
    const first = root.children[0]!;
    expect(first.key).toBe('y');
    // Cabang x=2 hanya berisi satu ending: langsung daun.
    expect(root.children[1]!.ending?.id).toBe('ending_3');
  });

  it('deterministik untuk urutan masukan berbeda', () => {
    const list = [
      ending('ending_1', { a: true, b: 1 }),
      ending('ending_2', { a: true, b: 2 }),
      ending('ending_3', { a: false })
    ];
    expect(buildChoiceTrail(list)).toEqual(buildChoiceTrail([...list].reverse()));
  });

  it('berhenti di kedalaman maksimum dan menyisakan grup daun', () => {
    const list = Array.from({ length: 8 }, (_, i) =>
      ending(`ending_${i}`, { a: i % 2, b: Math.floor(i / 2) % 2, c: Math.floor(i / 4) % 2 })
    );
    const root = buildChoiceTrail(list)!;
    let node = root;
    let depth = 0;
    while (node.key && depth < 10) {
      expect(node.children.length).toBeGreaterThan(0);
      node = node.children[0]!;
      depth++;
    }
    expect(depth).toBeLessThanOrEqual(5);
  });
});

describe('hasUnlocked', () => {
  it('menandai cabang yang punya ending terbuka', () => {
    const root = buildChoiceTrail([
      ending('ending_1', { x: 1 }, false),
      ending('ending_2', { x: 2 }, true)
    ])!;
    expect(hasUnlocked(root)).toBe(true);
    expect(hasUnlocked(root.children[0]!)).toBe(false);
    expect(hasUnlocked(root.children[1]!)).toBe(true);
  });
});
