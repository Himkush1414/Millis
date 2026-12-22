import { contentWidth, fitStage, playLayout, sizeClass, uiZoom, STAGE_H, STAGE_W } from '../layout';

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
});
