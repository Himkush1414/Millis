import { hasBreatherAfter, isTierEntry, milestoneAfter, tierFor } from '../tiers';

describe('tiers', () => {
  it('maps levels to tiers', () => {
    expect(tierFor(1).id).toBe('warmup');
    expect(tierFor(7).id).toBe('warmup');
    expect(tierFor(8).id).toBe('rising');
    expect(tierFor(14).id).toBe('rising');
    expect(tierFor(15).id).toBe('beast');
    expect(tierFor(19).id).toBe('beast');
    expect(tierFor(20).id).toBe('legendary');
    expect(tierFor(30).id).toBe('legendary');
    expect(tierFor(31).id).toBe('beyond');
    expect(tierFor(50).id).toBe('beyond');
  });

  it('gives breathers only after levels 1–14', () => {
    for (let l = 1; l <= 14; l++) expect(hasBreatherAfter(l)).toBe(true);
    for (let l = 15; l <= 50; l++) expect(hasBreatherAfter(l)).toBe(false);
  });

  it('detects tier entries', () => {
    expect(isTierEntry(1)).toBe(false);
    expect(isTierEntry(8)).toBe(true);
    expect(isTierEntry(15)).toBe(true);
    expect(isTierEntry(20)).toBe(true);
    expect(isTierEntry(31)).toBe(true);
    expect(isTierEntry(16)).toBe(false);
  });

  it('marks milestones', () => {
    expect(milestoneAfter(30)).toBe('beyond-human');
    expect(milestoneAfter(50)).toBe('ultimate');
    expect(milestoneAfter(10)).toBe('major');
    expect(milestoneAfter(15)).toBe('minor');
    expect(milestoneAfter(3)).toBe('none');
  });
});
