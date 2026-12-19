/**
 * Level 6 — Zero Stop. A countdown races toward 0.00. Tap to stop it inside the zero zone.
 * This is anticipation timing, not raw reaction: the gauge shows the approach so you can
 * time it. Result is shown as an offset (e.g. "+18 ms"), never as a reaction time.
 */
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { fonts } from '@/theme/tokens';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#8CF5FF';
const CX = STAGE_W / 2;
const GAUGE_Y = 900;
const GAUGE_W = 700;
const PX_PER_MS = 0.22;

interface Round {
  id: number;
  start: number;
  zeroAt: number;
  stopped?: number;
}

function Readout({ round }: { round: Round | null }) {
  const [txt, setTxt] = useState('—');
  useTicker((t) => {
    if (!round) return;
    const v = ((round.stopped ?? t) < round.start ? round.zeroAt - round.start : round.zeroAt - (round.stopped ?? t)) / 1000;
    const s = `${v < 0 ? '-' : ''}${Math.abs(v).toFixed(2)}`;
    setTxt((old) => (old === s ? old : s));
  });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 420, width: STAGE_W, alignItems: 'center' }}>
      <Text style={{ fontFamily: fonts.monoBold, fontSize: 210, color: round ? '#EAF6FF' : 'rgba(255,255,255,0.25)', textShadowColor: ACCENT, textShadowRadius: 24, fontVariant: ['tabular-nums'] }}>{round ? txt : '0.00'}</Text>
    </View>
  );
}

function Gauge({ round, tol }: { round: Round | null; tol: number }) {
  const clock = useClock();
  const zeroAt = round?.zeroAt ?? 0;
  const stopped = round?.stopped ?? -1;
  const active = !!round;
  const marker = useAnimatedStyle(() => {
    const t = stopped >= 0 ? stopped : clock.value;
    const dx = active ? Math.max(-GAUGE_W / 2, Math.min(GAUGE_W / 2, -(zeroAt - t) * PX_PER_MS)) : -GAUGE_W / 2;
    return { transform: [{ translateX: dx }] };
  });
  const zone = tol * 2 * PX_PER_MS;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - GAUGE_W / 2, top: GAUGE_Y - 40, width: GAUGE_W, height: 80 }}>
      <View style={{ position: 'absolute', left: 0, top: 34, width: GAUGE_W, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      <View style={{ position: 'absolute', left: GAUGE_W / 2 - zone / 2, top: 10, width: zone, height: 60, borderRadius: 10, backgroundColor: 'rgba(140,245,255,0.18)', borderWidth: 3, borderColor: ACCENT }} />
      <View style={{ position: 'absolute', left: GAUGE_W / 2 - 2, top: 0, width: 4, height: 80, backgroundColor: '#fff' }} />
      <Animated.View style={[{ position: 'absolute', left: GAUGE_W / 2 - 14, top: 12, width: 28, height: 56, borderRadius: 8, backgroundColor: '#FFB020', borderWidth: 3, borderColor: '#FFF1C9' }, marker]} />
    </View>
  );
}

function ZeroStop({ api }: GameProps) {
  const rerender = useRerender();
  const tol = Math.round(22 + 24 * api.d.factor);
  const sim = useSim(() => ({ round: null as Round | null, nextAt: api.firstEventAt, id: 0 }));

  useTicker((t) => {
    const r = sim.round;
    if (api.isActive() && (!r || r.stopped !== undefined) && t >= sim.nextAt) {
      const dur = api.rng.range(1500, 2600) / api.d.speed;
      sim.round = { id: ++sim.id, start: t, zeroAt: t + dur };
      api.sfx('cue', 0.7);
      rerender();
    } else if (r && r.stopped === undefined && t > r.zeroAt + tol + EXPIRY_GRACE_MS) {
      api.fail('It ran past zero', { x: CX, y: 520 });
    }
  });

  usePointer({
    down: (p) => {
      const r = sim.round;
      if (!r || r.stopped !== undefined) return;
      r.stopped = p.t;
      const err = Math.round(p.t - r.zeroAt);
      if (Math.abs(err) <= tol) {
        sim.nextAt = p.t + api.gap(1000);
        api.callout(`${err > 0 ? '+' : err < 0 ? '−' : '±'}${Math.abs(err)} ms`, 'good');
        api.success(undefined, { x: CX, y: 520 });
      } else {
        api.fail(err < 0 ? `Stopped ${Math.abs(err)} ms early` : `Stopped ${err} ms late`, { x: CX, y: 520 }, err > 0 ? err - tol : undefined);
      }
      rerender();
    },
  });

  return (
    <>
      <Backdrop motif="rings" color={ACCENT} />
      <StageText x={CX} y={330} size={34} color="rgba(234,246,255,0.6)">STOP ON ZERO</StageText>
      <Readout round={sim.round} />
      <Gauge key={sim.round?.id ?? 0} round={sim.round} tol={tol} />
      <StageText x={CX} y={1010} size={30} color={ACCENT}>{`zero zone ±${tol} ms`}</StageText>
    </>
  );
}

export default defineGame({
  id: 'zero-stop',
  level: 6,
  title: 'Zero Stop',
  rule: 'Stop the countdown on 0.00.',
  hint: 'Tap when the marker reaches the bright zone in the middle. Early or late outside the zone ends the run.',
  category: 'timing',
  inputs: ['tap'],
  rtBase: 260,
  accent: ACCENT,
  Component: ZeroStop,
});
