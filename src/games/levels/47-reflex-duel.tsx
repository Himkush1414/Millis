/**
 * Level 47 — Reflex Duel. Face your rival. It twitches and feints to bait you.
 * Only when it truly DRAWS (arm all the way up, star burst, "DRAW!") do you tap.
 * Beat its draw speed. Any tap before the real draw loses.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path, Rect } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Glyph, Sprite, StageText, INK } from '../kit/primitives';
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
        <Path d="M112 330H152V410H112ZM188 330H228V410H188Z" fill="#3B2A5E" />
        <Path d="M96 436V414Q96 396 116 396H158V436ZM182 436V396H224Q244 396 244 414V436Z" fill="#6B3426" />
        <Rect x={92} y={156} width={156} height={196} rx={44} fill="#2A1C48" />
        <Rect x={60} y={196} width={36} height={120} rx={18} fill="#1F7F78" />
        <Rect x={58} y={292} width={40} height={40} rx={14} fill="#D8DCEB" />
        <Path d="M66 214C96 150 244 150 274 214L256 312L170 346L84 312Z" fill="#155E5A" />
        <Path d="M66 204C96 140 244 140 274 204L256 302L170 336L84 302Z" fill="#2BA59A" />
        <Path d="M76 246L108 266L140 250L170 272L200 250L232 266L264 246" stroke="#FFE7B0" strokeWidth={14} strokeLinejoin="round" fill="none" />
        <Rect x={108} y={66} width={124} height={106} rx={32} fill="#8F96B5" />
        <Rect x={108} y={58} width={124} height={104} rx={32} fill="#E4E8F5" />
        <Rect x={122} y={84} width={96} height={42} rx={21} fill={INK} />
        <Path d="M136 98L160 106M204 98L180 106" stroke={GOLD} strokeWidth={11} strokeLinecap="round" />
        <Path d="M112 146Q170 182 228 146L222 170Q170 200 118 170Z" fill={ACCENT} />
        <Path d="M46 62Q170 100 294 62Q290 86 170 92Q50 86 46 62Z" fill="#3E1F18" />
        <Path d="M46 54Q100 66 116 58C112 0 146 6 170 18C194 6 228 0 224 58Q240 66 294 54Q286 82 170 84Q54 82 46 54Z" fill="#9A5838" />
        <Path d="M116 58Q170 74 224 58L223 42Q170 58 117 42Z" fill={GOLD} />
      </Svg>
      {/* drawing arm pivots at the shoulder */}
      <Animated.View style={[{ position: 'absolute', left: 240, top: 170, width: 40, height: 150, transformOrigin: '20px 10px' }, arm]}>
        <View style={{ position: 'absolute', left: 8, top: 0, width: 24, height: 130, borderRadius: 12, backgroundColor: '#1F7F78' }} />
        <View style={{ position: 'absolute', left: 0, top: 118, width: 40, height: 32, borderRadius: 12, backgroundColor: '#E4E8F5' }} />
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
      <Rival key={d?.id ?? 0} duel={d} />
      {d && sim.drawn ? (
        <Sprite key={`b${d.id}`} x={CX + 140} y={RIVAL_Y - 140} size={200} t0={d.drawAt} appear={60}>
          <Glyph shape="star" size={180} color={GOLD} />
        </Sprite>
      ) : null}
      <StageText x={CX} y={RIVAL_Y + 330} size={70} color={d && sim.drawn ? GOLD : 'rgba(255,255,255,0.88)'}>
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
  rtBase: 310,
  targetScale: 0.6,
  accent: ACCENT,
  burst: 'dot',
  extraSounds: ['g_reflex-duel_feint'],
  Component: ReflexDuel,
});
