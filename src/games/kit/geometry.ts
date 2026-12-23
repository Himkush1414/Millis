import type { Rng } from '@/engine/rng';
import { STAGE_H, STAGE_W, type Point } from './types';

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const easeOutBack = (t: number) => {
  'worklet';
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
export const easeOutCubic = (t: number) => {
  'worklet';
  return 1 - Math.pow(1 - t, 3);
};
export const easeInOutSine = (t: number) => {
  'worklet';
  return -(Math.cos(Math.PI * t) - 1) / 2;
};

/** The playable area inside the stage (keeps targets off the very edges). */
export const PLAY = { left: 90, right: STAGE_W - 90, top: 170, bottom: STAGE_H - 140 };

/**
 * Picks a point inside the play area at least `minDist` away from every point in `avoid`.
 * Falls back to the best candidate found, so it never loops forever.
 * `extra` is the height a tall screen adds below (api.extra).
 */
export function spawnPoint(rng: Rng, avoid: readonly Point[], minDist: number, margin = 0, extra = 0): Point {
  let best: Point = { x: STAGE_W / 2, y: STAGE_H / 2 };
  let bestScore = -1;
  for (let i = 0; i < 24; i++) {
    const p = {
      x: rng.range(PLAY.left + margin, PLAY.right - margin),
      y: rng.range(PLAY.top + margin, PLAY.bottom + extra - margin),
    };
    const nearest = avoid.length ? Math.min(...avoid.map((a) => dist(a, p))) : Infinity;
    if (nearest >= minDist) return p;
    if (nearest > bestScore) {
      bestScore = nearest;
      best = p;
    }
  }
  return best;
}

export const angleOf = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x);

/** Smallest signed difference between two angles (radians). */
export function angleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Classifies a swipe vector into one of 4 or 8 directions (0 = right, counter-clockwise steps). */
export function swipeDirection(dx: number, dy: number, directions: 4 | 8 = 4): number {
  const a = Math.atan2(-dy, dx); // screen y grows downward
  const step = (Math.PI * 2) / directions;
  return ((Math.round(a / step) % directions) + directions) % directions;
}
