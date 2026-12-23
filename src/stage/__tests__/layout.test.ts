import { GAMES } from '@/games/registry';
import { contentWidth, fitStage, placeGame, playLayout, sizeClass, uiZoom, STAGE_H, STAGE_W } from '../layout';

const SCREENS: [string, number, number][] = [
  ['small phone', 320, 568],
  ['android mid', 360, 800],
  ['tall phone', 412, 915],
  ['very tall', 390, 1000],
  ['phone landscape', 800, 360],
  ['foldable inner', 673, 841],
  ['foldable cover', 280, 653],
  ['tablet portrait', 800, 1280],
  ['tablet landscape', 1280, 800],
  ['desktop', 1920, 1080],
  ['ultrawide', 3440, 1440],
  ['tiny window', 200, 200],
];

describe('stage layout', () => {
  it.each(SCREENS)('%s (%d×%d): stage fits inside and keeps its aspect', (_n, w, h) => {
    const { fit, availW, availH } = playLayout(w, h, { top: 24, bottom: 16, left: 0, right: 0 });
    expect(fit.scale).toBeGreaterThan(0);
    expect(fit.width).toBeLessThanOrEqual(availW + 0.001);
    expect(fit.height).toBeLessThanOrEqual(availH + 0.001);
    expect(fit.width / fit.height).toBeCloseTo(STAGE_W / STAGE_H, 5);
    expect(fit.left).toBeGreaterThanOrEqual(0);
    expect(fit.top).toBeGreaterThanOrEqual(0);
  });

  it('fills one dimension exactly (letterboxing on the other)', () => {
    const f = fitStage(450, 1400);
    expect(f.width).toBeCloseTo(450);
    expect(f.top).toBeGreaterThan(0);
    const g = fitStage(2000, 700);
    expect(g.height).toBeCloseTo(700);
    expect(g.left).toBeGreaterThan(0);
  });

  it('uses most of the width on portrait phones (≥ 85%), so targets stay large', () => {
    for (const [, w, h] of SCREENS.filter(([n]) => n.includes('phone') && !n.includes('landscape'))) {
      const { fit } = playLayout(w, h, { top: 24, bottom: 16, left: 0, right: 0 });
      expect(fit.width / w).toBeGreaterThanOrEqual(0.85);
    }
  });

  it('classifies sizes', () => {
    expect(sizeClass(320, 568, false)).toBe('compact');
    expect(sizeClass(412, 915, false)).toBe('phone');
    expect(sizeClass(800, 1280, false)).toBe('tablet');
    expect(sizeClass(1920, 1080, true)).toBe('desktop');
  });

  it('caps content width', () => {
    expect(contentWidth(360)).toBe(328);
    expect(contentWidth(2000)).toBe(560);
  });

  it('draws the interface bigger on big screens, and never smaller than on a phone', () => {
    for (const [, w, h] of SCREENS) expect(uiZoom(w, h)).toBeGreaterThanOrEqual(1);
    expect(uiZoom(412, 915)).toBeLessThan(1.2);
    expect(uiZoom(820, 1180)).toBeGreaterThan(1.4);
    // Laid out at that zoom, a landscape tablet still has the height of a small phone.
    for (const [w, h] of [[1280, 800], [1920, 1080], [1440, 900]] as const) expect(h / uiZoom(w, h)).toBeGreaterThanOrEqual(640);
  });

  const insets = { top: 24, bottom: 16, left: 0, right: 0 };
  /** The part of the screen a game draws in: its area, or the whole stage when it spreads. */
  const drawn = (g: (typeof GAMES)[number], w: number, h: number) => {
    const l = playLayout(w, h, insets);
    const p = placeGame(l, g.tall);
    const [aw, top, bottom] = 'area' in g.tall ? g.tall.area : [STAGE_W, 170, 1260 + p.extra];
    return { p, l, left: p.x + (450 - aw / 2) * p.scale, right: p.x + (450 + aw / 2) * p.scale, top: p.y + top * p.scale, bottom: p.y + bottom * p.scale };
  };

  it.each(SCREENS.filter(([n]) => n !== 'tiny window'))('%s (%d×%d): every game stays between the HUD and the bottom, inside the sides', (_n, w, h) => {
    for (const g of GAMES) {
      const d = drawn(g, w, h);
      expect(d.top).toBeGreaterThanOrEqual(d.l.hudTop - 0.5);
      expect(d.bottom).toBeLessThanOrEqual(h - insets.bottom + 0.5);
      expect(d.left).toBeGreaterThanOrEqual(-0.5);
      expect(d.right).toBeLessThanOrEqual(w + 0.5);
    }
  });

  it('on tall phones every game reaches into the bottom third', () => {
    for (const [w, h] of [[360, 800], [412, 915], [390, 844], [390, 1000]] as const) {
      for (const g of GAMES) expect(`${g.title} ${drawn(g, w, h).bottom / h >= 0.72}`).toBe(`${g.title} true`);
    }
  });

  it('changes nothing on a screen no taller than the stage', () => {
    for (const [w, h] of [[1280, 800], [800, 360], [768, 1024]] as const) {
      const l = playLayout(w, h, insets);
      for (const g of GAMES) expect(placeGame(l, g.tall)).toEqual({ scale: l.fit.scale, x: l.stageX, y: l.stageY, extra: 0, sceneDrop: 0 });
    }
  });
});
