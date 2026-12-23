/**
 * Timed paths: a list of waypoints traversed at constant speed with Catmull-Rom smoothing.
 * `pathPoint` is a worklet so the UI thread and the judge evaluate the identical curve.
 */
import type { Rng } from '@/engine/rng';
import { PLAY } from './geometry';
import type { Point } from './types';

export interface TimedPath {
  xs: number[];
  ys: number[];
  /** Cumulative arrival time (ms) at each waypoint, relative to the path start. */
  ts: number[];
}

export function buildPath(points: Point[], speedPxPerSec: number): TimedPath {
  const ts = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    ts.push((ts[i - 1] as number) + (Math.hypot(b.x - a.x, b.y - a.y) / speedPxPerSec) * 1000);
  }
  return { xs: points.map((p) => p.x), ys: points.map((p) => p.y), ts };
}

/** Position on the path at time t (ms since path start). Clamped to the ends. */
export function pathPoint(xs: number[], ys: number[], ts: number[], t: number): [number, number] {
  'worklet';
  const n = xs.length;
  if (t <= 0) return [xs[0] as number, ys[0] as number];
  if (t >= (ts[n - 1] as number)) return [xs[n - 1] as number, ys[n - 1] as number];
  let i = 0;
  while (i < n - 2 && t > (ts[i + 1] as number)) i++;
  const u = (t - (ts[i] as number)) / ((ts[i + 1] as number) - (ts[i] as number));
  const i0 = Math.max(0, i - 1);
  const i3 = Math.min(n - 1, i + 2);
  const cr = (p0: number, p1: number, p2: number, p3: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  return [
    cr(xs[i0] as number, xs[i] as number, xs[i + 1] as number, xs[i3] as number),
    cr(ys[i0] as number, ys[i] as number, ys[i + 1] as number, ys[i3] as number),
  ];
}

/** Random waypoints that keep a minimum hop distance and stay inside the play area. */
export function randomWaypoints(rng: Rng, count: number, margin: number, minHop: number, start?: Point, extra = 0): Point[] {
  const pts: Point[] = [start ?? { x: (PLAY.left + PLAY.right) / 2, y: (PLAY.top + PLAY.bottom) / 2 }];
  for (let i = 1; i < count; i++) {
    const prev = pts[i - 1] as Point;
    let best: Point = prev;
    for (let k = 0; k < 20; k++) {
      const p = { x: rng.range(PLAY.left + margin, PLAY.right - margin), y: rng.range(PLAY.top + margin, PLAY.bottom + extra - margin) };
      best = p;
      if (Math.hypot(p.x - prev.x, p.y - prev.y) >= minHop) break;
    }
    pts.push(best);
  }
  return pts;
}
