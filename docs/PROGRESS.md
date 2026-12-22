# Progress

Where the work stands. Why things are the way they are: `docs/DECISIONS.md`.

## Pull requests, in merge order

Each branch starts from the one above it, so a later PR also shows the earlier commits until those are merged.

| # | Branch | What | State |
|---|--------|------|-------|
| [1](https://github.com/Himkush1414/Millis/pull/1) | `polish/final-fixes` | Clean backdrops, labels, plurals | open |
| [2](https://github.com/Himkush1414/Millis/pull/2) | `fix/native-crashes` | Android worklet crash | open |
| [3](https://github.com/Himkush1414/Millis/pull/3) | `ui/redesign` | Calm motion, four characters | open |
| [4](https://github.com/Himkush1414/Millis/pull/4) | `ui/polish-2` | Kit feedback, save fix, research | open |
| [5](https://github.com/Himkush1414/Millis/pull/5) | `polish/p2-game-feel` | Fifty worlds, bots, feedback | open, ready |
| [6](https://github.com/Himkush1414/Millis/pull/6) | `polish/p3-characters` | The cast, captions, art drop-in | open, ready |
| [7](https://github.com/Himkush1414/Millis/pull/7) | `polish/p4-audio` | New sound engine and mix | open, ready |
| 8 | `polish/p7-ui` | Every screen, icon, logo, splash | in progress |

## Phases

- [x] 0 Recovery. [x] 1 Research (54 sources, `docs/RESEARCH-POLISH.md`).
- [x] 2 Game feel. Review: `docs/screens/after/p2/README.md`.
- [x] 3 Characters. Review: `docs/screens/after/p3/README.md`.
- [x] 4 Audio. Gate: `scripts/check-audio.mjs`. Listen: `/audition` in a dev build.
- [ ] **7 UI (now, built before 5 and 6 because they sit on it).** Done: painted places, cards, buttons,
  path map, HUD, fail, endings, tablet and desktop scale, app icon, wordmark, splash.
  Left: review rounds 2 and 3, contrast check, after screenshots.
- [ ] 5 Notifications: toast queue rules and tests, dialog, errors.
- [ ] 6 Animations: tokens everywhere, screen transitions, endings, audit.
- [ ] 8 Performance: budgets, backgrounding, save migration, gate for debug or placeholder elements.

## Working rules

- One branch and one pull request per phase, into `main`. Never merge, never force-push, never print the token.
- One small change per commit. Push with `scripts/push.sh` after every commit, then `git fetch` and
  confirm that local and origin are equal.
- Before a push: `scripts/check.sh --full` on the tree being pushed. Look at a screenshot of anything visual.
- `scripts/pr.sh "Title" body.md` opens the branch's PR, or updates it.
- Say what was verified and what is assumed.

## Needs a person and a phone

Nothing here has been tested on a real phone, and nobody has listened to the sounds.

- Play a full run in Expo Go, then an installed APK (`eas build -p android --profile preview`).
- Review and merge the pull requests in order.
- Rotate the GitHub token that was shared during development, then update `.env`.
- Later: real Google Play Billing in place of the mock shop (`docs/DECISIONS.md` §8).
