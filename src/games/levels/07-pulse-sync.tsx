/**
 * Level 7 — Pulse Sync. A ring shrinks onto the core on every beat. Tap as it meets.
 * A metronome tick plays on the beat. The first two pulses are a free count-in.
 * Off by more than the tolerance (or skipping a beat) ends the run.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Glyph, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#B98CFF';
const CX = STAGE_W / 2;
const CY = 700;
const CORE = 180;
const COUNT_IN = 2;

/** One shrinking ring per beat, entirely clock-driven. */
function BeatRing({ at, lead }: { at: number; lead: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const k = (clock.value - (at - lead)) / lead; // 0 → 1 as the beat approaches
    const visible = k >= 0 && k <= 1.25;
    const scale = k <= 1 ? 3 - 2 * k : 1 + (k - 1) * 0.6;
    return { opacity: visible ? (k <= 1 ? 0.35 + 0.65 * k : Math.max(0, 1 - (k - 1) * 4)) : 0, transform: [{ scale }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - CORE / 2, top: CY - CORE / 2, width: CORE, height: CORE, borderRadius: CORE / 2, borderWidth: 10, borderColor: ACCENT }, st]} />;
}

function Core() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - CORE / 2, top: CY - CORE / 2, width: CORE, height: CORE, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph shape="ring" size={CORE} color="rgba(185,140,255,0.55)" />
      <View style={{ position: 'absolute' }}>
        <Glyph shape="circle" size={CORE * 0.42} color={ACCENT} />
      </View>
    </View>
  );
}

function PulseSync({ api }: GameProps) {
  const rerender = useRerender();
  const tol = Math.round(35 + 22 * api.d.factor);
  const sim = useSim(() => {
    const beats: number[] = [];
    let period = 860 / Math.sqrt(api.d.speed);
    let t = api.firstEventAt + 900;
    const total = api.target + COUNT_IN + 2;
    for (let i = 0; i < total; i++) {
      beats.push(t);
      // gentle tempo drift after the first few beats
      if (i > 3 && api.rng.chance(0.25 + 0.4 * api.d.complexity)) period *= api.rng.chance(0.5) ? 0.9 : 1.1;
      period = Math.max(520, Math.min(1000, period));
      t += period;
    }
    return { beats, idx: 0, ticked: -1 };
  });
  const lead = 820;

  useTicker((t) => {
    const b = sim.beats[sim.idx];
    // metronome tick exactly on each beat
    const next = sim.beats.findIndex((x) => x > t - 20);
    if (next >= 0 && next !== sim.ticked && (sim.beats[next] as number) <= t) {
      sim.ticked = next;
      api.play('g_pulse-sync_beat', next < COUNT_IN ? 0.5 : 0.8);
    }
    if (b === undefined || !api.isActive()) return;
    if (sim.idx < COUNT_IN) {
      if (t > b + tol) {
        sim.idx++;
        rerender();
      }
      return;
    }
    if (t > b + tol + EXPIRY_GRACE_MS) api.fail('Missed a beat', { x: CX, y: CY });
  });

  usePointer({
    down: (p) => {
      // count-in taps are free practice
      if (sim.idx < COUNT_IN) return;
      const b = sim.beats[sim.idx];
      if (b === undefined) return;
      const err = Math.round(p.t - b);
      if (err < -lead * 0.6) return; // far before the ring is close: ignore stray taps
      if (Math.abs(err) > tol) {
        api.fail(err < 0 ? `Tapped ${-err} ms before the beat` : `Tapped ${err} ms after the beat`, { x: CX, y: CY }, err > 0 ? err - tol : undefined);
        return;
      }
      sim.idx++;
      api.callout(Math.abs(err) <= tol / 3 ? 'PERFECT' : `${err > 0 ? '+' : '−'}${Math.abs(err)} ms`, 'good');
      api.success(undefined, { x: CX, y: CY });
      rerender();
    },
  });

  const visible = sim.beats.slice(Math.max(0, sim.idx - 1), sim.idx + 3);
  return (
    <>
      <Backdrop motif="waves" color={ACCENT} />
      <Core />
      {visible.map((b) => (
        <BeatRing key={b} at={b} lead={lead} />
      ))}
      <StageText x={CX} y={CY + 330} size={38} color={sim.idx < COUNT_IN ? ACCENT : 'rgba(255,255,255,0.4)'}>
        {sim.idx < COUNT_IN ? `count-in ${sim.idx + 1}…` : `±${tol} ms`}
      </StageText>
    </>
  );
}

export default defineGame({
  id: 'pulse-sync',
  level: 7,
  title: 'Pulse Sync',
  rule: 'Tap when the ring meets the circle.',
  hint: 'Two free count-in beats, then tap on every beat — the ring and the tick show exactly when. The tempo may drift.',
  category: 'rhythm',
  inputs: ['tap'],
  rtBase: 260,
  accent: ACCENT,
  extraSounds: ['g_pulse-sync_beat'],
  Component: PulseSync,
});
