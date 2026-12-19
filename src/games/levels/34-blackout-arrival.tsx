/**
 * Level 34 — Blackout Arrival. A comet streaks toward the gate, then goes dark partway.
 * Tap the moment it WOULD reach the gate. Your offset is shown, and the comet reappears
 * where it really was.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#7CF7FF';
const GATE_X = 760;
const START_X = 110;
const R = 34;

interface Shot {
  id: number;
  y: number;
  t0: number;
  dur: number;
  darkAt: number;
  arriveAt: number;
  tappedAt: number | null;
}

function Comet({ s }: { s: Shot }) {
  const clock = useClock();
  const tapped = s.tappedAt ?? -1;
  const { t0, dur, darkAt } = s; // capture numbers, not the shot: captured objects are frozen on native
  const st = useAnimatedStyle(() => {
    const t = tapped >= 0 ? tapped : clock.value;
    const k = (t - t0) / dur;
    const x = START_X + (GATE_X - START_X) * k;
    // visible before blackout; after the tap it reappears where it truly was
    const vis = clock.value < darkAt ? 1 : tapped >= 0 ? 0.85 : 0;
    return { opacity: vis, transform: [{ translateX: x - 150 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: s.y - R, width: 150 + R, height: R * 2 }, st]}>
      <Svg width={150 + R} height={R * 2}>
        <Defs>
          <LinearGradient id={`tail${s.id}`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={ACCENT} stopOpacity={0} />
            <Stop offset="1" stopColor={ACCENT} stopOpacity={0.8} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={R - 12} width={150} height={24} rx={12} fill={`url(#tail${s.id})`} />
      </Svg>
      <View style={{ position: 'absolute', left: 150 - R, top: 0, width: R * 2, height: R * 2, borderRadius: R, backgroundColor: '#F2FBFF', borderWidth: 5, borderColor: ACCENT }} />
    </Animated.View>
  );
}

function BlackoutArrival({ api }: GameProps) {
  const rerender = useRerender();
  const tol = Math.round(40 + 30 * api.d.factor);
  const sim = useSim(() => ({ s: null as Shot | null, nextAt: api.firstEventAt, id: 0 }));

  useTicker((t) => {
    const s = sim.s;
    if ((!s || s.tappedAt !== null) && t >= sim.nextAt && api.isActive()) {
      const dur = api.rng.range(1300, 2300) / Math.sqrt(api.d.speed);
      const hidden = api.rng.range(0.35, 0.45 + 0.25 * api.d.complexity);
      sim.s = { id: ++sim.id, y: api.rng.range(330, 1080), t0: t, dur, darkAt: t + dur * (1 - hidden), arriveAt: t + dur, tappedAt: null };
      api.sfx('cue', 0.6);
      rerender();
      return;
    }
    if (s && s.tappedAt === null && t > s.arriveAt + tol + EXPIRY_GRACE_MS) api.fail('It already arrived', { x: GATE_X, y: s.y });
  });

  usePointer({
    down: (p) => {
      const s = sim.s;
      if (!s || s.tappedAt !== null || p.t < s.t0) return;
      const err = Math.round(p.t - s.arriveAt);
      s.tappedAt = p.t;
      rerender();
      if (Math.abs(err) > tol) {
        api.fail(err < 0 ? `${-err} ms early` : `${err} ms late`, { x: GATE_X, y: s.y }, err > 0 ? err - tol : undefined);
        return;
      }
      api.callout(`${err > 0 ? '+' : err < 0 ? '−' : '±'}${Math.abs(err)} ms`, 'good');
      api.success(undefined, { x: GATE_X, y: s.y });
      sim.nextAt = p.t + api.gap(900) + 300;
    },
  });

  const s = sim.s;
  return (
    <>
      <Backdrop motif="stars" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: GATE_X - 5, top: 250, width: 10, height: 900, borderRadius: 5, backgroundColor: '#FF7CF2', opacity: 0.85 }} />
      {s ? <View pointerEvents="none" style={{ position: 'absolute', left: START_X, top: s.y - 2, width: GATE_X - START_X, height: 4, backgroundColor: 'rgba(124,247,255,0.15)' }} /> : null}
      {s ? <Comet key={s.id} s={s} /> : null}
      <StageText x={STAGE_W / 2} y={190} size={32} color="rgba(255,255,255,0.5)">{`tap when it reaches the gate · ±${tol} ms`}</StageText>
    </>
  );
}

export default defineGame({
  id: 'blackout-arrival',
  level: 34,
  title: 'Blackout Arrival',
  rule: 'The comet goes dark. Tap when it would arrive.',
  hint: 'Watch its speed while it is visible. After it vanishes, keep the beat in your head and tap the instant it would touch the pink gate.',
  category: 'estimate',
  inputs: ['tap'],
  rtBase: 260,
  accent: ACCENT,
  Component: BlackoutArrival,
});
