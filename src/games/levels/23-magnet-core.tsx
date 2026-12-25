/**
 * Level 23 — Magnet Core. Orbs are pulled toward the core from every side.
 * Spiky orbs (✱) must be flicked away with a tap before they reach it.
 * Smooth orbs (●) are fuel — let them in; tapping one is a mistake.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist } from '../kit/geometry';
import { Glyph } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#B08CFF';
const BAD = '#FF5D73';
const GOOD = '#7CF7FF';
const CX = STAGE_W / 2;
const CY = 720;
const CORE_R = 90;
const R = 56;

interface Orb {
  id: number;
  from: Point;
  t0: number;
  dur: number;
  spiky: boolean;
  doneAt: number | null;
}

const posAt = (o: Orb, t: number): Point => {
  const k = Math.min(1, Math.max(0, (t - o.t0) / o.dur));
  return { x: o.from.x + (CX - o.from.x) * k, y: o.from.y + (CY - o.from.y) * k };
};

function OrbView({ o }: { o: Orb }) {
  const clock = useClock();
  const fx = o.from.x;
  const fy = o.from.y;
  const done = o.doneAt ?? -1;
  const { t0, dur } = o; // capture numbers, not the orb: captured objects are frozen on native
  const st = useAnimatedStyle(() => {
    const t = done >= 0 ? done : clock.value;
    const k = Math.min(1, Math.max(0, (t - t0) / dur));
    const x = fx + (CX - fx) * k;
    const y = fy + (CY - fy) * k;
    const fade = done >= 0 ? Math.max(0, 1 - (clock.value - done) / 220) : 1;
    return { opacity: fade, transform: [{ translateX: x - R }, { translateY: y - R }, { rotate: `${clock.value / 300}rad` }, { scale: done >= 0 ? 1 + (clock.value - done) / 300 : 1 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' }, st]}>
      {o.spiky ? <Glyph shape="spike" size={R * 2.5} color={BAD} /> : <Glyph shape="circle" size={R * 2.1} color={GOOD} />}
    </Animated.View>
  );
}

function MagnetCore({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ orbs: [] as Orb[], nextAt: api.firstEventAt, id: 0 }));
  const smoothRate = 0.3 + 0.2 * api.d.complexity;
  const travel = api.window(360) + 220;

  useTicker((t) => {
    for (const o of sim.orbs) {
      if (o.doneAt !== null) continue;
      if (t >= o.t0 + o.dur + (o.spiky ? EXPIRY_GRACE_MS : 0)) {
        if (o.spiky) {
          api.fail('A spiky orb hit the core', { x: CX, y: CY });
          return;
        }
        o.doneAt = t;
        api.success(undefined, { x: CX, y: CY - 120 });
        rerender();
      }
    }
    const before = sim.orbs.length;
    sim.orbs = sim.orbs.filter((o) => o.doneAt === null || t - o.doneAt < 400);
    let changed = before !== sim.orbs.length;
    if (api.isActive() && t >= sim.nextAt) {
      const a = api.rng.range(0, Math.PI * 2);
      const rad = 620;
      const from = { x: CX + Math.cos(a) * rad * 0.62, y: CY + Math.sin(a) * rad };
      const spiky = sim.id < 1 || !api.rng.chance(smoothRate);
      sim.orbs.push({ id: ++sim.id, from, t0: t, dur: travel, spiky, doneAt: null });
      sim.nextAt = t + api.gap(900);
      api.sfx('cue', 0.4, spiky ? 0.8 : 1.3);
      changed = true;
    }
    if (changed) rerender();
  });

  usePointer({
    down: (p) => {
      let best: Orb | null = null;
      let bestD = Infinity;
      for (const o of sim.orbs) {
        if (o.doneAt !== null) continue;
        const d = dist(p, posAt(o, p.t));
        if (d < bestD) {
          bestD = d;
          best = o;
        }
      }
      if (!best || bestD > R * 1.5) return;
      const at = posAt(best, p.t);
      if (!best.spiky) {
        api.fail('That one was fuel. Let smooth orbs in', at);
        return;
      }
      if (p.t > best.t0 + best.dur) {
        api.fail('Flicked it just after impact', at, Math.round(p.t - best.t0 - best.dur));
        return;
      }
      best.doneAt = p.t;
      api.success(p.t - best.t0, at);
      rerender();
    },
  });

  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - CORE_R, top: CY - CORE_R, width: CORE_R * 2, height: CORE_R * 2, borderRadius: CORE_R, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', left: 0, top: 16, width: CORE_R * 2, height: CORE_R * 2, borderRadius: CORE_R, backgroundColor: '#1B1450' }} />
        <View style={{ position: 'absolute', left: 0, top: 0, width: CORE_R * 2, height: CORE_R * 2, borderRadius: CORE_R, backgroundColor: '#3B2F9E', borderWidth: 24, borderColor: ACCENT }} />
        <View>
          <Glyph shape="hex" size={CORE_R * 1.1} color="#FFD45E" />
        </View>
      </View>
      {sim.orbs.map((o) => (
        <OrbView key={o.id} o={o} />
      ))}
    </>
  );
}

export default defineGame({
  id: 'magnet-core',
  level: 23,
  title: 'Magnet Core',
  verb: 'Pop the spikes',
  rule: 'Tap the spiky orbs. Let the smooth ones in.',
  hint: 'Smooth orbs are fuel. Spiky ones must never reach the core.',
  category: 'go-no-go',
  inputs: ['tap'],
  rtBase: 360,
  targetScale: 1.4,
  accent: ACCENT,
  tall: { area: [900, 300, 1140] },
  burst: 'shard',
  Component: MagnetCore,
});
