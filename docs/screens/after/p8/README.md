# Phases 6 and 8: timing, interruptions, production build

`leaving-the-app.jpg`: the app is hidden during a countdown, a level flash and a breather; each time the run waits on the pause menu, then starts that step again. Before, the countdown ran on and the game began with nobody looking. Done in headless Chromium by faking the page's visibility.

- One set of timings for every screen and overlay (`MOTION`), enforced by a lint rule.
- Android's back button pauses a run, resumes from pause, and on the intro and fail cards ends the run properly (`src/play/interrupt.ts`, tested). It used to drop the run without saving its stats.
- `scripts/check-production.mjs` reads the finished web build and fails on debug text, the test shop, unfinished text, secrets or a build over budget. On its first run it found the test shop.
- **Size today:** 264 files, 12.8 MB, JavaScript 621 KB gzipped.
- **Not verified:** frame rate, startup time and battery on a real phone, and the back button on a real Android device.
