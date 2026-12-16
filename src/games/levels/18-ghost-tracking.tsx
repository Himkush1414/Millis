/**
 * Level 18 — Ghost Tracking (multiple-object tracking). One ghost is marked, then all of
 * them look identical and shuffle around. When they stop, tap the one you tracked.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { PLAY, dist } from '../kit/geometry';
import { buildPath, pathPoint, randomWaypoints, type TimedPath } from '../kit/path';
import { Backdrop, DrainBar, Mover, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#C9B8FF';
const MARK = '#FFD45E';
const R = 62;
const MARK_MS = 1100;

function GhostArt({ marked }: { marked: boolean }) {
  return (
    <Svg width={R * 2.2} height={R * 2.2} viewBox="0 0 100 100">
      <Path d="M18 92 V46 C18 24 32 10 50 10 C68 10 82 24 82 46 V92 L71 82 L60 92 L50 82 L40 92 L29 82 Z" fill={marked ? MARK : '#EDE7FF'} stroke={marked ? '#FFF6D0' : ACCENT} strokeWidth={4} strokeLinejoin="round" />
      <Circle cx={38} cy={44} r={7} fill="#1A1430" />
      <Circle cx={62} cy={44} r={7} fill="#1A1430" />
      {marked ? <Path d="M50 -2 L54 8 L64 8 L56 14 L59 24 L50 18 L41 24 L44 14 L36 8 L46 8 Z" fill={MARK} transform="translate(0 -4)" /> : null}
    </Svg>
  );
}

interface Round {
  id: number;
  t0: number; // marking starts
  moveAt: number;
  stopAt: number;
  win: number;
  paths: TimedPath[];
  target: number;
}

function Ghost({ path, moveAt, marked }: { path: TimedPath; moveAt: number; marked: boolean }) {
  const { xs, ys, ts } = path;
  const pos = useMemo(
    () => (t: number): [number, number] => {
      'worklet';
      return pathPoint(xs, ys, ts, t - moveAt);
    },
    [xs, ys, ts, moveAt],
  );
  return (
    <Mover pos={pos} size={R * 2.4}>
      <GhostArt marked={marked} />
    </Mover>
  );
}

function GhostTracking({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ r: null as Round | null, nextAt: api.firstEventAt, id: 0, marking: true }));
  const count = Math.min(7, 4 + Math.round(api.d.complexity * 4));
  const speed = 300 * api.d.speed;

  useTicker((t) => {
    const r = sim.r;
    if (!r && t >= sim.nextAt && api.isActive()) {
      const shuffleMs = 1800 + 700 * api.d.complexity;
      const starts: Point[] = [];
      const cols = Math.ceil(Math.sqrt(count));
      for (let i = 0; i < count; i++) {
        const gx = PLAY.left + 120 + ((PLAY.right - PLAY.left - 240) / Math.max(1, cols - 1)) * (i % cols);
        const gy = 360 + 260 * Math.floor(i / cols);
        starts.push({ x: gx, y: gy });
      }
      // build each path long enough to cover the shuffle time, then trim the timing to it
      const paths = starts.map((s) => {
        const pts = randomWaypoints(api.rng, 8, R + 30, 220, s);
        const p = buildPath(pts, speed);
        return p;
      });
      const moveAt = t + MARK_MS;
      const stopAt = moveAt + shuffleMs;
      // freeze: clamp each path at stopAt by appending its position there as the last point
      const frozen = paths.map((p) => {
        const end = shuffleMs;
        const [ex, ey] = pathPoint(p.xs, p.ys, p.ts, end);
        const keep = p.ts.findIndex((x) => x >= end);
        const n = keep < 0 ? p.ts.length : keep;
        return { xs: [...p.xs.slice(0, n), ex], ys: [...p.ys.slice(0, n), ey], ts: [...p.ts.slice(0, n), end] };
      });
      sim.r = { id: ++sim.id, t0: t, moveAt, stopAt, win: api.window(), paths: frozen, target: api.rng.int(0, count - 1) };
      sim.marking = true;
      api.sfx('cue', 0.6, 1.2);
      rerender();
      return;
    }
    if (r && sim.marking && t >= r.moveAt) {
      sim.marking = false;
      api.sfx('cue', 0.35, 0.8);
      rerender();
    }
    if (r && t >= r.stopAt && t > r.stopAt + r.win + EXPIRY_GRACE_MS) {
      const tp = r.paths[r.target] as TimedPath;
      api.fail('Time ran out — it was this one', { x: tp.xs[tp.xs.length - 1] as number, y: tp.ys[tp.ys.length - 1] as number });
    }
  });

  usePointer({
    down: (p) => {
      const r = sim.r;
      if (!r || p.t < r.stopAt) return; // taps while they move are ignored
      const ends = r.paths.map((path) => ({ x: path.xs[path.xs.length - 1] as number, y: path.ys[path.ys.length - 1] as number }));
      let best = -1;
      let bestD = Infinity;
      ends.forEach((e, i) => {
        const d = dist(p, e);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (bestD > R * 1.5) return;
      const at = ends[best] as Point;
      if (best !== r.target) {
        api.fail('That was a different ghost', ends[r.target]);
        return;
      }
      if (p.t > r.stopAt + r.win) {
        api.fail('Right ghost, a bit too late', at, Math.round(p.t - r.stopAt - r.win));
        return;
      }
      sim.r = null;
      sim.nextAt = p.t + api.gap(800);
      api.success(p.t - r.stopAt, at);
      rerender();
    },
  });

  const r = sim.r;
  return (
    <>
      <Backdrop motif="stars" color={ACCENT} />
      {r ? (
        <View key={r.id} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          {r.paths.map((path, i) => (
            <Ghost key={i} path={path} moveAt={r.moveAt} marked={sim.marking && i === r.target} />
          ))}
          <DrainBar key={`w${r.id}`} x={STAGE_W / 2} y={1240} width={560} t0={r.stopAt} dur={r.win} color={ACCENT} />
        </View>
      ) : null}
      <StageText x={STAGE_W / 2} y={200} size={36} color={sim.marking ? MARK : 'rgba(255,255,255,0.5)'}>
        {r ? (sim.marking ? 'Track the starred ghost' : 'keep your eyes on it…') : ''}
      </StageText>
    </>
  );
}

export default defineGame({
  id: 'ghost-tracking',
  level: 18,
  title: 'Ghost Tracking',
  rule: 'Follow the marked ghost through the shuffle, then tap it.',
  hint: 'One ghost wears a star. Then they all look the same and wander. When they stop, tap yours before the bar runs out.',
  category: 'track',
  inputs: ['tap'],
  rtBase: 420,
  targetScale: 0.45,
  accent: ACCENT,
  Component: GhostTracking,
});
