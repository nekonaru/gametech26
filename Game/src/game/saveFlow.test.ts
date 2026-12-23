import { describe, it, expect, vi } from 'vitest';
import { SaveFlow, type SaveFlowDeps, type SaveFlowHost, type LoadedSaveData } from './saveFlow.js';

function makeFlow() {
  const host: SaveFlowHost = {
    notify: vi.fn(),
    returnFromOverlay: vi.fn(),
    startNewGame: vi.fn(async () => undefined),
    startPlaying: vi.fn(),
    backToMenu: vi.fn()
  };
  const deps = {
    save: {
      saveToSlot: vi.fn(async () => undefined),
      autoSave: vi.fn(async () => undefined),
      isValidSaveData: vi.fn(() => true)
    },
    state: {
      getState: vi.fn(() => ({ hari: 2, jam: '20:00' })),
      get: vi.fn(() => 'b01'),
      deserialize: vi.fn()
    },
    chapters: { serialize: vi.fn(() => ({ chapter: 1 })), deserialize: vi.fn() },
    journal: { serialize: vi.fn(() => ({ notes: [] })), deserialize: vi.fn() },
    runner: {
      serialize: vi.fn(() => ({ objectiveId: 'o1' })),
      deserialize: vi.fn(),
      loadChapter: vi.fn(async () => undefined)
    }
  };
  const flow = new SaveFlow(host, deps as unknown as SaveFlowDeps);
  return { flow, host, deps };
}

const saveData = (overrides: Record<string, unknown> = {}): LoadedSaveData => ({
  currentChapter: 'b01',
  chapterManager: { chapter: 1 },
  journal: { notes: [] },
  scriptRunner: { objectiveId: 'o1' },
  ...overrides
} as unknown as LoadedSaveData);

describe('SaveFlow', () => {
  it('menyusun payload save dari state dan serializer', () => {
    const { flow, deps } = makeFlow();
    const data = flow.buildSaveData() as unknown as Record<string, unknown>;
    expect(data.hari).toBe(2);
    expect(data.chapterManager).toEqual({ chapter: 1 });
    expect(data.journal).toEqual({ notes: [] });
    expect(data.scriptRunner).toEqual({ objectiveId: 'o1' });
    expect(typeof data.savedAt).toBe('number');
    expect(deps.state.getState).toHaveBeenCalled();
  });

  it('menulis slot lalu menutup overlay, dan memberi tahu bila gagal', async () => {
    const { flow, host, deps } = makeFlow();
    await flow.saveToSlot('slot-1');
    expect(deps.save.saveToSlot).toHaveBeenCalledWith('slot-1', expect.objectContaining({ hari: 2 }));
    expect(host.notify).toHaveBeenCalled();
    expect(host.returnFromOverlay).toHaveBeenCalled();

    deps.save.saveToSlot.mockRejectedValueOnce(new Error('penuh'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await flow.saveToSlot('slot-1');
    expect(host.notify).toHaveBeenLastCalledWith(expect.any(String), expect.stringContaining('saveFailed'));
    expect(host.returnFromOverlay).toHaveBeenCalledTimes(1);
  });

  it('autosave memberi toast saat sukses dan tidak melempar saat gagal', async () => {
    const { flow, host, deps } = makeFlow();
    await flow.autoSave();
    expect(deps.save.autoSave).toHaveBeenCalled();
    expect(host.notify).toHaveBeenCalled();

    deps.save.autoSave.mockRejectedValueOnce(new Error('kuota'));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await expect(flow.autoSave()).resolves.toBeUndefined();
  });

  it('save tanpa bab atau gagal validasi memulai permainan baru', async () => {
    const { flow, host, deps } = makeFlow();
    await flow.load(saveData({ currentChapter: null }));
    expect(host.startNewGame).toHaveBeenCalledTimes(1);

    deps.save.isValidSaveData.mockReturnValueOnce(false);
    await flow.load(saveData());
    expect(host.startNewGame).toHaveBeenCalledTimes(2);
    expect(deps.state.deserialize).not.toHaveBeenCalled();
  });

  it('deserialize yang melempar kembali ke menu dengan pesan', async () => {
    const { flow, host, deps } = makeFlow();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    deps.state.deserialize.mockImplementationOnce(() => { throw new Error('rusak'); });

    await flow.load(saveData());

    expect(host.notify).toHaveBeenCalled();
    expect(host.backToMenu).toHaveBeenCalled();
    expect(host.startPlaying).not.toHaveBeenCalled();
    expect(deps.runner.loadChapter).not.toHaveBeenCalled();
  });

  it('memuat save valid: pulihkan bab, jurnal, naskah, lalu bermain', async () => {
    const { flow, host, deps } = makeFlow();
    await flow.load(saveData());

    expect(deps.chapters.deserialize).toHaveBeenCalledWith({ chapter: 1 });
    expect(deps.journal.deserialize).toHaveBeenCalledWith({ notes: [] });
    expect(deps.runner.loadChapter).toHaveBeenCalledWith('b01');
    expect(deps.runner.deserialize).toHaveBeenCalledWith({ objectiveId: 'o1' });
    expect(host.startPlaying).toHaveBeenCalled();
    expect(host.startNewGame).not.toHaveBeenCalled();
  });

  it('data kosong diabaikan dan save tanpa bab/jurnal tetap bisa dimuat', async () => {
    const { flow, host, deps } = makeFlow();
    await flow.load(null as unknown as LoadedSaveData);
    expect(host.startNewGame).not.toHaveBeenCalled();

    await flow.load(saveData({ chapterManager: undefined, journal: undefined }));
    expect(deps.chapters.deserialize).not.toHaveBeenCalled();
    expect(deps.journal.deserialize).not.toHaveBeenCalled();
    expect(host.startPlaying).toHaveBeenCalled();
  });

  it('bab yang gagal dimuat tidak berpura-pura bermain', async () => {
    const { flow, host, deps } = makeFlow();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    deps.state.get.mockReturnValue('');

    await flow.load(saveData());

    expect(host.startNewGame).toHaveBeenCalled();
    expect(host.startPlaying).not.toHaveBeenCalled();
  });
});
