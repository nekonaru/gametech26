import { beforeEach, describe, expect, it } from 'vitest';
import { ChapterManager } from './chapter.js';
import { gameState } from './state.js';

describe('data pilih babak', () => {
  beforeEach(() => {
    gameState.reset();
  });

  it('bab pertama terbuka dan bab berikutnya terkunci di awal', () => {
    const manager = new ChapterManager();
    const data = manager.getChapterSelectData();
    expect(data.find(c => c.id === 'b01')?.unlocked).toBe(true);
    expect(data.find(c => c.id === 'b02')?.unlocked).toBe(false);
    expect(data.find(c => c.id === 'b30')?.unlocked).toBe(false);
  });

  it('bab yang sedang dimainkan ditandai current', () => {
    const manager = new ChapterManager();
    gameState.update({ currentChapter: 'b02' });
    const data = manager.getChapterSelectData();
    expect(data.find(c => c.id === 'b02')?.current).toBe(true);
    expect(data.find(c => c.id === 'b01')?.current).toBe(false);
  });

  it('bab selesai dianggap terbuka walau belum tersedia', () => {
    const manager = new ChapterManager();
    const b03 = manager.getChapters().find(c => c.id === 'b03');
    expect(b03).toBeDefined();
    b03!.completed = true;
    const data = manager.getChapterSelectData();
    expect(data.find(c => c.id === 'b03')?.unlocked).toBe(true);
    expect(data.find(c => c.id === 'b04')?.unlocked).toBe(false);
  });
});
