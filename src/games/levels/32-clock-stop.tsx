/**
 * Level 32 — Clock Stop. A hand sweeps around the dial. A glowing mark sits ahead of it.
 * Tap exactly as the hand crosses the mark. After each hit the hand may reverse.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Line } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#A0FFDA';
const MARK = '#FF7CF2';
const CX = STAGE_W / 2;
const CY = 720;
const R = 330;

interface Seg {
  t0: number;
  a0: number;
  w: number; // rad/ms, signed
}

function Hand({ seg }: { seg: Seg }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${seg.a0 + seg.w * Math.max(0, clock.value - seg.t0)}rad` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - R, top: CY - R, width: R * 2, height: R * 2 }, st]}>
      <View style={{ position: 'absolute', left: R, top: R - 7, width: R - 20, height: 14, borderRadius: 7, backgroundColor: '#F2FBFF' }} />
    </Animated.View>
  );
}

function ClockStop({ api }: GameProps) {
  const rerender = useRerender();
  const tol = Math.round(25 + 30 * api.d.factor);
  const sim = useSim(() => {
    const w = ((Math.PI * 2) / (2600 / api.d.speed)) * (api.rng.chance(0.5) ? 1 : -1);
    return { seg: { t0: api.firstEventAt, a0: -Math.PI / 2, w } as Seg, markA: 0, markAt: -1, id: 0 };
  });

  const placeMark = (from: number) => {
    const s = sim.seg;
    const cur = s.a0 + s.w * Math.max(0, from - s.t0);
    const ahead = api.rng.range(Math.PI * 0.45, Math.PI * 1.3);
    sim.markA = cur + Math.sign(s.w) * ahead;
    sim.markAt = from + ahead / Math.abs(s.w);
    sim.id++;
  };

  useTicker((t) => {
    if (sim.markAt < 0) {
      if (t >= sim.seg.t0 && api.isActive()) {
        placeMark(t);
        api.sfx('cue', 0.5);
        rerender();
      }
      return;
    }
    if (t > sim.markAt + tol + EXPIRY_GRACE_MS) api.fail('The hand swept past the mark', { x: CX + Math.cos(sim.markA) * R * 0.85, y: CY + Math.sin(sim.markA) * R * 0.85 });
  });

  usePointer({
    down: (p) => {
      if (sim.markAt < 0 || p.t < sim.seg.t0) return;
      const err = Math.round(p.t - sim.markAt);
      const at = { x: CX + Math.cos(sim.markA) * R * 0.85, y: CY + Math.sin(sim.markA) * R * 0.85 };
      if (Math.abs(err) > tol) {
        api.fail(err < 0 ? `${-err} ms before the mark` : `${err} ms after the mark`, at, err > 0 ? err - tol : undefined);
        return;
      }
      api.callout(`${err > 0 ? '+' : err < 0 ? '−' : '±'}${Math.abs(err)} ms`, 'good');
      api.success(undefined, at);
      // continue from the true hand position at the tap; maybe reverse
      const s = sim.seg;
      const a = s.a0 + s.w * (p.t - s.t0);
      const flip = api.rng.chance(0.25 + 0.5 * api.d.complexity);
      sim.seg = { t0: p.t, a0: a, w: flip ? -s.w : s.w };
      if (flip) api.callout('Reverse!', 'info');
      placeMark(p.t);
      rerender();
    },
  });

  const markX = CX + Math.cos(sim.markA) * (R - 30);
  const markY = CY + Math.sin(sim.markA) * (R - 30);
  return (
    <>
      <Backdrop motif="rings" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - R - 20, top: CY - R - 20 }}>
        <Svg width={R * 2 + 40} height={R * 2 + 40}>
          <Circle cx={R + 20} cy={R + 20} r={R} stroke="rgba(124,247,255,0.5)" strokeWidth={6} fill="rgba(5,10,20,0.6)" />
          {Array.from({ length: 60 }, (_, i) => {
            const a = (i / 60) * Math.PI * 2;
            const r1 = i % 5 === 0 ? R - 40 : R - 18;
            return <Line key={i} x1={R + 20 + Math.cos(a) * r1} y1={R + 20 + Math.sin(a) * r1} x2={R + 20 + Math.cos(a) * (R - 4)} y2={R + 20 + Math.sin(a) * (R - 4)} stroke="rgba(255,255,255,0.35)" strokeWidth={i % 5 === 0 ? 6 : 3} />;
          })}
        </Svg>
      </View>
      {sim.markAt >= 0 ? (
        <View key={sim.id} pointerEvents="none" style={{ position: 'absolute', left: markX - 34, top: markY - 34, width: 68, height: 68, borderRadius: 34, backgroundColor: MARK, borderWidth: 6, borderColor: '#FFE3FB' }} />
      ) : null}
      <Hand seg={sim.seg} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - 26, top: CY - 26, width: 52, height: 52, borderRadius: 26, backgroundColor: ACCENT }} />
      <StageText x={CX} y={CY + R + 110} size={30} color="rgba(255,255,255,0.45)">{`tap as the hand crosses the mark · ±${tol} ms`}</StageText>
    </>
  );
}

export default defineGame({
  id: 'clock-stop',
  level: 32,
  title: 'Clock Stop',
  rule: 'Tap as the hand crosses each marked tick.',
  hint: 'A pink mark waits on the dial. Tap exactly when the hand reaches it. After each hit the hand may reverse direction.',
  category: 'timing',
  inputs: ['tap'],
  rtBase: 260,
  accent: ACCENT,
  Component: ClockStop,
});
