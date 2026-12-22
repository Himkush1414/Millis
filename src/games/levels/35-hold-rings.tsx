/**
 * Level 35 — Hold Rings. A ring appears: press it (before its approach ring closes), hold
 * while it fills, and release exactly as it becomes full.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist, spawnPoint } from '../kit/geometry';
import { ApproachRing, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFE066';
const R = 120;

interface Ring extends Point {
  id: number;
  t0: number;
  win: number;
  fill: number;
  pressAt: number | null;
  pointer: number | null;
}

function Fill({ ring }: { ring: Ring }) {
  const clock = useClock();
  const pressAt = ring.pressAt ?? -1;
  const fill = ring.fill; // capture the number, not the ring: captured objects are frozen on native
  const st = useAnimatedStyle(() => {
    const k = pressAt < 0 ? 0 : Math.min(1.15, (clock.value - pressAt) / fill);
    return { transform: [{ scale: Math.max(0.001, Math.min(1, k)) }], opacity: k > 1 ? 0.6 : 1 };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: ring.x - R + 14, top: ring.y - R + 14, width: (R - 14) * 2, height: (R - 14) * 2, borderRadius: R, backgroundColor: ACCENT }, st]} />;
}

function HoldRings({ api }: GameProps) {
  const rerender = useRerender();
  const tol = Math.round(45 + 30 * api.d.factor);
  const sim = useSim(() => ({ ring: null as Ring | null, nextAt: api.firstEventAt, id: 0, last: [] as Point[] }));

  useTicker((t) => {
    const r = sim.ring;
    if (!r && t >= sim.nextAt && api.isActive()) {
      const p = spawnPoint(api.rng, sim.last, 280, R + 20);
      sim.last = [p];
      sim.ring = { ...p, id: ++sim.id, t0: t, win: api.window(), fill: api.rng.range(650, 1300) / Math.sqrt(api.d.speed), pressAt: null, pointer: null };
      api.sfx('cue', 0.6);
      rerender();
      return;
    }
    if (!r) return;
    if (r.pressAt === null && t > r.t0 + r.win + EXPIRY_GRACE_MS) api.fail('Never pressed the ring', r);
    if (r.pressAt !== null && t > r.pressAt + r.fill + tol + EXPIRY_GRACE_MS) api.fail('Held past full', r);
  });

  usePointer({
    down: (p) => {
      const r = sim.ring;
      if (!r || r.pressAt !== null) return;
      if (dist(p, r) > R * 1.25) return; // off-target presses are harmless
      if (p.t > r.t0 + r.win) {
        api.fail('Pressed a moment too late', r, Math.round(p.t - r.t0 - r.win));
        return;
      }
      r.pressAt = p.t;
      r.pointer = p.id;
      api.sfx('cue', 0.4, 1.4);
      rerender();
    },
    up: (p) => {
      const r = sim.ring;
      if (!r || r.pressAt === null || p.id !== r.pointer) return;
      const err = Math.round(p.t - (r.pressAt + r.fill));
      if (Math.abs(err) > tol) {
        api.fail(err < 0 ? `Let go ${-err} ms early` : `Let go ${err} ms late`, r, err > 0 ? err - tol : undefined);
        return;
      }
      api.onTime(err, tol, r);
      sim.ring = null;
      sim.nextAt = p.t + api.gap(600);
      rerender();
    },
  });

  const r = sim.ring;
  return (
    <>
      {r ? (
        <View key={r.id} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          {r.pressAt === null ? <ApproachRing x={r.x} y={r.y} size={R * 2} t0={r.t0} window={r.win} color="#FFFFFF" /> : null}
          <View style={{ position: 'absolute', left: r.x - R - 12, top: r.y - R + 8, width: R * 2 + 24, height: R * 2 + 24, borderRadius: R + 12, backgroundColor: '#5B1F6E' }} />
          <View style={{ position: 'absolute', left: r.x - R - 12, top: r.y - R - 12, width: R * 2 + 24, height: R * 2 + 24, borderRadius: R + 12, borderWidth: 26, borderColor: '#FFF1D6', backgroundColor: '#4A1766' }} />
          <Fill ring={r} />
        </View>
      ) : null}
      <StageText x={STAGE_W / 2} y={200} size={32} color="rgba(255,255,255,0.88)">{r && r.pressAt !== null ? 'release when full!' : 'press & hold the ring'}</StageText>
    </>
  );
}

export default defineGame({
  id: 'hold-rings',
  level: 35,
  title: 'Hold Rings',
  rule: "Press, hold as the ring fills, release when it's full.",
  hint: 'Press the ring before its outer circle closes. Keep holding while it fills, and let go the instant it is completely full.',
  category: 'timing',
  inputs: ['hold'],
  rtBase: 420,
  accent: ACCENT,
  burst: 'bubble',
  Component: HoldRings,
});
