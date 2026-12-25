import { setStrictWorkletCaptures } from '@/dev/flags';
import { GAMES } from '../registry';
import type { SKILLS } from './bots';
import { crowd } from './people';

/**
 * Real people are slow, imprecise and easily fooled. This many of them must still get through
 * (docs/PLAYABILITY.md). Every person is seeded, so a run gives the same answer each time.
 */
export function peopleSuite(from: number, to: number, skill: keyof typeof SKILLS, people: number, share: number) {
  describe(`${skill} players, levels ${from}-${to}`, () => {
    beforeAll(() => {
      jest.useFakeTimers();
      setStrictWorkletCaptures(false);
    });
    afterAll(() => jest.useRealTimers());
    it.each(GAMES.slice(from - 1, to).map((g) => [g.level, g.title] as const))(`level %i %s lets at least ${share * 100}% through`, (level) => {
      const c = crowd(level, skill, people);
      if (c.passed < share) throw new Error(`Only ${Math.round(c.passed * 100)}% got through. Stopped by: ${c.reasons.map(([r, n]) => `${n}x ${r}`).join(', ')}`);
    });
  });
}
