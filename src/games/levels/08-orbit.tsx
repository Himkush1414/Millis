/**
 * Level 8 — Orbit. A planet circles a star. Hold it and ride the ring with it.
 * It reverses direction without warning (a brief arrow flicker hints the new way after it
 * happens). Every quarter-turn travelled with you on it counts.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import Animated, { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Mover, Orb, Pulse, StageText } from '../kit/primitives';
import { STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFB347';
const CX = STAGE_W / 2;
const CY = 720;
const RING = 300;
const PR = 62;

/** Angle at time t (ms since start) from precomputed segments. Worklet. */
function angleAt(st: number[], a0: number[], w: number[], t: number): number {
  'worklet';
  let i = 0;
  while (i < st.length - 1 && t >= (st[i + 1] as number)) i++;
  return (a0[i] as number) + (w[i] as number) * Math.max(0, t - (st[i] as number));
}

function Star() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - 120, top: CY - 120 }}>
      <Svg width={240} height={240}>
        <Defs>
          <RadialGradient id="orbitStar" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFF6D6" />
            <Stop offset="0.45" stopColor={ACCENT} />
            <Stop offset="1" stopColor={ACCENT} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={120} cy={120} r={120} fill="url(#orbitStar)" />
      </Svg>
    </View>
  );
}

function Warn({ off, pos }: { off: SharedValue<number>; pos: (t: number) => [number, number] }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const [x, y] = pos(clock.value);
    return { opacity: off.value, transform: [{ translateX: x - PR * 1.7 }, { translateY: y - PR * 1.7 }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: PR * 3.4, height: PR * 3.4, borderRadius: PR * 1.7, borderWidth: 5, borderColor: '#FFB020', borderStyle: 'dashed' }, st]} />;
}

function OrbitGame({ api }: GameProps) {
  const rerender = useRerender();
  const clock = useClock();
  const off = useSharedValue(0);
  const grace = Math.round(130 + 35 * api.d.factor);
  const sim = useSim(() => {
    const omega = (1.25 * api.d.speed) / 1000; // rad per ms
    const st = [0];
    const a0 = [-Math.PI / 2];
    const w = [omega];
    let t = 0;
    let dir = 1;
    for (let i = 0; i < 40; i++) {
      const dur = api.rng.range(1300, 3200) * (1.1 - 0.4 * api.d.complexity);
      const end = (a0[i] as number) + (w[i] as number) * dur;
      t += dur;
      dir = -dir;
      st.push(t);
      a0.push(end);
      w.push(omega * dir * api.rng.range(0.85, 1.2));
    }
    return { st, a0, w, start: -1, finger: null as null | (Point & { id: number }), offSince: -1, travelled: 0, lastA: -Math.PI / 2, counted: 0, flipIdx: 0 };
  });
  const { st, a0, w } = sim;

  const pos = useMemo(() => {
    const start = sim.start;
    return (t: number): [number, number] => {
      'worklet';
      const a = angleAt(st, a0, w, start < 0 ? 0 : t - start);
      return [CX + Math.cos(a) * RING, CY + Math.sin(a) * RING];
    };
  }, [st, a0, w, sim.start]);

  useTicker((t) => {
    if (sim.start < 0 || !api.isActive()) return;
    const local = t - sim.start;
    const a = angleAt(st, a0, w, local);
    const x = CX + Math.cos(a) * RING;
    const y = CY + Math.sin(a) * RING;
    const f = sim.finger;
    if (f && Math.hypot(f.x - x, f.y - y) <= PR * 1.7) {
      sim.offSince = -1;
      off.value = 0;
    } else if (sim.offSince < 0) {
      sim.offSince = t;
      off.value = 1;
    } else if (t - sim.offSince > grace) {
      api.fail(f ? 'Lost the planet' : 'Lifted your finger', { x, y }, Math.round(t - sim.offSince - grace));
      return;
    }
    // reversal sound
    while (sim.flipIdx + 1 < st.length && local >= (st[sim.flipIdx + 1] as number)) {
      sim.flipIdx++;
      api.sfx('cue', 0.45, 1.2);
    }
    sim.travelled += Math.abs(a - sim.lastA);
    sim.lastA = a;
    const quarters = Math.floor(sim.travelled / (Math.PI / 2));
    if (quarters > sim.counted) {
      sim.counted = quarters;
      api.success(undefined, { x, y });
    }
  });

  usePointer({
    down: (p) => {
      if (sim.start < 0) {
        const [x, y] = [CX, CY - RING];
        if (Math.hypot(p.x - x, p.y - y) <= PR * 2) {
          sim.start = p.t + 250;
          sim.finger = { ...p };
          api.callout('Ride it!', 'info');
          rerender();
        }
        return;
      }
      sim.finger = { ...p };
    },
    move: (p) => {
      if (sim.finger && sim.finger.id === p.id) sim.finger = { ...p };
    },
    up: (p) => {
      if (sim.finger && sim.finger.id === p.id) sim.finger = null;
    },
  });

  return (
    <>
      <Backdrop motif="stars" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - RING, top: CY - RING, width: RING * 2, height: RING * 2, borderRadius: RING, borderWidth: 3, borderColor: 'rgba(255,179,71,0.3)' }} />
      <Star />
      {sim.start < 0 ? <Pulse x={CX} y={CY - RING} size={PR * 3} color={ACCENT} clock={clock} /> : <Warn off={off} pos={pos} />}
      <Mover pos={pos} size={PR * 2.4}>
        <Orb size={PR * 2} color="#5EC8FF" />
      </Mover>
      {sim.start < 0 ? (
        <StageText x={CX} y={CY + RING + 140} size={38} color={ACCENT}>
          Touch & hold the planet
        </StageText>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'orbit',
  level: 8,
  title: 'Orbit',
  rule: 'Ride the planet around its ring.',
  hint: 'Hold the planet to start, then follow it. It can reverse at any moment. Every quarter-turn together counts.',
  category: 'track',
  inputs: ['drag'],
  rtBase: 260,
  accent: ACCENT,
  Component: OrbitGame,
});
