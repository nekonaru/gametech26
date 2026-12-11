import { beforeEach, describe, expect, it } from 'vitest';
import { achievementManager } from './achievements.js';
import { eventBus } from './events.js';

describe('AchievementManager', () => {
  beforeEach(() => {
    achievementManager.reset();
  });

  it('definisi baru echo, craft, dan foto terdaftar terkunci', () => {
    const all = achievementManager.getAll();
    const ids = all.map(a => a.id);
    expect(ids).toContain('echo_first');
    expect(ids).toContain('craft_first');
    expect(ids).toContain('photo_first');
    expect(all.every(a => !a.unlocked)).toBe(true);
  });

  it('unlock idempoten dan memancarkan event sekali', () => {
    const seen: string[] = [];
    const off = eventBus.on<{ id: string }>('achievement:unlocked', (d) => { seen.push(d.id); });
    achievementManager.unlock('echo_first');
    achievementManager.unlock('echo_first');
    off();
    expect(achievementManager.isUnlocked('echo_first')).toBe(true);
    expect(seen).toEqual(['echo_first']);
  });

  it('detektif terbuka hanya bila semua puzzle selesai tanpa lewati', () => {
    for (const id of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']) achievementManager.markPuzzleSolved(id);
    expect(achievementManager.isUnlocked('detektif')).toBe(true);
  });

  it('puzzle yang dilewati menggagalkan detektif', () => {
    achievementManager.markPuzzleSkipped('p1');
    for (const id of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']) achievementManager.markPuzzleSolved(id);
    expect(achievementManager.isUnlocked('detektif')).toBe(false);
  });
});
