/**
 * Level 12 — Odd One Out. A grid of identical tiles hides one that is different.
 * Differences are in shape or orientation — never color alone. The grid and subtlety grow.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { DrainBar, Glyph, Sprite, type Shape } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#B0562C';
const GRID_W = 760;
const TOP = 260;

/** Pairs of (common, odd) looks, ordered from obvious to subtle. */
const PAIRS: { a: Shape; b: Shape; ra?: number; rb?: number }[] = [
  { a: 'circle', b: 'square' },
  { a: 'star', b: 'heart' },
  { a: 'triangle', b: 'triangle', ra: 0, rb: 180 },
  { a: 'arrow', b: 'arrow', ra: 0, rb: 180 },
  { a: 'square', b: 'diamond' },
  { a: 'hex', b: 'octagon' },
  { a: 'star', b: 'spike' },
  { a: 'arrow', b: 'arrow', ra: 90, rb: 270 },
  { a: 'moon', b: 'moon', ra: 0, rb: 30 },
  { a: 'drop', b: 'drop', ra: 0, rb: 25 },
  { a: 'bolt', b: 'bolt', ra: 0, rb: 90 }, // a bolt turned 180° looks almost identical
];

interface Round {
  id: number;
  n: number;
  odd: number;
  pair: (typeof PAIRS)[number];
  t0: number;
  win: number;
}

const cellCenter = (i: number, n: number): Point => {
  const cell = GRID_W / n;
  return { x: (STAGE_W - GRID_W) / 2 + cell * (i % n) + cell / 2, y: TOP + cell * Math.floor(i / n) + cell / 2 };
};

function OddOneOut({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ round: null as Round | null, nextAt: api.firstEventAt, id: 0 }));

  useTicker((t) => {
    const r = sim.round;
    if (!r && t >= sim.nextAt && api.isActive()) {
      const progress = api.progress() / Math.max(1, api.target);
      const n = 3 + Math.round(1.6 * api.d.complexity + progress * 1.4); // 3x3 → 5x5
      const maxPair = Math.min(PAIRS.length, 3 + Math.round((api.d.complexity + progress) * 6));
      const pair = PAIRS[api.rng.int(0, maxPair - 1)] as Round['pair'];
      // the hunt takes longer on bigger grids: scale the window by tile count
      const win = api.window(380 + n * n * 22);
      sim.round = { id: ++sim.id, n, odd: api.rng.int(0, n * n - 1), pair, t0: t, win };
      api.sfx('cue', 0.6);
      rerender();
    } else if (r && t > r.t0 + r.win + EXPIRY_GRACE_MS) {
      api.fail('Time ran out. The odd tile was here', cellCenter(r.odd, r.n));
    }
  });

  usePointer({
    down: (p) => {
      const r = sim.round;
      if (!r) return;
      const cell = GRID_W / r.n;
      const cx = Math.floor((p.x - (STAGE_W - GRID_W) / 2) / cell);
      const cy = Math.floor((p.y - TOP) / cell);
      if (cx < 0 || cy < 0 || cx >= r.n || cy >= r.n) return;
      const i = cy * r.n + cx;
      if (i !== r.odd) {
        api.fail('That one matched the others', cellCenter(i, r.n));
        return;
      }
      if (p.t > r.t0 + r.win) {
        api.fail('Found it, a moment too late', cellCenter(i, r.n), Math.round(p.t - r.t0 - r.win));
        return;
      }
      sim.round = null;
      sim.nextAt = p.t + api.gap(550);
      api.success(p.t - r.t0, cellCenter(i, r.n));
      rerender();
    },
  });

  const r = sim.round;
  if (!r) return null;
  const cell = GRID_W / r.n;
  return (
    <>
      {/* the whole tray lands as one piece: one animation, not one per tile */}
      <Sprite key={r.id} x={STAGE_W / 2} y={TOP + GRID_W / 2} size={GRID_W} t0={r.t0} appear={120}>
        {Array.from({ length: r.n * r.n }, (_, i) => {
          const odd = i === r.odd;
          return (
            <View key={i} style={{ position: 'absolute', left: cell * (i % r.n) + 7, top: cell * Math.floor(i / r.n) + 7, width: cell - 14, height: cell - 14, borderRadius: 18, backgroundColor: 'rgba(150,90,40,0.10)', alignItems: 'center', justifyContent: 'center' }}>
              <Glyph shape={odd ? r.pair.b : r.pair.a} rotate={(odd ? r.pair.rb : r.pair.ra) ?? 0} size={cell * 0.58} color={ACCENT} />
            </View>
          );
        })}
      </Sprite>
      <DrainBar key={`d${r.id}`} x={STAGE_W / 2} y={TOP + GRID_W + 60} width={GRID_W} t0={r.t0} dur={r.win} color="#FFE066" />
    </>
  );
}

export default defineGame({
  id: 'odd-one-out',
  level: 12,
  title: 'Odd One Out',
  verb: 'Find it',
  rule: 'Find the one tile that is different.',
  hint: 'A different shape, or the same shape turned. Beat the bar.',
  category: 'search',
  inputs: ['tap'],
  rtBase: 700,
  accent: ACCENT,
  tall: { area: [860, 250, 1140] },
  burst: 'shard',
  Component: OddOneOut,
});
