import { defaultSave, parseSave, recordReaction, sanitizeSave, defaultStats } from '../save';

describe('save persistence', () => {
  it('round-trips through JSON', () => {
    const s = defaultSave(1000);
    s.progress.highestReached = 12;
    s.progress.keys = 4;
    s.settings.reduceFlashing = true;
    const back = parseSave(JSON.stringify(s), 2000);
    expect(back).toEqual(s);
  });

  it('recovers from corrupt data', () => {
    expect(parseSave('{not json', 5).progress.highestReached).toBe(1);
    expect(parseSave(null, 5).version).toBe(1);
    expect(sanitizeSave(42, 5).progress.keys).toBe(defaultSave().progress.keys);
  });

  it('clamps and filters invalid fields', () => {
    const s = sanitizeSave({
      progress: { highestReached: 999, keys: -4, keyLevelsAwarded: [5, 7, 5, 'x'], unlockedCast: ['milli', 'nobody'], titles: ['fake'] },
      settings: { masterVolume: 3, muted: 'yes' },
      stats: { bestRt: -1, perGame: { a: { plays: 2, clears: 1, bestRt: 210 }, b: 'junk' } },
    });
    expect(s.progress.highestReached).toBe(50);
    expect(s.progress.keys).toBe(0);
    expect(s.progress.keyLevelsAwarded).toEqual([5]);
    expect(s.progress.unlockedCast).toEqual(expect.arrayContaining(['milli', 'ohm', 'surge', 'zenith']));
    expect(s.progress.unlockedCast).not.toContain('nobody');
    expect(s.progress.titles).toEqual([]);
    expect(s.settings.masterVolume).toBe(1);
    expect(s.settings.muted).toBe(false);
    expect(s.stats.bestRt).toBeNull();
    expect(s.stats.perGame).toEqual({ a: { plays: 2, clears: 1, bestRt: 210 } });
  });

  it('migrates a save from the old ten-character cast', () => {
    const s = sanitizeSave({ progress: { highestReached: 16, unlockedCast: ['milli', 'tock', 'bloop', 'glitch', 'kaboom'] } });
    expect(s.progress.unlockedCast.sort()).toEqual(['milli', 'ohm', 'surge']);
  });

  it('records reactions and best times', () => {
    let st = defaultStats();
    st = recordReaction(st, 'first-spark', 320);
    st = recordReaction(st, 'first-spark', 280);
    st = recordReaction(st, 'mole-mash', undefined);
    expect(st.reactions).toBe(3);
    expect(st.bestRt).toBe(280);
    expect(st.rtCount).toBe(2);
    expect(st.perGame['first-spark']?.bestRt).toBe(280);
  });
});
