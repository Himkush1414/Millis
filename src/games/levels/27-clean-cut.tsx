/**
 * Level 27: Clean Cut. Crystals are tossed up out of the quarry. Draw a line through each one while
 * it is in the air. The red spiked ones must fall back untouched. A tap cuts nothing: it takes a stroke.
 */
import { memo, useRef } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Glyph, Mover } from '../kit/primitives';
import { type GameProps, type Point } from '../kit/types';

const ACCENT = '#8FE9FF';
const BAD = '#FF5D73';
const SIZE = 210;
/** A stroke this close to a crystal's middle cuts it. A spiked one has to be hit squarely. */
const REACH = 88;
const BAD_REACH = 50;
/** Shorter than this is a tap, and a finger slower than this (units per ms) is resting. */
const STROKE = 70;
const SLOW = 0.45;
const COLUMNS = [170, 310, 450, 590, 730];
const APART_MS = 420;

interface Piece {
  id: number;
  bad: boolean;
  x: number;
  vx: number;
  rise: number;
  tilt: number;
  spin: number;
  t0: number;
  /** Where and when it was cut, and along which angle. */
  cut: (Point & { t: number; a: number }) | null;
  gone: boolean;
}

/** Up and down again in `fly` ms. The same sum draws it and judges it. */
const toss = (x: number, vx: number, rise: number, t0: number, fly: number, floor: number, t: number): [number, number] => {
  'worklet';
  const k = Math.max(0, (t - t0) / fly);
  return [x + vx * (t - t0), floor - rise * 4 * k * (1 - k)];
};

/** How far a point is from the line between two others. */
function fromLine(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / Math.max(1, dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - dx * k, p.y - a.y - dy * k);
}

/** A rough crystal: a long body with a point at each end. Three faces, each with its own light. */
const Crystal = memo(function Crystal() {
  return (
    <Svg width={SIZE} height={SIZE} viewBox="0 0 100 100">
      <Path d="M50 3L73 26V74L50 97L27 74V26Z" fill="#14102E" opacity={0.5} transform="translate(0 3)" />
      <Path d="M50 3L27 26V74L50 97L42 72V28Z" fill="#D6F7FF" />
      <Path d="M50 3L42 28V72L50 97L59 72V28Z" fill="#8FE9FF" />
      <Path d="M50 3L73 26V74L50 97L59 72V28Z" fill="#3D9FCC" />
      <Path d="M27 26L42 28L59 28L73 26M27 74L42 72H59L73 74" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={1.4} />
      <Path d="M50 3L73 26V74L50 97L27 74V26Z" fill="none" stroke="#FFFFFF" strokeOpacity={0.65} strokeWidth={1.8} strokeLinejoin="round" />
      <Path d="M33 32V60" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
});

/** The two halves part along the cut, and the line of the blade fades between them. */
function Halves({ x, y, t0, a, spin }: { x: number; y: number; t0: number; a: number; spin: number }) {
  const clock = useClock();
  const up = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - t0) / APART_MS));
    return { opacity: 1 - k * k, transform: [{ translateY: -54 * (1 - (1 - k) * (1 - k)) }] };
  });
  const down = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - t0) / APART_MS));
    return { opacity: 1 - k * k, transform: [{ translateY: 54 * (1 - (1 - k) * (1 - k)) }] };
  });
  const blade = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - t0) / 200));
    return { opacity: 1 - k, transform: [{ scaleX: 0.7 + 0.3 * k }] };
  });
  const turn = (a * 180) / Math.PI;
  const piece = (
    <View style={{ width: SIZE, height: SIZE, transform: [{ rotate: `${(spin * 180) / Math.PI - turn}deg` }] }}>
      <Crystal />
    </View>
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - SIZE / 2, top: y - SIZE / 2, width: SIZE, height: SIZE, transform: [{ rotate: `${turn}deg` }] }}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: SIZE, height: SIZE / 2, overflow: 'hidden' }, up]}>{piece}</Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, top: SIZE / 2, width: SIZE, height: SIZE / 2, overflow: 'hidden' }, down]}>
        <View style={{ marginTop: -SIZE / 2 }}>{piece}</View>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: -150, top: SIZE / 2 - 3, width: SIZE + 300, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' }, blade]} />
    </View>
  );
}

function CleanCut({ api }: GameProps) {
  const rerender = useRerender();
  // Longer in the air than the window: a late cut still counts, it only grades lower.
  const fly = api.window() + 420;
  const floor = 1500 + api.extra;
  const sim = useSim(() => ({ pieces: [] as Piece[], nextAt: api.firstEventAt, id: 0, stroke: null as null | (Point & { id: number; t: number; far: number }), fly, floor, waves: 0 }));
  const badRate = 0.2 + 0.35 * api.d.complexity;

  useTicker((t) => {
    if (!api.isActive()) return;
    let changed = false;
    if (t >= sim.nextAt && !sim.pieces.some((p) => !p.bad && !p.gone)) {
      // The first toss is one plain crystal: see it, cut it.
      const good = sim.waves === 0 ? 1 : api.rng.pick([1, 2, 2]);
      const bad = sim.waves > 1 && api.rng.chance(badRate) ? 1 : 0;
      const busy = sim.pieces.filter((p) => !p.gone).map((p) => p.x);
      const columns = api.rng.shuffle(COLUMNS.filter((c) => !busy.some((x) => Math.abs(x - c) < 150)));
      const taken: number[] = [];
      for (let i = 0; i < good + bad; i++) {
        // Two columns apart, so a stroke through one never has to pass another.
        const x = columns.find((c) => taken.every((q) => Math.abs(q - c) > 200));
        if (x === undefined) break;
        taken.push(x);
        sim.pieces.push({
          id: ++sim.id, bad: i >= good, x, vx: api.rng.range(-0.05, 0.05), rise: api.rng.range(780, 960) + api.extra * 0.7,
          tilt: api.rng.range(-0.5, 0.5), spin: api.rng.range(-0.0011, 0.0011), t0: t + i * 150, cut: null, gone: false,
        });
      }
      if (taken.length) {
        sim.waves++;
        api.sfx('cue', 0.6);
        changed = true;
      }
    }
    for (const p of sim.pieces) {
      if (p.gone || t < p.t0 + fly) continue;
      p.gone = true;
      changed = true;
      if (!p.bad) api.fail('One got away', { x: p.x, y: floor - 160 });
    }
    const left = sim.pieces.filter((p) => !p.gone || (p.cut && t < p.cut.t + APART_MS));
    if (left.length !== sim.pieces.length) {
      sim.pieces = left;
      changed = true;
    }
    if (changed) rerender();
  });

  usePointer({
    down: (p) => {
      sim.stroke = { id: p.id, x: p.x, y: p.y, t: p.t, far: 0 };
    },
    move: (p) => {
      const s = sim.stroke;
      if (!s || s.id !== p.id) return;
      const from = { x: s.x, y: s.y };
      const step = Math.hypot(p.x - s.x, p.y - s.y);
      const fast = step / Math.max(1, p.t - s.t) >= SLOW;
      s.far = fast ? s.far + step : 0;
      s.x = p.x;
      s.y = p.y;
      s.t = p.t;
      if (!fast || s.far < STROKE) return;
      for (const c of sim.pieces) {
        if (c.gone || p.t < c.t0) continue;
        const [x, y] = toss(c.x, c.vx, c.rise, c.t0, fly, floor, p.t);
        if (fromLine({ x, y }, from, p) > (c.bad ? BAD_REACH : REACH)) continue;
        c.gone = true;
        if (c.bad) {
          api.fail('That one had spikes', { x, y });
          return;
        }
        c.cut = { x, y, t: p.t, a: Math.atan2(p.y - from.y, p.x - from.x) };
        api.success(p.t - c.t0, { x, y });
        if (!sim.pieces.some((q) => !q.bad && !q.gone)) sim.nextAt = p.t + api.gap(500);
        rerender();
      }
    },
    up: (p) => {
      if (sim.stroke?.id === p.id) sim.stroke = null;
    },
  });

  return (
    <>
      <Trail />
      {sim.pieces.map((p) => {
        if (p.cut) return <Halves key={`h${p.id}`} x={p.cut.x} y={p.cut.y} t0={p.cut.t} a={p.cut.a} spin={p.tilt + p.spin * (p.cut.t - p.t0)} />;
        if (p.gone) return null;
        const { x, vx, rise, tilt, spin, t0, bad } = p;
        return (
          <Mover
            key={p.id}
            size={SIZE}
            pos={(t) => {
              'worklet';
              return toss(x, vx, rise, t0, fly, floor, t);
            }}
            rotate={(t) => {
              'worklet';
              return tilt + spin * (t - t0);
            }}
          >
            {bad ? <Glyph shape="spike" size={SIZE * 0.8} color={BAD} /> : <Crystal />}
          </Mover>
        );
      })}
    </>
  );
}

/** The line of light behind the finger. It is drawn on its own, so a stroke never redraws the game. */
function Trail() {
  const clock = useClock();
  const last = useRef<Point | null>(null);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const len = useSharedValue(0);
  const a = useSharedValue(0);
  const at = useSharedValue(-1e6);
  usePointer({
    down: (p) => {
      last.current = p;
    },
    move: (p) => {
      const q = last.current;
      if (!q) return;
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < 14) return;
      x.value = (p.x + q.x) / 2;
      y.value = (p.y + q.y) / 2;
      len.value = d * 2.4;
      a.value = Math.atan2(p.y - q.y, p.x - q.x);
      at.value = p.t;
      last.current = p;
    },
    up: () => {
      last.current = null;
    },
  });
  const st = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - at.value) / 140));
    return { opacity: 0.8 * (1 - k), transform: [{ translateX: x.value - 50 }, { translateY: y.value - 4 }, { rotate: `${a.value}rad` }, { scaleX: Math.max(0.01, len.value / 100) }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: 100, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' }, st]} />;
}

export default defineGame({
  id: 'clean-cut',
  level: 27,
  title: 'Clean Cut',
  verb: 'Slash',
  rule: 'Slash the crystals. Leave the red spikes.',
  hint: 'Draw a quick line through each one before it falls. A tap does nothing.',
  category: 'go-no-go',
  inputs: ['swipe'],
  rtBase: 540,
  targetScale: 1.15,
  accent: ACCENT,
  tall: { spread: 0.7 },
  burst: 'shard',
  Component: CleanCut,
});
