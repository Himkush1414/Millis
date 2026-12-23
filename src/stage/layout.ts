/**
 * Responsive layout math. The game stage is a fixed logical canvas (900 × 1400) scaled
 * uniformly into whatever space is left after safe areas and HUD, and letterboxed
 * (the themed background fills the bars, never black).
 */
export const STAGE_W = 900;
export const STAGE_H = 1400;

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface StageFit {
  scale: number;
  /** Screen-space size of the scaled stage. */
  width: number;
  height: number;
  /** Top-left of the stage inside the available area. */
  left: number;
  top: number;
}

export function fitStage(availW: number, availH: number, padding = 0): StageFit {
  const w = Math.max(1, availW - padding * 2);
  const h = Math.max(1, availH - padding * 2);
  const scale = Math.max(0.05, Math.min(w / STAGE_W, h / STAGE_H));
  const width = STAGE_W * scale;
  const height = STAGE_H * scale;
  return { scale, width, height, left: (availW - width) / 2, top: (availH - height) / 2 };
}

export type SizeClass = 'compact' | 'phone' | 'tablet' | 'desktop';

export function sizeClass(w: number, h: number, isWeb: boolean): SizeClass {
  const short = Math.min(w, h);
  if (short < 360) return 'compact';
  if (short < 600) return 'phone';
  if (isWeb && w >= 1024) return 'desktop';
  return 'tablet';
}

/** How much bigger than on a phone the interface is drawn: 1 on phones, up to 1.6. */
export const uiZoom = (w: number, h: number) => Math.max(1, Math.min(1.6, w / 520, h / 780));

const HUD_H = 92;

/**
 * HUD heights for the play screen. The top HUD holds level, title, rule and progress;
 * nothing sits at the bottom, so the stage gets the rest of the screen.
 */
export function playLayout(w: number, h: number, insets: Insets) {
  const hudTop = insets.top + HUD_H * uiZoom(w, h);
  const hudBottom = insets.bottom + 4;
  const availW = w - insets.left - insets.right;
  const availH = Math.max(100, h - hudTop - hudBottom);
  const pad = w > 700 ? 12 : 4;
  const fit = fitStage(availW, availH, pad);
  return { hudTop, hudBottom, availW, availH, pad, fit, stageX: insets.left + fit.left, stageY: hudTop + fit.top };
}

/**
 * How a game uses a screen taller than the stage.
 *  - `area`: what the game really draws, as a width (about the middle) and a top and bottom. It
 *    grows until it meets the sides, then sits a little below the middle, where thumbs are.
 *  - `spread`: the game itself fills the extra height (`api.extra`). The number is how much of
 *    that height its painted world slides down by.
 */
export type TallFit = { area: readonly [w: number, top: number, bottom: number] } | { spread: number };

/** No game grows more than this: past it, looking and reaching take longer than the rules allow for. */
const MAX_GROW = 1.25;
const MAX_EXTRA = 420;
/** Share of the free height that goes above the game. */
const ABOVE = 0.66;

export interface GamePlace {
  scale: number;
  /** Top-left of the stage on screen. */
  x: number;
  y: number;
  /** Stage units below 1400 the game may use. Zero unless it spreads. */
  extra: number;
  /** Stage units the painted world slides down. */
  sceneDrop: number;
}

/** Where one game's stage goes. On screens no taller than the stage this is plain `playLayout`. */
export function placeGame(l: ReturnType<typeof playLayout>, tall: TallFit): GamePlace {
  const { scale } = l.fit;
  const height = l.availH - l.pad * 2;
  const top0 = l.hudTop + l.pad;
  const room = height / (STAGE_H * scale);
  if (room <= 1.02) return { scale, x: l.stageX, y: l.stageY, extra: 0, sceneDrop: 0 };
  if ('spread' in tall) {
    const extra = Math.min(MAX_EXTRA, height / scale - STAGE_H);
    return { scale, x: l.stageX, y: top0 + (height - (STAGE_H + extra) * scale) / 2, extra, sceneDrop: extra * tall.spread };
  }
  const [w, top, bottom] = tall.area;
  const grown = scale * Math.min(room, STAGE_W / w, MAX_GROW);
  const free = height - (bottom - top) * grown;
  // Never higher than it would have been without this rule.
  const low = Math.max(top0 + free * ABOVE - top * grown, l.stageY + bottom * (scale - grown));
  // Eases in, so a screen barely taller than the stage looks barely different.
  const k = Math.min(1, (room - 1.02) / 0.1);
  return { scale: grown, x: l.stageX + (l.fit.width - STAGE_W * grown) / 2, y: l.stageY + (low - l.stageY) * k, extra: 0, sceneDrop: 0 };
}

/** Max width for menu content, so tablets and desktops keep a pleasant column. */
export function contentWidth(w: number): number {
  return Math.min(w - 32, 560);
}
