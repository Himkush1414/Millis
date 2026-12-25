/**
 * Level 47: Photo Finish. Three boats race to the line, each from its own start and at its own speed.
 * Tap the lane of the one that will be there first, before it is. The leader is often not the winner:
 * you have to judge speed, not place.
 */
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Mover } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFD45E';
const LANES = [170, 450, 730];
const NAMES = ['left', 'middle', 'right'];
const LANE_W = 240;
const LINE = 330;
/** The far start. The near one is 330 from the line. */
const FAR = 900;
const NEAR = 330;
const BOATS = ['#FF8A5C', '#F4F7FF', '#7FE3C4'];
const HULL = { w: 84, h: 230 };
/** Everyone stands still this long, so you see where they start. */
const SET_MS = 350;

interface Race {
  id: number;
  /** The start. */
  t0: number;
  /** How far each has to go, and when each arrives after the start. */
  far: number[];
  time: number[];
  first: number;
  picked: number | null;
}

/** A hull from above: a long shell with a cockpit, and the water it leaves behind. */
function Boat({ color, wake }: { color: string; wake: number }) {
  return (
    <Svg width={HULL.w} height={HULL.h + wake} viewBox={`0 0 ${HULL.w} ${HULL.h + wake}`}>
      <Defs>
        <LinearGradient id="pfWake" x1="0" y1={HULL.h * 0.7} x2="0" y2={HULL.h + wake} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.42} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="pfLight" x1="0" y1="0" x2={HULL.w} y2="0" gradientUnits="userSpaceOnUse">
          <Stop offset="0.2" stopColor="#FFFFFF" stopOpacity={0.35} />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="0.85" stopColor="#14102E" stopOpacity={0.4} />
        </LinearGradient>
      </Defs>
      <Path d={`M26 ${HULL.h * 0.7}L4 ${HULL.h + wake}H80L58 ${HULL.h * 0.7}Z`} fill="url(#pfWake)" />
      <Path d="M42 2C60 44 68 92 66 150C65 186 60 212 56 226H28C24 212 19 186 18 150C16 92 24 44 42 2Z" fill={color} stroke="#14102E" strokeOpacity={0.45} strokeWidth={3} />
      <Path d="M42 2C60 44 68 92 66 150C65 186 60 212 56 226H28C24 212 19 186 18 150C16 92 24 44 42 2Z" fill="url(#pfLight)" />
      <Path d="M42 92C52 104 55 128 53 156H31C29 128 32 104 42 92Z" fill="#14102E" opacity={0.78} />
      <Path d="M42 14V84" stroke="#14102E" strokeOpacity={0.28} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

function PhotoFinish({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ r: null as Race | null, nextAt: api.firstEventAt - SET_MS, id: 0 }));
  // How much later the second boat is: 30% at first, a fifth at the end.
  const lead = 1.34 - 0.14 * api.d.complexity;

  useTicker((t) => {
    const r = sim.r;
    if (!r) {
      if (t < sim.nextAt || !api.isActive()) return;
      const first = api.rng.int(0, 2);
      const win = api.window() + 200;
      const others = api.rng.shuffle([lead, lead + api.rng.range(0.12, 0.4)]);
      const time = LANES.map((_, i) => Math.round(win * (i === first ? 1 : (others[i > first ? i - 1 : i] as number))));
      // Two times in three the winner comes from behind. It must be read from the speed.
      const behind = api.rng.chance(0.66);
      const far = LANES.map((_, i) => ((i === first) === behind ? api.rng.range(FAR - 220, FAR) : api.rng.range(NEAR, NEAR + 200)));
      sim.r = { id: ++sim.id, t0: t + SET_MS, far, time, first, picked: null };
      api.sfx('cue', 0.6);
      rerender();
      return;
    }
    const home = r.t0 + (r.time[r.first] as number);
    if (r.picked === null && t > home + EXPIRY_GRACE_MS) {
      api.fail(`Too late. The ${NAMES[r.first]} boat won`, { x: LANES[r.first] as number, y: LINE });
    } else if (r.picked !== null && t > Math.max(home + 260, sim.nextAt)) {
      sim.r = null;
      sim.nextAt = t + api.gap(300);
      rerender();
    }
  });

  usePointer({
    down: (p) => {
      const r = sim.r;
      if (!r || r.picked !== null || p.t < r.t0) return;
      const lane = Math.max(0, Math.min(2, Math.floor((p.x - (LANES[0] as number) + LANE_W / 2 + 20) / (LANE_W + 40))));
      const at = { x: LANES[lane] as number, y: LINE };
      r.picked = lane;
      if (lane !== r.first) {
        api.fail(`The ${NAMES[r.first]} boat was faster`, at);
        return;
      }
      sim.nextAt = p.t + 200;
      api.success(p.t - r.t0, at);
      rerender();
    },
  });

  const r = sim.r;
  return (
    <>
      {LANES.map((x, i) => (
        <View
          key={x}
          pointerEvents="none"
          style={{ position: 'absolute', left: x - LANE_W / 2, top: LINE - 120, width: LANE_W, height: 1160, borderRadius: 34, backgroundColor: r?.picked === i ? 'rgba(255,212,94,0.2)' : 'rgba(12,20,60,0.2)', borderWidth: 3, borderColor: r?.picked === i ? ACCENT : 'rgba(255,255,255,0.16)' }}
        />
      ))}
      <FinishLine />
      {r ? r.far.map((far, i) => <Racer key={`${r.id}-${i}`} x={LANES[i] as number} far={far} t0={r.t0} time={r.time[i] as number} color={BOATS[i] as string} />) : null}
    </>
  );
}

function FinishLine() {
  const w = 24;
  const n = Math.floor((STAGE_W - 100) / w);
  const row = (o: number) => Array.from({ length: Math.ceil(n / 2) }, (_, i) => `M${(i * 2 + o) * w} ${o * w}h${w}v${w}h${-w}z`).join('');
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 50, top: LINE - w, width: n * w, height: w * 2, borderRadius: 6, overflow: 'hidden', backgroundColor: 'rgba(20,16,46,0.75)' }}>
      <Svg width={n * w} height={w * 2}>
        <Path d={row(0) + row(1)} fill="#F4F7FF" />
      </Svg>
    </View>
  );
}

/** The bow is the point that races. It runs on over the line and fades. */
function Racer({ x, far, t0, time, color }: { x: number; far: number; t0: number; time: number; color: string }) {
  const clock = useClock();
  const v = far / time;
  const wake = Math.round(60 + 190 * v);
  const h = HULL.h + wake;
  const fade = useAnimatedStyle(() => {
    const up = Math.min(1, Math.max(0, (clock.value - t0 + SET_MS) / 140));
    const over = Math.min(1, Math.max(0, (clock.value - t0 - time - 40) / 220));
    return { opacity: up * (1 - over) };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, fade]}>
      <Mover
        size={h}
        pos={(t) => {
          'worklet';
          return [x, LINE + far - v * Math.max(0, t - t0) + h / 2];
        }}
      >
        <Boat color={color} wake={wake} />
      </Mover>
    </Animated.View>
  );
}

export default defineGame({
  id: 'photo-finish',
  level: 47,
  title: 'Photo Finish',
  verb: 'Pick a winner',
  rule: 'Tap the boat that will finish first.',
  hint: 'The one in front is often not the fastest. Watch how quickly each one closes in.',
  category: 'estimate',
  inputs: ['tap'],
  rtBase: 620,
  targetScale: 0.7,
  accent: ACCENT,
  tall: { area: [860, 200, 1380] },
  burst: 'drop',
  Component: PhotoFinish,
});
