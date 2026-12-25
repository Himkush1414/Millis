/**
 * Level 21 — Echo Rhythm. Watch (and hear) a short rhythm, then tap it back.
 * Your first tap sets the start; every later tap must land within the tolerance of the
 * original spacing. Each echoed pattern counts.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFF0FA';
const GOLD = '#FFD45E';
const CY = 640;
const DOT = 92;

interface Pattern {
  id: number;
  offsets: number[]; // relative beat times, offsets[0] = 0
  demoAt: number;
  turnAt: number; // when the player may start
  taps: number[];
}

function BeatDot({ i, n, at }: { i: number; n: number; at: number }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const k = (clock.value - at) / 260;
    const lit = k >= 0 && k < 1;
    return { opacity: lit ? 1 - k * 0.5 : 0.35, transform: [{ scale: lit ? 1.25 - 0.25 * k : 1 }] };
  });
  const x = STAGE_W / 2 + (i - (n - 1) / 2) * (DOT + 30);
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - DOT / 2, top: CY - DOT / 2, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: ACCENT }, st]} />;
}

function EchoRhythm({ api }: GameProps) {
  const rerender = useRerender();
  const tol = Math.round(60 + 50 * api.d.factor);
  const sim = useSim(() => ({ p: null as Pattern | null, nextAt: api.firstEventAt, id: 0, demoIdx: 0 }));
  const len = Math.min(6, 3 + Math.round(api.d.complexity * 3));

  useTicker((t) => {
    const p = sim.p;
    if (!p && t >= sim.nextAt && api.isActive()) {
      const unit = 300 / Math.sqrt(api.d.speed) + 90;
      // The first pattern is three beats: long enough to learn what is asked.
      const n = sim.id === 0 ? 3 : len;
      const offsets = [0];
      for (let i = 1; i < n; i++) offsets.push((offsets[i - 1] as number) + unit * api.rng.pick([1, 1, 2, 1.5]));
      const demoAt = t + 350;
      sim.p = { id: ++sim.id, offsets, demoAt, turnAt: demoAt + (offsets[n - 1] as number) + 450, taps: [] };
      sim.demoIdx = 0;
      rerender();
      return;
    }
    if (!p) return;
    // demo sounds
    while (sim.demoIdx < p.offsets.length && t >= p.demoAt + (p.offsets[sim.demoIdx] as number)) {
      sim.demoIdx++;
      api.play('g_echo-rhythm_beat', 0.8);
    }
    if (t >= p.turnAt && sim.demoIdx === p.offsets.length) {
      sim.demoIdx++;
      rerender();
    }
    if (p.taps.length > 0) {
      const first = p.taps[0] as number;
      const nextExpected = first + (p.offsets[p.taps.length] as number);
      if (p.taps.length < p.offsets.length && t > nextExpected + tol + EXPIRY_GRACE_MS) {
        api.fail(`Missed beat ${p.taps.length + 1}`, { x: STAGE_W / 2, y: CY });
      }
    } else if (t > p.turnAt + 4000) {
      api.fail('Never started the echo', { x: STAGE_W / 2, y: CY });
    }
  });

  usePointer({
    down: (pt) => {
      const p = sim.p;
      if (!p || pt.t < p.turnAt - 150) return; // taps during the demo don't count
      api.play('g_echo-rhythm_beat', 0.5);
      if (p.taps.length === 0) {
        p.taps.push(pt.t);
        rerender();
        return;
      }
      const first = p.taps[0] as number;
      const idx = p.taps.length;
      const expected = first + (p.offsets[idx] as number);
      const err = Math.round(pt.t - expected);
      if (Math.abs(err) > tol) {
        api.fail(err < 0 ? `Beat ${idx + 1} came ${-err} ms early` : `Beat ${idx + 1} came ${err} ms late`, { x: STAGE_W / 2, y: CY }, err > 0 ? err - tol : undefined);
        return;
      }
      p.taps.push(pt.t);
      if (p.taps.length === p.offsets.length) {
        sim.p = null;
        sim.nextAt = pt.t + api.gap(900) + 300;
        api.callout('Echoed!', 'good');
        api.success(undefined, { x: STAGE_W / 2, y: CY });
      }
      rerender();
    },
  });

  const p = sim.p;
  const yourTurn = !!p && sim.demoIdx > p.offsets.length;
  return (
    <>
      {p ? (
        <View key={p.id} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
          {p.offsets.map((o, i) => (
            <BeatDot key={`d${i}`} i={i} n={p.offsets.length} at={p.demoAt + o} />
          ))}
          {p.taps.map((_, i) => (
            <View key={`t${i}`} style={{ position: 'absolute', left: STAGE_W / 2 + (i - (p.offsets.length - 1) / 2) * (DOT + 30) - 22, top: CY + 90, width: 44, height: 44, borderRadius: 22, backgroundColor: GOLD }} />
          ))}
        </View>
      ) : null}
      <StageText x={STAGE_W / 2} y={CY - 220} size={44} color={yourTurn ? GOLD : 'rgba(255,255,255,0.88)'}>
        {p ? (yourTurn ? 'Your turn! Tap it back' : 'Watch and listen') : ''}
      </StageText>
      <StageText x={STAGE_W / 2} y={CY + 260} size={30} color="rgba(255,255,255,0.88)">{`Within ${tol} ms`}</StageText>
    </>
  );
}

export default defineGame({
  id: 'echo-rhythm',
  level: 21,
  title: 'Echo Rhythm',
  verb: 'Copy the beat',
  rule: 'Watch the beat, then tap it back.',
  hint: 'Your first tap starts the clock, so take a breath. Then match the rhythm.',
  category: 'rhythm',
  inputs: ['tap'],
  rtBase: 300,
  targetScale: 0.4,
  accent: ACCENT,
  tall: { area: [680, 400, 960] },
  burst: 'leaf',
  extraSounds: ['g_echo-rhythm_beat'],
  Component: EchoRhythm,
});
