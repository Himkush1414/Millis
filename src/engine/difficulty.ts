/**
 * The data-driven difficulty curve. See docs/DIFFICULTY.md.
 * Every table is a list of [level, value] knots, interpolated linearly.
 */
export const MAX_LEVEL = 50;
/**
 * Added to every reaction window for what the phone itself takes: showing the picture, feeling the
 * touch, and handing it to the game. A mid-range Android phone needs 70 to 100 ms for all three.
 */
export const LATENCY_ALLOWANCE_MS = 90;

/**
 * Mistakes a level forgives before the run ends. Without them one slip in seven hits throws a new
 * player back to level 1, however generous the clock is (docs/PLAYABILITY.md).
 */
export function sparesFor(level: number): number {
  return level <= 7 ? 3 : level <= 14 ? 2 : 1;
}

export type Knots = readonly (readonly [number, number])[];

export const FACTOR_KNOTS: Knots = [
  [1, 5.5], [4, 4.8], [7, 4.0], [8, 3.6], [11, 3.0], [14, 2.5],
  [15, 2.2], [19, 1.85], [20, 1.75], [25, 1.45], [30, 1.2], [40, 1.15], [50, 1.1],
];
export const TARGET_KNOTS: Knots = [[1, 6], [7, 10], [14, 13], [20, 15], [30, 18], [50, 25]];
export const PACE_KNOTS: Knots = [[1, 1], [7, 0.85], [14, 0.68], [15, 0.6], [20, 0.55], [30, 0.45], [50, 0.4]];
export const SPEED_KNOTS: Knots = [[1, 1], [7, 1.25], [14, 1.6], [15, 1.8], [20, 2], [30, 2.5], [50, 3]];
export const COMPLEXITY_KNOTS: Knots = [[1, 0], [7, 0.15], [14, 0.35], [15, 0.45], [20, 0.55], [30, 0.75], [50, 1]];

export function interpolate(knots: Knots, x: number): number {
  const first = knots[0];
  const last = knots[knots.length - 1];
  if (!first || !last) throw new Error('interpolate: empty knots');
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1] as readonly [number, number];
    const b = knots[i] as readonly [number, number];
    if (x <= b[0]) {
      const t = (x - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return last[1];
}

export function clampLevel(level: number): number {
  return Math.max(1, Math.min(MAX_LEVEL, Math.round(level)));
}

export interface Difficulty {
  level: number;
  /** Multiplier applied to a mechanic's base reaction time. */
  factor: number;
  /** Successful reactions needed to clear the level (before a game's targetScale). */
  target: number;
  /** Multiplier for gaps between events (smaller = busier). */
  pace: number;
  /** Multiplier for motion speeds. */
  speed: number;
  /** 0..1 — distractors, decoys and overlap. */
  complexity: number;
}

/**
 * The first level after each checkpoint breathes out: a wider window and fewer hits, so the climb
 * is a saw blade and not a ramp. A new tier starts with one too (31). Level 1 needs none.
 */
export const RELIEF = { window: 1.12, target: 0.85 } as const;
export function isRelief(level: number): boolean {
  return level > 5 && level % 5 === 1;
}

export function getDifficulty(level: number): Difficulty {
  const l = clampLevel(level);
  const relief = isRelief(l);
  return {
    level: l,
    factor: interpolate(FACTOR_KNOTS, l) * (relief ? RELIEF.window : 1),
    target: Math.round(interpolate(TARGET_KNOTS, l) * (relief ? RELIEF.target : 1)),
    pace: interpolate(PACE_KNOTS, l),
    speed: interpolate(SPEED_KNOTS, l),
    complexity: interpolate(COMPLEXITY_KNOTS, l),
  };
}

/** Reaction window in ms for a mechanic with the given skilled-human base RT. */
export function windowFor(rtBase: number, level: number): number {
  const d = getDifficulty(level);
  return Math.round(Math.max(rtBase, rtBase * d.factor) + LATENCY_ALLOWANCE_MS);
}

/** Target count for a game, given its unit scale (long units need fewer). */
export function targetFor(level: number, targetScale = 1): number {
  return Math.max(4, Math.round(getDifficulty(level).target * targetScale));
}

/** Random foreperiod around a base gap: [0.6, 1.4] × gap, scaled by pace. */
export function foreperiod(baseGap: number, level: number, r: number): number {
  const d = getDifficulty(level);
  return baseGap * d.pace * (0.6 + 0.8 * r);
}
