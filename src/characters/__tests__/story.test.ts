import { CAST_UNLOCK_LEVEL } from '@/engine/progress';
import { hasBreatherAfter, milestoneAfter } from '@/engine/tiers';
import { STORY, storyBeat } from '../story';

const beats = Object.entries(STORY).map(([level, beat]) => ({ level: Number(level), ...beat }));

describe('the story', () => {
  it('only uses breaks that exist', () => {
    for (const { level } of beats) expect(hasBreatherAfter(level) || ['minor', 'major'].includes(milestoneAfter(level))).toBe(true);
  });

  it('is told by someone the player has met', () => {
    for (const { level, speaker } of beats) expect(CAST_UNLOCK_LEVEL[speaker]).toBeLessThanOrEqual(level);
  });

  it('is short, and never shouts two words in a row', () => {
    for (const { text } of beats) {
      expect(text.length).toBeLessThanOrEqual(60);
      expect(text).not.toMatch(/\b[A-Z]{2,}[ ,]+[A-Z]{2,}\b/);
      expect(text).not.toMatch(/[–—]/);
    }
  });

  it('is told once', () => {
    expect(storyBeat(1, true)).toBe(STORY[1]);
    expect(storyBeat(1, false)).toBeNull();
    expect(storyBeat(2, true)).toBeNull();
  });

  it('never leaves a long stretch without a beat', () => {
    const levels = [0, ...beats.map((x) => x.level), 50].sort((a, b) => a - b);
    // Tier entries and the ending at level 30 fill the gap between 25 and 35.
    levels.slice(1).forEach((l, i) => expect(l - levels[i]!).toBeLessThanOrEqual(10));
  });
});
