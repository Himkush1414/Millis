# Millis

**50 levels. One human limit.** A reaction-speed game for Android (and web), built with Expo SDK 58, TypeScript, expo-router and Reanimated.

Every level is its own mini-game (`src/games/levels/`). Five tiers (Warm-up, Rising, Beast Mode, Legendary, Beyond Human), a cast of four original characters, checkpoints at levels 5, 10, 15 … 50, keys for revives, and procedurally generated audio.

## Run it

```bash
npm install
npx expo start          # press "a" for an Android device/emulator, "w" for web
```

On a phone: install **Expo Go** from the Play Store, make sure the phone and the computer are on the same Wi-Fi, and scan the QR code that `npx expo start` prints. If the network blocks that, use `npx expo start --tunnel`.

## Checks

```bash
npm run check           # typecheck + lint + jest
npm run check -- --full # also the production bundles for web and Android, and a scan of both
npx expo-doctor         # expects 20/20
node scripts/shots.mjs scripts/a11y-jobs.json out/   # button sizes, names, text, Reduce motion (dev server on 8097)
```

## Build an Android APK

The `preview` profile in `eas.json` builds an installable APK.

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

When the build finishes, EAS prints a download link and a QR code for the `.apk`. The `production` profile builds an `.aab` for the Play Store: see [docs/RELEASE.md](docs/RELEASE.md).

## Project layout

| Path | What |
| --- | --- |
| `src/app/` | Screens (expo-router) |
| `src/engine/` | Pure rules: difficulty, tiers, checkpoints, keys, run state, save. Unit-tested. |
| `src/games/` | The 50 mini-games, the shared game kit and the registry |
| `src/play/` | In-run overlays: intro, breather, milestones, fail panel, cinematics |
| `scripts/characters/` | The cast's portraits as code, baked into `assets/cast` by `npm run gen:cast` |
| `src/characters/` | Staging, expressions, dialogue, the line picker and the story (`story.ts`) |
| `src/audio/` | Audio engine (native and Web Audio) and the sound manifest |
| `scripts/` | Asset and audio generators, secret scanner, `push.sh` |
| `docs/` | Research, game list, difficulty curve, progress |

## Replacing the characters with drawn art

Drop files into `assets/characters/<id>/<expression>.png` (still) or `.json` (Lottie animation) and restart the dev server. The game uses them at once, with no code changes. Sizes, names and fallbacks are in [assets/characters/README.md](assets/characters/README.md).

## Development notes

- `bash scripts/check.sh --full` runs everything before a merge, and reads the finished web build for debug text, unfinished text, secrets and size.
- The debug menu (`/debug`) and the web test hook (`globalThis.__millis`) are development-only (`__DEV__`). In production the debug route redirects to the menu and the test hook is compiled out of the bundle.
- `scripts/push.sh` pushes with the token from the git-ignored `.env` file and never writes it to git config or output. A pre-commit hook (`.githooks/`) scans for secrets.

## License

MIT
