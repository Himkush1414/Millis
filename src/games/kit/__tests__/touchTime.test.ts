import { MAX_LAG_MS, touchTime } from '../touchTime';

describe('touchTime', () => {
  it('uses the touch timestamp when it is on the same clock and slightly in the past', () => {
    expect(touchTime(1000, 1030)).toBe(1000);
    expect(touchTime(1000, 1000 + MAX_LAG_MS)).toBe(1000);
  });

  it('falls back to handler time for a timestamp from another clock', () => {
    expect(touchTime(1_700_000_000_000, 5000)).toBe(5000); // epoch ms vs uptime
    expect(touchTime(10, 90_000)).toBe(90_000); // far in the past
  });

  it('never moves a touch into the future', () => {
    expect(touchTime(1100, 1000)).toBe(1000);
  });

  it('ignores missing or broken timestamps', () => {
    expect(touchTime(undefined, 42)).toBe(42);
    expect(touchTime(Number.NaN, 42)).toBe(42);
    expect(touchTime('12', 42)).toBe(42);
  });
});
