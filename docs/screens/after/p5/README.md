# Phase 5: notices

`notices.jpg`: the failed-save toast (made by breaking the browser's storage on purpose), pause, the error screen, and the erase dialog. Photographed in headless Chromium. Before: a failed save showed nothing, and a broken screen showed Expo's technical error page.

- **Rules** (`src/play/toastQueue.ts`, tested): one toast at a time, no repeats, at most four waiting, 2 to 4 seconds by length, never during play. A toast cut off before 0.9 s comes back later.
- **Honest endings:** the pause menu says where the next run starts, so quitting holds no surprise.
- **Not verified:** a real phone with full storage, and what a screen reader says when a toast appears.
