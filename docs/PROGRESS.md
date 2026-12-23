# Progress

Where the work stands. Why things are the way they are: `docs/DECISIONS.md`.

## Pull requests, in merge order

The first eight were merged into `main` on 2026-12-22, in this order. Each branch passed tsc, lint, jest and the web
export on its own first.

| # | Branch | What | State |
|---|--------|------|-------|
| [1](https://github.com/Himkush1414/Millis/pull/1) | `polish/final-fixes` | Clean backdrops, labels, plurals | merged |
| [2](https://github.com/Himkush1414/Millis/pull/2) | `fix/native-crashes` | Android worklet crash | merged |
| [3](https://github.com/Himkush1414/Millis/pull/3) | `ui/redesign` | Calm motion, four characters | merged |
| [4](https://github.com/Himkush1414/Millis/pull/4) | `ui/polish-2` | Kit feedback, save fix, research | merged |
| [5](https://github.com/Himkush1414/Millis/pull/5) | `polish/p2-game-feel` | Fifty worlds, bots, feedback | merged |
| [6](https://github.com/Himkush1414/Millis/pull/6) | `polish/p3-characters` | The cast, captions, art drop-in | merged |
| [7](https://github.com/Himkush1414/Millis/pull/7) | `polish/p4-audio` | New sound engine and mix | merged |
| [8](https://github.com/Himkush1414/Millis/pull/8) | `polish/p7-ui` | Every screen, icon, logo, splash, game copy | merged |
| 9 | `polish/p7-review` | Third review round, contrast tests, faster checks, screenshot tool | open |

## Phases

- [x] 0 Recovery. [x] 1 Research (54 sources, `docs/RESEARCH-POLISH.md`).
- [x] 2 Game feel. Review: `docs/screens/after/p2/README.md`.
- [x] 3 Characters. Review: `docs/screens/after/p3/README.md`.
- [x] 4 Audio. Gate: `scripts/check-audio.mjs`. Listen: `/audition` in a dev build.
- [x] 7 UI. Review: `docs/screens/after/p7/README.md`. Done: painted places, cards, buttons, path map,
  HUD, fail, endings, tablet and desktop scale, app icon, wordmark, splash, two review rounds at six
  screen sizes, shorter copy for all fifty games.
- [ ] 5 Notifications: toast queue rules and tests, dialog, errors. The code exists (`Toasts` in
  `src/play/Overlays.tsx`, `src/ui/Dialog.tsx`); it needs tests and a review.
- [ ] 6 Animations: motion tokens everywhere, screen transitions, endings, audit of every animation.
- [ ] 8 Performance: bundle and startup budgets, backgrounding, save migration, a check that fails on debug or
  placeholder elements in production screens.
- [ ] At the end: README (audio, screens), CREDITS, the "In Millis" column of RESEARCH-POLISH, final report.

## Exact next step

On `polish/p7-review`:

1. After screenshots into `docs/screens/after/p7/` with a self-review README.
2. `scripts/check.sh --full`, then merge.
3. Then phases 5, 6 and 8, `docs/RESEARCH-FINAL.md`, and the re-audit of all fifty games, one branch each.

## Working rules

- One branch and one pull request per phase, into `main`. Merge one at a time once the full check passes, never force-push, never print the token.
- One small change per commit. Push with `scripts/push.sh` after every commit, then `git fetch` and
  confirm that local and origin are equal.
- Under WSL run it as `scripts/fast.sh bash scripts/check.sh --full`: about 35 s instead of minutes. The copy lives in
  `~/.millis-check` and can be deleted at any time.
- Before a push: `scripts/check.sh --full` on the tree being pushed. Look at a screenshot of anything visual.
- `node scripts/shots.mjs jobs.json outdir` photographs the web build. Start the dev server from
  `~/.millis-check/work`: on the Windows drive it does not notice edits.
- `scripts/pr.sh "Title" body.md` opens the branch's PR, or updates it.
- Say what was verified and what is assumed.
- After each phase, clean up: only files inside this folder, or folders made for Millis. Never shared caches,
  the Windows temp folder, or anything another project might use.

## Needs a person and a phone

Nothing here has been tested on a real phone, and nobody has listened to the sounds.

- Play a full run in Expo Go, then an installed APK (`eas build -p android --profile preview`).
- Rotate the GitHub token that was shared during development, then update `.env`.
- Later: real Google Play Billing in place of the mock shop (`docs/DECISIONS.md` §8).
