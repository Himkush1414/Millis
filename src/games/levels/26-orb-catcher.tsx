/**
 * Level 26 — Orb Catcher. Drag the basket along the bottom. Catch every glowing orb (●),
 * dodge every spiked one (✱). The basket follows your finger anywhere on the screen.
 */
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path, Rect } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { clamp } from '../kit/geometry';
import { Glyph, Mover } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFD94A';
const GOOD = '#7CF7FF';
const BAD = '#FF5D73';
const CATCH_Y = 1150;
const SPAWN_Y = 160;
const HALF = 105; // basket half-width
const R = 46;
const CLEAR = 200; // sideways gap between a spiked orb and the glowing ones around it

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
  const floorY = CATCH_Y + api.extra * 0.85; // a taller screen is a longer run-up, in the same time
  const fall = api.window(380) + 420;
  const v = (floorY - SPAWN_Y) / fall;
  const sim = useSim(() => ({ drops: [] as Drop[], nextAt: api.firstEventAt, id: 0, x: STAGE_W / 2, lastGood: STAGE_W / 2, finger: -1 }));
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
          api.fail('Caught a spiked orb', { x: d.x, y: floorY });
          return;
        }
        if (t >= arrive + 60) d.done = true; // fell past
        continue;
      }
      if (inside) {
        d.done = true;
        api.success(undefined, { x: d.x, y: floorY - 60 });
        rerender();
      } else if (t > arrive + EXPIRY_GRACE_MS) {
        api.fail('Missed a glowing orb', { x: d.x, y: floorY });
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
      // A spiked orb never lands on the way from one glowing orb to the next: it keeps clear of
      // the last glowing one, and the next glowing one stays on the same side of it.
      const from = sim.lastGood;
      if (bad) {
        if (Math.abs(x - from) < CLEAR) x = from + (from > STAGE_W / 2 ? -CLEAR : CLEAR);
      } else {
        for (const d of sim.drops) {
          if (!d.bad || t - d.t0 > 500) continue;
          x = d.x < from ? Math.max(x, d.x + CLEAR) : Math.min(x, d.x - CLEAR);
        }
        sim.lastGood = x;
      }
      sim.drops.push({ id: ++sim.id, x, t0: t, bad, done: false });
      api.sfx('cue', bad ? 0.4 : 0.6, bad ? 0.75 : 1);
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
    return [cx.value, floorY + 30];
  };
  return (
    <>
      {sim.drops.filter((d) => !d.done || d.bad).map((d) => (
        <DropView key={d.id} d={d} v={v} />
      ))}
      <Mover pos={pos} size={HALF * 2 + 20}>
        <Svg width={HALF * 2 + 20} height={HALF * 2 + 20} viewBox="0 0 230 230">
          <Path d="M22 92H208L186 172Q184 182 172 182H58Q46 182 44 172Z" fill="#6E3E22" transform="translate(0 10)" />
          <Path d="M22 92H208L186 172Q184 182 172 182H58Q46 182 44 172Z" fill="#C98444" />
          <Path d="M28 118H202M36 146H194M70 96l8 84M115 96v84M160 96l-8 84" stroke="#A8642E" strokeWidth={8} />
          <Rect x={8} y={74} width={214} height={30} rx={15} fill="#F0B25E" />
        </Svg>
      </Mover>
    </>
  );
}

export default defineGame({
  id: 'orb-catcher',
  level: 26,
  title: 'Orb Catcher',
  verb: 'Catch',
  rule: 'Catch round orbs. Dodge spiky ones.',
  hint: 'Drag anywhere to slide the basket.',
  category: 'dodge',
  inputs: ['drag'],
  rtBase: 380,
  accent: ACCENT,
  tall: { spread: 0.85 },
  burst: 'leaf',
  Component: OrbCatcher,
});
