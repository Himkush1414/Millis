import { GAMES } from '../registry';
import { SCENES } from '../scenes';

/** WCAG relative luminance of a #rrggbb colour. */
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
};

describe('painted worlds', () => {
  it('gives every game its own world, and has no leftovers', () => {
    expect(Object.keys(SCENES).sort()).toEqual(GAMES.map((g) => g.id).sort());
    expect(new Set(GAMES.map((g) => SCENES[g.id]!.sky.join())).size).toBe(50);
    expect(new Set(GAMES.map((g) => SCENES[g.id]!.Art)).size).toBe(50);
  });

  it.each(GAMES.map((g) => [g.level, g.id] as const))('level %i %s: large white text is readable on the top of the sky', (_l, id) => {
    expect(1.05 / (lum(SCENES[id]!.sky[0]) + 0.05)).toBeGreaterThanOrEqual(3);
  });
});
