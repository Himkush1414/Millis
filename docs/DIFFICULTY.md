# Millis — Difficulty Curve

The curve is **data-driven** and lives in `src/engine/difficulty.ts`. Tests in
`src/engine/__tests__/difficulty.test.ts` check its shape (monotonic, bounded, fair).

## 1. The window formula

Every reaction window in every game is computed the same way:

```
window(level) = rtBase(game) × factor(level) + LATENCY_ALLOWANCE (90 ms)
```

- **`rtBase`** is the reaction time a *skilled* human needs for that specific mechanic
  (see [RESEARCH.md](RESEARCH.md)): ~230 ms for a simple tap, more for choices (Hick's law),
  go/no-go decisions, visual search, or travel to a far target (Fitts's law).
- **`factor(level)`** is the shared curve below. It is a piecewise-linear table, so it can be
  tuned without touching any game.
- **`LATENCY_ALLOWANCE`** covers the device (touch sensing + frame + display, 70 to 100 ms on a mid-range phone).

### Levels that breathe out

The first level after each checkpoint from 5 on (6, 11, 16, … 46) gets a window 12% wider and 15% fewer hits. The curve is
a saw blade: climb, checkpoint, breath, higher climb. Along the climb itself windows only shrink. Tests check both.

### The factor table

| Level | Factor | Simple tap window (rtBase 230 ms) | Feel |
|---:|---:|---:|---|
| 1 | 5.50 | ~1355 ms | Welcoming, almost generous |
| 4 | 4.80 | ~1194 ms | Easy |
| 7 | 4.00 | ~1010 ms | Comfortable |
| 8 | 3.60 | ~918 ms | Rising starts — you notice it |
| 11 | 3.00 | ~780 ms | Focused |
| 14 | 2.50 | ~665 ms | Demanding |
| 15 | 2.20 | ~596 ms | **Beast Mode** step |
| 19 | 1.85 | ~516 ms | Hard |
| 20 | 1.75 | ~492 ms | **Legendary** step |
| 25 | 1.45 | ~424 ms | Expert |
| 30 | 1.20 | ~366 ms | **Near the human edge** |
| 40 | 1.15 | ~354 ms | Beyond Human |
| 50 | 1.10 | ~343 ms | The limit |

Why level 30 is "near-impossible but possible": a skilled player with a mean simple visual RT
of ~220 ms (SD ~35 ms) plus ~80 ms device lag lands inside 366 ms about 97% of the time, so
18 clean reactions in a row succeed roughly half the time, and one second chance helps. An average player (mean
~270 ms) succeeds about two times in three per reaction, which makes 18 in a row a lottery.
Beyond level 30 the window factor barely moves; difficulty grows through **complexity**
(choices, distractors, simultaneous demands) and **endurance** (longer targets), never
through windows below what a human can physically do.

## 2. Other levers (all from the same table approach)

| Lever | L1 | L7 | L14 | L15 | L20 | L30 | L50 | Used for |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `target` (reactions to clear) | 6 | 10 | 13 | 13 | 15 | 18 | 25 | Level length |
| `pace` (gap multiplier) | 1.00 | 0.85 | 0.68 | 0.60 | 0.55 | 0.45 | 0.40 | Time between events |
| `speed` (motion multiplier) | 1.00 | 1.25 | 1.60 | 1.80 | 2.00 | 2.50 | 3.00 | Moving targets, scrolling |
| `complexity` (0–1) | 0.00 | 0.15 | 0.35 | 0.45 | 0.55 | 0.75 | 1.00 | Distractors, decoys, overlap |

Each game multiplies `target` by its own `targetScale` when its unit is long (for example a
tracking waypoint or a whole rhythm pattern), with a floor of 4.

## 3. Fairness guards (enforced in code)

1. **Floor:** no window is ever below `rtBase + 90 ms`.
2. **Spacing:** generators keep a minimum time between cues (`minGap ≥ 0.9 × window` for
   single-target games) so two demands never overlap unless overlap is the mechanic.
3. **Spatial spacing:** new targets avoid the previous target's area and the stage edges.
4. **Foreperiods:** randomised within `[0.6, 1.4] × gap` so timing can't be memorised
   (except in rhythm games, where regularity *is* the skill).
5. **Seeded RNG:** each attempt's seed = `hash(level, attemptNumber)`; a replay of the
   same seed produces the identical event stream.
6. **Grace after revive:** 1.2 s of calm before the first new event after a revive.
7. **Flash limiter:** full-screen flashes are capped at 3 per second (WCAG 2.3.1).

## 4. Tiers

| Tier | Levels | Pacing | Identity |
|---|---|---|---|
| Warm-up | 1–7 | 10 s breather with character, preview, Ready | Calm teal, soft music |
| Rising | 8–14 | 10 s breather | Amber, rising music |
| Beast Mode | 15–19 | No breather: 0.9 s flash + non-blocking cameo | Crimson/orange heat shimmer, driving music |
| Legendary | 20–30 | No breather | Gold + violet holographic, particles, extra music layer |
| Beyond Human | 31–50 | No breather | Prismatic evolution of Legendary, mythic cast |

## 5. Checkpoints and keys

- Checkpoints: levels **1, 5, 10, 15, …, 45** become start points once *reached*.
- Levels 1 to 7: "Try again" restarts the same level. After that it goes back to the highest checkpoint ≤ the failed level.
- Second chances per level: 3 in levels 1 to 7, 2 in 8 to 14, 1 after that. See [PLAYABILITY.md](PLAYABILITY.md).
- A **Key** is granted the first time each new fifth level (5, 10, …, 50) is reached.
- One revive per run. A revive restores the level with progress kept, after a 3-2-1.
