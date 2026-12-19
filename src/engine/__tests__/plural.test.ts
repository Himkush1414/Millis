import { plural } from '../plural';

describe('plural', () => {
  it('uses the singular only for exactly one', () => {
    expect(plural(1, 'run')).toBe('1 run');
    expect(plural(0, 'run')).toBe('0 runs');
    expect(plural(2, 'run')).toBe('2 runs');
    expect(plural(1, 'level')).toBe('1 level');
    expect(plural(3, 'key')).toBe('3 keys');
  });

  it('supports irregular plurals', () => {
    expect(plural(1, 'try', 'tries')).toBe('1 try');
    expect(plural(4, 'try', 'tries')).toBe('4 tries');
  });
});
