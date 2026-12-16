# Millis — Research Notes

> These notes were compiled in December 2026 from live web searches plus established
> textbook knowledge. Sources are linked at the end. Numbers below are **approximate
> population figures** that drive the difficulty model; they are not medical claims.

## 1. What "reaction time" actually is

Reaction time (RT) is the interval between a stimulus appearing and the start of a response.
It is not one number: it depends on the *task*, the *sense* used, the *number of choices*,
and the *device* between the human and the game.

| Task | Typical adult RT (lab) | What it means for Millis |
|---|---|---|
| Simple visual RT (one stimulus, one response) | ~190–250 ms (Laming's review: ~220 ms mean) | The absolute floor for "tap when it appears" games |
| Simple auditory RT | ~140–160 ms (classic), faster than vision | Audio-cue games can use slightly tighter windows |
| Touch / tactile RT | ~155 ms | Not used as a stimulus (haptics are feedback only) |
| Recognition / go-no-go RT | ~300–400 ms (Laming: ~384 ms recognition) | "Tap only on green" needs more time than "tap anything" |
| Choice RT (2+ alternatives) | simple RT + ~100–300 ms | Grows with the number of options (Hick's law) |
| Elite sprinters (auditory, trained, anticipating) | ~120–170 ms at the Olympics | The "100 ms false-start" rule assumes nobody reacts faster than this |

### Hick–Hyman law
Choice RT grows with the **logarithm** of the number of equally likely alternatives:
`RT = a + b · log2(n + 1)`. Going from 2 to 4 choices costs far less than going from 1 to 2.
Practice flattens the slope, but only after a lot of training.
**Design rule:** every game declares its own *base RT* (`rtBase`). A 4-button choice game gets
a larger base than a single-target tap game, so windows stay fair per mechanic.

### Go / no-go
The player must respond to one class of stimulus and *withhold* to another. Withholding is
cognitively costly (response inhibition) and RT on "go" trials rises when no-go trials are
frequent. **Design rule:** no-go rates in Millis never exceed ~45%, and "go" windows in
go/no-go games use a larger `rtBase` than simple tap games.

### Interference effects
- **Stroop effect:** naming the ink colour of a conflicting colour word is slower than
  for a congruent word (teaching examples ~100–200 ms; lab values vary). Practice reduces it
  but rarely removes it. Millis uses a *shape* Stroop (the word names one shape, the frame is
  another), which keeps the conflict but does not depend on colour vision.
- **Simon effect:** responses are faster when the stimulus is on the same side as the
  response (typically tens of ms, ~20–40 ms). Millis exploits this in *Arrow Clash* and *Mirror
  Tap*, where the correct side is deliberately *not* where the stimulus is.

### Fitts's law (pointing)
Movement time grows with distance and shrinks with target width:
`MT = a + b · log2(D/W + 1)`. Touch targets under ~1 cm are slow and error-prone.
**Design rule:** tap targets never fall below ~9% of the stage width (~1 cm on a phone),
and windows for "travel then tap" games include a movement allowance proportional to the
index of difficulty.

### Anticipation and false starts
World Athletics counts any start under 100 ms after the gun as a false start, on the
assumption that no human reacts faster. Research (Pain & Hibbs 2007) shows some trained
sprinters can react in ~85 ms, so the rule is a regulatory line rather than a hard law.
**Design rule:** Millis never punishes fast-but-legal taps. A tap *before* the cue is a
mistake (anticipation); any tap *after* the cue is judged only against the window. Random
foreperiods (variable waits) are used everywhere so timing cannot be memorised.

### Peripheral vision
Acuity and colour discrimination drop sharply away from the fovea, but motion and onset
(sudden appearance) detection stays good in the periphery. **Design rule:** peripheral
targets in Millis are *large, high-contrast onsets* with motion, never small colour changes.

### Multiple-object tracking
People can reliably track about 3–5 identical moving objects. **Design rule:** *Ghost
Tracking* asks for one target among up to 7 decoys, with speed as the main lever.

### Time-to-contact estimation
Humans extrapolate the motion of an occluded object reasonably well for short occlusions,
with errors growing with occlusion time. **Design rule:** *Blackout Arrival* hides the comet
for at most ~45% of its path and the tolerance grows with the hidden distance.

## 2. The device is part of the reaction

A phone adds latency of its own: touch sensing and the driver, the app's frame, and the
display pipeline. Google's WALT measurements showed tens of milliseconds for touch alone on
older Android hardware, and total tap-to-photon latency on phones is commonly 50–100 ms.
Browsers add a few more milliseconds.

**Design rule (fairness):** every reaction window gets a fixed **latency allowance of
60 ms** on top of the human budget. The visible countdown ring is drawn on the UI thread
from the same timestamps the judge uses, so "what you see is what is judged".

## 3. Photosensitivity

WCAG 2.3.1 forbids content that flashes more than **three times in any one second**, unless
the flashes are below the general and red flash thresholds. Saturated red flashes are the
most dangerous.

**Design rules:**
- No full-screen flash ever repeats faster than 3 Hz. The engine enforces a global
  flash limiter (`src/engine/flashGuard.ts`).
- Beast Mode's crimson theme uses red for *static* surfaces and glows; flashes use white or
  amber at reduced intensity.
- **Reduce flashing** setting: replaces flashes with soft fades and border pulses.
- A photosensitivity warning is shown on first launch.

## 4. The landscape (what already exists)

| Kind | Examples | What they do well | Gap Millis fills |
|---|---|---|---|
| Single reaction tests | Human-benchmark-style web tests, "Reaction Time" apps | Clean ms measurement | One mechanic, no progression, no emotion |
| Reflex suites | "Reaction Time! – Speed Games" (25 challenges), RTap (10 reflex games, 2-player duel), Reactz ("Lights Out" start) | Variety, ms timers | Disconnected menus, no difficulty arc, little character |
| Precision timing | ReflexAct, Tap On Time | Stop-the-timer mastery | Narrow; timing only |
| Micro-game collections | Dumb Ways to Die (82 micro-games) | Personality, surprise | Not about measurable reaction limits |
| Rhythm games | lane-based note highways | Flow state, music | Not about cognitive variety |

### What Millis takes, and what it invents
- **Takes:** clean ms readouts, Lights-Out starts, whack-a-mole energy, rhythm flow.
- **Invents:**
  1. A *single unbroken arc* of 50 distinct mechanics where each level is a new game.
  2. A difficulty curve grounded in reaction science: per-mechanic base RT × a level factor.
  3. Fake-out mechanics that test *inhibition*, not just speed (cue that lies, liar lights,
     reflex duel feints).
  4. Cognitive-science mechanics rarely seen in casual games: shape Stroop, Simon-effect
     arrows, multiple-object tracking, time-to-contact estimation, task switching.
  5. A cast of characters that reacts to *you* — your ms, your streaks, your fails.
  6. Tier identities (Warm-up → Rising → Beast → Legendary → Beyond Human) that change
     visuals, music and pacing, not just numbers.

## 5. Fairness principles (the contract with the player)

1. **Every failure is explainable.** The fail screen names exactly what happened
   ("Tapped a bomb", "Too slow by 38 ms", "Tapped before the light").
2. **No hidden information.** Each target shows its remaining window as a ring.
3. **Seeded randomness.** Each attempt uses a seed derived from level + attempt number,
   so a run can be replayed exactly (useful for bug reports and tests).
4. **No impossible spawns.** Generators guarantee minimum spacing in time and space, and
   never place two mutually exclusive demands closer than the human floor.
5. **Variable foreperiods.** Waiting times are randomised inside a range so that rhythm
   cannot be memorised in non-rhythm games — and *are* regular in rhythm games.
6. **Latency allowance.** 60 ms is added to every window (see §2).

## Sources

- Nottingham psychology notes on RT and error rates — https://psychology.nottingham.ac.uk/staff/lpzjd/psgy1001-21/why-rts-errors.html
- Mental chronometry overview — https://static.hlt.bme.hu/semantics/external/pages/pszichometriai_g-faktor/en.wikipedia.org/wiki/Mental_chronometry.html
- Harvard BioNumbers: reaction time (Laming) — https://bionumbers.hms.harvard.edu/bionumber.aspx?id=110799
- Harvard BioNumbers: RT to sound, light and touch — https://bionumbers.hms.harvard.edu/bionumber.aspx?id=110800
- Shelton & Kumar, auditory vs visual RT — https://coachsci.sdsu.edu/csa/vol191/shelton.htm
- Factors affecting reaction time — https://is.muni.cz/el/fsps/jaro2020/bp4017/um/Factors-Affecting-Reaction-Time1.txt?lang=en
- Hick's law summary — https://encyclopedia.pub/entry/history/show/69230
- World Athletics sprint start research — https://worldathletics.org/news/news/iaaf-sprint-start-research-project-is-the-100
- Pain & Hibbs, sprint starts and minimum auditory RT — https://repository.lboro.ac.uk/articles/journal_contribution/Sprint_starts_and_the_minimum_auditory_reaction_time/9629570
- Fitts's law — https://lawsofux.com/fittss-law/index.md and https://www.nngroup.com/articles/touch-target-size/
- Simon effect — https://Www.wikipedia.org/wiki/Simon_effect
- Stroop effect — https://www.apa.org/research-practice/conduct-research/stroop-effect
- Interference tasks — https://psychology.nottingham.ac.uk/staff/lpzjd/psgy1001-22/interference-tasks.html
- Android touch/audio latency (WALT) — https://android-developers.googleblog.com/2016/04/a-new-method-to-measure-touch-and-audio.html
- WCAG 2.3.1 three flashes — https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html
- MDN: seizure disorders — https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Seizure_disorders
- Reflex app landscape — Google Play / App Store listings for RTap, Reaction Time! – Speed Games, Reactz, ReflexAct, Tap On Time; TechWiser roundup https://techwiser.com/best-reaction-time-improvement-games
- Expo SDK 58 changelog and expo-audio reference — https://expo.dev/changelog/sdk-58 , https://docs.expo.dev/versions/v58.0.0/sdk/audio/
