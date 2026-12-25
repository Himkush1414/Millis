# Progress

**Status: complete** (2026-12-25). Everything planned is merged into `main`. Why things are the way they are:
`docs/DECISIONS.md`.

## Known limits

- **Billing is untested against Google.** It works against a stand-in only (`docs/BILLING.md`). The preview build uses a
  test shop, so this matters only for the Play Store.
- **No real phone but the owner's own test,** which was before the final round. Speed, touch, vibration and sound on a phone
  are assumed. The easier first levels are measured with made-up players (`docs/PLAYABILITY.md`), not with people.
- **No complete app build was made here.** The code is checked as an Android bundle, not as an installed APK.
- The store screenshots in `docs/store/graphics/phone/` come from a browser and show the older look at the top of the screen.

## Left for the owner

1. Build the APK: `npx eas-cli build -p android --profile preview`. Install it and play levels 1 to 10.
2. On GitHub, make a release with the tag `v1.0.0`, paste `docs/RELEASE-NOTES-v1.0.0.md` and attach the APK. Until then the
   README's link and QR code lead to an empty page.
3. Paste the About text and topics from `docs/GITHUB-ABOUT.md`. The token here may not change repository settings.
4. Replace the GitHub token in `.env` and delete the old one.
5. For the Play Store, later: `docs/RELEASE.md`, `docs/BILLING.md` and `docs/store/README.md`. Take the store screenshots on
   the phone.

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
| [9](https://github.com/Himkush1414/Millis/pull/9) | `polish/p7-review` | Third review round, contrast tests, faster checks, screenshot tool | merged 2026-12-23 |
| [10](https://github.com/Himkush1414/Millis/pull/10) | `polish/p5-notices` | Toast rules, save warning, error screen, research page | merged 2026-12-23 |
| [11](https://github.com/Himkush1414/Millis/pull/11) | `polish/p6-p8-motion` | Timings, interruptions, back button, production gate | merged 2026-12-23 |
| [12](https://github.com/Himkush1414/Millis/pull/12) | `design/journey` | Four new mechanics, verbs, story, relief levels, retry | merged 2026-12-23 |
| [13](https://github.com/Himkush1414/Millis/pull/13) | `polish/final` | Saves that cannot be read are never overwritten, docs | merged 2026-12-23 |
| [14](https://github.com/Himkush1414/Millis/pull/14) | `polish/tall-phones` | MIT license, games use the whole height of tall phones | merged 2026-12-23 |
| [15](https://github.com/Himkush1414/Millis/pull/15) | `fix/worklet-warnings` | Phone warnings: no objects in worklets, exits get their own view, guards | merged 2026-12-23 |
| [16](https://github.com/Himkush1414/Millis/pull/16) | `design/motion` | Professional motion: spec, light instead of bounce, every animation reworked | merged 2026-12-23 |
| [17](https://github.com/Himkush1414/Millis/pull/17) | `design/characters` | The cast as lit portraits, new icon, splash and wordmark | merged 2026-12-23 |
| [18](https://github.com/Himkush1414/Millis/pull/18) | `design/progress` | Levels and progress: ticks, checkpoint stretches, chapter map, clear summaries | merged 2026-12-23 |
| [19](https://github.com/Himkush1414/Millis/pull/19) | `design/audio` | Sound planned and measured: new synthesis, one key and tempo, LUFS targets, fewer sounds | merged 2026-12-23 |
| [20](https://github.com/Himkush1414/Millis/pull/20) | `docs/round-2-done` | This page: round 2 closed | merged 2026-12-23 |
| [21](https://github.com/Himkush1414/Millis/pull/21) | `release/build-setup` | AAB profile, counted versions, permissions, release check and guide | merged 2026-12-24 |
| [22](https://github.com/Himkush1414/Millis/pull/22) | `size/aac-audio` | Long sounds as AAC, lower size limits | merged 2026-12-24 |
| [23](https://github.com/Himkush1414/Millis/pull/23) | `pay/play-billing` | Real purchases in store builds, test shop everywhere else | merged 2026-12-24 |
| [24](https://github.com/Himkush1414/Millis/pull/24) | `store/play-pack` | Everything for the Play Store page, privacy screen | merged 2026-12-24 |
| [25](https://github.com/Himkush1414/Millis/pull/25) | `safety/android-gate` | Production scan for the Android bundle, notes for tomorrow | merged 2026-12-24 |
| [26](https://github.com/Himkush1414/Millis/pull/26) | `release/eas-project-id` | EAS project ID, tomorrow's steps | merged 2026-12-24 |
| [27](https://github.com/Himkush1414/Millis/pull/27) | `research/round3` | Round 3 research, 61 sources opened | merged 2026-12-25 |
| [28](https://github.com/Himkush1414/Millis/pull/28) | `docs/gaps-round3` | Before pictures, ranked gaps, bots measure pace | merged 2026-12-25 |
| [29](https://github.com/Himkush1414/Millis/pull/29) | `design/one-light` | One light for all scenery, no false targets, no cartoon parts, two typefaces | merged 2026-12-25 |
| [30](https://github.com/Himkush1414/Millis/pull/30) | `ui/first-30-seconds` | Straight into level 1, new HUD, fail, break, map and shop | merged 2026-12-25 |
| [31](https://github.com/Himkush1414/Millis/pull/31) | `design/cast-light` | Characters lit by their chapter, Milli's neck and shoulders | merged 2026-12-25 |
| [32](https://github.com/Himkush1414/Millis/pull/32) | `game/variety` | Clean Cut and Photo Finish, shorter waits, even level lengths | merged 2026-12-25 |
| [33](https://github.com/Himkush1414/Millis/pull/33) | `sound/rest` | Hits in three shades, music that rests, a stricter limit on sharpness | merged 2026-12-25 |
| [34](https://github.com/Himkush1414/Millis/pull/34) | `proof/after` | After pictures, side by side sheets, three review rounds and their fixes | merged 2026-12-25 |
| [35](https://github.com/Himkush1414/Millis/pull/35) | `play/forgiving` | Second chances, gentler first levels, tests with clumsy people, all 50 levels checked | merged 2026-12-25 |
| [36](https://github.com/Himkush1414/Millis/pull/36) | `design/logo` | New mark and name, icon, Android layers, splash | merged 2026-12-25 |
| [37](https://github.com/Himkush1414/Millis/pull/37) | `polish/last-touches` | How to play, a tip from the second miss on, copy | merged 2026-12-25 |
| [38](https://github.com/Himkush1414/Millis/pull/38) | `docs/readme` | README for players, QR code, release notes, developer notes | merged 2026-12-25 |
| [39](https://github.com/Himkush1414/Millis/pull/39) | `docs/complete` | This page: the project closed | merged 2026-12-25 |
| [40](https://github.com/Himkush1414/Millis/pull/40) | `docs/readme-header` | README top: the mark on a tile, name, tagline, built with | merged 2026-12-25 |
| [41](https://github.com/Himkush1414/Millis/pull/41) | `docs/github-about` | Text and topics for GitHub's About box | merged 2026-12-25 |

## Final round (2026-12-25)

- [x] 1 Playability: `docs/PLAYABILITY.md`. PR 35, DECISIONS §41.
- [x] 2 Logo: `docs/assets/logo.svg`. PR 36, DECISIONS §42.
- [x] 3 Last touches. PR 37, DECISIONS §43.
- [x] 4 README, QR code, release notes. PR 38, DECISIONS §44.
- [x] 5 Closed: all checks on `main`, this page. PR 39.

## Polish round 3 (2026-12-25, from research)

Nobody has played this round on a phone. What was seen in a browser or measured is marked verified in each document.

- [x] 1 Research: `docs/RESEARCH-ROUND3.md`. PR 27.
- [x] 2 Gaps: 128 pictures in `docs/screens/round3/before/`, twenty gaps, worst first, in `docs/GAPS-ROUND3.md`. PR 28.
- [x] 3 Changes, worst gaps first. PRs 29 to 33, DECISIONS §35 to §39.
- [x] 4 Proof: `docs/screens/round3/after/` and `compare/`, three rounds in `docs/REVIEW-ROUND3.md`. PR 34, DECISIONS §40.

## Release round (2026-12-24)

- [x] 1 Release build setup: PR 21. `docs/RELEASE.md`, DECISIONS §30.
- [x] 2 App size: PR 22. Audio 13.2 to 5.7 MB, export limit 19 to 12 MB. DECISIONS §31.
- [x] 3 Google Play Billing: PR 23. Tested against a stand-in, never against Google. `docs/BILLING.md`, DECISIONS §32.
- [x] 4 Store pack: PR 24. Texts, eight screenshots, graphics, privacy page and screen, form answers. `docs/store/`, DECISIONS §33.
- [x] 5 Safety: PR 25. The production scan reads the Android bundle too, and fails on planted problems. DECISIONS §34.

## Polish round 2 (from the owner's phone test)

Motion too cartoonish, characters not there yet, sound not right, levels and progress not shown well enough, two Metro warnings.

- [x] A Warnings fixed at the cause, with lint rules, a runtime guard and a test of every screen. Why: `docs/DECISIONS.md` §25.
- [x] B Motion: spec, one system, light instead of bounce, no Skia. Why: `docs/DECISIONS.md` §26.
- [x] C Characters: PR 17. Four lit portraits, six expressions, breath and blink, new icon and splash. DECISIONS §27.
- [x] D Levels and progress: PR 18. Ticks in the HUD and summaries, a map of five chapters, a scale for your time. DECISIONS §28.
- [x] E Sound: PR 19. One key and tempo, a palette per chapter, a signature per game, loudness measured. DECISIONS §29.

## Phases

- [x] 0 Recovery. [x] 1 Research (54 sources, `docs/RESEARCH-POLISH.md`).
- [x] 2 Game feel. Review: `docs/screens/after/p2/README.md`.
- [x] 3 Characters. Review: `docs/screens/after/p3/README.md`.
- [x] 4 Audio. Gate: `scripts/check-audio.mjs`. Listen: `/audition` in a dev build.
- [x] 7 UI. Review: `docs/screens/after/p7/README.md`. Done: painted places, cards, buttons, path map,
  HUD, fail, endings, tablet and desktop scale, app icon, wordmark, splash, two review rounds at six
  screen sizes, shorter copy for all fifty games.
- [x] 5 Notices: toast rules and tests, save warning, error screen. Review: `docs/screens/after/p5/README.md`.
- [x] 6 and 8 Timing, interruptions, production gate and size budget. Review: `docs/screens/after/p8/README.md`.
- [x] 9 Design, from `docs/RESEARCH-FINAL.md`. Review: `docs/screens/after/p9/README.md`.
- [x] 10 Accessibility audit (`scripts/a11y-jobs.json`), save safety, README.
- [x] 11 `LICENSE`, tall phones: every game uses the height (`placeGame`, `tall`, `api.extra`). Review: `docs/screens/after/p11/README.md`.

## Working rules

- Every change goes through a branch and a pull request into `main`, docs included. One per task. Merge one at a time once the full check passes, never force-push, never print the token.
- One small change per commit. Push with `scripts/push.sh` after every commit, then `git fetch` and
  confirm that local and origin are equal.
- One heavy job at a time: this computer has 8 GB for Linux and other projects use it too. On a busy day add `CHECK_JOBS=4`. Under WSL, `scripts/fast.sh bash scripts/check.sh --full` is the quick way: about 35 s instead of minutes. The copy lives in
  `~/.millis-check` and can be deleted at any time.
- Before a push: `scripts/check.sh --full` on the tree being pushed. Look at a screenshot of anything visual.
- `node scripts/shots.mjs jobs.json outdir` photographs the web build. Start the dev server from
  `~/.millis-check/work`: on the Windows drive it does not notice edits.
- `scripts/pr.sh "Title" body.md` opens the branch's PR, or updates it.
- Say what was verified and what is assumed.
- After each phase, clean up: only files inside this folder, or folders made for Millis. Never shared caches,
  the Windows temp folder, or anything another project might use.
