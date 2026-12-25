/**
 * Level 4 — Dot Trail. Put your finger on the dot; it starts gliding. Stay on it.
 * Every glowing waypoint it passes while you're on it counts. Leaving the dot (or lifting)
 * for longer than the grace time ends the run. The run only starts when YOU touch the dot.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { buildPath, pathPoint, randomWaypoints } from '../kit/path';
import { Mover, Orb, Pulse, StageText } from '../kit/primitives';
import { STAGE_H, STAGE_W, type GameProps, type Point, type Pointer } from '../kit/types';

const ACCENT = '#FFB14A';
const R = 70;
/** How far from the dot a finger still counts as on it: about 60 dp, as a thumb hides the dot. */
const REACH = R * 2.1;

/** Stretches drawn ahead of the dot. The whole path at once is only a tangle. */
const AHEAD = 3;

function Trail({ xs, ys, from, h }: { xs: number[]; ys: number[]; from: number; h: number }) {
  const end = Math.min(xs.length - 1, from + AHEAD);
  const d = useMemo(() => {
    let s = `M${xs[from]} ${ys[from]}`;
    for (let i = from + 1; i <= end; i++) s += ` L${xs[i]} ${ys[i]}`;
    return s;
  }, [xs, ys, from, end]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: STAGE_W, height: h }}>
      <Svg width={STAGE_W} height={h}>
        <Path d={d} stroke={ACCENT} strokeOpacity={0.55} strokeWidth={12} strokeDasharray="4 22" strokeLinecap="round" fill="none" />
        {xs.map((x, i) => (i > from && i <= end ? <Circle key={i} cx={x} cy={ys[i]} r={18} fill="#0E5A70" stroke={ACCENT} strokeOpacity={i === from + 1 ? 1 : 0.5} strokeWidth={6} /> : null))}
      </Svg>
    </View>
  );
}

/** Ring around the dot that turns into a warning when the finger is off. */
function Halo({ pos, off }: { pos: (t: number) => [number, number]; off: SharedValue<number> }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const [x, y] = pos(clock.value);
    return { borderColor: off.value > 0 ? '#FFB020' : 'rgba(122,231,255,0.5)', transform: [{ translateX: x - REACH }, { translateY: y - REACH }, { scale: off.value > 0 ? 1.15 : 1 }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: REACH * 2, height: REACH * 2, borderRadius: REACH, borderWidth: 5, borderStyle: 'dashed' }, st]} />;
}

function DotTrail({ api }: GameProps) {
  const rerender = useRerender();
  const clock = useClock();
  const speed = 200 * api.d.speed;
  const grace = Math.round(140 + 75 * api.d.factor);
  const sim = useSim(() => {
    const pts = randomWaypoints(api.rng, api.target + 2, R + 30, 300, { x: STAGE_W / 2, y: 980 + api.extra * 0.8 }, api.extra);
    const path = buildPath(pts, speed);
    return { path, start: -1, finger: null as null | (Point & { id: number }), offSince: -1, passed: 0 };
  });
  const off = useSharedValue(0);
  const { xs, ys, ts } = sim.path;

  const pos = useMemo(() => {
    const start = sim.start;
    return (t: number): [number, number] => {
      'worklet';
      return pathPoint(xs, ys, ts, start < 0 ? 0 : t - start);
    };
  }, [xs, ys, ts, sim.start]);

  useTicker((t) => {
    if (sim.start < 0 || !api.isActive()) return;
    const [x, y] = pathPoint(xs, ys, ts, t - sim.start);
    const f = sim.finger;
    const on = !!f && Math.hypot(f.x - x, f.y - y) <= REACH;
    if (on) {
      if (sim.offSince >= 0) {
        sim.offSince = -1;
        off.value = 0;
      }
    } else if (sim.offSince < 0) {
      sim.offSince = t;
      off.value = 1;
    } else if (t - sim.offSince > grace) {
      api.fail(f ? 'Slipped off the dot' : 'Lifted your finger', { x, y }, Math.round(t - sim.offSince - grace));
      return;
    }
    // waypoint passes
    while (sim.passed + 1 < ts.length && t - sim.start >= (ts[sim.passed + 1] as number)) {
      sim.passed++;
      api.success(undefined, { x: xs[sim.passed] as number, y: ys[sim.passed] as number });
      rerender();
    }
  });

  /** Landing on the dot starts it, and so does sliding onto it. */
  const begin = (p: Pointer) => {
    if (Math.hypot(p.x - (xs[0] as number), p.y - (ys[0] as number)) > REACH) return;
    sim.start = p.t + 400;
    sim.finger = { ...p };
    api.sfx('cue', 0.8);
    api.callout('Follow it!', 'info');
    rerender();
  };

  usePointer({
    down: (p) => {
      if (sim.start < 0) begin(p);
      else sim.finger = { ...p };
    },
    move: (p) => {
      if (sim.start < 0) begin(p);
      else if (sim.finger && sim.finger.id === p.id) sim.finger = { ...p };
    },
    up: (p) => {
      if (sim.finger && sim.finger.id === p.id) sim.finger = null;
    },
  });

  return (
    <>
      <Trail xs={xs} ys={ys} from={sim.passed} h={STAGE_H + api.extra} />
      {sim.start >= 0 ? <Halo pos={pos} off={off} /> : <Pulse x={xs[0] as number} y={ys[0] as number} size={R * 3} color={ACCENT} clock={clock} />}
      <Mover pos={pos} size={R * 2.4}>
        <Orb size={R * 2} color={ACCENT} />
      </Mover>
      {sim.start < 0 ? (
        <StageText x={STAGE_W / 2} y={(ys[0] as number) + 190} size={38} color={ACCENT}>
          Hold the dot
        </StageText>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'dot-trail',
  level: 4,
  title: 'Dot Trail',
  verb: 'Follow',
  rule: 'Keep your finger on the gliding dot.',
  hint: 'Hold the dot to start, then stay with it. A tiny slip is forgiven.',
  category: 'track',
  inputs: ['drag'],
  rtBase: 260,
  accent: ACCENT,
  tall: { spread: 0 },
  burst: 'bubble',
  Component: DotTrail,
});
