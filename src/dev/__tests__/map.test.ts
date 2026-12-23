import { retryLevelFor, stretchOf } from '@/engine/progress';
import { TIERS } from '@/engine/tiers';
import { offsetOf, rowsOf } from '@/ui/chapters';

describe('the level map', () => {
  const rows = TIERS.flatMap(rowsOf);

  it('shows every level once, in order', () => {
    expect(rows.flat().filter((l) => l !== null)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });

  it('starts a row where a miss takes you back to', () => {
    for (const row of rows) for (const level of row) if (level !== null) {
      const whole = rows.filter((r) => r.some((l) => l !== null && retryLevelFor(l) === retryLevelFor(level))).flat();
      expect(whole.find((l) => l !== null)).toBe(retryLevelFor(level));
    }
  });

  it('knows how far down each level is', () => {
    const all = Array.from({ length: 50 }, (_, i) => offsetOf(i + 1));
    expect(all).toEqual([...all].sort((a, b) => a - b));
    expect(all[0]).toBeGreaterThan(0);
  });
});

describe('stretches', () => {
  it('run from one checkpoint to the next', () => {
    expect(stretchOf(1)).toEqual({ from: 1, to: 5 });
    expect(stretchOf(4)).toEqual({ from: 1, to: 5 });
    expect(stretchOf(5)).toEqual({ from: 5, to: 10 });
    expect(stretchOf(34)).toEqual({ from: 30, to: 35 });
    expect(stretchOf(50)).toEqual({ from: 50, to: 55 });
  });
});
