## v68.0.0

The logo now appears everywhere it belongs, favicons are legible at 16 px, and the version comes from package.json instead of hand-edited strings.

## Improvements

- **Logo in the shell.** The start gateway, loading screen, content warning, and main menu show the lantern lockup; the favicon and ICO use the lantern alone on a rounded dark tile so the mark reads at 16 px.
- **One version source.** Vite injects the package.json version into index.html (%APP_VERSION%) and the bundle (__APP_VERSION__), replacing the hardcoded strings, including a stale v49 in the main menu.

## v67.0.0

New logo: a lantern whose smoke curls into a question mark replaces the candle across icons, PWA assets, and the start screen.

## Improvements

- **New brand master.** brand/Main@2x.png is now the single source; the symbol, mono variants, app icon, maskable icon, stacked lockups, favicons (16/32/48 plus ico), PWA icons 192/512, Apple touch icon, og-image 1200x630, and a transparent title for the gateway are generated from it.
- **Wired up.** The gateway shows the logo instead of plain text, index.html and the manifest point at the PNG favicons, and brand/README.md documents the master, palette, and rules.

## v66.0.0

Photos can now uncover hidden traces: photographing a spot up close records a detail into the journal.

## Improvements

- **Photo investigation.** capturePhoto checks the anchors of the current scene against the camera at capture time; a trace within 4 m and 45 degrees of the view is written once to the journal and shown as a toast. public/data/traces.json holds ten observational traces across four scenes, with ID/EN text.
- **Tests.** Seven unit tests cover scene filtering, distance and angle limits, best-target choice, and loader normalization.

## v65.0.0

A competition demo mode: ?demo=1 plays a configured chapter for ten minutes, shows a countdown, and resets automatically without touching saves.

## Improvements

- **Demo package.** public/data/demo.json picks the chapter and duration (default b01, 10 minutes); the HUD shows a countdown, time-up restarts the page for the next visitor, and saving is disabled so a kiosk session never overwrites real progress.
- **Tests.** Five unit tests cover config parsing fallbacks, minute limits, and countdown formatting.

## v64.0.0

The evidence board now has deductions: link two clues to open a conclusion, which is saved to the journal.

## Improvements

- **Deductive board.** The board lists the player's clues in two pickers; matching pairs from public/data/deductions.json (five conclusions grounded in the clue texts) open a conclusion, while wrong pairs get a short hint. Opened conclusions are written once to the journal, so they survive reloads.
- **Tests.** Seven unit tests cover unordered pairs, duplicate links, invalid data, loader normalization, and failure paths.

## v63.0.0

Revisited rooms can now change with the story: scene builders receive a story snapshot, and the house shows a fallen family photo after the early confrontation.

## Improvements

- **Story-aware scenes.** SceneFactory.build accepts a StoryView snapshot (confrontation, Joy, conscience, conviction, trust) taken from the game variables; builders that opt in use it for small details without touching the script or saves. buildRumah lays the family photo face down on the table when konfrontasiDini is set, with a scene test asserting the variant.

## v62.0.0

The save/load flow moves out of the 2900-line Game class into its own tested module.

## Improvements

- **SaveFlow module.** buildSaveData, slot save, autosave, and load (validation, deserialize, chapter restore) now live in src/game/saveFlow.ts with injectable dependencies; eight unit tests cover corrupt saves, deserialize failures, failed chapter loads, and the happy path.
- **Smaller Game.** main.ts drops about 65 lines and the load path joins the coverage gate.

## v61.0.0

The ending gallery now includes a choice trail map: a branch tree derived from each ending's real requirements, with locked branches masked.

## Improvements

- **Choice trail.** buildChoiceTrail groups the 27 endings by the variables that actually separate them (coverage first, then distinct values), never repeating a key on one path, and the gallery renders it as a nested tree where nodes without an unlocked ending show as masked.
- **Tests.** 8 unit tests cover splitting, missing variables, determinism, depth limit, and masking, for 356 tests total.

## v60.0.0

Smoke, screen edge warmth, and whisper volume now drift with the story's conscience and conviction values, with no numbers on screen.

## Improvements

- **Conscience mirror.** conscienceTone maps nurani (0..4) and keyakinan (0..9) to a fog opacity scale, vignette warmth, and whisper volume; the vignette shader gains a warmth uniform and the ambience director scales only the whisper layer.

## v59.0.0

The player flashlight is now its own tested module instead of inline setup code in main.ts.

## Improvements

- **Flashlight module.** createFlashlight in src/game/flashlight.ts builds the spotlight, the Remaster shadow settings, and the volumetric cone, with three unit tests for desktop, touch, and classic mode.

## v58.0.0

The 1858-line scene builders file is split by scene family, with the registry left as a short map.

## Improvements

- **Builders split.** The house, forest, village, and interior builders now live in src/render/scenes/builders/ (rumah, hutan, desa, interior) with shared helpers in shared.ts; public exports through scenes.ts are unchanged.

## v57.0.0

Static scene meshes are merged per material, cutting draw calls by about a third with the visuals verified unchanged.

## Improvements

- **Merged static geometry.** SceneFactory combines direct-child opaque meshes that share a material, excluding colliders, sprites, animated objects, and pickable props near anchors; merged geometry bakes local transforms and the original cached geometry is kept.
- **Measured.** Draw items across the 19 scenes drop from 8706 to 5709 (34 percent), and visual regression passes on all 12 views.

## v56.0.0

Continuing an old save now opens with a short recap: the last objective and the three latest journal notes.

## Improvements

- **Continue recap.** When the save is older than six hours, the first scene load shows a "Previously" toast with the objective and up to three recent notes, built by a pure helper (src/game/recap.ts) with unit tests.

## v55.0.0

The flashlight shadow map drops to 512 on touch devices, keeping the Remaster look affordable on phone GPUs.

## Improvements

- **Lighter shadows on mobile.** Shadow resolution is 1024 only on desktop Remaster; coarse-pointer devices use 512.

## v54.0.0

Important sounds now appear as captions with a direction indicator, so deaf players or anyone playing muted still get patrol footsteps, whispers and the phone.

## Improvements

- **Sound captions.** AudioManager forwards every played sound (key and spatial position) to listeners; a caption catalog maps gameplay-relevant sounds to ID/EN text, and the HUD shows it briefly with the direction relative to the camera.
- **Toggle and tests.** Accessibility settings add Sound Captions (on by default), the pure direction math is unit-tested, and the suite totals 330 tests.

## v53.0.0

Scene teardown now lives in a tested helper, so the dispose path that prevents GPU memory growth between scenes is covered by unit tests.

## Improvements

- **Tested disposal.** disposeObject3D moved from main.ts to src/render/dispose.ts with six tests: geometry, material and textures are released, while cached resources and three's shared sprite geometry are kept.
- **Verified.** Lint, 322 tests, content audit, and build pass.

## v52.0.0

Two byte-identical audio files are now one: bara_jauh reuses distant_glow, dropping a duplicate from the build.

## Improvements

- **One file, two keys.** AUDIO_SAMPLES aliases bara_jauh to distant_glow (identical bytes), the duplicate mp3 is deleted, and the audio build script and ASSET_SOURCES.md note the alias.

## v51.0.0

The patrol character model drops 74 unused animations, cutting its download from 3.6 MB to 390 kB.

## Improvements

- **Smaller character model.** kaykit_rogue_hooded.glb keeps only Idle and Walking_A (the two clips the game plays), pruned with gltf-transform; skin, joints, meshes and texture are unchanged and the asset ledger hash is updated.
- **Verified.** Lint, 316 tests, content audit, build, and visual regression pass.

## v50.0.0

External textures are downscaled to 512 px, cutting about 2.5 MB of download for the same PS1 look.

## Improvements

- **Smaller textures.** The six Poly Haven JPGs are now 512 px (336 kB total, was 2.85 MB), regenerated by tools/_resize-textures.mjs; the asset ledger hashes and ASSET_SOURCES.md follow.
- **Verified.** Lint, 316 tests, content audit, and build pass.

## v49.0.0

Stealth difficulty is now a setting: Story, Normal, or Tense scales how fast patrol detection builds without changing story branches.

## Improvements

- **Stealth level setting.** The accessibility tab offers Story (0.5x), Normal (1x), and Tense (1.5x) detection speed, validated on load and import so an unknown value falls back to Normal.
- **Levels tested.** Stealth tests assert the detection delta per level and settings tests assert the enum sanitize, for 316 tests total.

## v48.0.0

A failed chapter load now asks the player whether to retry instead of dropping back to the menu silently.

## Improvements

- **Chapter load recovery.** When a chapter fails to load, a dialog offers Try again or Back; retry re-runs the same chapter load and back returns to the main menu.

## v47.0.0

Save imports now let the player pick the destination slot, and blocked storage is announced instead of silently limiting saves.

## Improvements

- **Import slot picker.** The import dialog lists slots 1 to 5 with their empty or used state, asks before overwriting a used slot, and no longer always writes to slot 1.
- **Storage fallback warning.** When IndexedDB is blocked, the game shows a toast that progress is stored only in this browser's localStorage.
- **Fallback state tested.** Save tests assert isUsingFallback in both the IndexedDB and localStorage paths.

## v46.0.0

Offline updates are now version-safe, the save and data paths are hardened, and the deployment only publishes builds that passed CI.

## Bug fixes

- **Service worker cache is versioned.** The cache name carries a hash of the built index.html, data and locales use network-first, old caches are dropped on activate, and a new worker waits until the player is told a new version is available instead of reloading mid-game.
- **Save manager edge cases.** getAllSaves validates IndexedDB entries like the fallback, corrupt slots are marked in the load screen instead of vanishing, put resolves on transaction commit and rejects on abort, a blocked IndexedDB open falls back cleanly, and a failed deserialize aborts the load with a message instead of continuing on a half state.
- **Deployment gated by CI.** The Pages workflow now runs only after the CI workflow on main succeeds, so a red build is never published.

## Improvements

- **Supply chain pinned.** Every GitHub Action is pinned to a commit SHA.
- **Dead references removed.** The Google Fonts preconnect and the unused PixelFont family are gone.
- **Content security policy added.** A strict CSP is injected at build time, with a SHA-256 hash for the one inline script and no unsafe-inline for scripts.
- **Three new save tests.** They cover blocked IndexedDB, transaction abort, and corrupt slot marking, for 314 tests total.

## v45.0.0

The audit's release blockers are fixed: unlicensed music is gone, imported saves can no longer inject HTML, and the local server stays inside dist.

## Bug fixes

- **Unlicensed music removed.** Mixkit Stock Music is not permitted in video games, so the three music recordings were deleted and music_trek_* now plays through the existing procedural synthesis.
- **Save import hardened.** Imported saves are size limited and validated field by field (day, hour, point of view, clue and inventory arrays, position), and slot text is escaped before rendering, closing a confirmed XSS path.
- **Local server contained.** serve.cjs now only serves dist, rejects path traversal and malformed URLs without crashing, and no longer exposes project files.
- **Adaptive quality respects the FPS cap.** Resolution no longer collapses to 240p when the player caps FPS at 30, and the ladder resets when adaptive quality is turned off.
- **Boot survives missing Web Audio.** The game starts silently instead of hanging when AudioContext is unavailable or blocked.
- **Endings persist globally.** Unlocked endings now live in a profile outside save slots, so the gallery and New Game Plus survive reload and a new game, and old saves are migrated at boot.
- **Chapter select no longer writes a partial save.** The chapter-select slot could be picked by Continue with missing journal and script state; selectChapter now only loads the chapter and relies on the chapter autosave.

## Improvements

- **Coverage scope widened again.** endingsProfile.ts joins the gate at 100 percent measured, while thresholds stay at 96 percent lines and 96 percent functions. Measured coverage is 97.95 percent lines and 97.17 percent functions.
- **Fifteen new tests.** They cover adaptive ladder decisions, audio init without Web Audio, the endings profile, and the chapter select save behavior, for 311 tests total.

## v44.0.0

The stealth director rises from partial to near-full coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Weakest gated module strengthened.** stealth.ts now measures 98.97 percent lines and 96 percent functions, up from 73.33 percent lines, while thresholds stay at 96 percent lines and 96 percent functions. Measured coverage is 97.93 percent lines and 97.13 percent functions.
- **Stealth flow tested.** Fifteen new tests cover load failure and network error handling, start guards for unknown and duplicate patrols, the KayKit character swap with idle and walk crossfades, swap guards, capsule fallback when loading fails, noise radius clamping and expiry, spatial footsteps, the warned, spotted, and lost events, detection rates for running, walking, and crouching, freeze on pause and dialog, hide zone radius and disable, ring attachment per scene, unknown id guards, view cone tracking, and dispose of the character template. 296 tests total.

## v43.0.0

The post-processing manager joins the coverage gate at full measured coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** postprocess.ts now counts toward the gate at 100 percent lines and functions measured, thresholds stay at 96 percent lines and 96 percent functions over the wider scope, and measured coverage is 97.17 percent lines and 96.53 percent functions.
- **Post-processing flow tested.** Ten new tests cover classic and remaster pass setup, internal resolution limits, effect toggles and brightness, vertex jitter forwarding, linear fog distance limits and ignores, clamped time and tension rendering, scene and camera swapping, and disposal. 281 tests total.

## v42.0.0

Every scene builder now runs under unit tests, and the whole scenes layer joins the coverage gate with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** The scenes layer (builders, kit, props, dynamics, and factory) now counts toward the gate at 97.00 percent lines measured, while thresholds stay at 96 percent lines and 96 percent functions over the wider scope. Measured coverage is 97.13 percent lines and 96.45 percent functions.
- **Scene builds tested.** Five new tests build every registered scene through the factory asserting non-empty groups, colliders, and finite bounds, verify the unknown-scene fallback room, run dynamic ticks and figure updates on built scenes, and exercise pickup animation and tick removal. 271 tests total.

## v41.0.0

The procedural texture library joins the coverage gate at full measured coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** textures.ts now counts toward the gate at 100 percent lines and functions measured, while thresholds stay at 96 percent lines and 96 percent functions over the wider scope. Measured coverage is 97.25 percent lines and 97.36 percent functions.
- **Textures tested.** Six new tests generate every pattern through a universal fake canvas context and verify caching and texture settings for soft dots, flame gradients, diamonds, wall diamonds, and light beams. 266 tests total.

## v40.0.0

The lighting manager joins the coverage gate at near-full measured coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** lighting.ts now counts toward the gate at 92.30 percent lines measured, while thresholds stay at 96 percent lines and 96 percent functions over the wider scope. Measured coverage is 96.83 percent lines and 97.24 percent functions.
- **Lighting flow tested.** Fifteen new tests cover sky and fog setup, immediate presets with and without directional lights, explicit celestial directions, preset transitions with mid-point interpolation, same-preset transition guards, one-sided directional and point light fades, horror flicker lifecycle and restoration, dynamic lights, fog refresh from settings, and dispose. 260 tests total.

## v39.0.0

The FPS camera controller joins the coverage gate at near-full measured coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** camera.ts now counts toward the gate at 92.09 percent lines measured, while thresholds stay at 96 percent lines and 96 percent functions over the wider scope. Measured coverage is 97.21 percent lines and 97.28 percent functions.
- **Camera flow tested.** Twenty new tests cover mouse and touch rotation with sensitivity and invert-Y, movement and diagonal normalization, sprint stamina drain and recovery, crouching, gravity and landing, wall collision and disabled colliders, world bounds clamping, NaN and fall recovery, footsteps and FOV kick, head bob and breathing, trauma shake, wake and generic view animations, face-toward, teleport guards, player height, and dispose. 245 tests total.

## v38.0.0

The particle system joins the coverage gate at full measured coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** particles.ts now counts toward the gate at 100 percent lines and functions measured, while thresholds stay at 96 percent lines and 96 percent functions over the wider scope. Measured coverage is 97.20 percent lines and 97.03 percent functions.
- **Particle flow tested.** Seven new tests cover standard particle creation and lifetime movement, loop respawn and non-loop sinking, fog rise and reset with alpha recovery, ember motion and respawn, rain fall and wrap-around, and remove, visibility, and dispose bookkeeping. 225 tests total.

## v37.0.0

The input manager joins the coverage gate at near-full measured coverage, and both thresholds rise again.

## Improvements

- **Coverage scope widened again.** input.ts now counts toward the gate at 99.17 percent lines measured, and thresholds rise to 96 percent lines and 96 percent functions. Measured coverage is 96.94 percent lines and 96.93 percent functions.
- **Input flow tested.** Twenty-one new tests cover key mapping and edge detection, run toggle latching, rebinding held keys, pointer lock requests and denial handling, gamepad axes and buttons with disconnect release, dual-touch joystick and look with tap-to-interact, blur and visibility release, look enabling, movement vectors, subscriptions, and dispose. 218 tests total.

## v36.0.0

The audio manager joins the coverage gate through a fake Web Audio context, and the line threshold rises again.

## Improvements

- **Coverage scope widened again.** audio.ts now counts toward the gate at 99.75 percent lines measured, and the line threshold rises to 95 percent while functions stay at 95 percent over the wider scope. Measured coverage is 96.31 percent lines and 96.54 percent functions.
- **Audio flow tested.** Eighteen new tests cover context initialization and blur muting, recording loads with in-flight deduplication, playback with recorded and synthesized buffers across every recipe family, spatial panning, loop replacement, fade stops, volume clamping, listener positioning in modern and legacy forms, all procedural sound types, suspend and resume, and dispose. 197 tests total.

## v35.0.0

The asset URL helper joins the coverage gate, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** paths.ts now counts toward the gate at 100 percent lines measured, while thresholds stay at 94 percent lines and 95 percent functions over the wider scope. Measured coverage is 95.23 percent lines and 96.18 percent functions.
- **Asset URL tested.** Three new tests cover deployment bases with and without a trailing slash and stripping of leading slashes from asset paths. 179 tests total.

## v34.0.0

The ambience director joins the coverage gate at full measured coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** ambience.ts now counts toward the gate at 100 percent lines, branches, and functions measured, while thresholds stay at 94 percent lines and 95 percent functions over the wider scope. Measured coverage is 95.22 percent lines and 96.16 percent functions.
- **Ambience flow tested.** Seven new tests cover quiet and hidden-document freezing, the first distant event timing and selection, NaN tension handling, rumble scheduling and its low-tension cap, and heartbeat onset, spacing, maximum-tension volume, and shutdown below 0.45. 176 tests total.

## v33.0.0

The interaction manager joins the coverage gate at full measured line coverage, with thresholds unchanged over the wider scope.

## Improvements

- **Coverage scope widened again.** interaction.ts now counts toward the gate at 100 percent lines measured, while thresholds stay at 94 percent lines and 95 percent functions over the wider scope. Measured coverage is 95.11 percent lines and 96.14 percent functions.
- **Interaction flow tested.** Ten new tests cover camera-aim target selection, condition, distance, and cone filtering, occlusion by world geometry and disabled colliders, dynamic goal and prompt updates, once-only consumption, dialog and busy-chain guards, and event-driven registration. 169 tests total.

## v32.0.0

The dialogue manager joins the coverage gate at full measured coverage, and the line threshold rises again.

## Improvements

- **Coverage scope widened again.** dialogue.ts now counts toward the gate at 100 percent lines and functions measured, and the line threshold rises to 94 percent while functions stay at 95 percent over the wider scope. Measured coverage is 94.70 percent lines and 96.24 percent functions.
- **Dialogue flow tested.** Ten new tests cover typewriter progression and completion, continue-to-skip, showText history and promise resolution, choice emission and resolution, dialog end clearing, text speed settings, and empty text. 159 tests total.

## v31.0.0

The save manager joins the coverage gate through a fake IndexedDB and the localStorage fallback, at unchanged thresholds over a wider scope.

## Improvements

- **Coverage scope widened again.** save.ts now counts toward the gate at 100 percent lines measured, while thresholds stay at 93 percent lines and 95 percent functions over the wider scope. Measured coverage is 94.36 percent lines and 95.98 percent functions.
- **Save flow tested.** Eleven new tests cover slot save and	continue selection, chapterless save rejection, corrupt fallback entries, export and import round-trips with checksum tamper rejection, structural validation including legacy saves without checksums, deletion, autosave, idempotent playtime tracking, IndexedDB store operations with failure rejection, and blocked IndexedDB falling back to localStorage. 149 tests total.

## v30.0.0

The audio key collector and the localization manager join the coverage gate, and the line threshold rises again.

## Improvements

- **Coverage scope widened again.** audioKeys.ts (already at full measured coverage) and i18n.ts (100 percent lines measured) now count toward the gate, and the line threshold rises to 93 percent while functions stay at 95 percent over the wider scope. Measured coverage is 93.65 percent lines and 95.75 percent functions.
- **I18n flow tested.** Nine new tests cover locale loading and caching, HTTP and network fallbacks, initialization with a chosen default locale, deep merge registration, locale switching, missing-key and non-string handling, parameter interpolation, and subscriptions. 138 tests total.

## v29.0.0

The tension director joins the coverage gate at full measured coverage, and both thresholds rise again.

## Improvements

- **Coverage scope widened again.** tension.ts now counts toward the gate at 100 percent lines and functions measured, and thresholds rise to 92 percent lines and 95 percent functions. Measured coverage is 93.08 percent lines and 95.84 percent functions.
- **Tension flow tested.** Fifteen new tests cover tension clamping and change-only emission, per-chapter base tension, decay to the floor, narrative and disabled suppression, the breath cycle, condition filtering for chapter, POV, time of day, flags, and max tension, every built-in execute payload, soft horror jumpscare guarding, and serialize round-trips. 129 tests total.

## v28.0.0

The shadow chase director joins the coverage gate at full measured coverage, and the line threshold rises again.

## Improvements

- **Coverage scope widened again.** chase.ts now counts toward the gate at 100 percent lines and functions measured, and the line threshold rises to 91 percent while functions stay at 94 percent over the wider scope. Measured coverage is 92.24 percent lines and 95.15 percent functions.
- **Chase flow tested.** Eight new tests cover narrative and soft horror blocking, speed clamping, replacement on restart, movement without overshoot, the single contact jumpscare with cooldown and return to origin, stop idempotence, and dispose. 114 tests total.

## v27.0.0

The phone manager joins the coverage gate at full line coverage, and the gate rises again.

## Improvements

- **Coverage scope widened again.** phone.ts now counts toward the gate at 100 percent lines and functions measured, and thresholds rise to 90 percent lines and 94 percent functions. Measured coverage is 91.75 percent lines and 95.04 percent functions.
- **Phone flow tested.** Nine new tests cover messages and read state, incoming calls with answer and decline through the call timer, flashlight gating without the senter item and battery drain to empty, radio tuning, signal clamping, scheduled debt and Rudi messages, and serialize round-trips. 106 tests total.

## v26.0.0

The journal manager joins the coverage gate at full line coverage, and the gate rises again.

## Improvements

- **Coverage scope widened again.** journal.ts now counts toward the gate at 100 percent lines measured, and thresholds rise to 89 percent lines and 93 percent functions. Measured coverage is 90.61 percent lines and 94.24 percent functions.
- **Journal flow tested.** Ten new tests cover built-in clue definitions, clue found events and duplicates, notes, opening the journal and evidence board, fetch definition loading in both payload shapes with HTTP and network fallbacks, locale rebuilds, and serialize round-trips. 97 tests total.

## v25.0.0

The chapter manager joins the coverage gate at full line coverage, and the gate rises again.

## Improvements

- **Coverage scope widened again.** chapter.ts now counts toward the gate at 100 percent lines and functions, and thresholds rise to 88 percent lines and 92 percent functions. Measured coverage is 89.65 percent lines and 93.67 percent functions.
- **Chapter flow tested.** Eight new tests cover chapter start and completion events, unlocking the next linear chapter, locked and open chapter selection, next chapter chaining, autosave toggling, and serialize round-trips against legacy saves without branch flags. 87 tests total.

## v24.0.0

A coverage deepening: state and the endings loader join the gated modules, with tests written to carry them.

## Improvements

- **Coverage scope widened.** state.ts and endings.ts now count toward the coverage gate, and thresholds rise to 86 percent lines and 90 percent functions. Measured coverage is 88.54 percent lines and 91.93 percent functions.
- **More unit tests.** Six new tests cover state get/set, echo, playtime and history limits, plus endings fetch loading, HTTP fallback, event triggering, and reset. 79 tests total.
- **Endings loader tested.** The fetch success path, the non-OK fallback to built-in endings, and raw data field picking are now exercised instead of assumed.

## v23.0.0

Keyboard play for drag puzzles: jigsaw, calendar, and evidence pieces can now be focused and placed without a mouse.

## New features

- **Keyboard drag puzzles.** Puzzle pieces, cards, clues, slots, and drop zones are focusable buttons activated with Enter or Space, reusing the existing click-to-place flow. Calendar drop zones and evidence slots carry day and category labels.

## v22.0.0

A localisation sweep: the last hardcoded English strings in the interface now follow the selected language.

## Bug fixes

- **Settings data tab.** Export Save, Import Save, and Reset Settings labels and buttons now use locale strings.
- **Key rebind prompt.** The listening button now reads Tekan tombol... in Indonesian instead of Press key...
- **Puzzle buttons.** The navigation move and timing act buttons now carry their own puzzle.move and puzzle.act labels instead of sharing Confirm.
- **Delete save prompt.** The fallback English delete confirmation string was removed in favour of the localized confirm text.

## v21.0.0

Small phone and chapter select polish: delete photos from the viewer, and see chapter progress at a glance.

## New features

- **Delete photo.** The photo viewer gains a delete action that removes the current photo from the saved phone photos.
- **Chapter progress.** Pilih Babak now shows how many chapters are complete out of the total listed.

## v20.0.0

A localisation and phone polish: settings dropdowns speak Indonesian fully, and saved photos can be viewed large.

## New features

- **Photo viewer.** Photo thumbnails in the phone Camera tab are now buttons that open a large view with a close action.

## Improvements

- **Settings labels localized.** FPS, joystick side, hint level, and colour vision options now use locale strings in both languages instead of hardcoded English.
- **Photo buttons.** Thumbnails carry numbered labels and a visible focus ring.

## v19.0.0

A dependency maintenance update: the renderer, build tooling, test runner, and linter move to their current versions in one pass.

## Improvements

- **Dependencies bumped.** Three moves to 0.187.0 with matching type definitions, Vite to 8.4.2, Vitest to 5.1.2, Lighthouse to 13.8.0, and typescript-eslint to 8.75.0.
- **SMAA sizing.** SMAAPass now takes its size through setSize as three r187 expects, keeping the Remaster pass sized at construction.

## Bug fixes

- **Photo alt text.** Saved phone photos now carry numbered alt labels for screen readers instead of empty alt text.

## v18.0.0

A zero-warning cleanup: script operations are fully typed, gallery cards join the keyboard chapter select, and the offline cache moves to version 3.

## New features

- **Keyboard gallery.** Unlocked ending cards are focusable and open with Enter or Space, with a visible focus ring. Locked cards stay unfocusable.

## Improvements

- **Lint zero warnings.** ScriptOperation now declares the fields every op uses, so the last explicit any in the codebase is gone. Eslint reports no errors and no warnings.
- **Offline cache v3.** The service worker cache name moves to asap-cache-v3 so stale on-demand chapter and audio entries are purged on the next activation.

## v17.0.0

The branch endings are complete: b25alt, b26alt, and b29alt now end their own stories, bringing the gallery to 27 endings.

## New features

- **Ending 25 Memutar dari Kedai.** Circling away from the shop in b25alt ends Raka story without the mirror door.
- **Ending 26 Jalan Memutar.** Staying on the forest path in b26alt ends Dimas story inside the small forest.
- **Ending 27 Menunggu di Tepi.** Waiting at the forest edge in b29alt ends Raka story before noon. Every branch chapter now has its own ending.

## v16.0.0

More branch endings and a friendlier chapter select: two endings from b24alt and b28alt, a currently playing marker, and keyboard support.

## New features

- **Ending 23 Radio di Gubuk Belakang.** Staying with the hut radio in b24alt ends Dimas story mid song.
- **Ending 24 Di Ladang Joy.** Staying in the field in b28alt ends Dimas story under the hall song. The gallery now lists 24 endings.
- **Currently playing marker.** Pilih Babak labels the chapter in progress and highlights its row.
- **Keyboard chapter select.** Open chapters are focusable and respond to Enter and Space, with a visible focus ring. Locked chapters stay unfocusable with their padlock.

## Improvements

- **Chapter tests.** Three unit tests now cover chapter select availability, completion, and the current marker, 73 tests total.

## v15.0.1

A chapter select fix: locked chapters now show a padlock instead of looking clickable.

## Bug fixes

- **Locked chapter icon.** Chapters that are not open yet show a padlock, a Belum terbuka label, and a dimmed row in Pilih Babak. They no longer accept clicks, so they cannot bounce the player back to the main menu.
- **Chapter data.** Chapter select data now carries an explicit unlocked flag matching the select guard (available or completed), covered by two new unit tests.

## v15.0.0

A branch endings update: two new endings hidden in alternate chapters, plus a viewport accessibility fix.

## New features

- **Ending 21 Gang Belakang Kedai.** Staying in the back lane in b27alt ends Raka story without replying to Dimas.
- **Ending 22 Fajar di Tepi Hutan.** Staying at the forest edge in b30alt ends Dimas story at dawn. The gallery now lists 22 endings.

## Improvements

- **Viewport zoom.** The viewport meta no longer blocks user scaling, clearing the last Lighthouse accessibility note.

## Bug fixes

- **Branch exit races.** Branch chapter exits now resolve through dialog choices, so an ending choice can no longer race a trailing chapterEnd.

## v14.0.0

A polish update: two more branch chapters completing the b24 to b30 door pattern, fully typed puzzle data, and tree LOD.

## New features

- **B24ALT Gubuk Belakang Balai.** The hall door gains a third choice to the briefing hut radio.
- **B25ALT Memutar dari Kedai.** The mirror door gains a third choice around through the village road. The chapter set now has 41 JSON files.
- **Tree LOD.** Individual trees swap their two crowns for one cone beyond 40 meters, keeping the trunk collider unchanged.

## Improvements

- **Lint hygiene.** Puzzle data is now a typed PuzzleData shape, lowering warnings from 18 to 1. The remaining warning is the free form script operation index.

## Bug fixes

- **Puzzle field guards.** Jigsaw images, evidence slots, and navigation instructions now go through typed fallbacks instead of unchecked any values.

## v13.0.0

A branching update: three new alternate chapters behind the door choices of b27, b28, and b30, plus typed save layers everywhere else.

## New features

- **B27ALT Jalan Belakang Warung.** The coffee shop door gains a third choice to the back lane behind Mak Yah stall.
- **B28ALT Menyeberang Ladang.** The village hall door gains a third choice across Joy field to the forest edge.
- **B30ALT Fajar yang Tertunda.** Going home at dawn gains a choice to pause at the forest edge first. The chapter now has 39 JSON files.

## Improvements

- **Lint hygiene.** Explicit any types were removed from chapter, journal, phone, tension, endings, state, interaction, dialog, settings, particles, and script layers, lowering warnings from 55 to 18.

## Bug fixes

- **Phone battery restore.** A saved battery or signal of zero now restores as zero instead of resetting to full.

## v12.0.0

A senses refinement: patrol walk pace sync, Coloured speaker names, a Kenney bookcase in the village hall, and a stricter coverage gate.

## New features

- **Walk pace sync.** Patrol walk animation time scale follows the route speed, clamped between 0.6 and 1.8.
- **Speaker colours.** Dialog speaker names and history entries use the same deterministic hash palette as the avatar.
- **Village hall bookcase.** An open Kenney bookcase from the CC0 Furniture Kit stands against the back wall beside the concrete panel.

## Improvements

- **Coverage gate raised.** Line threshold is now 83 percent with a stealth dispose test, 70 tests total.
- **Lint hygiene.** Explicit any types were removed from the main game handlers, lowering warnings from 109 to 55.

## Bug fixes

- **Ending fallback.** Evaluating an ending when no ending data is loaded no longer passes a partial object to the ending screen.

## v11.0.0

A senses update: eased doors, spatial patrol footsteps, more colour vision palettes, Kenney furniture, and a stricter coverage gate.

## New features

- **Eased doors.** Hinged doors now swing with an easeInOutCubic over 0.55 seconds, interruptible mid swing.
- **Patrol footsteps.** Stealth patrols emit spatial footsteps tied to stride distance and player proximity.
- **Colour vision palettes.** Protanopia and tritanopia palettes join deuteranopia in Accessibility settings.
- **Kenney furniture.** A lounge sofa, modern chair, and floor lamp from the CC0 Furniture Kit dress the coffee shop corner.

## Improvements

- **Coverage gate raised.** Line threshold is now 82 percent with noise and hide zone tests.
- **Lint hygiene.** Explicit any types were removed from save, audio, dialogue, endings, and script layers, lowering warnings from 113 to 109.

## Bug fixes

- **Settings sanitize.** Colour vision values outside the enum fall back to normal on load and import.

## v10.0.0

A feel update: sprint stamina, tension driven music ducking, patrol LOD, richer save slots, and a stricter coverage gate.

## New features

- **Sprint stamina.** Running drains over about six seconds and recovers while walking, with a HUD bar that appears when stamina is not full.
- **Patrol LOD.** The animated character shows up close and swaps to the cheap capsule beyond fifteen meters.
- **Save slot details.** Load cards now show the clue count beside playtime and date.

## Improvements

- **Music ducking.** Background music ducks as tension rises, checked four times per second.
- **Coverage gate raised.** Line threshold is now 80 percent with loader tests for schedules, crafting, and patrol data.
- **Lint hygiene.** Explicit any types were removed from save, audio, and script layers, lowering warnings from 119 to 113.

## Bug fixes

- **Save slot typing.** Slot parsing uses typed records instead of any.

## v9.0.0

A refinement update: offline precache, more achievements, dialog avatars, a second PBR surface, and stricter quality gates.

## New features

- **Offline core.** The service worker precaches the document, base locales, and small data files at install, then keeps the stale while revalidate strategy.
- **More achievements.** First echo, first craft, and first photo now unlock from the main menu gallery.
- **Dialog avatars.** Each speaker gets a hashed colour initial avatar beside their name.
- **Reduce motion.** A new accessibility toggle calms interface motion and camera bob independent of the OS preference.
- **Concrete panel.** A second Poly Haven CC0 PBR set dresses the village hall back wall.

## Improvements

- **Coverage gate raised.** Line threshold is now 75 percent with achievement tests included.
- **Lint hygiene.** Explicit any types were removed from save, audio, and script layers, lowering warnings from 119 to 114.

## Bug fixes

- **Phone sync.** Manager messages and calls now reach the phone UI with a toast on new messages.
- **Phone tabs.** Six tabs wrap to two rows instead of overlapping the close button.

## v8.0.0

A hardening update: branch chapters, twelve visual regression views, a coverage gate, and cleaner core typing.

## New features

- **Branch chapters.** B26 and B29 gain alternate routes through B26ALT and B29ALT, reached by dialog choices and returning to the linear arc.
- **Coverage gate.** CI runs coverage with line and function thresholds over stealth, crafting, schedule, echo, events, and settings modules.
- **Twelve views.** Visual regression now guards lorong, balai, kedai, street, and finale scenes as well.

## Improvements

- **Unit tests.** Thirteen new tests cover schedules, crafting, stealth detection, and the echo catalogue with mocked fetch.
- **Lint hygiene.** Explicit any types were removed from the event bus, i18n, and settings layers, lowering warnings from 127 to 119.

## Bug fixes

- **Settings merge.** Deep merge inputs are typed records instead of any, keeping imported settings sanitized.

## v7.0.0

A polish update: readable patrol vision, a true Remaster chain with SMAA and a volumetric cone, camera feel, and broader visual regression coverage.

## New features

- **Vision cone.** Patrols project a ground cone that shifts from amber to red as detection rises.
- **Hide rings.** Active hide zones show a pulsing ring in the scene.
- **Remaster chain.** SMAA anti aliasing and an OutputPass join the existing ACES tone mapping and flashlight shadows.
- **Volumetric cone.** A fading light cone follows the flashlight in Remaster mode.
- **Six regression views.** Lorong and balai scenes join the visual baseline.

## Improvements

- **Camera feel.** Landing dip and a small sprint FOV kick are damped framerate independently.
- **Detection feedback.** The HUD meter shifts colour at warning thresholds and a blip marks the halfway rise.
- **Toast queue.** Toasts play one at a time instead of stacking.

## Bug fixes

- **Patrol facing.** The character walks toward its facing direction after a 180 degree yaw correction verified by screenshot.

## v6.0.0

The completion update: five new chapters, three new puzzles, quick time events, phone camera, schedules, and the remaining interface polish.

## New features

- **Final chapters.** Chapters b26 to b30 close the arc with endings 17 to 20 and a dawn finale.
- **Three puzzles.** Knock sequence, cable matching, and letter cipher join the puzzle screen.
- **Quick time events.** The `qte` script op asks for one key press inside a time bar and resolves safely on timeout.
- **Phone camera.** A Camera tab captures the current frame into save photos.
- **Schedules and messages.** NPC schedules greet arriving players, patrols obey active hours, and `phoneMessage` delivers incoming texts.
- **Adaptive quality.** Optional FPS driven resolution scaling keeps frame time steady on weaker devices.
- **Remappable gamepad.** Interact, run, and pause buttons can be rebound in Settings.
- **Credits screen.** Team and open licensed asset sources are listed from the main menu.

## Improvements

- **Gallery filter.** Endings can be filtered to all, unlocked, or locked.
- **History search.** Dialog history can be searched by speaker or text.
- **Instanced grass.** Roadside tufts render as one instanced draw in village street scenes.

## Bug fixes

- **HUD keys.** Detection and quick settings labels use real locale keys.

## v5.0.0

A visual upgrade with licensed CC0 assets, animated patrols, a Remaster quality tier, and a new mirror chapter.

## New features

- **Animated patrol.** A KayKit character with idle and walk clips replaces the patrol capsule, with smooth facing and noise investigation.
- **Remaster quality.** An optional sharp tier adds ACES tone mapping and flashlight shadows while Classic PS1 stays the default.
- **Mirror chapter.** Chapter b25 adds a mirror alignment puzzle, noise and perception script ops, and ending 16.
- **PBR pilot.** Poly Haven wood textures dress the roadside crates in village street scenes.

## Improvements

- **Asset governance.** Every external file is tracked in `asset-ledger.json` with license, source, and hash, enforced by the content audit.
- **Smoother motion.** Patrol facing uses framerate independent damping and animation crossfades.

## Bug fixes

- **HUD labels.** Detection and quick settings now show translated text instead of raw keys.
- **Patrol facing.** The character model yaw is corrected so it walks toward its facing direction.

## v4.0.0

A systems update with two new puzzles, save import, quick settings, and safe graphics recovery.

## New features

- **Code hall chapter.** Chapter b24 adds Morse radio and phone keypad puzzles, plus ending 15.
- **Save import.** The Load screen accepts a validated JSON save into Slot 1.
- **Quick settings.** A HUD button opens Settings during play and returns to the game on close.
- **Graphics recovery.** Lost WebGL context pauses the game and resumes safely when restored.

## Improvements

- **Puzzle variety.** The puzzle screen now supports eight types with the same help and skip rules.
- **Status feedback.** Import results are shown in the Load screen without leaving it.

## Bug fixes

- **Listener count.** The quick settings button reuses one bound handler instead of stacking listeners.

## v3.0.0

A narrative update with echo recordings, New Game Plus, perception effects, and a new dream chapter.

## New features

- **Dream chapter.** Chapter b23 adds echo recordings, two endings, and a new phone tab for recovered audio.
- **New Game Plus.** Finish an ending to carry variables, echoes, and unlocked endings into a fresh run.
- **Perception.** Low conviction shifts the world colour and adds distant whispers, disabled by accessibility settings.

## Improvements

- **Echo catalogue.** Recordings are defined in `echoes.json` and validated like other content.
- **Save values.** New game and migration paths keep new state fields consistent.

## Bug fixes

- **Menu state.** New Game Plus stays disabled until an ending has been unlocked.

## v2.0.0

An experience and mechanics update with stealth, crafting, a new chapter, and a clearer interface.

## New features

- **Stealth chapter.** Chapter b22 adds patrol routes, a detection meter, hide zones, and ending 12.
- **Crafting.** Recipes from `recipes.json` can be assembled in a new inventory panel.
- **Locked choices.** Dialog options whose conditions are not met stay visible with a short reason.
- **Design tokens.** Focus rings, motion tokens, and reduced motion support are applied across the interface.

## Improvements

- **Detection feedback.** The HUD shows detection and hidden status with a compact meter.
- **Save compatibility.** Old saves gain default values for new variables when loaded.
- **Interaction polish.** Buttons have active states and modal panels use a consistent entrance animation.

## Bug fixes

- **Dialog identity.** Choices without a target node still resolve to the correct option.
- **Listener hygiene.** Inventory craft buttons reuse one bound handler instead of stacking listeners.

## v1.1.0

A content and reliability update that adds a new chapter, a shadow chase mechanic, and fixes across saves, input, audio, UI, and rendering.

## New features

- **Shadow lane chapter.** Chapter b21 adds a new `lorong_bayang` scene and ending 11 with Indonesian and English dialogue.
- **Shadow chase.** New `startChase` and `stopChase` script ops spawn a follower that reacts to player proximity and is disabled in Narrative Mode and Soft Horror.
- **Joystick side setting.** The saved left or right joystick choice now changes the touch control zones.

## Improvements

- **Deterministic visuals.** Grain time uses real frame delta, dynamic ticks no longer skip a callback, and the visual regression baseline is stable across runs.
- **Leaner render loop.** Camera, lighting, and scene visibility checks reuse scratch objects or throttle DOM reads, and shared textures are no longer disposed between scenes.
- **Cleaner teardown.** Render subsystems, window listeners, and settings subscriptions are released on dispose, with audio context listeners and game globals handled too.
- **Safer content validation.** `loadScene` now requires a real chapter id, and dialog choices with `onSelect` but no target node execute correctly.

## Bug fixes

- **Save validation.** IndexedDB failures fall back to localStorage, and load rejects malformed or checksum-mismatched saves.
- **Touch input.** Separate touch identifiers keep movement and look working together, and rebinds swap collided keys instead of silently dropping one.
- **Audio.** Procedural sounds respect spatial options and unique source ids, and window listeners are removed on dispose.
- **Phone and UI.** The phone clock interval and stacked listeners are stopped, the key rebind listener can be cancelled, and the prologue skip listener is detached on hide.
- **Script flow.** Stale operation chains stop after a chapter change, and tension events emit only when the value changes.
