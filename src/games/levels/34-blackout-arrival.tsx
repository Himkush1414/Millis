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
import { StageText, Glyph } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFD94A';
const GATE_X = 760;
const START_X = 110;
const R = 42;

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
        <Rect x={0} y={R - 26} width={150} height={52} rx={26} fill={`url(#tail${s.id})`} />
      </Svg>
      <View style={{ position: 'absolute', left: 150 - R - 6, top: -6 }}>
        <Glyph shape="circle" size={R * 2 + 12} color="#FFF1B8" />
      </View>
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
      api.onTime(err, tol, { x: GATE_X, y: s.y });
      sim.nextAt = p.t + api.gap(900) + 300;
    },
  });

  const s = sim.s;
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: GATE_X - 24, top: 250, width: 48, height: 900, borderRadius: 24, backgroundColor: '#FF8FEA', borderRightWidth: 16, borderRightColor: '#A6479E' }} />
      {s ? <View pointerEvents="none" style={{ position: 'absolute', left: START_X, top: s.y - 5, width: GATE_X - START_X, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.32)' }} /> : null}
      {s ? <View pointerEvents="none" style={{ position: 'absolute', left: GATE_X - 62, top: s.y - 62, width: 124, height: 124, borderRadius: 62, borderWidth: 8, borderColor: '#FFE3FA', backgroundColor: 'rgba(40,20,90,0.55)' }} /> : null}
      {s ? <Comet key={s.id} s={s} /> : null}
      <StageText x={STAGE_W / 2} y={190} size={32} color="rgba(255,255,255,0.88)">{`Within ${tol} ms`}</StageText>
    </>
  );
}

export default defineGame({
  id: 'blackout-arrival',
  level: 34,
  title: 'Blackout Arrival',
  verb: 'Guess when',
  rule: 'The comet goes dark. Tap when it arrives.',
  hint: 'Watch its speed, then keep the beat in your head until it reaches the gate.',
  category: 'estimate',
  inputs: ['tap'],
  rtBase: 260,
  accent: ACCENT,
  tall: { area: [800, 240, 1180] },
  burst: 'spark',
  Component: BlackoutArrival,
});
