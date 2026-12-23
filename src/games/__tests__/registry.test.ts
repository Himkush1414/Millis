import { MAX_LEVEL } from '@/engine/difficulty';
import { SOUNDS } from '@/audio/manifest';
import { GAMES, gameById, gameForLevel } from '../registry';
import { LEVEL_RANGES } from '../testing/ranges';

describe('game registry', () => {
  it('has exactly one game for every level 1–50', () => {
    expect(GAMES).toHaveLength(MAX_LEVEL);
    GAMES.forEach((g, i) => expect(g.level).toBe(i + 1));
    for (let l = 1; l <= MAX_LEVEL; l++) expect(gameForLevel(l).level).toBe(l);
  });

  it('puts every level in exactly one part of the long suites', () => {
    const covered = LEVEL_RANGES.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i));
    expect(covered).toEqual(GAMES.map((g) => g.level));
  });

  it('uses unique ids and titles', () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(MAX_LEVEL);
    expect(new Set(GAMES.map((g) => g.title)).size).toBe(MAX_LEVEL);
  });

  it('gives every game its own hit and miss, and something to hear before the hit', () => {
    for (const g of GAMES) {
      for (const kind of ['ok', 'miss']) expect(SOUNDS).toHaveProperty(`g_${g.id}_${kind}`);
      expect(`g_${g.id}_cue` in SOUNDS || (g.extraSounds ?? []).length > 0).toBe(true);
      for (const extra of g.extraSounds ?? []) expect(SOUNDS).toHaveProperty(extra);
    }
  });

  it('has player-facing text for every game', () => {
    for (const g of GAMES) {
      expect(g.title.length).toBeGreaterThan(2);
      expect(g.rule.length).toBeGreaterThan(8);
      expect(g.hint.length).toBeGreaterThan(20);
      // The rule must fit two HUD lines on a small phone, and nobody reads a long hint.
      expect(g.rule.length).toBeLessThanOrEqual(52);
      expect(g.hint.length).toBeLessThanOrEqual(95);
      expect(g.rule + g.hint).not.toMatch(/[—–]/);
      expect(g.rtBase).toBeGreaterThan(100);
      expect(g.inputs.length).toBeGreaterThan(0);
    }
  });

  it('flags the audio games so muted players are warned', () => {
    expect(gameForLevel(13).needsSound).toBe(true);
    expect(gameForLevel(48).needsSound).toBe(true);
  });

  it('clamps out-of-range levels and finds games by id', () => {
    expect(gameForLevel(0).level).toBe(1);
    expect(gameForLevel(99).level).toBe(50);
    expect(gameById('first-spark')?.level).toBe(1);
    expect(gameById('final-pulse')?.level).toBe(50);
  });

  it('every game has one short verb of its own', () => {
    for (const g of GAMES) {
      expect(g.verb.length).toBeGreaterThan(0);
      expect(g.verb.length).toBeLessThanOrEqual(14);
    }
    expect(new Set(GAMES.map((g) => g.verb)).size).toBe(GAMES.length);
  });
});
