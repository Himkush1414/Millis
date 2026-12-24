# Play Store pack

Everything to copy into Play Console for Millis. Written 2026-12-24. The order of the steps is in `docs/RELEASE.md`.

| Play Console asks for | Use |
|---|---|
| App name (30) | `listing/title.txt` |
| Short description (80) | `listing/short.txt` |
| Full description (4000) | `listing/full.txt` |
| Icon, 512 x 512 | `graphics/icon-512.png` |
| Feature graphic, 1024 x 500 | `graphics/feature.png` |
| Phone screenshots, 2 to 8 | `graphics/phone/`, plan in `SCREENSHOTS.md` |
| Category | Game, **Arcade**. Tags: choose from Google's list, for example Reaction, Casual, Offline, Single player |
| Privacy policy | the web page, see below |
| Data safety | `DATA-SAFETY.md` |
| Content rating, target age, ads | `CONTENT-RATING.md` |
| Contact email | yours. Google shows it to everybody, so consider an address only for the game |

`scripts/check-release.mjs` checks the length of the texts and that the privacy page matches the one in the game.
`node scripts/generate-store.mjs` draws the pictures and the page again.

## The privacy policy needs an address

Google wants a link that anyone can open. The page is `docs/privacy/index.html`. To publish it: GitHub, this repository, Settings, Pages, "Deploy from a branch",
`main`, folder `/docs`, Save. A few minutes later it is at **https://himkush1414.github.io/Millis/privacy/**. Open it without being signed in, then paste
it into Play Console. (Publishing `/docs` also makes the other documents here readable as pages. They are already public on GitHub.)

The same text is in the game: Settings, Privacy. Both come from `src/engine/privacy.ts`.

## Words people search for

Play has no keyword field. It reads the name, the short description and the full description, so the words are in there, in normal sentences.

| Most important | Also covered | Left out on purpose |
|---|---|---|
| reaction game, reaction time, reflex | timing, rhythm, memory, focus, milliseconds, offline, no ads, tap | "best", "number 1", "free", names of other games: Google rejects them or they mislead |

Do not promise that the game trains the brain or improves reaction time. Nothing here has shown that.
