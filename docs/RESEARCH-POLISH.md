# Research: game feel and polish

Sources: practitioner guides plus a few papers, listed at the end. Few of them are about mobile reaction games specifically, so the conclusions below adapt general game-feel advice to a game where accuracy of timing is the point.

## Game feel ("juice")
- **What juice is:** more feedback than the input strictly needs, so an action feels significant. It has to fit the core loop. In a reaction game the feedback must never hide the next stimulus or add delay to it.
- **Screen shake:** short (0.1–0.3 s). Too much overwhelms the player. Millis shakes only the play field, only on a mistake, for 180 ms, at no more than 6 px. Reduce motion turns it off.
- **Hit flash, hit pop, particles:** a quick change on the struck target plus a few sparks makes a hit read instantly.
  - In Millis, a hit is a 140 ms pop, a ring shockwave, 6–10 sparks, a floating "+ms" readout and a grade.
  - All of it runs on the UI thread from pooled slots, so a burst never allocates or re-renders the game.
- **Squash and stretch:** a light squash on press. Millis buttons drop onto their own edge instead (see "UI polish" below).
- **Audio:**
  - Vary pitch slightly so repeats don't tire the ear.
  - Every action has a sound.
  - Pitch rises with the streak, which builds tension.
- **Hit stop:** skipped. Freezing the game would distort the reaction timing the game measures.

## Reaction-game feedback
- Typical simple visual reaction is about 200–300 ms. Elite is about 150 ms and the human floor about 110 ms.
- Touch-to-CPU latency on phones is roughly 20–100 ms. Grades must therefore be relative to the level's own reaction window, not absolute.
- Combined audio, haptic and visual stimuli produce faster responses than visual alone.
- Showing the measured ms after every hit is the core reward. It must appear where the eye already is: at the tap.

## UI polish
- **Pressed state:** brief and immediate. A darker tone, an inset or a small downward shift. A "depth" button stands on an edge of its own colour and drops onto it when pressed. No scale wobble.
- **Touch targets:** at least 44 px.
- **Mobile rendering cost:** overdraw and large dynamic layers are the main costs. Glows and blurs are kept few and static.

## Sources
- [making a game feel juicy with simple effects (itch.io)](https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects)
- [Mega Cat Developer Juice Guide](https://megacatstudios.com/blogs/game-development/mega-cat-developer-juice-guide-v1-0-08-23-17)
- [6 mistakes that'll drain the juice out of your game (Game Developer)](https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game)
- [3 Game Juice Techniques From Slime Road (Game Developer)](https://www.gamedeveloper.com/design/3-game-juice-techniques-from-slime-road)
- [Juice paper (arXiv 2011.09201)](https://arxiv.org/pdf/2011.09201)
- [Designing button states (LogRocket)](https://blog.logrocket.com/ux-design/designing-button-states)
- [Depth button (shadcn)](https://www.shadcn.io/button/ui-sdk/depth-button)
- [Game controls (Apple HIG)](https://developer.apple.com/design/human-interface-guidelines/game-controls.md)
- [Mobile UI design best practices (Unity)](https://blog.unity.com/fr/games/mobile-ui-design-best-practices-part-2)
- [Touch-to-display response time in gaming (DXOMARK)](https://www.dxomark.com/the-importance-of-touch-to-display-response-time-in-gaming)
- [Reaction time and latency (WPI, Claypool)](https://web.cs.wpi.edu/~claypool/papers/reaction-time/paper.pdf)
- [Latency of 30 ms benefits first person targeting tasks (NVIDIA)](https://research.nvidia.com/sites/default/files/pubs/2019-11_Latency-of-30/FPS_Tasks_sa2019_AuthorVersion.pdf)
