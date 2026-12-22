/**
 * Level 29 — Gap Hop. You sit inside a spinning ring with one gap. Tap to hop straight up —
 * you escape only if the gap is at the top (the ▲ marker) at that instant.
 * Each ring slowly closes in: hesitate too long and it traps you.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { DrainBar, Glyph } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFC46B';
const CX = STAGE_W / 2;
const CY = 760;
const RING_R = 240;
const UP = -Math.PI / 2;

interface Ring {
  id: number;
  t0: number;
  life: number;
  gap: number; // radians (judged half-width = gap / 2)
  st: number[];
  a0: number[];
  w: number[];
}

function angleAt(st: number[], a0: number[], w: number[], t: number): number {
  'worklet';
  let i = 0;
  while (i < st.length - 1 && t >= (st[i + 1] as number)) i++;
  return (a0[i] as number) + (w[i] as number) * Math.max(0, t - (st[i] as number));
}

function wrap(a: number): number {
  let d = (a - UP) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function arcPath(gap: number): string {
  // ring with its gap centred on angle 0 (pointing right), drawn in a 600x600 box
  const r = RING_R;
  const c = 300;
  const s = gap / 2;
  const e = Math.PI * 2 - gap / 2;
  return `M${c + r * Math.cos(s)} ${c + r * Math.sin(s)} A${r} ${r} 0 1 1 ${c + r * Math.cos(e)} ${c + r * Math.sin(e)}`;
}

function RingView({ ring }: { ring: Ring }) {
  const clock = useClock();
  const { st, a0, w, t0, life } = ring;
  const style = useAnimatedStyle(() => {
    const a = angleAt(st, a0, w, clock.value - t0);
    const k = Math.min(1, Math.max(0, (clock.value - t0) / life));
    return { transform: [{ rotate: `${a}rad` }, { scale: 1 - 0.28 * k }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - 300, top: CY - 300, width: 600, height: 600 }, style]}>
      <Svg width={600} height={600}>
        <Path d={arcPath(ring.gap)} stroke="#5A2414" strokeWidth={64} fill="none" />
        <Path d={arcPath(ring.gap)} stroke={ACCENT} strokeWidth={46} fill="none" />
        <Path d={arcPath(ring.gap)} stroke="#FFE7B8" strokeWidth={10} fill="none" />
      </Svg>
    </Animated.View>
  );
}

function GapHop({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ ring: null as Ring | null, nextAt: api.firstEventAt, id: 0, hopAt: -1 }));

  useTicker((t) => {
    const r = sim.ring;
    if (!r && t >= sim.nextAt && api.isActive()) {
      const period = 1500 / api.d.speed;
      const omega = (Math.PI * 2) / period;
      const alignMs = api.window(110);
      const gap = Math.min(Math.PI * 0.9, alignMs * omega);
      const st = [0];
      const a0 = [api.rng.range(0, Math.PI * 2)];
      const w = [omega * (api.rng.chance(0.5) ? 1 : -1)];
      let tt = 0;
      for (let i = 0; i < 6; i++) {
        tt += api.rng.range(900, 2200);
        const end = (a0[i] as number) + (w[i] as number) * (tt - (st[i] as number));
        st.push(tt);
        a0.push(end);
        w.push(api.rng.chance(0.3 + 0.5 * api.d.complexity) ? -(w[i] as number) : (w[i] as number));
      }
      sim.ring = { id: ++sim.id, t0: t, life: period * 3 + 600, gap, st, a0, w };
      api.sfx('cue', 0.6);
      rerender();
    } else if (r && t > r.t0 + r.life + EXPIRY_GRACE_MS) {
      api.fail('The ring closed in — hop sooner', { x: CX, y: CY });
    }
  });

  usePointer({
    down: (p) => {
      const r = sim.ring;
      if (!r) return;
      const a = angleAt(r.st, r.a0, r.w, p.t - r.t0);
      const off = wrap(a);
      if (Math.abs(off) > r.gap / 2) {
        api.fail(`Hit the wall — gap was ${Math.round((Math.abs(off) * 180) / Math.PI)}° away`, { x: CX, y: CY - RING_R });
        return;
      }
      if (p.t > r.t0 + r.life) {
        api.fail('The ring had already closed', { x: CX, y: CY - RING_R }, Math.round(p.t - r.t0 - r.life));
        return;
      }
      sim.ring = null;
      sim.hopAt = p.t;
      sim.nextAt = p.t + api.gap(700) + 200;
      api.success(undefined, { x: CX, y: CY - RING_R });
      rerender();
    },
  });

  const r = sim.ring;
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - 50, top: CY - RING_R - 150 }}>
        <Glyph shape="triangle" size={100} color="#FFFFFF" />
      </View>
      {r ? <RingView key={r.id} ring={r} /> : null}
      {r ? <DrainBar key={`d${r.id}`} x={CX} y={CY + RING_R + 120} width={440} t0={r.t0} dur={r.life} color={ACCENT} /> : null}
      <Hopper hopAt={sim.hopAt} />
    </>
  );
}

function Hopper({ hopAt }: { hopAt: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const k = hopAt < 0 ? 1 : Math.min(1, (clock.value - hopAt) / 600);
    const y = k < 0.5 ? -RING_R * 1.6 * (k * 2) : -RING_R * 1.6 * (1 - (k - 0.5) * 2);
    return { transform: [{ translateY: y }], opacity: k < 0.45 ? 1 - k : k > 0.55 ? k : 0.5 };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - 52, top: CY - 52, width: 104, height: 104 }, st]}>
      <Glyph shape="circle" size={104} color="#FFF3C9" />
      <Svg width={104} height={104} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Path d="M37 44V56M63 44V56" stroke="#3A1810" strokeWidth={9} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

export default defineGame({
  id: 'gap-hop',
  level: 29,
  title: 'Gap Hop',
  rule: "Tap to hop out through the spinning ring's gap.",
  hint: 'Your hop always goes straight up, toward ▲. Tap when the gap passes the top. The ring can reverse and slowly closes in — don’t wait too long.',
  category: 'timing',
  inputs: ['tap'],
  rtBase: 300,
  accent: ACCENT,
  burst: 'dot',
  Component: GapHop,
});
