import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ambienceDirector } from './ambience.js';
import { audioManager } from '../core/audio.js';

type AmbienceInternals = {
  distantTimer: number;
  rumbleTimer: number;
  heartbeatTimer: number;
  heartbeatOn: boolean;
};

function internals(): AmbienceInternals {
  return ambienceDirector as unknown as AmbienceInternals;
}

describe('AmbienceDirector', () => {
  beforeEach(() => {
    const state = internals();
    state.distantTimer = 14;
    state.rumbleTimer = 8;
    state.heartbeatTimer = 0;
    state.heartbeatOn = false;
    vi.spyOn(audioManager, 'play').mockReturnValue(null);
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  it('quiet membekukan semua timer', () => {
    ambienceDirector.update(100, { quiet: true, tension: 1 });
    expect(audioManager.play).not.toHaveBeenCalled();
    expect(internals().distantTimer).toBe(14);
  });

  it('dokumen tersembunyi membekukan semua timer', () => {
    vi.stubGlobal('document', { hidden: true });
    ambienceDirector.update(100, { quiet: false, tension: 1 });
    expect(audioManager.play).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('suara jauh pertama muncul setelah 14 detik dengan volume dasar terendah', () => {
    ambienceDirector.update(13, { quiet: false, tension: 0 });
    expect(audioManager.play).not.toHaveBeenCalled();
    ambienceDirector.update(1, { quiet: false, tension: 0 });
    expect(audioManager.play).toHaveBeenCalledWith('dog_bark', { category: 'ambience', volume: 0.07 * 0.75 });
    expect(internals().distantTimer).toBe(19);
  });

  it('pemilihan suara jauh mengikuti Math.random dan kategori event', () => {
    vi.mocked(Math.random).mockReturnValue(0.999);
    internals().distantTimer = 0;
    ambienceDirector.update(0, { quiet: false, tension: 0 });
    expect(audioManager.play).toHaveBeenCalledWith('static', {
      category: 'sfx',
      volume: expect.closeTo(0.04 * (0.75 + 0.999 * 0.5), 5)
    });
  });

  it('tegangan NaN diperlakukan sebagai 0', () => {
    ambienceDirector.update(0, { quiet: false, tension: Number.NaN });
    expect(audioManager.play).not.toHaveBeenCalled();
    expect(internals().rumbleTimer).toBe(8);
  });

  it('gemuruh muncul pada tegangan menengah dan timernya dijepit saat tegangan rendah', () => {
    ambienceDirector.update(8, { quiet: false, tension: 0.5 });
    expect(audioManager.play).toHaveBeenCalledWith('rumble', { category: 'ambience', volume: expect.closeTo(0.24, 10) });
    expect(internals().rumbleTimer).toBeCloseTo(18.5);
    // Tegangan rendah menjepit timer gemuruh ke maks 10 detik.
    ambienceDirector.update(0, { quiet: false, tension: 0 });
    expect(internals().rumbleTimer).toBe(10);
    vi.mocked(audioManager.play).mockClear();
    ambienceDirector.update(10, { quiet: false, tension: 0.5 });
    expect(audioManager.play).toHaveBeenCalledWith('rumble', expect.anything());
  });

  it('detak jantung mengikuti ambang dan merambat, lalu berhenti di bawah 0.45', () => {
    // Di bawah ambang atas: tidak ada detak.
    ambienceDirector.update(0, { quiet: false, tension: 0.5 });
    expect(audioManager.play).not.toHaveBeenCalled();

    // Di ambang 0.62: detak pertama langsung (timer mulai 0), volume dasar.
    ambienceDirector.update(0, { quiet: false, tension: 0.62 });
    expect(audioManager.play).toHaveBeenCalledWith('heartbeat', { category: 'sfx', volume: 0.2 });
    expect(internals().heartbeatTimer).toBeCloseTo(1.05);

    // Setengah detik kemudian belum waktunya; total 1.1 detik memicu lagi.
    vi.mocked(audioManager.play).mockClear();
    ambienceDirector.update(0.5, { quiet: false, tension: 0.62 });
    expect(audioManager.play).not.toHaveBeenCalled();
    ambienceDirector.update(0.6, { quiet: false, tension: 0.62 });
    expect(audioManager.play).toHaveBeenCalledTimes(1);

    // Tegangan maksimum: volume penuh (timer dikosongkan agar detak berikutnya langsung jatuh tempo).
    vi.mocked(audioManager.play).mockClear();
    internals().heartbeatTimer = 0;
    ambienceDirector.update(0, { quiet: false, tension: 1 });
    expect(audioManager.play).toHaveBeenCalledWith('heartbeat', { category: 'sfx', volume: 0.62 });

    // Turun ke bawah 0.45 mematikan detak dan mengosongkan timer.
    ambienceDirector.update(0, { quiet: false, tension: 0.4 });
    expect(internals().heartbeatOn).toBe(false);
    expect(internals().heartbeatTimer).toBe(0);
  });
});
