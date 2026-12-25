import {
  COMPLEXITY_KNOTS, FACTOR_KNOTS, getDifficulty, interpolate, isRelief, LATENCY_ALLOWANCE_MS,
  MAX_LEVEL, PACE_KNOTS, sparesFor, SPEED_KNOTS, targetFor, TARGET_KNOTS, windowFor,
} from '../difficulty';

const levels = Array.from({ length: MAX_LEVEL }, (_, i) => i + 1);
/** The climb itself, without the levels that breathe out. */
const climb = levels.filter((l) => !isRelief(l));

describe('difficulty curve', () => {
  it('interpolates between knots and clamps at the ends', () => {
    expect(interpolate([[1, 0], [3, 10]], 2)).toBeCloseTo(5);
    expect(interpolate([[1, 0], [3, 10]], -5)).toBe(0);
    expect(interpolate([[1, 0], [3, 10]], 99)).toBe(10);
  });

  it('knot tables are sorted by level', () => {
    for (const knots of [FACTOR_KNOTS, TARGET_KNOTS, PACE_KNOTS, SPEED_KNOTS, COMPLEXITY_KNOTS]) {
      for (let i = 1; i < knots.length; i++) expect(knots[i]![0]).toBeGreaterThan(knots[i - 1]![0]);
    }
  });

  it('windows only ever shrink along the climb', () => {
    climb.slice(1).forEach((l, i) => expect(windowFor(230, l)).toBeLessThanOrEqual(windowFor(230, climb[i]!)));
  });

  it('the level after every checkpoint is easier than the checkpoint, and never as easy as five levels before', () => {
    const relief = levels.filter(isRelief);
    expect(relief).toEqual([6, 11, 16, 21, 26, 31, 36, 41, 46]);
    for (const l of relief) {
      expect(windowFor(400, l)).toBeGreaterThan(windowFor(400, l - 1));
      expect(windowFor(400, l)).toBeLessThanOrEqual(windowFor(400, Math.max(1, l - 5)));
      expect(getDifficulty(l).target).toBeLessThanOrEqual(getDifficulty(l - 1).target);
    }
  });

  it('targets, speed and complexity never decrease; pace never increases', () => {
    for (let i = 1; i < climb.length; i++) {
      const a = getDifficulty(climb[i - 1]!);
      const b = getDifficulty(climb[i]!);
      expect(b.target).toBeGreaterThanOrEqual(a.target);
      expect(b.speed).toBeGreaterThanOrEqual(a.speed);
      expect(b.complexity).toBeGreaterThanOrEqual(a.complexity);
      expect(b.pace).toBeLessThanOrEqual(a.pace);
    }
  });

  it('starts generous (1.2–1.5 s for a simple tap)', () => {
    const w = windowFor(230, 1);
    expect(w).toBeGreaterThanOrEqual(1200);
    expect(w).toBeLessThanOrEqual(1500);
  });

  it('levels 1–7 stay comfortable (≥ ~950 ms for a simple tap)', () => {
    for (const l of [1, 2, 3, 4, 5, 6, 7]) expect(windowFor(230, l)).toBeGreaterThanOrEqual(950);
  });

  it('level 30 sits near the human edge but stays possible', () => {
    const w = windowFor(230, 30);
    expect(w).toBeGreaterThan(230 + LATENCY_ALLOWANCE_MS);
    expect(w).toBeLessThan(390);
  });

  it('never drops below the human floor + latency allowance', () => {
    for (const rt of [150, 230, 400]) {
      for (const l of levels) expect(windowFor(rt, l)).toBeGreaterThanOrEqual(rt + LATENCY_ALLOWANCE_MS);
    }
  });

  it('forgives most at the start, and never more later on', () => {
    expect([1, 7, 8, 14, 15, 50].map(sparesFor)).toEqual([3, 3, 2, 2, 1, 1]);
  });

  it('clamps out-of-range levels', () => {
    expect(getDifficulty(0).level).toBe(1);
    expect(getDifficulty(999).level).toBe(MAX_LEVEL);
  });

  it('targetFor respects scale and a floor of 4', () => {
    expect(targetFor(1, 1)).toBe(6);
    expect(targetFor(1, 0.1)).toBe(4);
    expect(targetFor(50, 1)).toBe(25);
  });
});
