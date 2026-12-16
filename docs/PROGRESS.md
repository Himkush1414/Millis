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
- Mini-games: levels 1–35 implemented, each in its own file under `src/games/levels/`.
- Verified in headless Chromium (web export): splash → warning → menu → play, every implemented level renders and runs without console errors; fail/revive panel shows.

## In progress

- Mini-games 36–50.

## Next

- Test asserting every level 1–50 has a unique game; remove the registry fallback.
- Full `npx expo export -p web`, `npx expo-doctor`, lint/typecheck/test pass.
- README, CREDITS, DECISIONS.
