import { CAST, CAST_ORDER } from '@/characters/cast';
import { GRADE_COLOR } from '@/games/kit/Fx';
import { INK } from '@/games/kit/primitives';
import { GAMES } from '@/games/registry';
import { SCENES } from '@/games/scenes';
import { SCENERY } from '@/ui/scenery';
import { contrast } from '../color';
import { mix, palette, tierThemes } from '../tokens';

const TEXT = 4.5;
const LARGE = 3;
const tiers = Object.values(tierThemes);

describe('contrast', () => {
  it.each([
    ['text on a card', palette.text, palette.surface],
    ['dim text on a card', palette.textDim, palette.surface],
    ['muted text on a card', palette.textMute, palette.surface],
    ['text on a button', palette.text, palette.surfaceHi],
    ['gold on a card', palette.gold, palette.surface],
    ['label on a gold button', '#3B2500', palette.gold],
    ['second line on a gold button', mix(palette.gold, '#3B2500', 0.78), palette.gold],
    ['second line on a blue button', mix(palette.surfaceHi, palette.text, 0.78), palette.surfaceHi],
    ['caption text', palette.ink, '#FFF6DD'],
  ])('%s is readable', (_n, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(TEXT);
  });

  it('labels on every tier colour are readable, and tier colours stand out on cards', () => {
    for (const t of tiers) {
      expect(contrast(t.onPrimary, t.primary)).toBeGreaterThanOrEqual(TEXT);
      expect(contrast(t.primary, palette.surface)).toBeGreaterThanOrEqual(LARGE);
    }
  });

  it('names on the speaker tags and the hit grades are readable', () => {
    for (const id of CAST_ORDER) expect(contrast(palette.ink, CAST[id].colors.glow)).toBeGreaterThanOrEqual(TEXT);
    for (const c of Object.values(GRADE_COLOR)) expect(contrast(INK, c)).toBeGreaterThanOrEqual(TEXT);
  });

  // Titles stand in the upper 40% of the screen, where the sky is 60% of the way down its gradient.
  it.each(tiers.map((t) => t.id))('white titles read on the %s sky', (id) => {
    const [top, low] = SCENERY[id].sky;
    expect(contrast('#FFFFFF', top)).toBeGreaterThanOrEqual(LARGE);
    // The breather, the only moment that covers the warm-up meadow, dims it by 30%.
    const at = mix(top, low, 0.6);
    expect(contrast('#FFFFFF', id === 'warmup' ? mix(at, palette.ink, 0.3) : at)).toBeGreaterThanOrEqual(LARGE);
  });

  // The dark pill behind hints is 62% ink over whatever the world paints there.
  it.each(GAMES.map((g) => [g.level, g.id] as const))('level %i %s: hints read on both ends of the sky', (_l, id) => {
    for (const sky of SCENES[id]!.sky) expect(contrast('#FFFFFF', mix(sky, '#100C28', 0.62))).toBeGreaterThanOrEqual(TEXT);
  });
});
