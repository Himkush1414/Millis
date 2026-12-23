import { setStrictWorkletCaptures } from '@/dev/flags';
import { answerOf } from '../levels/30-zeniths-trial';
import { playWithBot } from '../testing/bot-player';
import { BOTS } from '../testing/bots';

interface Seen { act: number; kind: 'star' | 'moon' | 'hollow' }

describe("Zenith's Trial", () => {
  beforeAll(() => {
    jest.useFakeTimers();
    setStrictWorkletCaptures(false);
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  it.each([5, 77, 4242])('teaches each rule as it announces it (seed %i)', (seed) => {
    const seen = new Map<number, Seen>();
    const play = BOTS['zeniths-trial']!;
    BOTS['zeniths-trial'] = (b) => {
      const { tr, act } = b.sim;
      if (tr && !seen.has(tr.id)) seen.set(tr.id, { act, kind: tr.kind });
      play(b);
    };
    const run = playWithBot(30, seed);
    BOTS['zeniths-trial'] = play;
    expect(run.cleared).toBe(true);
    const trials = [...seen.values()];
    const firstOf = (act: number) => trials.find((x) => x.act === act)?.kind;
    expect([firstOf(0), firstOf(1), firstOf(2)]).toEqual(['star', 'moon', 'hollow']);
    // No rule is used before it has been explained.
    expect(trials.filter((x) => x.act === 0).every((x) => x.kind === 'star')).toBe(true);
    expect(trials.filter((x) => x.act < 2).some((x) => x.kind === 'hollow')).toBe(false);
    expect(trials.map((x) => x.kind).join(' ')).not.toContain('moon moon moon');
  });

  it('knows the right side for every sign', () => {
    expect(answerOf({ kind: 'star', side: 'L' })).toBe('L');
    expect(answerOf({ kind: 'hollow', side: 'L' })).toBe('R');
    expect(answerOf({ kind: 'moon', side: 'L' })).toBeNull();
  });
});
