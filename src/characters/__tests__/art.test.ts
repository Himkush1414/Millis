import { findArt, indexArt, type ArtFiles } from '../art';

const files = (...keys: string[]): ArtFiles => Object.assign((key: string) => ({ file: key }), { keys: () => keys });

describe('drop-in character art', () => {
  it('uses the exact expression, then idle, then the built-in drawing', () => {
    const art = indexArt(files('./milli/idle.png', './milli/cheer.webp', './README.md'), true);
    expect(findArt(art, 'milli', 'cheer')?.source).toEqual({ file: './milli/cheer.webp' });
    expect(findArt(art, 'milli', 'sad')?.source).toEqual({ file: './milli/idle.png' });
    expect(findArt(art, 'ohm', 'idle')).toBeNull();
  });

  it('prefers an animation where it can play, whatever the file order', () => {
    for (const keys of [['./surge/hype.json', './surge/hype.png'], ['./surge/hype.png', './surge/hype.json']]) {
      expect(findArt(indexArt(files(...keys), true), 'surge', 'hype')?.kind).toBe('lottie');
      expect(findArt(indexArt(files(...keys), false), 'surge', 'hype')?.kind).toBe('image');
    }
  });

  it('ignores files that are not in a character folder', () => {
    expect(indexArt(files('./idle.png', './milli/notes.txt'), true).size).toBe(0);
  });
});
