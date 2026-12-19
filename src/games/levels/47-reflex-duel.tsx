/**
 * Level 47 — Reflex Duel. Face your rival. It twitches and feints to bait you.
 * Only when it truly DRAWS (arm all the way up, star burst, "DRAW!") do you tap.
 * Beat its draw speed. Any tap before the real draw loses.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FF5D73';
const GOLD = '#FFD45E';
const CX = STAGE_W / 2;
const RIVAL_Y = 560;

interface Duel {
  id: number;
  readyAt: number;
  feints: number[];
  drawAt: number;
  win: number;
}

function Rival({ duel }: { duel: Duel | null }) {
  const clock = useClock();
  const feints = duel?.feints ?? [];
  const drawAt = duel?.drawAt ?? 1e12;
  const arm = useAnimatedStyle(() => {
    const t = clock.value;
    let a = 0;
    for (const f of feints) {
      const k = (t - f) / 260;
      if (k >= 0 && k < 1) a = Math.max(a, Math.sin(k * Math.PI) * 38);
    }
    if (t >= drawAt) a = Math.min(1, (t - drawAt) / 70) * 155;
    return { transform: [{ rotate: `${-a}deg` }] };
  });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: CX - 170, top: RIVAL_Y - 220, width: 340, height: 440 }}>
      <Svg width={340} height={440} viewBox="0 0 340 440">
        <Rect x={95} y={150} width={150} height={190} rx={40} fill="#2A0F18" stroke={ACCENT} strokeWidth={8} />
        <Rect x={110} y={40} width={120} height={110} rx={30} fill="#3A1420" stroke={ACCENT} strokeWidth={8} />
        <Path d="M128 92 L160 100 M212 92 L180 100" stroke={GOLD} strokeWidth={10} strokeLinecap="round" />
        <Circle cx={170} cy={22} r={12} fill={GOLD} />
        <Path d="M170 34 V40" stroke={ACCENT} strokeWidth={6} />
        <Path d="M120 340 L110 420 M220 340 L230 420" stroke={ACCENT} strokeWidth={16} strokeLinecap="round" />
      </Svg>
      {/* drawing arm pivots at the shoulder */}
      <Animated.View style={[{ position: 'absolute', left: 240, top: 170, width: 40, height: 150, transformOrigin: '20px 10px' }, arm]}>
        <View style={{ position: 'absolute', left: 8, top: 0, width: 24, height: 130, borderRadius: 12, backgroundColor: ACCENT }} />
        <View style={{ position: 'absolute', left: 0, top: 118, width: 40, height: 32, borderRadius: 10, backgroundColor: GOLD }} />
      </Animated.View>
    </View>
  );
}

function ReflexDuel({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ d: null as Duel | null, nextAt: api.firstEventAt, id: 0, drawn: false, feintIdx: 0 }));
  const feintMax = 1 + Math.round(api.d.complexity * 2);

  useTicker((t) => {
    const d = sim.d;
    if (!d && t >= sim.nextAt && api.isActive()) {
      const readyAt = t + 400;
      const drawAt = readyAt + api.rng.range(1100, 3200);
      const feints: number[] = [];
      const k = api.rng.int(0, feintMax);
      for (let i = 0; i < k; i++) feints.push(api.rng.range(readyAt + 200, drawAt - 380));
      feints.sort((a, b) => a - b);
      sim.d = { id: ++sim.id, readyAt, feints, drawAt, win: api.window() };
      sim.drawn = false;
      sim.feintIdx = 0;
      rerender();
      return;
    }
    if (!d) return;
    while (sim.feintIdx < d.feints.length && t >= (d.feints[sim.feintIdx] as number)) {
      sim.feintIdx++;
      api.play('g_reflex-duel_feint', 0.5);
    }
    if (!sim.drawn && t >= d.drawAt) {
      sim.drawn = true;
      api.sfx('cue', 1);
      rerender();
    }
    if (sim.drawn && t > d.drawAt + d.win + EXPIRY_GRACE_MS) api.fail('Your rival drew first', { x: CX, y: RIVAL_Y });
  });

  usePointer({
    down: (p) => {
      const d = sim.d;
      if (!d || p.t < d.readyAt) return;
      if (p.t < d.drawAt) {
        const onFeint = d.feints.some((f) => p.t >= f && p.t < f + 500);
        api.fail(onFeint ? 'Fell for the feint' : 'Drew before your rival', { x: CX, y: RIVAL_Y });
        return;
      }
      if (p.t > d.drawAt + d.win) {
        api.fail('Your rival was faster', { x: CX, y: RIVAL_Y }, Math.round(p.t - d.drawAt - d.win));
        return;
      }
      sim.d = null;
      sim.nextAt = p.t + api.gap(1100) + 300;
      api.callout('You win the draw', 'good');
      api.success(p.t - d.drawAt, { x: CX, y: RIVAL_Y });
      rerender();
    },
  });

  const d = sim.d;
  return (
    <>
      <Backdrop motif="rays" color={ACCENT} />
      <Rival key={d?.id ?? 0} duel={d} />
      {d && sim.drawn ? (
        <Sprite key={`b${d.id}`} x={CX + 140} y={RIVAL_Y - 140} size={200} t0={d.drawAt} appear={60}>
          <Glyph shape="star" size={180} color={GOLD} />
        </Sprite>
      ) : null}
      <StageText x={CX} y={RIVAL_Y + 330} size={70} color={d && sim.drawn ? GOLD : 'rgba(255,255,255,0.3)'}>
        {d ? (sim.drawn ? 'DRAW!' : 'steady…') : ''}
      </StageText>
    </>
  );
}

export default defineGame({
  id: 'reflex-duel',
  level: 47,
  title: 'Reflex Duel',
  rule: 'Your rival feints. Tap only when it truly draws.',
  hint: 'Half-raised arms and twitches are feints. Wait for the full draw — arm straight up, star burst, DRAW! — then tap faster than your rival.',
  category: 'fake-out',
  inputs: ['tap'],
  rtBase: 230,
  accent: ACCENT,
  extraSounds: ['g_reflex-duel_feint'],
  Component: ReflexDuel,
});
