/**
 * Level 46 — Hot Swarm. A swarm of dots drifts around. When one turns into a STAR, tap it
 * before it cools. Dots that turn into DIAMONDS are decoys — leave them. Plain dots are off-limits.
 */
import { useMemo } from 'react';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist } from '../kit/geometry';
import { buildPath, pathPoint, randomWaypoints, type TimedPath } from '../kit/path';
import { Backdrop, Glyph, Mover } from '../kit/primitives';
import { EXPIRY_GRACE_MS, type GameProps } from '../kit/types';

const ACCENT = '#FFD45E';
const PLAIN = 'rgba(234,246,255,0.75)';
const DECOY = '#FF7CF2';
const R = 46;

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
    <Mover pos={pos} size={R * 2.6}>
      {kind === 'hot' ? <Glyph shape="star" size={R * 2.4} color={ACCENT} /> : kind === 'decoy' ? <Glyph shape="diamond" size={R * 2.1} color={DECOY} /> : <Glyph shape="circle" size={R * 1.4} color={PLAIN} />}
    </Mover>
  );
}

function HotSwarm({ api }: GameProps) {
  const rerender = useRerender();
  const n = 7 + Math.round(api.d.complexity * 4);
  const sim = useSim(() => {
    const dots: Dot[] = Array.from({ length: n }, () => {
      const pts = randomWaypoints(api.rng, 90, R + 30, 180);
      return { path: buildPath(pts.slice(1), 110 * api.d.speed), kind: 'plain' as const, since: 0, win: 0 };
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
    const decoy = api.rng.chance(decoyRate);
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
        api.fail('That dot was not hot', { x, y });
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
      <Backdrop motif="hex" color={ACCENT} />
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
  rule: 'Tap dots that turn into stars. Never the diamonds.',
  hint: 'Dots drift everywhere. When one becomes a gold star, tap it quickly. Pink diamonds are decoys, and plain dots must be left alone.',
  category: 'go-no-go',
  inputs: ['tap'],
  rtBase: 420,
  accent: ACCENT,
  Component: HotSwarm,
});
