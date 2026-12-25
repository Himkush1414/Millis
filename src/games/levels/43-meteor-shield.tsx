/**
 * Level 43 — Meteor Shield. Drag anywhere to swing the shield around the core — it points
 * toward your finger. Block every meteor before it reaches the core.
 */
import { View } from 'react-native';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { angleDiff } from '../kit/geometry';
import { Glyph } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#7CF7FF';
const ROCK = '#FF9D5C';
const CX = STAGE_W / 2;
const CY = 720;
const SR = 230; // shield radius
const CORE = 80;
const SPAWN_R = 640;
const MR = 60;

interface Meteor {
  id: number;
  a: number;
  t0: number;
  hitAt: number; // when it reaches the shield radius
  coreAt: number;
  blocked: number | null;
}

function arc(width: number): string {
  const s = -width / 2;
  const e = width / 2;
  const r = SR;
  return `M${300 + r * Math.cos(s)} ${300 + r * Math.sin(s)} A${r} ${r} 0 0 1 ${300 + r * Math.cos(e)} ${300 + r * Math.sin(e)}`;
}

function MeteorView({ m }: { m: Meteor }) {
  const clock = useClock();
  const dx = Math.cos(m.a);
  const dy = Math.sin(m.a);
  const blocked = m.blocked ?? -1;
  const { t0, coreAt } = m; // capture numbers, not the meteor: captured objects are frozen on native
  const st = useAnimatedStyle(() => {
    const t = blocked >= 0 ? blocked : clock.value;
    const k = Math.min(1, Math.max(0, (t - t0) / (coreAt - t0)));
    const r = SPAWN_R - (SPAWN_R - CORE) * k;
    const fade = clock.value < t0 ? 0 : blocked >= 0 ? Math.max(0, 1 - (clock.value - blocked) / 250) : 1;
    return { opacity: fade, transform: [{ translateX: CX + dx * r - MR }, { translateY: CY + dy * r - MR }, { scale: blocked >= 0 ? 1 + (clock.value - blocked) / 200 : 1 }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: MR * 2, height: MR * 2 }, st]}>
      <Svg width={MR * 2} height={MR * 2} viewBox="0 0 100 100">
        <Path d="M30 14L66 10L92 36L88 70L62 94L28 88L8 58L12 32Z" fill="#6B2F24" />
        <Path d="M30 8L66 4L92 30L88 62L62 86L28 80L8 52L12 26Z" fill={ROCK} />
        <Path d="M30 8L66 4L74 12L38 18L18 34L12 26Z" fill="#FFD0A6" />
        <Circle cx={62} cy={40} r={11} fill="#C9693A" />
        <Circle cx={36} cy={56} r={8} fill="#C9693A" />
        <Circle cx={64} cy={67} r={6} fill="#C9693A" />
      </Svg>
    </Animated.View>
  );
}

function MeteorShield({ api }: GameProps) {
  const rerender = useRerender();
  const angle = useSharedValue(-Math.PI / 2);
  const arcW = (Math.PI / 180) * (95 - 35 * api.d.complexity);
  const travel = api.window(420) + 380;
  const sim = useSim(() => ({ ms: [] as Meteor[], nextAt: api.firstEventAt, id: 0, a: -Math.PI / 2, lastA: 0, lastHit: -1e9 }));

  useTicker((t) => {
    for (const m of sim.ms) {
      if (m.blocked !== null) continue;
      if (t >= m.hitAt && t < m.hitAt + EXPIRY_GRACE_MS + 30 && Math.abs(angleDiff(m.a, sim.a)) <= arcW / 2 + 0.05) {
        m.blocked = t;
        api.success(undefined, { x: CX + Math.cos(m.a) * SR, y: CY + Math.sin(m.a) * SR });
        rerender();
      } else if (t > m.coreAt + EXPIRY_GRACE_MS) {
        api.fail('A meteor hit the core', { x: CX, y: CY });
        return;
      }
    }
    const before = sim.ms.length;
    sim.ms = sim.ms.filter((m) => m.blocked === null || t - m.blocked < 300);
    let changed = before !== sim.ms.length;
    if (api.isActive() && t >= sim.nextAt) {
      const a = api.rng.range(-Math.PI, Math.PI);
      // fairness: a meteor far from the last one must arrive with enough time to swing there
      const swing = Math.abs(angleDiff(a, sim.lastA)) / Math.PI; // 0..1 of a half-turn
      const hitAt = Math.max(t + travel * ((SPAWN_R - SR) / (SPAWN_R - CORE)), sim.lastHit + 160 + swing * api.window(260));
      const coreAt = hitAt + (travel * (SR - CORE)) / (SPAWN_R - CORE);
      const t0 = coreAt - travel;
      sim.ms.push({ id: ++sim.id, a, t0, hitAt, coreAt, blocked: null });
      sim.lastA = a;
      sim.lastHit = hitAt;
      sim.nextAt = t + api.gap(900);
      api.sfx('cue', 0.4);
      changed = true;
    }
    if (changed) rerender();
  });

  const aim = (x: number, y: number) => {
    const a = Math.atan2(y - CY, x - CX);
    sim.a = a;
    angle.value = a;
  };
  usePointer({
    down: (p) => aim(p.x, p.y),
    move: (p) => aim(p.x, p.y),
  });

  const shieldStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}rad` }] }));
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - SR, top: CY - SR, width: SR * 2, height: SR * 2, borderRadius: SR, borderWidth: 26, borderColor: 'rgba(124,247,255,0.16)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - CORE - 20, top: CY - CORE - 20 }}>
        <Glyph shape="circle" size={CORE * 2 + 40} color="#3FA9F5" />
        <Svg width={CORE * 2 + 40} height={CORE * 2 + 40} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <Path d="M26 34Q34 22 46 28Q56 34 48 44Q38 46 36 54Q26 52 26 34ZM58 52Q72 46 78 56Q76 72 62 76Q52 70 58 52ZM60 22Q70 22 74 32Q66 36 60 30Z" fill="#8BE36B" />
        </Svg>
      </View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - 300, top: CY - 300, width: 600, height: 600 }, shieldStyle]}>
        <Svg width={600} height={600}>
          <Path d={arc(arcW)} stroke="#123A66" strokeWidth={66} strokeLinecap="round" fill="none" />
          <Path d={arc(arcW)} stroke={ACCENT} strokeWidth={46} strokeLinecap="round" fill="none" />
          <Path d={arc(arcW)} stroke="#F2FBFF" strokeWidth={12} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
      {sim.ms.map((m) => (
        <MeteorView key={m.id} m={m} />
      ))}
    </>
  );
}

export default defineGame({
  id: 'meteor-shield',
  level: 43,
  title: 'Meteor Shield',
  verb: 'Shield up',
  rule: 'Drag around the core to block the meteors.',
  hint: 'The shield points at your finger. Be there before each one lands.',
  category: 'track',
  inputs: ['drag'],
  rtBase: 420,
  targetScale: 1.25,
  accent: ACCENT,
  tall: { area: [900, 440, 1000] },
  burst: 'shard',
  Component: MeteorShield,
});
