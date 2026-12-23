/**
 * Level 8 — Orbit. A planet circles its sun by itself. Hold anywhere and it swings out to the
 * wide ring; let go and it falls back to the near one. Fly it through every star on the way.
 */
import { View } from 'react-native';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Glyph, Orb, Sprite } from '../kit/primitives';
import { STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFB347';
const CX = STAGE_W / 2;
const CY = 720;
const R_IN = 160;
const R_OUT = 340;
const PLANET = 48;
const STAR = 42;
const REACH = PLANET + STAR;
/** Radial speed in units per ms, and how quickly it turns around. */
const SWING = 0.5;
const EASE_MS = 90;

interface Goal {
  id: number;
  a: number;
  r: number;
  t0: number;
}

const at = (a: number, r: number) => ({ x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r });

function Sun() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - 110, top: CY - 110 }}>
      <Svg width={220} height={220}>
        <Defs>
          <RadialGradient id="orbitStar" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFF6D6" />
            <Stop offset="0.45" stopColor={ACCENT} />
            <Stop offset="1" stopColor={ACCENT} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={110} cy={110} r={110} fill="url(#orbitStar)" />
      </Svg>
    </View>
  );
}

function Ring({ r, on }: { r: number; on: boolean }) {
  return <View pointerEvents="none" style={{ position: 'absolute', left: CX - r, top: CY - r, width: r * 2, height: r * 2, borderRadius: r, borderWidth: on ? 10 : 6, borderColor: on ? 'rgba(255,214,140,0.85)' : 'rgba(255,196,110,0.35)' }} />;
}

function OrbitGame({ api }: GameProps) {
  const rerender = useRerender();
  const omega = (0.95 * Math.sqrt(api.d.speed)) / 1000; // radians per ms
  const sim = useSim(() => {
    const a0 = -Math.PI / 2;
    return { a: a0, r: R_IN, vr: 0, held: null as number | null, goals: [] as Goal[], id: 0, lastA: a0 + (api.firstEventAt + 500) * omega, same: 0 };
  });
  const x = useSharedValue(at(sim.a, sim.r).x);
  const y = useSharedValue(at(sim.a, sim.r).y);

  useTicker((t, dt) => {
    sim.a += omega * dt;
    const want = sim.held === null ? -SWING : SWING;
    sim.vr += (want - sim.vr) * Math.min(1, dt / EASE_MS);
    sim.r += sim.vr * dt;
    if (sim.r <= R_IN || sim.r >= R_OUT) {
      sim.r = Math.max(R_IN, Math.min(R_OUT, sim.r));
      sim.vr = 0;
    }
    const me = at(sim.a, sim.r);
    x.value = me.x;
    y.value = me.y;

    // Two stars are always in sight. The first asks you to hold, the second to let go.
    while (sim.goals.length < 2) {
      const id = ++sim.id;
      const last = sim.goals[sim.goals.length - 1]?.r ?? R_IN;
      let r = id === 1 ? R_OUT : id === 2 ? R_IN : api.rng.pick([R_IN, (R_IN + R_OUT) / 2, R_OUT]);
      if (r === last && ++sim.same > 0) r = r === R_IN ? R_OUT : R_IN;
      if (r !== last) sim.same = 0;
      sim.lastA += id === 1 ? 0.9 : api.rng.range(1.05, 1.5);
      sim.goals.push({ id, a: sim.lastA, r, t0: t });
      rerender();
    }

    const g = sim.goals[0] as Goal;
    const p = at(g.a, g.r);
    const d = Math.hypot(me.x - p.x, me.y - p.y);
    if (d <= REACH) {
      sim.goals.shift();
      api.success(undefined, p);
      rerender();
    } else if ((sim.a - g.a) * g.r > REACH) {
      api.fail(sim.r < g.r ? 'Flew inside the star' : 'Flew outside the star', p);
    }
  });

  usePointer({
    down: (p) => {
      if (sim.held !== null) return;
      sim.held = p.id;
      api.sfx('cue', 0.35);
      rerender();
    },
    up: (p) => {
      if (sim.held !== p.id) return;
      sim.held = null;
      rerender();
    },
  });

  const planet = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - PLANET * 1.2 }, { translateY: y.value - PLANET * 1.2 }] }));
  return (
    <>
      <Ring r={R_OUT} on={sim.held !== null} />
      <Ring r={R_IN} on={sim.held === null} />
      <Sun />
      {sim.goals.map((g, i) => {
        const p = at(g.a, g.r);
        return (
          <Sprite key={g.id} x={p.x} y={p.y} size={STAR * 2.4} t0={g.t0}>
            <View style={{ opacity: i ? 0.55 : 1 }}>
              <Glyph shape="star" size={i ? STAR * 1.8 : STAR * 2.4} color="#FFE27A" />
            </View>
          </Sprite>
        );
      })}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: PLANET * 2.4, height: PLANET * 2.4, alignItems: 'center', justifyContent: 'center' }, planet]}>
        <Orb size={PLANET * 2} color="#5EC8FF" />
      </Animated.View>
    </>
  );
}

export default defineGame({
  id: 'orbit',
  level: 8,
  title: 'Orbit',
  verb: 'Swing out',
  rule: 'Hold to swing out. Let go to come in.',
  hint: 'The planet flies by itself. Steer it through every star.',
  category: 'track',
  inputs: ['hold'],
  rtBase: 260,
  accent: ACCENT,
  tall: { area: [780, 330, 1110] },
  burst: 'shard',
  Component: OrbitGame,
});
