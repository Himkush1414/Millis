# Progress

Living status of the Millis build. Updated as work lands.

## Done

- Safety tooling: git-ignored `.env`, `scripts/push.sh` (token passed via `GIT_ASKPASS` and never written to disk/config), pre-commit secret scanner (`scripts/check-secrets.sh`, `.githooks/`).
- Research docs: `docs/RESEARCH.md`, `docs/GAMES.md`, `docs/DIFFICULTY.md`.
- Expo SDK 58 scaffold (TypeScript strict, expo-router, reanimated 4, svg, expo-audio, haptics, AsyncStorage), `eas.json` with an APK `preview` profile.
- Engine: seeded RNG, data-driven difficulty, tiers, checkpoints, keys/revive, run reducer, save/persistence with sanitising, flash guard, mock purchase service — all with Jest tests.
- Design system: tokens, tier themes, fonts, glass/buttons/icons, animated tier backgrounds.
- Brand: original SVG mark + wordmark, `scripts/generate-assets.mjs` (icons, adaptive icon, splash, favicon, banner).
- Procedural audio: `scripts/generate-audio.mjs` → 240 WAVs (UI, stingers, 50×3 game sounds, voices, 5 music loops + legendary layer); pooled native engine, Web Audio engine on web.
- Cast: 10 original SVG characters with 6 expressions, blinking/idle motion, dialogue director, typewriter speech bubbles with blip voices.
- Screens: animated splash, photosensitivity warning, menu, play (intro, countdown, HUD, breather, Beast flash + cameo, tier stingers, milestones, fail/revive, pause, Beyond Human + Ultimate cinematics), level map, cast, stats, settings, mock shop, dev-only debug menu.
- Mini-games: all 50 levels implemented, each in its own file under `src/games/levels/`; a test asserts one unique game per level with sounds and text, and the registry lookup is strict.
- Polish: toasts capped at two (simultaneous cast unlocks merged), level transitions, breathers, Beast flash, cameo and level-30/50 endings checked through a dev-only web test hook.
- Final polish (branch `polish/final-fixes`):
  - The game stage, HUD and rule chip fade out under every full-screen moment (breather, milestone, tier stinger, fail panel, level-30/50 cinematics), so no game text shows through.
  - Counts are pluralized everywhere through `plural()` (`1 run`, `2 runs`, `1 level`, `+1 key`).
  - Only real checkpoints (5, 10, 15 … 50) are called checkpoints. After level 14 the breather now says "Level 14 cleared" and "Up next · Level 15 · Checkpoint". Level 19 shows "Milestone", level 25 shows "Checkpoint cleared", and cast lines that mention a checkpoint are only picked on checkpoint levels.
  - Expo SDK 58 patch updates applied (expo-doctor 20/20).
- Verified: `tsc --noEmit`, lint, Jest (10 suites, 74 tests), `npx expo export -p web`, `npx expo-doctor` 20/20. The production bundle contains no token, no `GITHUB_ACCESS_TOKEN` name and no `__millis` test hook. Headless Chromium screenshots of levels 4, 14, 19, 25, 30, 50 and a fail panel show clean backdrops and correct labels.
- README.md: setup, checks, APK build.
- `docs/DECISIONS.md` (why the main choices were made, including how to replace the mock shop with real Play Billing) and `docs/CREDITS.md` (original assets, OFL fonts, libraries).
- Pull request: https://github.com/Himkush1414/Millis/pull/1 (`polish/final-fixes` → `main`, open, not merged).

## Part A: native crash fix (branch `fix/native-crashes`, done, PR open)

- Cause of the Android crash `Cannot add new property 'hitAt'`: in dev builds, native Reanimated locks every object a worklet captures (warning-only setters, no new keys). Mole Mash's worklet captured the critter object, and the game then added `hitAt`. Declaring `hitAt: null` alone would not have worked: the write would be silently dropped.
- Fixed: levels 2, 23, 34, 35, 43 (would crash) and 11, 20, 26, 31, 44 (writes silently dropped). All `useAnimatedStyle` calls go through `src/anim/worklets.ts`: no deps arrays (both Reanimated warnings gone: play.tsx, Hud.tsx) and a dev-only capture lock (flag in `src/dev/flags.ts`, ESLint enforces the import). Library worklets are skipped.
- Native safety nets: pooled audio rate reset, max 40 native audio players (LRU), haptics never throw, touch timestamps when on the same clock, keep-awake that never throws.
- Tests: lock and touch-timing unit tests; `strict-captures.test.tsx` plays all 50 games with a random player under the lock (17 precision levels pinned in `KNOWN_SILENT`).
- Verified: tsc, lint, Jest 13 suites / 137 tests, web export, expo-doctor 20/20, and a dev-web browser pass of all 50 levels with random taps, holds and drags under the lock: 0 page errors.
- Not verifiable here: a real Android phone.

## Part B: UI redesign (branch `ui/redesign`, PR #3 open: https://github.com/Himkush1414/Millis/pull/3)

Done and pushed (4 commits): motion tokens and base kit, the four-character cast, the play
moments (calm fail screen, HUD at the top, no bottom chip or cameo), and the rebuilt menu,
map, cast, stats, settings and shop. The decisions are in `docs/DECISIONS.md` §15–18.

Checked: tsc, lint, jest 139/139, web export, expo-doctor 20/20. Three screenshot passes at
360×640, 412×915 and 820×1180, critiqued and fixed each time.

Five screenshot passes in all. The later ones covered the pause menu, toasts, the HUD at
all sizes, the tier stinger, the four characters up close, and both endings (level 30 and
level 50).

Still to do: test on a real Android phone (see "Next" below). Merge order: #1, then #2,
then #3.

## Polish 2 (branch `ui/polish-2`, PR #4: https://github.com/Himkush1414/Millis/pull/4)

Work in priority order. Resume from the first unchecked item.

- [x] Research (`docs/RESEARCH-POLISH.md`), before screenshots and critique (`docs/screens/`).
- [x] P1 kit:
  - pooled hit feedback, grades, streak with rising pitch;
  - field-only mistake flash and a short shake;
  - 120 ms target spawn;
  - per-game tinted field and distinct accents.
- [ ] P1 sound: louder, layered, normalised procedural audio; a distinct signature per game.
- [ ] P1 per-game rework of the weakest 15 games (from the screenshot audit).
- [ ] P2 characters:
  - layered SVG with eyes, brows and mouths, staging, and a glance toward the last tap;
  - PNG override from `assets/characters/<id>/<expression>.png`;
  - caption redesign.
- [ ] P3 UI: depth buttons, path-style level map, icon set, splash and logo.
- [ ] P4 perfect-play bots for the 17 silent games; check that reaction windows are humanly achievable.

## Next (needs a person and a phone)

- Play a full run on a real Android phone in Expo Go. Not yet done: everything above was checked on web and in tests only.
- Build the APK with `eas build -p android --profile preview` and install it.
- Review and merge PR #1, then #2 (crash fix), then #3 (redesign).
- Rotate the GitHub token that was shared during development, then update `.env`.
- Later: real Google Play Billing in place of the mock shop (see `docs/DECISIONS.md` §8).
