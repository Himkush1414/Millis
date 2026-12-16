import { attemptSeed, createRng, hashSeed } from '../rng';

describe('seeded RNG', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(1234);
    const b = createRng(1234);
    const seqA = Array.from({ length: 50 }, () => a.next());
    const seqB = Array.from({ length: 50 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('differs for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    expect(a.next()).not.toEqual(b.next());
  });

  it('stays in range and is roughly uniform', () => {
    const r = createRng(99);
    const buckets = new Array(10).fill(0) as number[];
    for (let i = 0; i < 20000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      buckets[Math.floor(v * 10)]! += 1;
    }
    for (const b of buckets) expect(b).toBeGreaterThan(1700);
  });

  it('int() is inclusive on both ends', () => {
    const r = createRng(5);
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) seen.add(r.int(1, 4));
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
  });

  it('shuffle keeps every element', () => {
    const r = createRng(7);
    const src = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = r.shuffle(src);
    expect(out.slice().sort()).toEqual(src);
    expect(src).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('pick throws on an empty list', () => {
    expect(() => createRng(1).pick([])).toThrow();
  });

  it('hashSeed separates part boundaries', () => {
    expect(hashSeed('1', '23')).not.toEqual(hashSeed('12', '3'));
  });

  it('attempt seeds are stable and unique per attempt', () => {
    expect(attemptSeed(3, 0)).toEqual(attemptSeed(3, 0));
    expect(attemptSeed(3, 0)).not.toEqual(attemptSeed(3, 1));
    expect(attemptSeed(3, 0)).not.toEqual(attemptSeed(4, 0));
  });
});
