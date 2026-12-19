/**
 * Level 19 — Lights Out. Five lights come on one by one. After a random hold, they all go
 * out — tap that instant. Tapping while any light is on is a false start. Sometimes the
 * sequence aborts (lights blink with "!" and ABORT): don't tap, it restarts.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { requestFlash } from '@/engine/flashGuard';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FF2E4D';
const AMBER = '#FFB020';
const N = 5;
const CY = 620;
const GAP = 160;
const LX = (i: number) => STAGE_W / 2 + (i - (N - 1) / 2) * GAP;

interface Seq {
  id: number;
  onTimes: number[]; // when each light turns on
  outAt: number; // all out (go) — or abort time
  abort: boolean;
  win: number;
}

function Light({ i, seq, soft }: { i: number; seq: Seq; soft: boolean }) {
  const clock = useClock();
  const on = seq.onTimes[i] as number;
  const st = useAnimatedStyle(() => {
    const t = clock.value;
    const lit = t >= on && t < seq.outAt;
    let blink = 0;
    if (seq.abort && t >= seq.outAt && t < seq.outAt + 900) blink = soft ? 0.6 : Math.floor((t - seq.outAt) / 150) % 2 === 0 ? 1 : 0.2;
    return { opacity: lit ? 1 : blink, backgroundColor: blink > 0 ? AMBER : ACCENT };
  });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: LX(i) - 62, top: CY - 62, width: 124, height: 124 }}>
      <View style={{ position: 'absolute', left: 0, top: 0, width: 124, height: 124, borderRadius: 62, borderWidth: 6, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: '#0D0A10' }} />
      <Animated.View style={[{ position: 'absolute', left: 12, top: 12, width: 100, height: 100, borderRadius: 50 }, st]} />
    </View>
  );
}

function LightsOut({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ seq: null as Seq | null, nextAt: api.firstEventAt, id: 0, starts: 0, lastAbort: false, lit: 0, outCue: false }));
  const abortRate = 0.12 + 0.25 * api.d.complexity;
  const step = 520 * api.d.pace + 200;

  useTicker((t) => {
    const s = sim.seq;
    if (!s && t >= sim.nextAt && api.isActive()) {
      const onTimes = Array.from({ length: N }, (_, i) => t + i * step);
      const hold = api.rng.range(300, 1900);
      const abort = sim.starts > 0 && !sim.lastAbort && api.rng.chance(abortRate);
      sim.seq = { id: ++sim.id, onTimes, outAt: (onTimes[N - 1] as number) + step * 0.6 + hold, abort, win: api.window() };
      sim.lastAbort = abort;
      sim.lit = 0;
      sim.outCue = false;
      rerender();
      return;
    }
    if (!s) return;
    // light-on ticks
    while (sim.lit < N && t >= (s.onTimes[sim.lit] as number)) {
      sim.lit++;
      api.play('g_lights-out_light', 0.6);
    }
    if (s.abort) {
      if (t >= s.outAt && !sim.outCue) {
        sim.outCue = true;
        if (!api.reduceFlashing) requestFlash();
        api.play('g_reflex-duel_feint', 0.5);
      }
      if (t >= s.outAt + 1100) {
        sim.seq = null;
        sim.nextAt = t + 400;
        api.callout('Restart', 'info');
        rerender();
      }
      return;
    }
    if (t >= s.outAt && !sim.outCue) {
      sim.outCue = true;
      api.sfx('cue', 0.5, 0.7);
    }
    if (t > s.outAt + s.win + EXPIRY_GRACE_MS) api.fail('The lights went out — and you waited', { x: STAGE_W / 2, y: CY });
  });

  usePointer({
    down: (p) => {
      const s = sim.seq;
      if (!s || p.t < (s.onTimes[0] as number)) return; // between sequences: harmless
      if (s.abort) {
        api.fail(p.t >= s.outAt ? 'That was an ABORT — no start' : 'False start — lights were still on', { x: STAGE_W / 2, y: CY });
        return;
      }
      if (p.t < s.outAt) {
        api.fail(`False start — ${Math.round(s.outAt - p.t)} ms early`, { x: STAGE_W / 2, y: CY });
        return;
      }
      if (p.t > s.outAt + s.win) {
        api.fail('Late off the line', { x: STAGE_W / 2, y: CY }, Math.round(p.t - s.outAt - s.win));
        return;
      }
      sim.seq = null;
      sim.starts++;
      sim.nextAt = p.t + api.gap(1100) + 300;
      api.success(p.t - s.outAt, { x: STAGE_W / 2, y: CY });
      rerender();
    },
  });

  const s = sim.seq;
  return (
    <>
      <Backdrop motif="lanes" color={ACCENT} lanes={5} />
      <View pointerEvents="none" style={{ position: 'absolute', left: LX(0) - 100, top: CY - 110, width: LX(N - 1) - LX(0) + 200, height: 220, borderRadius: 40, backgroundColor: '#07060A', borderWidth: 4, borderColor: '#2A2030' }} />
      {s ? Array.from({ length: N }, (_, i) => <Light key={`${s.id}-${i}`} i={i} seq={s} soft={api.reduceFlashing} />) : Array.from({ length: N }, (_, i) => <Light key={`idle-${i}`} i={i} seq={{ id: 0, onTimes: Array(N).fill(1e12), outAt: 0, abort: false, win: 0 }} soft />)}
      <StageText x={STAGE_W / 2} y={CY + 230} size={44} color={s?.abort ? AMBER : 'rgba(255,255,255,0.45)'}>
        {s ? 'wait for lights out…' : 'get ready'}
      </StageText>
      {s?.abort ? <AbortSign at={s.outAt} /> : null}
    </>
  );
}

function AbortSign({ at }: { at: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => ({ opacity: clock.value >= at && clock.value < at + 1100 ? 1 : 0 }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: CY - 300, width: STAGE_W, height: 120 }, st]}>
      <StageText x={STAGE_W / 2} y={0} width={STAGE_W} size={72} color={AMBER}>! ABORT !</StageText>
    </Animated.View>
  );
}

export default defineGame({
  id: 'lights-out',
  level: 19,
  title: 'Lights Out',
  rule: 'Tap the instant the lights go out — not before.',
  hint: 'Five lights fill up, hold, then all go dark: GO. Any tap while lit is a false start. "! ABORT !" means no start this time.',
  category: 'fake-out',
  inputs: ['tap'],
  rtBase: 230,
  accent: ACCENT,
  extraSounds: ['g_lights-out_light', 'g_reflex-duel_feint'],
  Component: LightsOut,
});
