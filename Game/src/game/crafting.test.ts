import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CraftingDirector, Recipe } from './crafting.js';
import { gameState } from './state.js';

const RECIPES: Recipe[] = [
  { id: 'senter_rusak', inputs: ['kabel', 'baterai'], output: 'senter_rusak', titleKey: 'craft.senter.title', descKey: 'craft.senter.desc' }
];

function directorWith(recipes: Recipe[]): CraftingDirector {
  const d = new CraftingDirector();
  (d as unknown as { recipes: Recipe[] }).recipes = recipes;
  return d;
}

describe('crafting', () => {
  beforeEach(() => {
    gameState.reset();
  });

  it('menolak resep tak dikenal dan bahan kurang', () => {
    const d = directorWith(RECIPES);
    expect(d.canCraft('tidak_ada')).toBe(false);
    expect(d.craft('tidak_ada')).toBe(false);
    expect(d.canCraft('senter_rusak')).toBe(false);
  });

  it('menghabiskan bahan dan menambah hasil', () => {
    const d = directorWith(RECIPES);
    gameState.addInventory('kabel');
    gameState.addInventory('baterai');
    expect(d.canCraft('senter_rusak')).toBe(true);
    expect(d.craft('senter_rusak')).toBe(true);
    expect(gameState.hasInventory('senter_rusak')).toBe(true);
    expect(gameState.hasInventory('kabel')).toBe(false);
    expect(gameState.hasInventory('baterai')).toBe(false);
  });

  it('daftar resep kosong berarti tidak ada yang bisa dirakit', () => {
    const d = new CraftingDirector();
    expect(d.getRecipes()).toEqual([]);
    expect(d.craft('senter_rusak')).toBe(false);
  });

  it('load membaca resep dari fetch', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ recipes: RECIPES })
    })));
    const d = new CraftingDirector();
    await d.load();
    expect(d.getRecipes()).toHaveLength(1);
    vi.unstubAllGlobals();
  });

  it('load dengan fetch gagal membiarkan daftar kosong', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('putus'); }));
    const d = new CraftingDirector();
    await d.load();
    expect(d.getRecipes()).toEqual([]);
    vi.unstubAllGlobals();
  });
});
