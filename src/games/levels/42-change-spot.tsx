/**
 * Level 42 — Change Spot (change detection). Study the field. It blinks out for an instant,
 * and when it returns ONE shape has changed — swapped or turned. Tap it.
 */
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { PLAY, dist } from '../kit/geometry';
import { DrainBar, Glyph, StageText, type Shape } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFE0A6';
const SHAPES: Shape[] = ['circle', 'square', 'triangle', 'star', 'diamond', 'hex', 'heart', 'arrow', 'moon', 'bolt', 'cross', 'drop'];
const SIZE = 104;
const COLS = 4;
const ROWS = 4;
const CELL_W = (PLAY.right - PLAY.left) / COLS;
const CELL_H = 220;
const NUDGE = 38;
/** Shapes whose 90° and 180° turns look different (a turned square would be invisible). */
const ASYMMETRIC: Shape[] = ['triangle', 'arrow', 'moon', 'heart', 'drop'];

interface Item extends Point {
  shape: Shape;
  rot: number;
}
interface Round {
  id: number;
  items: Item[];
  changed: number;
  after: Item;
  blinkAt: number;
  findAt: number;
  win: number;
}

function ItemView({ it, from, to }: { it: Item; from: number; to: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => ({ opacity: clock.value >= from && clock.value < to ? 1 : 0 }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: it.x - SIZE / 2, top: it.y - SIZE / 2, width: SIZE, height: SIZE }, st]}>
      <Glyph shape={it.shape} size={SIZE} color={ACCENT} rotate={it.rot} />
    </Animated.View>
  );
}

function ChangeSpot({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ r: null as Round | null, nextAt: api.firstEventAt, id: 0, snapped: 0 }));
  const n = 7 + Math.round(api.d.complexity * 7);
  const lookMs = 700 + 600 * api.d.pace;

  useTicker((t) => {
    const r = sim.r;
    if (!r && t >= sim.nextAt && api.isActive()) {
      // One shape per cell of a 4×4 grid, nudged inside its cell: random, but never overlapping.
      const cells = api.rng.shuffle(Array.from({ length: COLS * ROWS }, (_, i) => i)).slice(0, n);
      const items: Item[] = cells.map((c) => ({
        x: PLAY.left + ((c % COLS) + 0.5) * CELL_W + api.rng.range(-NUDGE, NUDGE),
        y: 290 + (Math.floor(c / COLS) + 0.5) * CELL_H + api.rng.range(-NUDGE, NUDGE),
        shape: api.rng.pick(SHAPES),
        rot: api.rng.pick([0, 0, 90, 180]),
      }));
      const changed = api.rng.int(0, n - 1);
      const orig = items[changed] as Item;
      // subtle changes (a turn) become more common as levels rise
      const turn = ASYMMETRIC.includes(orig.shape) && api.rng.chance(0.25 + 0.4 * api.d.complexity);
      const after: Item = turn ? { ...orig, rot: (orig.rot + api.rng.pick([90, 180])) % 360 } : { ...orig, shape: api.rng.pick(SHAPES.filter((s) => s !== orig.shape)) };
      const blinkAt = t + lookMs;
      sim.r = { id: ++sim.id, items, changed, after, blinkAt, findAt: blinkAt + 160, win: api.window() };
      rerender();
      return;
    }
    if (r && t >= r.blinkAt && sim.snapped !== r.id) {
      sim.snapped = r.id;
      api.sfx('cue', 0.8);
    }
    if (r && t > r.findAt + r.win + EXPIRY_GRACE_MS) api.fail('Time ran out. This one changed', r.items[r.changed]);
  });

  usePointer({
    down: (p) => {
      const r = sim.r;
      if (!r || p.t < r.findAt) return;
      let best = -1;
      let bestD = Infinity;
      r.items.forEach((it, i) => {
        const d = dist(p, it);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (bestD > SIZE * 0.9) return;
      const at = r.items[best] as Item;
      if (best !== r.changed) {
        api.fail('That one stayed the same', at);
        return;
      }
      if (p.t > r.findAt + r.win) {
        api.fail('Found it, just late', at, Math.round(p.t - r.findAt - r.win));
        return;
      }
      sim.r = null;
      sim.nextAt = p.t + api.gap(700);
      api.success(p.t - r.findAt, at);
      rerender();
    },
  });

  const r = sim.r;
  return (
    <>
      {r
        ? r.items.map((it, i) => (
            <ItemView key={`${r.id}-${i}a`} it={it} from={0} to={r.blinkAt} />
          ))
        : null}
      {r
        ? r.items.map((it, i) => (
            <ItemView key={`${r.id}-${i}b`} it={i === r.changed ? r.after : it} from={r.findAt} to={1e12} />
          ))
        : null}
      {r ? <DrainBar key={`d${r.id}`} x={STAGE_W / 2} y={1230} width={600} t0={r.findAt} dur={r.win} color={ACCENT} /> : null}
      <StageText x={STAGE_W / 2} y={210} size={32} color="rgba(255,255,255,0.88)">Spot the change</StageText>
    </>
  );
}

export default defineGame({
  id: 'change-spot',
  level: 42,
  title: 'Change Spot',
  verb: 'Spot it',
  rule: 'One shape changes. Tap it.',
  hint: 'Look at them all. After the blink, one has a new shape or a new angle.',
  category: 'search',
  inputs: ['tap'],
  rtBase: 820,
  targetScale: 0.7,
  accent: ACCENT,
  tall: { area: [870, 170, 1260] },
  burst: 'chip',
  Component: ChangeSpot,
});
