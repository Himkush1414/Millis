# Motion research and spec

Why: on a real phone the animations looked like a cartoon. This file says what professional motion does, and the rules Millis now follows. Principles only: no art, sound, name or layout was taken from anyone.

**[read]** means the page itself was read. **[search]** means only a search result or summary of it was seen, so treat it as weaker evidence.

## What the sources say

### Timing
| # | Source | Finding | In Millis |
|---|---|---|---|
| 1 | Nielsen Norman Group, *Animation duration* [read] | Most motion belongs in 100 to 500 ms, simple feedback near 100. At 500 it drags. Leaving is faster than arriving. | 200 in, 120 out |
| 2 | Material 1, *Duration and easing* [read] | About 225 ms in, 195 out. Over 400 feels slow. | Nothing in the interface is over 240 |
| 3 | Material 1, *Choreography* [read] | Items that arrive together start within about 20 ms of each other. The part near the finger answers first. | Stagger is 30 ms and never more than four steps |
| 4 | IBM Carbon, *Motion* [read] | Two moods: "productive" for work, "expressive" for rare moments. 70, 110, 150, 240, 400 ms steps. | Two sets: interface and hero |
| 5 | Atlassian, *Applying motion* [read] | Leaving is 50 to 100 ms shorter than arriving. Panels scale from 95%. One or two properties at a time. | Fade and 8 px of travel, nothing else |
| 6 | Microsoft, *Timing and easing* [read] | 83, 167 and 250 ms. In: fast then slow. Out: slow then fast. | Same direction of curves |
| 7 | Fluent 2, Shopify Polaris, SAP Fiori [search] | A small shared set of tokens beats a value per screen. | `MOTION`, enforced by lint |

### Curves and restraint
| # | Source | Finding | In Millis |
|---|---|---|---|
| 8 | Emil Kowalski, *Great animations* [read] | Ease-out answers fast. Under 300 ms. Only transform and opacity. Must be interruptible. | All four |
| 9 | Emil Kowalski, *Good vs great* [read] | Default curves are weak, custom ones feel alive. Ease-in-out for things already on screen. | Three custom curves |
| 10 | Apple, *Motion* guidelines [read] | Do not add motion to things people do all day. Never make people wait for it. Motion is optional. | Buttons answer in 80 ms, menus never block |
| 11 | Apple, *Reduced Motion criteria*; web.dev and MDN, *reduced motion* [search] | Replace movement with a dissolve, do not just remove it. | Reduce motion keeps the fades |
| 12 | Chang and Ungar, *Animation: from cartoons to the user interface* [search] | Cartoon rules (exaggeration, stretch) say "drawing". Solidity and clear cause say "object". | We keep cause and solidity, and drop exaggeration |

### Feedback in games
| # | Source | Finding | In Millis |
|---|---|---|---|
| 13 | Hearthstone effect breakdown, jboger [read] | Three phases: preparation, emphasis, aftermath. Give control back before the animation ends. | Hit: instant light, then number, then fade. Play never waits |
| 14 | Kao and others, *Juicy text and particles* [read in part] | Text gave the best sense of progress. Particles raised appeal. Neither changed performance. | The number leads, particles stay small |
| 15 | Kao and others on amplified feedback, CHI PLAY [search] | Medium juice beats both none and extreme. | One bloom, one ring, six motes |
| 16 | Riot, *VALORANT shaders and clarity* [read] | The thing you react to must stand out from everything else. Effects never hide information. | Effects fade within 320 ms and sit under targets that matter |
| 17 | Singhal and Schneider, haptics [search] | Sight, sound and touch must land together. | All three fire in the same frame |
| 18 | Interviews about Alto's Odyssey and Monument Valley [search] | Calm comes from light, depth and space, with few moving things. | Haze, vignette, one focal movement |
| 19 | Bungie, Destiny interface talk, GDC 2016 [search] | A premium feel comes from consistency and precise response. | One entrance for the whole app |

### Performance
| # | Source | Finding | In Millis |
|---|---|---|---|
| 20 | Reanimated, *Performance* [read] | About 100 animated views on a low-end Android phone. Avoid layout properties. | Four pooled bursts of nine views |
| 21 | Expo, *The real cost of animations* [read] | 60 fps leaves 16.7 ms a frame. Debug builds are over twice as slow as release ones. | Judge smoothness in a release build |
| 22 | React Native Skia, *Bundle size* [search], and our own measurement | See the decision below. | Not used |

## The spec

**Durations**: press 80, release 160, quick 120, out 120, in 200, move 240, light 320, hero 480 ms.
**Stagger**: 30 ms a step.

| Curve | Bezier | For |
|---|---|---|
| `enter` | 0.16, 1, 0.3, 1 | Arriving, and answering a finger |
| `exit` | 0.4, 0, 1, 1 | Leaving |
| `move` | 0.3, 0, 0.1, 1 | Something already on screen |
| `hero` | 0.2, 1.1, 0.3, 1 | Milestones and the two endings only. It passes its mark by less than 1% |

**Rules**
1. One entrance everywhere: fade and 8 px. Order is result, then person, then action.
2. No springs, bounces, wobble, squash, stretch, spinning paper or shake. Lint rejects the calls.
3. Emphasis comes from light, not size: a soft bloom in the game's own colour.
4. One thing moves at a time. Backgrounds stand still.
5. Every movement answers something the player did or must know.
6. A hit is over in 320 ms, its number in 620. It never delays play.
7. A miss is quiet and exact: a thin mark where it happened, red light at the screen's edges.
8. Reduce motion: fades only. Reduce flashing: no colour washes, softer red.
9. Only transform and opacity move.

## Skia: no

Measured on 2026-12-23: the web engine (`canvaskit-wasm` 0.42) is 7.3 MB, **2.9 MB gzipped**. All of our own JavaScript is 624 KB gzipped, so the web build would grow almost sixfold. Its documentation also reports several extra MB on Android [search]. What we need from it is soft light, and three small pictures give that: a glow, a halo ring and a vignette, tinted and faded by the same transforms as everything else. We would look again if we wanted live distortion or liquid effects.

No live blur either: blurring a moving game behind a panel costs a full pass every frame. A dark veil and a vignette give the same focus for nothing.
