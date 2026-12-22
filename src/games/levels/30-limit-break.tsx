/**
 * Level 30 — Limit Break. Pure reaction at the edge of human speed.
 * The core charges in silence. When it IGNITES (it bursts into a star with rays and a boom),
 * tap. Faint pre-pulses are fakes; tapping on one — or before ignition — ends the run.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { requestFlash } from '@/engine/flashGuard';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFD45E';
const HOT = '#FFF3C9';
const CX = STAGE_W / 2;
const CY = 700;

interface Round {
  id: number;
  readyAt: number;
  igniteAt: number;
  pulses: number[];
  win: number;
}

function Core({ round, soft }: { round: Round | null; soft: boolean }) {
  const clock = useClock();
  const pulses = round?.pulses ?? [];
  const ready = round?.readyAt ?? 1e12;
  const st = useAnimatedStyle(() => {
    const t = clock.value;
    let glow = t >= ready ? 0.15 + 0.08 * Math.sin(t / 140) : 0.08;
    for (const p of pulses) {
      const k = (t - p) / 180;
      if (k >= 0 && k < 1) glow = Math.max(glow, 0.42 * (1 - k));
    }
    return { opacity: 0.35 + glow, transform: [{ scale: 1 + glow * 0.25 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - 150, top: CY - 150, width: 300, height: 300, borderRadius: 150, backgroundColor: soft ? '#5A4A1A' : '#8A6A10', borderWidth: 6, borderColor: ACCENT }, st]} />
  );
}

function Ignition() {
  return (
    <Svg width={760} height={760} viewBox="0 0 100 100">
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <Path key={i} d={`M${50 + Math.cos(a) * 22} ${50 + Math.sin(a) * 22} L${50 + Math.cos(a) * 48} ${50 + Math.sin(a) * 48}`} stroke={HOT} strokeWidth={i % 2 ? 1.5 : 3} strokeLinecap="round" />;
      })}
    </Svg>
  );
}

function LimitBreak({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ r: null as Round | null, nextAt: api.firstEventAt, id: 0, lit: false }));
  const pulseRate = 0.35 + 0.45 * api.d.complexity;

  useTicker((t) => {
    const r = sim.r;
    if (!r && t >= sim.nextAt && api.isActive()) {
      const readyAt = t + 250;
      const fore = api.rng.range(900, 3000);
      const igniteAt = readyAt + fore;
      const pulses: number[] = [];
      if (api.rng.chance(pulseRate)) {
        const k = api.rng.int(1, 2);
        for (let i = 0; i < k; i++) pulses.push(readyAt + api.rng.range(250, Math.max(300, fore - 450)));
        pulses.sort((a, b) => a - b);
      }
      sim.r = { id: ++sim.id, readyAt, igniteAt, pulses, win: api.window() };
      sim.lit = false;
      rerender();
      return;
    }
    if (!r) return;
    if (!sim.lit && t >= r.igniteAt) {
      sim.lit = true;
      if (!api.reduceFlashing) requestFlash();
      api.sfx('cue', 1, 1);
      rerender();
    }
    if (sim.lit && t > r.igniteAt + r.win + EXPIRY_GRACE_MS) api.fail('The core ignited — you were a beat behind', { x: CX, y: CY });
  });

  usePointer({
    down: (p) => {
      const r = sim.r;
      if (!r) return; // between rounds: harmless
      if (p.t < r.readyAt) return;
      if (p.t < r.igniteAt) {
        const onPulse = r.pulses.some((x) => p.t >= x && p.t < x + 400);
        api.fail(onPulse ? 'That was a pre-pulse, not ignition' : `Too early — ${Math.round(r.igniteAt - p.t)} ms before ignition`, { x: CX, y: CY });
        return;
      }
      if (p.t > r.igniteAt + r.win) {
        api.fail('Late — the limit is unforgiving', { x: CX, y: CY }, Math.round(p.t - r.igniteAt - r.win));
        return;
      }
      sim.r = null;
      sim.nextAt = p.t + api.gap(900) + 250;
      api.success(p.t - r.igniteAt, { x: CX, y: CY });
      rerender();
    },
  });

  const r = sim.r;
  return (
    <>
      <Backdrop motif="rays" color={ACCENT} />
      <Core round={r} soft={api.reduceFlashing} />
      {r && sim.lit ? (
        <>
          <Sprite key={`i${r.id}`} x={CX} y={CY} size={760} t0={r.igniteAt} appear={60}>
            <Ignition />
          </Sprite>
          <Sprite key={`s${r.id}`} x={CX} y={CY} size={340} t0={r.igniteAt} appear={50}>
            <Glyph shape="star" size={320} color={HOT} />
          </Sprite>
        </>
      ) : null}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: CY + 330, width: STAGE_W }}>
        <StageText x={CX} y={0} size={34} color="rgba(255,255,255,0.5)">{r ? (sim.lit ? '' : 'charging… wait for ignition') : ''}</StageText>
      </View>
    </>
  );
}

export default defineGame({
  id: 'limit-break',
  level: 30,
  title: 'Limit Break',
  rule: 'Pure reaction. Tap the instant the core ignites.',
  hint: 'The core charges, sometimes with faint pre-pulses — those are fakes. When it bursts into a blazing star, tap. This is the edge of human speed.',
  category: 'fake-out',
  inputs: ['tap'],
  rtBase: 230,
  accent: ACCENT,
  Component: LimitBreak,
});
