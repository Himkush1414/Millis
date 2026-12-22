# Research: polish

What the sources say, why it matters, and exactly how Millis applies it.

**How to read this.** Most sources were read as search results. The ones marked **(read in full)** were opened and read end to end. Sources differ in weight: platform guidelines, papers and measured benchmarks count for more than blog posts, and the notes say so where a number rests on a blog. Where the research had no answer, the note says "own judgement". The "In Millis" column is the target design; `docs/PROGRESS.md` says what has landed.

---

## 1. Game feel

| Finding | Why it matters | In Millis |
| --- | --- | --- |
| Juice is more feedback than the input strictly needs, so an action feels significant without changing the rules ([Pichlmair & Johansen survey][1], [Game feel][2]). | A reaction game is one input repeated hundreds of times. The feedback *is* the content. | Every hit answers on five channels at once: target pop, ring, sparks, sound, haptic. |
| Visual, audio and haptic feedback must be designed and timed together. Mismatched channels feel broken ([eastondev][3], [Android haptics principles][4]). | A late sound makes a fast player feel slow. | One call, `api.success()`, fires all channels in the same JS tick. Games never fire them separately. |
| Keep heavy juice for important moments; ordinary actions get little ([slashskill][5], [6 mistakes][6]). | If every hit is a firework, a Blazing hit is nothing. | The burst grows with the grade: Good is a ring only, Blazing gets the full spark ring. |
| Register on press, not release ([dev.to][7], one blog). | Release adds 60–100 ms of nothing. | All games judge on `down`. |
| Hit-stop makes impacts heavy ([slashskill][5]). | It also stops the clock. | **Not used.** Freezing time would falsify the reaction times the game measures. |
| Shake 0.1–0.3 s; more overwhelms ([itch.io][8], [Mega Cat guide][9]). | Shake on success would blur the next stimulus. | Only on a mistake, only the play field, 180 ms, 6 px. Off with Reduce motion. |
| Pool particles and set budgets early ([practical juicing][10]). | Allocation during play causes dropped frames. | Fixed pools mounted once. See §7 for the budget. |

## 2. Reaction and rhythm games

| Finding | Why it matters | In Millis |
| --- | --- | --- |
| There is no standard judgement window. "Perfect" runs from 16 ms (osu!mania) to about 45 ms, "Good" to about 100 ms ([osu! wiki][11], [Fair judgement windows][12]). | Those are for *predictable* beats. They cannot be copied to surprise stimuli. | Two scales: rhythm and timing games grade the error from the beat; reaction games grade against the level's own window. |
| One clock must drive both the visuals and the judge ([Fair judgement windows][12]). | Otherwise "I hit that!" is true and the game is wrong. | `GameHost` mirrors one game clock to the UI thread. Movers use the same function for drawing and judging. |
| Simple visual reaction averages about 200–250 ms in modern studies, with a lab floor near 130–150 ms ([Woods et al. 2015][13], [review][14]). | Sets what "humanly achievable" means. | The bot test (Phase 2) plays with a 260 ms human delay plus the pipeline latency below. |
| Touchscreens add about 80 ± 20 ms before software sees a touch ([NASA Ames][15]). | A 200 ms reaction is measured as about 280 ms. | Every window already includes 60 ms of allowance. It is a known limit that measured times read high on slow phones. |
| More stimulus channels give faster responses ([iPhone study][16]). | Sound and haptics are fairness, not decoration. | Every spawn has a cue sound; sound-only games offer visual cues. |

## 3. UI and UX of casual games

| Finding | Why it matters | In Millis |
| --- | --- | --- |
| Get the player into something fun at once and make them succeed early ([GameAnalytics][17], [Unity][18], [Apple][19]). | First sessions decide retention. | Splash → play is one tap for new players. Level 1 forgives slow hits. Each game teaches with one line and one picture, not a tutorial. |
| Level nodes sit on the top layer of a map; zones of about 20 nodes are typical ([map formats][20]). | The path is the promise of progress. | A winding path, one visual zone per tier, nodes always above the scenery. |
| Good map screens are remembered for each zone having its own place ([10 best map screens][21], read in full). | A grid of numbers is a spreadsheet. | Four zones with their own scenery built from the tier's shapes. |
| Fail screens lean on loss aversion to sell continues ([Gamigion][22]); post-loss offers measurably change spending ([FTC-hosted paper][23]); this is criticised as exploitative ([Game Developer][24]). | We want the retry, not regret. | The fail screen leads with *what happened* and how close it was. Revive is offered once, plainly, with no countdown, no guilt line and no hidden price. |

## 4. Notifications and toasts

| Finding | Why it matters | In Millis |
| --- | --- | --- |
| Show one toast at a time, or a very small stack; queue and de-duplicate bursts ([Elastic][25], [toast system design][26]). | Three unlocks can land on the same second at level 20. | A queue with one visible toast; equal messages merge. |
| Toasts must not interrupt the primary task, and one fixed position builds habit ([Canva][27], [LogRocket][28]). | The primary task here is measured in milliseconds. | Never during play. Toasts wait for a gap between levels, and appear in the HUD strip, never over the field. |
| Lifetime depends on length, roughly 2–7 s ([bootcamp][29]). | Our lines are 3–6 words. | 2.2 s plus 40 ms per character over 20. Errors and purchases stay in dialogs. |

## 5. Audio

| Finding | Why it matters | In Millis |
| --- | --- | --- |
| Build a sound from attack, body and tail, each with a job ([game audio principles][30], [War Robots][31]). | One oscillator with an envelope sounds like a beep. | Every generated hit is transient (noise click) + body (FM or additive) + tail (short reverb). |
| UI sound works as a synth layer plus an organic tail ([Dune: Awakening][32]). | Pure synth fatigues. | UI family = soft mallet body + a very short room. |
| Pitch should climb with a combo; a semitone is a natural step ([Pitch shifting][33], [CRI][34]). | You hear your streak without looking. | Success notes climb a pentatonic scale, so any streak is a tune and never sour. |
| Keep reward cues consonant and under about a second ([CRI][34]). | Longer cues mask the next stimulus. | Hits ≤ 350 ms. Only level and tier moments are longer. |
| LUFS suits music; effects need a safe peak and headroom ([Krotos][35]). No source gave a mobile effects target. | Loudness jumps between games feel cheap. | Own judgement: effects are matched on short-term RMS with a −1 dBFS limiter; music sits about 10 dB under them. |
| Android's lowest latency needs native AAudio/Oboe and 48 kHz ([Android low latency audio][36]). | Expo Go cannot use Oboe. | Preloaded, pooled `expo-audio` players. Measuring real latency needs a phone and is listed as **unverified**. |

## 6. Characters and motion

| Finding | Why it matters | In Millis |
| --- | --- | --- |
| Silhouette first: a character must be recognisable in solid black ([Unity][37], [80.lv][38]). | They are often drawn at 56 px. | Four different outlines: spark orb, Ω arch, horned mask, crystal star. Checked as silhouettes on the Cast screen. |
| Round reads friendly, square steady, sharp dangerous ([RocketBrush][39], [Paystack][40]). | Players know who is who before reading. | Milli round, Ohm round and heavy, Surge all angles, Zenith tall and symmetrical. |
| Eyes carry the expression; lids and brows shape it most ([Tuts+][41], [Clip Studio][42]). | Six expressions need to read at a glance. | Expressions are built from lids, brows and mouth, not from colour. |
| Most UI motion is 100–300 ms; 500 ms drags; exits are shorter than entrances; ease-out in, ease-in out ([NN/g][43], read in full; [web.dev][44]). | Waiting for an animation is worse than none. | Tokens: 90 press, 150 exit, 220 enter, 320 for screen-sized moves. |
| Do not animate very frequent actions or anything purely decorative ([Blender guidelines][45], [Toyota][46]). | The most frequent action here is a tap in a game. | Nothing in the HUD moves except the progress line and the streak. No idle loops besides the character on stage. |

## 7. Performance (React Native, mid-range Android)

- **Budget: at most 100 animated components on low-end Android** ([Reanimated performance guide][47], read in full). Prefer `transform` and `opacity`; heavier scenes should use Skia.
  - *In Millis:* a test counts the mounted animated views of each game with its effects layer and fails above 100.
- **Measured cost** ([Expo benchmark][48], read in full; Moto G8 Plus): 50 shared-value views cost 28.6 ms per frame in a debug build, 11.9 ms in release. 100 views cost 12 ms, 500 cost 40 ms.
  - *Why it matters here:* **Expo Go runs the debug build.** It is more than twice as slow and misses the 16.7 ms budget at 50 views, so part of the roughness felt in Expo Go is the build itself. The README will say so and explain how to make a release APK.
- **Feature flags:** `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` can lower cost but changes touch detection on moving views and needs a native build. Left off until it can be tested on a phone.
- **Skia is not added.** It would cost megabytes of bundle and a second renderer, and the budget above is reachable without it.

## 8. Haptics

Less is more: tie strength to importance, keep the same effect for the same event, keep a tap to 10–20 ms, and avoid raw long vibrations ([Android haptics principles][4], [Haptics UX design][49]).
*In Millis:* a light tick per hit, a firm one on every tenth of a streak, the error pattern only on a fail, and nothing on spawns.

## 9. Accessibility and photosensitivity

| Finding | In Millis |
| --- | --- |
| Failure is more than about 3 flashes a second, or flashes over about 20 % of the screen. A flash is a 10 % luminance change with the darker side under 0.8. Saturated red (R/(R+G+B) ≥ 0.8) is judged separately and more strictly ([XAG 118][50], read in full). | The global limiter already caps flashes at 3 a second. New: the mistake flash is a desaturated rose, under the red-flash ratio, fades once, and fires at most once per run. |
| Repeating high-contrast patterns also trigger: more than 5 moving stripes, or over 25 % of the screen ([Game Accessibility Guidelines][51], read in full). | Backdrops stay under 10 % contrast and never scroll. |
| Never call a mode "epilepsy safe"; describe it ([same][51]). | The setting is named "Reduce flashing". |
| Offer a way to turn off shake and motion ([XAG 117][52]). | "Reduce motion" removes shake, slides, float and confetti. |
| Never rely on colour alone; 3:1 contrast for graphics that carry meaning, 4.5:1 for text ([colour-blind design][53], [XAG 102][54]). | Danger always has a different *shape*. A test checks the text and accent colours. |
| Touch targets of at least 48 dp (Android guidance; not in these results, own knowledge). | `TOUCH_MIN = 48`, and 44 for the HUD pause button plus its hit slop. |

---

## Sources

[1]: https://arxiv.org/pdf/2011.09201 "Designing Game Feel: A Survey"
[2]: https://www.wikipedia.org/wiki/Game_feel
[3]: https://eastondev.com/blog/en/posts/dev/20260521-game-feedback-feel/
[4]: https://developer.android.com/develop/ui/views/haptics/haptics-principles
[5]: https://www.slashskill.com/game-feel-and-juice-the-complete-guide-to-making-your-game-satisfying/
[6]: https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game
[7]: https://dev.to/patilrb/the-reward-moment-is-the-product-43h6
[8]: https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects
[9]: https://megacatstudios.com/blogs/game-development/mega-cat-developer-juice-guide-v1-0-08-23-17
[10]: https://medium.com/@dvdfu/practical-juicing-for-game-devs-efe9b06c246b
[11]: https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21taiko
[12]: https://dev.to/skywalker_2de7de5f97df567/building-fair-rhythm-game-judgement-windows-in-javascript-1og9
[13]: https://pmc.ncbi.nlm.nih.gov/articles/PMC4374455
[14]: https://pmc.ncbi.nlm.nih.gov/articles/PMC7559397
[15]: https://ntrs.nasa.gov/citations/20160000581
[16]: https://pmc.ncbi.nlm.nih.gov/articles/PMC10894768
[17]: https://gameanalytics.com/blog/tips-for-a-great-first-time-user-experience-ftue-in-f2p-games
[18]: https://unity.com/how-to/10-first-time-user-experience-tips-games
[19]: https://developer.apple.com/app-store/onboarding-for-games/
[20]: https://gamedeveloper.com/production/mobile-game-maps-which-format-is-right-for-you
[21]: https://www.gamedeveloper.com/design/10-mobile-games-with-the-best-map-screens
[22]: https://www.gamigion.com/?p=9382
[23]: https://www.ftc.gov/system/files/ftc_gov/pdf/simonovamano.pdf
[24]: https://www.gamedeveloper.com/design/exploitative-game-design-beyond-the-f2p-debate
[25]: https://eui.elastic.co/pr_8515/new-docs/docs/display/toast/guidelines
[26]: https://www.techinterview.org/post/3233475200/build-notification-toast-system/?format=md
[27]: https://www.canva.dev/docs/apps/design-guidelines/toasts/
[28]: https://blog.logrocket.com/ux-design/toast-notifications
[29]: https://bootcamp.uxdesign.cc/toast-notifications-how-to-make-it-efficient-400cab6026e9
[30]: https://skills.sh/vudovn/antigravity-kit/game-audio
[31]: https://gamedeveloper.com/audio/how-to-record-a-giant-mech-recording-sound-design-with-war-robots
[32]: https://www.asoundeffect.com/?p=846926
[33]: https://gamedeveloper.com/audio/the-power-of-pitch-shifting
[34]: https://blog.criware.com/?p=4525
[35]: https://krotos.studio/blog/audio-for-games
[36]: https://developer.android.com/games/sdk/oboe/low-latency-audio
[37]: https://unity.com/blog/design-recognizable-video-game-characters
[38]: https://80.lv/articles/character-design-shape-language-and-readability/
[39]: https://rocketbrush.com/blog/shape-language-in-game-character-design-how-to-make-characters-readable-and-consistent
[40]: https://paystack.com/blog/engineering-design/shape-language
[41]: https://design.tutsplus.com/articles/cartoon-fundamentals-create-emotions-from-simple-changes-in-the-face--vector-16278
[42]: https://tips.clip-studio.com/en-us/articles/6552
[43]: https://www.nngroup.com/articles/animation-duration/
[44]: https://web.dev/articles/choosing-the-right-easing
[45]: https://developer.blender.org/docs/features/interface/human_interface_guidelines/animations/
[46]: https://dx-playbook.toyota-europe.com/cds/foundations/animations/
[47]: https://docs.swmansion.com/react-native-reanimated/docs/guides/performance
[48]: https://expo.dev/blog/the-real-cost-of-react-native-animations-benchmarking-every-approach
[49]: https://source.android.com/docs/core/interaction/haptics/haptics-ux-design
[50]: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118
[51]: https://gameaccessibilityguidelines.com/avoid-flickering-images-and-repetitive-patterns/
[52]: https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117
[53]: https://bugnet.io/blog/colorblind-friendly-game-design
[54]: https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/102

1. <https://arxiv.org/pdf/2011.09201>
2. <https://www.wikipedia.org/wiki/Game_feel>
3. <https://eastondev.com/blog/en/posts/dev/20260521-game-feedback-feel/>
4. <https://developer.android.com/develop/ui/views/haptics/haptics-principles>
5. <https://www.slashskill.com/game-feel-and-juice-the-complete-guide-to-making-your-game-satisfying/>
6. <https://gamedeveloper.com/design/6-mistakes-that-ll-drain-the-juice-out-of-your-game>
7. <https://dev.to/patilrb/the-reward-moment-is-the-product-43h6>
8. <https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects>
9. <https://megacatstudios.com/blogs/game-development/mega-cat-developer-juice-guide-v1-0-08-23-17>
10. <https://medium.com/@dvdfu/practical-juicing-for-game-devs-efe9b06c246b>
11. <https://osu.ppy.sh/wiki/en/Gameplay/Judgement/osu%21taiko>
12. <https://dev.to/skywalker_2de7de5f97df567/building-fair-rhythm-game-judgement-windows-in-javascript-1og9>
13. <https://pmc.ncbi.nlm.nih.gov/articles/PMC4374455>
14. <https://pmc.ncbi.nlm.nih.gov/articles/PMC7559397>
15. <https://ntrs.nasa.gov/citations/20160000581>
16. <https://pmc.ncbi.nlm.nih.gov/articles/PMC10894768>
17. <https://gameanalytics.com/blog/tips-for-a-great-first-time-user-experience-ftue-in-f2p-games>
18. <https://unity.com/how-to/10-first-time-user-experience-tips-games>
19. <https://developer.apple.com/app-store/onboarding-for-games/>
20. <https://gamedeveloper.com/production/mobile-game-maps-which-format-is-right-for-you>
21. <https://www.gamedeveloper.com/design/10-mobile-games-with-the-best-map-screens>
22. <https://www.gamigion.com/?p=9382>
23. <https://www.ftc.gov/system/files/ftc_gov/pdf/simonovamano.pdf>
24. <https://www.gamedeveloper.com/design/exploitative-game-design-beyond-the-f2p-debate>
25. <https://eui.elastic.co/pr_8515/new-docs/docs/display/toast/guidelines>
26. <https://www.techinterview.org/post/3233475200/build-notification-toast-system/?format=md>
27. <https://www.canva.dev/docs/apps/design-guidelines/toasts/>
28. <https://blog.logrocket.com/ux-design/toast-notifications>
29. <https://bootcamp.uxdesign.cc/toast-notifications-how-to-make-it-efficient-400cab6026e9>
30. <https://skills.sh/vudovn/antigravity-kit/game-audio>
31. <https://gamedeveloper.com/audio/how-to-record-a-giant-mech-recording-sound-design-with-war-robots>
32. <https://www.asoundeffect.com/?p=846926>
33. <https://gamedeveloper.com/audio/the-power-of-pitch-shifting>
34. <https://blog.criware.com/?p=4525>
35. <https://krotos.studio/blog/audio-for-games>
36. <https://developer.android.com/games/sdk/oboe/low-latency-audio>
37. <https://unity.com/blog/design-recognizable-video-game-characters>
38. <https://80.lv/articles/character-design-shape-language-and-readability/>
39. <https://rocketbrush.com/blog/shape-language-in-game-character-design-how-to-make-characters-readable-and-consistent>
40. <https://paystack.com/blog/engineering-design/shape-language>
41. <https://design.tutsplus.com/articles/cartoon-fundamentals-create-emotions-from-simple-changes-in-the-face--vector-16278>
42. <https://tips.clip-studio.com/en-us/articles/6552>
43. <https://www.nngroup.com/articles/animation-duration/>
44. <https://web.dev/articles/choosing-the-right-easing>
45. <https://developer.blender.org/docs/features/interface/human_interface_guidelines/animations/>
46. <https://dx-playbook.toyota-europe.com/cds/foundations/animations/>
47. <https://docs.swmansion.com/react-native-reanimated/docs/guides/performance>
48. <https://expo.dev/blog/the-real-cost-of-react-native-animations-benchmarking-every-approach>
49. <https://source.android.com/docs/core/interaction/haptics/haptics-ux-design>
50. <https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118>
51. <https://gameaccessibilityguidelines.com/avoid-flickering-images-and-repetitive-patterns/>
52. <https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117>
53. <https://bugnet.io/blog/colorblind-friendly-game-design>
54. <https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/102>

Read in full: 21, 43, 47, 48, 50 and 51. The rest were read as search results. Source 47 did not say where its flags are configured.
