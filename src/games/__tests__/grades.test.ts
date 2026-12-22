import { windowFor } from '@/engine/difficulty';
import { gradeFor, reactionQuality } from '../kit/Fx';
import { GAMES } from '../registry';

describe('hit grades', () => {
  it('rank from the edge of the window to a very fast human', () => {
    expect([1, 0.7, 0.4, 0.2, 0].map(gradeFor)).toEqual(['Close', 'Good', 'Great', 'Perfect', 'Blazing']);
  });

  it.each(GAMES.map((g) => [g.level, g.rtBase] as const))('level %i can give every grade at speeds a person can reach', (level, rtBase) => {
    const win = windowFor(rtBase, level);
    const fastest = Math.round(0.85 * (rtBase + 60));
    const seen = new Set<string>();
    for (let rt = fastest; rt <= win; rt++) seen.add(gradeFor(reactionQuality(rt, rtBase, win)));
    expect([...seen]).toEqual(['Blazing', 'Perfect', 'Great', 'Good', 'Close']);
  });
});
