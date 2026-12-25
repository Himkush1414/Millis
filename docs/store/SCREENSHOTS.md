# Screenshots and feature graphic

Google asks for 2 to 8 phone screenshots, 9:16 or 16:9, each side 320 to 3840 px. At 1080 x 1920 and more they can also be used to recommend the game.
For tablets add up to 8 for 7 inches and 8 for 10 inches.

## The eight, in this order

The first three decide. People see them before they read a word.

| # | File | Shows | Caption, if you add one |
|---|---|---|---|
| 1 | `1-play` | First Spark, in the middle of a hit | 50 games. One human limit. |
| 2 | `2-time` | level cleared, your time in milliseconds | How fast are you, really? |
| 3 | `3-beast` | Lost in the Crowd, a Beast Mode game | Then it gets serious. |
| 4 | `4-another` | Wire Defuse, which looks completely different | Every level is a new game. |
| 5 | `5-map` | the map with five chapters | Five chapters to climb. |
| 6 | `6-cast` | the four characters | They are on your side. |
| 7 | `7-beyond` | Tunnel Weave, level 39 | Beyond Human starts at 31. |
| 8 | `8-menu` | the menu with Milli | Offline. No ads. No account. |

- Only real pictures from the game. No hands, no phone frame that hides something, no prices, no "number 1", no awards.
- Captions are optional. If you add them: at most five words, in a band above the picture, large enough to read at thumbnail size.
- Do not use the shop, the fail screen or a flash as a picture.

`graphics/phone/` holds a first set, taken from the web build with `node scripts/shots.mjs scripts/store-jobs.json <folder>` (dev server on 8097).
It draws the same screens as the phone. Pictures from a real phone are better: replace them after the phone test.

## Feature graphic

`graphics/feature.png` is ready to use. The brief, for anyone who draws a better one:

- 1024 x 500, PNG or JPEG without transparency.
- Milli on the left with the ring of light, the wordmark on the right, on night blue `#0D1138`. Light `#3F8BFF`, dots `#5EF2FF`.
- One idea: the instant before a tap. No screenshots, no list of features, no store badges, no text except the name.
- Keep the outer 15 % free: Google crops it and may put a play button in the middle.
- It must read at the width of a thumb, and sit well beside the icon.
