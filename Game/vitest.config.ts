import { defineConfig } from 'vitest/config';

// Unit test logika core (state, settings, events, endings) di environment
// node murni: tanpa DOM/Canvas/WebGL. localStorage disediakan stub di
// src/test/setup.ts supaya singleton (settingsManager) yang membaca
// penyimpanan saat evaluasi modul tetap bisa diimpor.
export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text'],
      include: [
        'src/game/state.ts',
        'src/game/saveFlow.ts',
        'src/game/deductions.ts',
        'src/game/traces.ts',
        'src/game/endings.ts',
        'src/game/endingsProfile.ts',
        'src/game/chapter.ts',
        'src/game/journal.ts',
        'src/game/phone.ts',
        'src/game/chase.ts',
        'src/game/tension.ts',
        'src/game/audioKeys.ts',
        'src/core/i18n.ts',
        'src/core/paths.ts',
        'src/core/save.ts',
        'src/core/audio.ts',
        'src/core/input.ts',
        'src/game/dialogue.ts',
        'src/game/interaction.ts',
        'src/game/ambience.ts',
        'src/render/particles.ts',
        'src/render/camera.ts',
        'src/render/lighting.ts',
        'src/render/textures.ts',
        'src/render/dispose.ts',
        'src/render/scenes/*.ts',
        'src/render/postprocess.ts',
        'src/game/stealth.ts',
        'src/game/crafting.ts',
        'src/game/schedule.ts',
        'src/game/echo.ts',
        'src/core/events.ts',
        'src/core/settings.ts',
        'src/core/achievements.ts'
      ],
      thresholds: {
        lines: 96,
        functions: 96
      }
    }
  }
});
