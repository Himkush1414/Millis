/**
 * Level 46 — Hot Swarm. A swarm of balls drifts over the fire. When one turns into a STAR, tap it
 * before it cools. Balls that turn into DIAMONDS are decoys: leave them. Plain balls are off-limits.
 */
import { useMemo } from 'react';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist, PLAY } from '../kit/geometry';
import { buildPath, pathPoint, type TimedPath } from '../kit/path';
import { Glyph, Mover } from '../kit/primitives';
import { EXPIRY_GRACE_MS, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFD94A';
const PLAIN = '#A9A2C4';
const DECOY = '#FF7CF2';
const R = 54;
const COLS = 3;
const ROWS = 4;
const TOP = 210;
const CELL_W = (PLAY.right - PLAY.left) / COLS;
const CELL_H = 235;

interface Dot {
  path: TimedPath;
  kind: 'plain' | 'hot' | 'decoy';
  since: number;
  win: number;
}

function DotView({ path, kind }: { path: TimedPath; kind: Dot['kind'] }) {
  const { xs, ys, ts } = path;
  const pos = useMemo(
    () => (t: number): [number, number] => {
      'worklet';
      return pathPoint(xs, ys, ts, t);
    },
    [xs, ys, ts],
  );
  return (
    <Mover pos={pos} size={R * 3}>
      {kind === 'hot' ? <Glyph shape="star" size={R * 2.8} color={ACCENT} /> : kind === 'decoy' ? <Glyph shape="diamond" size={R * 2.5} color={DECOY} /> : <Glyph shape="circle" size={R * 1.75} color={PLAIN} />}
    </Mover>
  );
}

function HotSwarm({ api }: GameProps) {
  const rerender = useRerender();
  const cellH = CELL_H + api.extra / ROWS;
  const n = 7 + Math.round(api.d.complexity * 4);
  const sim = useSim(() => {
    // Each ball simmers in its own cell of a 3 × 4 grid, so two never overlap and a tap is never a guess.
    const cells = api.rng.shuffle(Array.from({ length: COLS * ROWS }, (_, i) => i)).slice(0, n);
    const dots: Dot[] = cells.map((cell) => {
      const cx = PLAY.left + CELL_W * ((cell % COLS) + 0.5);
      const cy = TOP + cellH * (Math.floor(cell / COLS) + 0.5);
      const pts: Point[] = Array.from({ length: 90 }, () => ({ x: cx + api.rng.range(-1, 1) * (CELL_W / 2 - R), y: cy + api.rng.range(-1, 1) * (cellH / 2 - R) }));
      return { path: buildPath(pts, 55 * api.d.speed), kind: 'plain' as const, since: 0, win: 0 };
    });
    return { dots, nextAt: api.firstEventAt + 300, lastHot: -1 };
  });
  const decoyRate = 0.3 + 0.3 * api.d.complexity;

  useTicker((t) => {
    for (const d of sim.dots) {
      if (d.kind === 'hot' && t > d.since + d.win + EXPIRY_GRACE_MS) {
        const [x, y] = pathPoint(d.path.xs, d.path.ys, d.path.ts, t);
        api.fail('A star cooled off', { x, y });
        return;
      }
      if (d.kind === 'decoy' && t > d.since + d.win) {
        d.kind = 'plain';
        rerender();
      }
    }
    if (!api.isActive() || t < sim.nextAt) return;
    const plain = sim.dots.map((d, i) => ({ d, i })).filter(({ d, i }) => d.kind === 'plain' && i !== sim.lastHot);
    if (!plain.length) return;
    const pick = api.rng.pick(plain);
    const decoy = sim.lastHot >= 0 && api.rng.chance(decoyRate); // a star comes first
    pick.d.kind = decoy ? 'decoy' : 'hot';
    pick.d.since = t;
    pick.d.win = decoy ? api.window() + 200 : api.window();
    if (!decoy) sim.lastHot = pick.i;
    sim.nextAt = t + api.gap(decoy ? 650 : 900);
    api.sfx('cue', decoy ? 0.3 : 0.6, decoy ? 0.8 : 1.2);
    rerender();
  });

  usePointer({
    down: (p) => {
      let best: Dot | null = null;
      let bestD = Infinity;
      for (const d of sim.dots) {
        const [x, y] = pathPoint(d.path.xs, d.path.ys, d.path.ts, p.t);
        const dd = dist(p, { x, y });
        if (dd < bestD) {
          bestD = dd;
          best = d;
        }
      }
      if (!best || bestD > R * 1.5) return; // empty space is harmless
      const [x, y] = pathPoint(best.path.xs, best.path.ys, best.path.ts, p.t);
      if (best.kind === 'decoy') {
        api.fail('Diamonds are decoys', { x, y });
        return;
      }
      if (best.kind === 'plain') {
        api.fail('That ball was not hot yet', { x, y });
        return;
      }
      if (p.t > best.since + best.win) {
        api.fail('It had just cooled', { x, y }, Math.round(p.t - best.since - best.win));
        return;
      }
      api.success(p.t - best.since, { x, y });
      best.kind = 'plain';
      rerender();
    },
  });

  return (
    <>
      {sim.dots.map((d, i) => (
        <DotView key={i} path={d.path} kind={d.kind} />
      ))}
    </>
  );
}

export default defineGame({
  id: 'hot-swarm',
  level: 46,
  title: 'Hot Swarm',
  verb: 'Stars only',
  rule: 'Tap the balls that turn into stars.',
  hint: 'Be quick, stars cool off. Diamonds are decoys, and plain balls are not ready.',
  category: 'go-no-go',
  inputs: ['tap'],
  rtBase: 420,
  accent: ACCENT,
  tall: { spread: 1 },
  burst: 'spark',
  Component: HotSwarm,
});
