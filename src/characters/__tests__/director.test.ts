import { DIALOGUE, fillLine } from '../dialogue';
import { pickLine } from '../director';
import { CAST_ORDER } from '../cast';

describe('dialogue director', () => {
  it('only picks unlocked speakers', () => {
    for (let level = 1; level <= 50; level++) {
      const p = pickLine('cheer', { level, unlocked: ['milli', 'ohm'], seed: level });
      expect(['milli', 'ohm']).toContain(p.speaker);
    }
  });

  it('is deterministic per seed', () => {
    const a = pickLine('greet', { level: 4, unlocked: CAST_ORDER, seed: 7 });
    const b = pickLine('greet', { level: 4, unlocked: CAST_ORDER, seed: 7 });
    expect(a).toEqual(b);
  });

  it('uses the right character for each tier', () => {
    for (let seed = 0; seed < 20; seed++) {
      expect(['ohm', 'milli']).toContain(pickLine('cheer', { level: 3, unlocked: CAST_ORDER, seed }).speaker);
      expect(['surge', 'milli']).toContain(pickLine('cheer', { level: 16, unlocked: CAST_ORDER, seed }).speaker);
      expect(['zenith', 'milli']).toContain(pickLine('cheer', { level: 24, unlocked: CAST_ORDER, seed }).speaker);
    }
  });

  it('keeps every line short', () => {
    for (const id of CAST_ORDER) for (const lines of Object.values(DIALOGUE[id])) for (const l of lines ?? []) expect(l.text.length).toBeLessThanOrEqual(60);
  });

  it('shouts one word at a time: two capital words in a row read as one', () => {
    for (const id of CAST_ORDER) for (const lines of Object.values(DIALOGUE[id])) for (const l of lines ?? []) expect(l.text).not.toMatch(/\b[A-Z]{2,}[ ,]+[A-Z]{2,}\b/);
  });

  it('fills templates and leaves no braces', () => {
    expect(fillLine('{ms} ms on level {level}', { ms: 231, level: 9 })).toBe('231 ms on level 9');
    expect(fillLine('hi {nope}', {})).toBe('hi ');
    for (let i = 0; i < 40; i++) {
      const p = pickLine('fast', { level: 12, unlocked: CAST_ORDER, seed: i, vars: { ms: 240 } });
      expect(p.text).not.toMatch(/[{}]/);
    }
  });

  it('every character has several lines', () => {
    for (const id of CAST_ORDER) {
      const total = Object.values(DIALOGUE[id]).reduce((n, lines) => n + (lines?.length ?? 0), 0);
      expect(total).toBeGreaterThanOrEqual(7);
    }
  });
  it('says "checkpoint" at milestones only when the level is a real checkpoint', () => {
    for (const level of [14, 19]) {
      for (let seed = 0; seed < 60; seed++) {
        expect(pickLine('milestone', { level, unlocked: CAST_ORDER, seed }).text).not.toMatch(/checkpoint/i);
      }
    }
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed++) seen.add(pickLine('milestone', { level: 10, unlocked: CAST_ORDER, seed }).text);
    expect([...seen].some((t) => /checkpoint/i.test(t))).toBe(true);
  });
});
