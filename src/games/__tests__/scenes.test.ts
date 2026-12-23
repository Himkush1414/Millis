import { contrast } from '@/theme/color';
import { GAMES } from '../registry';
import { SCENES } from '../scenes';

describe('painted worlds', () => {
  it('gives every game its own world, and has no leftovers', () => {
    expect(Object.keys(SCENES).sort()).toEqual(GAMES.map((g) => g.id).sort());
    expect(new Set(GAMES.map((g) => SCENES[g.id]!.sky.join())).size).toBe(50);
    expect(new Set(GAMES.map((g) => SCENES[g.id]!.Art)).size).toBe(50);
  });

  it.each(GAMES.map((g) => [g.level, g.id] as const))('level %i %s: large white text is readable on the top of the sky', (_l, id) => {
    expect(contrast('#FFFFFF', SCENES[id]!.sky[0])).toBeGreaterThanOrEqual(3);
  });
});
