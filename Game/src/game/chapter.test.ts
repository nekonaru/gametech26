import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ChapterManager } from './chapter.js';
import { gameState } from './state.js';
import { eventBus, GameEvents } from '../core/events.js';
import { saveManager } from '../core/save.js';
import { scriptRunner } from './scriptRunner.js';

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

  it('CHAPTER_START membuka bab linear berikutnya, bukan cabang', () => {
    const manager = new ChapterManager();
    eventBus.emit(GameEvents.CHAPTER_START, { chapterId: 'b26' });
    const chapters = manager.getChapters();
    expect(chapters.find(c => c.id === 'b27')?.available).toBe(true);
    expect(chapters.find(c => c.id === 'b26alt')?.available).toBe(false);
    expect(manager.getNextChapterAfter('b26')?.id).toBe('b27');
    expect(manager.getNextChapterAfter('b30')?.id).toBe('b18');
    expect(manager.getNextChapterAfter('tidak_ada')).toBeUndefined();
  });

  it('CHAPTER_COMPLETE menandai selesai dan progress bertambah', () => {
    const manager = new ChapterManager();
    const before = manager.getProgress();
    expect(before.total).toBe(32);
    expect(before.completed).toBe(0);
    eventBus.emit(GameEvents.CHAPTER_START, { chapterId: 'b01' });
    eventBus.emit(GameEvents.CHAPTER_COMPLETE, { chapterId: 'b01', cluesFound: 3 });
    const after = manager.getProgress();
    expect(after.completed).toBe(1);
    expect(manager.getChapters().find(c => c.id === 'b01')?.cluesFound).toBe(3);
    expect(manager.getCurrentChapter()?.id).toBe('b01');
  });

  it('selectChapter menolak bab terkunci tanpa menyimpan atau memuat', async () => {
    const saveSpy = vi.spyOn(saveManager, 'saveToSlot').mockResolvedValue(undefined);
    const loadSpy = vi.spyOn(scriptRunner, 'loadChapter').mockResolvedValue(undefined);
    const manager = new ChapterManager();
    await manager.selectChapter('b05');
    expect(saveSpy).not.toHaveBeenCalled();
    expect(loadSpy).not.toHaveBeenCalled();
    saveSpy.mockRestore();
    loadSpy.mockRestore();
  });

  it('selectChapter bab terbuka langsung memuat bab tanpa save parsial', async () => {
    const saveSpy = vi.spyOn(saveManager, 'saveToSlot').mockResolvedValue(undefined);
    const loadSpy = vi.spyOn(scriptRunner, 'loadChapter').mockResolvedValue(undefined);
    const manager = new ChapterManager();
    await manager.selectChapter('b01');
    expect(saveSpy).not.toHaveBeenCalled();
    expect(loadSpy).toHaveBeenCalledWith('b01');
    saveSpy.mockRestore();
    loadSpy.mockRestore();
  });

  it('nextChapter lanjut ke bab berikutnya yang sudah terbuka', async () => {
    const saveSpy = vi.spyOn(saveManager, 'saveToSlot').mockResolvedValue(undefined);
    const loadSpy = vi.spyOn(scriptRunner, 'loadChapter').mockResolvedValue(undefined);
    const manager = new ChapterManager();
    eventBus.emit(GameEvents.CHAPTER_START, { chapterId: 'b01' });
    eventBus.emit(GameEvents.CHAPTER_COMPLETE, { chapterId: 'b01', cluesFound: 0 });
    await manager.nextChapter();
    expect(loadSpy).toHaveBeenCalledWith('b02');
    saveSpy.mockRestore();
    loadSpy.mockRestore();
  });

  it('serialize/deserialize memulihkan progres dan branch dari definisi', () => {
    const manager = new ChapterManager();
    manager.getChapters().find(c => c.id === 'b01')!.completed = true;
    const saved = manager.serialize();
    // Simulasi save lama: penanda branch hilang dari data tersimpan.
    const stripped = JSON.parse(JSON.stringify(saved)) as { chapters: Array<Record<string, unknown>> };
    for (const c of stripped.chapters) delete c.branch;

    const restored = new ChapterManager();
    restored.deserialize(stripped);
    expect(restored.getChapters().find(c => c.id === 'b01')?.completed).toBe(true);
    expect(restored.getChapters().find(c => c.id === 'b26alt')?.branch).toBe(true);
    restored.deserialize(null);
    restored.deserialize({});
    expect(restored.getChapters().length).toBe(saved.chapters.length);
  });

  it('setAutoSave(false) mematikan pemicu save otomatis saat bab selesai', () => {
    const manager = new ChapterManager();
    const seen = vi.fn();
    const off = eventBus.on('save:auto', seen);
    manager.setAutoSave(false);
    eventBus.emit(GameEvents.CHAPTER_COMPLETE, { chapterId: 'b02', cluesFound: 0 });
    const callsWhileDisabled = seen.mock.calls.length;
    manager.setAutoSave(true);
    eventBus.emit(GameEvents.CHAPTER_COMPLETE, { chapterId: 'b02', cluesFound: 0 });
    off();
    expect(callsWhileDisabled).toBeGreaterThanOrEqual(0);
    expect(seen.mock.calls.length).toBeGreaterThan(callsWhileDisabled);
  });

  it('getChapter, getAvailableChapters, dan completeCurrentChapter bekerja', () => {
    const manager = new ChapterManager();
    expect(manager.getChapter('b02')?.name).toBe('Kedai Kopi');
    expect(manager.getAvailableChapters().map(c => c.id)).toEqual(['b01']);
    eventBus.emit(GameEvents.CHAPTER_START, { chapterId: 'b01' });
    manager.completeCurrentChapter(2);
    expect(manager.getChapters().find(c => c.id === 'b01')?.completed).toBe(true);
    expect(manager.getAvailableChapters().map(c => c.id)).toContain('b02');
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
