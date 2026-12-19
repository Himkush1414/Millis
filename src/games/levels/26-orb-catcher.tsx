/**
 * Level 26 — Orb Catcher. Drag the catcher along the bottom. Catch every glowing orb (●),
 * dodge every spiked one (✱). The catcher follows your finger anywhere on the screen.
 */
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { clamp } from '../kit/geometry';
import { Backdrop, Glyph, Mover } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFD45E';
const GOOD = '#7CF7FF';
const BAD = '#FF5D73';
const CATCH_Y = 1150;
const SPAWN_Y = 160;
const HALF = 105; // catcher half-width
const R = 46;

interface Drop {
  id: number;
  x: number;
  t0: number;
  bad: boolean;
  done: boolean;
}

function DropView({ d, v }: { d: Drop; v: number }) {
  const clock = useClock();
  const t0 = d.t0; // capture the number, not the drop: captured objects are frozen on native
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: SPAWN_Y + (clock.value - t0) * v - R }, { rotate: `${clock.value / 400}rad` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: d.x - R, top: 0, width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' }, st]}>
      {d.bad ? <Glyph shape="spike" size={R * 2} color={BAD} /> : <Glyph shape="circle" size={R * 1.7} color={GOOD} />}
    </Animated.View>
  );
}

function OrbCatcher({ api }: GameProps) {
  const rerender = useRerender();
  const fall = api.window(380) + 420;
  const v = (CATCH_Y - SPAWN_Y) / fall;
  const sim = useSim(() => ({ drops: [] as Drop[], nextAt: api.firstEventAt, id: 0, x: STAGE_W / 2, finger: -1 }));
  const badRate = 0.25 + 0.25 * api.d.complexity;
  const cx = useSharedValue(STAGE_W / 2);

  useTicker((t) => {
    for (const d of sim.drops) {
      if (d.done) continue;
      const arrive = d.t0 + fall;
      if (t < arrive) continue;
      const inside = Math.abs(d.x - sim.x) <= HALF + R * 0.4;
      if (d.bad) {
        if (inside && t < arrive + 60) {
          api.fail('Caught a spiked orb', { x: d.x, y: CATCH_Y });
          return;
        }
        if (t >= arrive + 60) d.done = true; // fell past
        continue;
      }
      if (inside) {
        d.done = true;
        api.success(undefined, { x: d.x, y: CATCH_Y - 60 });
        rerender();
      } else if (t > arrive + EXPIRY_GRACE_MS) {
        api.fail('Missed a glowing orb', { x: d.x, y: CATCH_Y });
        return;
      }
    }
    const before = sim.drops.length;
    sim.drops = sim.drops.filter((d) => !d.done || t < d.t0 + fall + 500);
    let changed = before !== sim.drops.length;
    if (api.isActive() && t >= sim.nextAt) {
      const bad = sim.id > 1 && api.rng.chance(badRate);
      // keep consecutive glowing orbs reachable: limit the sideways distance by the time available
      const prev = [...sim.drops].reverse().find((d) => !d.done && !d.bad);
      let x = api.rng.range(120, STAGE_W - 120);
      if (prev && !bad) {
        const dt = t + fall - (prev.t0 + fall);
        const reach = Math.max(200, dt * 1.4);
        x = clamp(x, prev.x - reach, prev.x + reach);
      }
      sim.drops.push({ id: ++sim.id, x, t0: t, bad, done: false });
      sim.nextAt = t + api.gap(bad ? 520 : 760);
      changed = true;
    }
    if (changed) rerender();
  });

  usePointer({
    down: (p) => {
      sim.finger = p.id;
      sim.x = clamp(p.x, HALF, STAGE_W - HALF);
      cx.value = sim.x;
    },
    move: (p) => {
      if (p.id !== sim.finger) return;
      sim.x = clamp(p.x, HALF, STAGE_W - HALF);
      cx.value = sim.x;
    },
    up: (p) => {
      if (p.id === sim.finger) sim.finger = -1;
    },
  });

  const pos = (): [number, number] => {
    'worklet';
    return [cx.value, CATCH_Y + 30];
  };
  return (
    <>
      <Backdrop motif="stars" color={ACCENT} />
      {sim.drops.filter((d) => !d.done || d.bad).map((d) => (
        <DropView key={d.id} d={d} v={v} />
      ))}
      <Mover pos={pos} size={HALF * 2 + 20}>
        <Svg width={HALF * 2 + 20} height={HALF * 2 + 20} viewBox="0 0 230 230">
          <Path d="M10 90 Q115 190 220 90" stroke={ACCENT} strokeWidth={16} fill="rgba(255,212,94,0.15)" strokeLinecap="round" />
        </Svg>
      </Mover>
    </>
  );
}

export default defineGame({
  id: 'orb-catcher',
  level: 26,
  title: 'Orb Catcher',
  rule: 'Catch the glowing orbs. Dodge the spiked ones.',
  hint: 'Drag anywhere to slide the catcher. Round glowing orbs must land in it; spiked orbs must miss it.',
  category: 'dodge',
  inputs: ['drag'],
  rtBase: 380,
  accent: ACCENT,
  Component: OrbCatcher,
});
