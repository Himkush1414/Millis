/**
 * A measuring tool, asleep in normal runs. Prints how many of a crowd get through each level:
 *   CROWD="clumsy 15-20 24" npx jest crowd-report      (or steady, or practised)
 */
import { setStrictWorkletCaptures } from '@/dev/flags';
import type { SKILLS } from '../testing/bots';
import { crowd } from '../testing/people';

const [skill, range = '1-1', people] = (process.env.CROWD ?? '').split(' ');
const [from = 1, to = from] = range.split('-').map(Number);

(skill ? it : it.skip)('reports who gets through', () => {
  jest.useFakeTimers();
  setStrictWorkletCaptures(false);
  for (let level = from; level <= to; level++) {
    const c = crowd(level, skill as keyof typeof SKILLS, Number(people));
    process.stdout.write(`${skill} ${level}: ${Math.round(c.passed * 100)}%  ${c.reasons.slice(0, 3).map(([r, n]) => `${n}x ${r}`).join(' | ')}\n`);
  }
}, 600000);
