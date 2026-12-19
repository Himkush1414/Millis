import {
  addKeys, allCheckpoints, clearLabel, clearLevel, initialProgress, isCheckpoint, reachLevel,
  registerFail, retryLevelFor, unlockedCheckpoints, WELCOME_KEYS,
} from '../progress';

describe('checkpoints', () => {
  it('are 1, 5, 10, … 50', () => {
    expect(allCheckpoints()).toEqual([1, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50]);
    expect(isCheckpoint(1)).toBe(true);
    expect(isCheckpoint(5)).toBe(true);
    expect(isCheckpoint(6)).toBe(false);
  });

  it('unlock only once reached', () => {
    expect(unlockedCheckpoints(1)).toEqual([1]);
    expect(unlockedCheckpoints(4)).toEqual([1]);
    expect(unlockedCheckpoints(12)).toEqual([1, 5, 10]);
  });

  it('retry goes to the highest checkpoint at or below the failed level', () => {
    expect(retryLevelFor(1)).toBe(1);
    expect(retryLevelFor(4)).toBe(1);
    expect(retryLevelFor(5)).toBe(5);
    expect(retryLevelFor(13)).toBe(10);
    expect(retryLevelFor(30)).toBe(30);
    expect(retryLevelFor(49)).toBe(45);
  });
});

describe('keys', () => {
  it('starts with the welcome key', () => {
    expect(initialProgress().keys).toBe(WELCOME_KEYS);
  });

  it('awards a key the first time each fifth level is reached, never twice', () => {
    let s = initialProgress();
    const r4 = reachLevel(s, 4);
    expect(r4.keyAwarded).toBe(false);
    const r5 = reachLevel(r4.state, 5);
    expect(r5.keyAwarded).toBe(true);
    expect(r5.state.keys).toBe(WELCOME_KEYS + 1);
    const again = reachLevel(r5.state, 5);
    expect(again.keyAwarded).toBe(false);
    expect(again.state.keys).toBe(WELCOME_KEYS + 1);
    s = again.state;
    for (let l = 6; l <= 50; l++) s = reachLevel(s, l).state;
    expect(s.keys).toBe(WELCOME_KEYS + 10);
  });

  it('does not mutate the previous state', () => {
    const s = initialProgress();
    reachLevel(s, 5);
    expect(s.keys).toBe(WELCOME_KEYS);
    expect(s.keyLevelsAwarded).toEqual([]);
  });

  it('addKeys ignores invalid counts', () => {
    const s = initialProgress();
    expect(addKeys(s, -3)).toBe(s);
    expect(addKeys(s, 1.5)).toBe(s);
    expect(addKeys(s, 5).keys).toBe(WELCOME_KEYS + 5);
  });
});

describe('unlocks and titles', () => {
  it('unlocks the cast by level', () => {
    const r = reachLevel(initialProgress(), 15);
    expect(r.newCast).toEqual(expect.arrayContaining(['bloop', 'volta', 'kaboom']));
    expect(r.state.unlockedCast).not.toContain('nyx');
  });

  it('marks new checkpoints only the first time', () => {
    const r = reachLevel(initialProgress(), 10);
    expect(r.newCheckpoint).toBe(true);
    expect(reachLevel(r.state, 10).newCheckpoint).toBe(false);
  });

  it('grants the Millis Legend title at 30 and One Human Limit at 50', () => {
    const c30 = clearLevel(initialProgress(), 30);
    expect(c30.newTitles).toEqual(['millis-legend']);
    expect(clearLevel(c30.state, 30).newTitles).toEqual([]);
    expect(clearLevel(c30.state, 50).newTitles).toEqual(['one-human-limit']);
  });

  it('unlocks Glitch on the first fail only', () => {
    const f1 = registerFail(initialProgress());
    expect(f1.newCast).toEqual(['glitch']);
    expect(registerFail(f1.state).newCast).toEqual([]);
  });
});

describe('clear labels', () => {
  it('call only real checkpoints (5, 10, 15, …) checkpoints', () => {
    expect(clearLabel(5)).toBe('Checkpoint · Level 5 cleared');
    expect(clearLabel(10)).toBe('Checkpoint · Level 10 cleared');
    expect(clearLabel(15)).toBe('Checkpoint · Level 15 cleared');
    for (const l of [1, 4, 13, 14, 19, 21, 49]) expect(clearLabel(l)).toBe(`Level ${l} cleared`);
  });
});
