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

const HUD_H = 94;

/**
 * HUD heights for the play screen. The top HUD holds level, title, rule and progress;
 * nothing sits at the bottom, so the stage gets the rest of the screen.
 */
export function playLayout(w: number, h: number, insets: Insets) {
  const hudTop = insets.top + HUD_H * uiZoom(w, h);
  const hudBottom = insets.bottom + 4;
  const availW = w - insets.left - insets.right;
  const availH = Math.max(100, h - hudTop - hudBottom);
  const fit = fitStage(availW, availH, w > 700 ? 12 : 4);
  return { hudTop, hudBottom, availW, availH, fit, stageX: insets.left + fit.left, stageY: hudTop + fit.top };
}

/** Max width for menu content, so tablets and desktops keep a pleasant column. */
export function contentWidth(w: number): number {
  return Math.min(w - 32, 560);
}
