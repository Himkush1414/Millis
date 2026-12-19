/**
 * Level 43 — Meteor Shield. Drag anywhere to swing the shield around the core — it points
 * toward your finger. Block every meteor before it reaches the core.
 */
import { View } from 'react-native';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { angleDiff } from '../kit/geometry';
import { Backdrop, Glyph } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#7CF7FF';
const ROCK = '#FF9D5C';
const CX = STAGE_W / 2;
const CY = 720;
const SR = 230; // shield radius
const CORE = 80;
const SPAWN_R = 640;
const MR = 36;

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
      <Glyph shape="spike" size={MR * 2} color={ROCK} />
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
      <Backdrop motif="stars" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - SR, top: CY - SR, width: SR * 2, height: SR * 2, borderRadius: SR, borderWidth: 2, borderColor: 'rgba(124,247,255,0.15)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - CORE, top: CY - CORE, width: CORE * 2, height: CORE * 2, borderRadius: CORE, backgroundColor: '#0E2A3A', borderWidth: 6, borderColor: ACCENT }} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CX - 300, top: CY - 300, width: 600, height: 600 }, shieldStyle]}>
        <Svg width={600} height={600}>
          <Path d={arc(arcW)} stroke={ACCENT} strokeWidth={30} strokeLinecap="round" fill="none" />
          <Path d={arc(arcW)} stroke="#F2FBFF" strokeWidth={8} strokeLinecap="round" fill="none" />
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
  rule: 'Drag around the core to block every meteor.',
  hint: 'The shield points toward your finger — drag anywhere to swing it. Get it in front of each meteor before it reaches the core.',
  category: 'track',
  inputs: ['drag'],
  rtBase: 420,
  accent: ACCENT,
  Component: MeteorShield,
});
