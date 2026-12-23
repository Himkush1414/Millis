import { backAction, canPause, needsCountdown, type Step } from '../interrupt';

const ALL: Step[] = ['intro', 'countdown', 'flash', 'play', 'clear', 'breather', 'milestone', 'stinger', 'cinematic30', 'cinematic50', 'fail', 'reviveCount'];

describe('interruptions', () => {
  it('pauses play and everything that counts down into play', () => {
    expect(ALL.filter(canPause)).toEqual(['countdown', 'flash', 'play', 'breather', 'reviveCount']);
  });

  it('counts down again only when play itself was paused', () => {
    expect(ALL.filter(needsCountdown)).toEqual(['play']);
  });

  it('back pauses a run, and never throws it away', () => {
    for (const s of ALL.filter(canPause)) expect(backAction(s, false)).toBe('pause');
    for (const s of ALL) expect(backAction(s, true)).toBe('resume');
    expect(ALL.filter((s) => backAction(s, false) === 'quit')).toEqual(['intro', 'fail']);
  });
});
