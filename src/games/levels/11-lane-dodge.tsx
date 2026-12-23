/**
 * Level 11 — Lane Dodge. Three lanes, walls falling. Tap a lane to jump your car into it.
 * Every wall that passes counts. Hit one and it's over. Walls are striped and the gap is
 * always reachable — every wave leaves at least one lane open.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Mover } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FF8A3D';
const LANES = 3;
const LANE_W = STAGE_W / LANES;
const laneX = (i: number) => LANE_W * i + LANE_W / 2;
const SHIP_Y = 1160;
const SPAWN_Y = 120;
const WALL_H = 70;
const HIT = WALL_H / 2 + 46;
const CLOSE_MS = 150;

interface Wave {
  id: number;
  t0: number;
  blocked: number[];
  passed: boolean;
  needMove: boolean;
  /** The ship left this wall's lane at the last moment. */
  close?: boolean;
}

function WaveView({ w, v }: { w: Wave; v: number }) {
  const clock = useClock();
  const t0 = w.t0; // capture the number, not the wave: captured objects are frozen on native
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: SPAWN_Y - WALL_H / 2 + (clock.value - t0) * v }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: STAGE_W, height: WALL_H }, st]}>
      {w.blocked.map((l) => (
        <View key={l} style={{ position: 'absolute', left: LANE_W * l + 14, width: LANE_W - 28, height: WALL_H, borderRadius: 18, backgroundColor: '#FFF1D6', borderWidth: 4, borderColor: ACCENT, overflow: 'hidden' }}>
          <Svg width={LANE_W} height={WALL_H}>
            {Array.from({ length: 8 }, (_, k) => (
              <Path key={k} d={`M${k * 40 - 20} ${WALL_H} L${k * 40 + 20} 0 L${k * 40 + 40} 0 L${k * 40} ${WALL_H} Z`} fill={ACCENT} />
            ))}
          </Svg>
        </View>
      ))}
    </Animated.View>
  );
}

function Ship() {
  return (
    <Svg width={190} height={190} viewBox="0 0 100 100">
      <Path d="M24 24h8v18h-8zM68 24h8v18h-8zM22 64h9v20h-9zM69 64h9v20h-9z" fill="#17122E" />
      <Path d="M36 8Q50 2 64 8L70 36 72 88Q50 98 28 88L30 36Z" fill="#8E2140" transform="translate(0 4)" />
      <Path d="M36 8Q50 2 64 8L70 36 72 88Q50 98 28 88L30 36Z" fill="#FF4F6E" />
      <Path d="M35 38Q50 32 65 38L62 50H38Z" fill="#CFF3FF" />
      <Path d="M39 54H61L63 74Q50 78 37 74Z" fill="#D93A5A" />
      <Path d="M45 6h4v84h-4zM51 6h4v84h-4z" fill="#FFF1D6" opacity={0.9} />
      <Path d="M35 38Q50 32 65 38L62 50H38Z" fill="#CFF3FF" />
      <Path d="M34 12l6-2v6l-6 3zM66 12l-6-2v6l6 3z" fill="#FFF1B0" />
    </Svg>
  );
}

function LaneDodge({ api }: GameProps) {
  const rerender = useRerender();
  const floorY = SHIP_Y + api.extra * 0.85; // a taller screen is a longer run-up, in the same time
  const fall = api.window(420) + 250;
  const v = (floorY - SPAWN_Y) / fall;
  const sim = useSim(() => ({ waves: [] as Wave[], nextAt: api.firstEventAt, id: 0, lane: 1, from: 1, moveT: -1000, spawned: 0 }));
  const doubleRate = 0.2 + 0.6 * api.d.complexity;

  const yOf = (w: Wave, t: number) => SPAWN_Y + (t - w.t0) * v;

  useTicker((t) => {
    for (const w of sim.waves) {
      const y = yOf(w, t);
      const depth = y - (floorY - HIT);
      if (!w.passed && depth > 0 && y < floorY + HIT && w.blocked.includes(sim.lane) && depth / v > EXPIRY_GRACE_MS) {
        api.fail('Hit a wall', { x: laneX(sim.lane), y: floorY });
        return;
      }
      if (!w.passed && y >= floorY + HIT) {
        w.passed = true;
        api.success(undefined, { x: laneX(sim.lane), y: floorY - 120 }, w.close);
      }
    }
    const before = sim.waves.length;
    sim.waves = sim.waves.filter((w) => yOf(w, t) < 1500 + api.extra);
    let changed = before !== sim.waves.length;
    if (api.isActive() && t >= sim.nextAt && sim.spawned < api.target + 3) {
      const two = sim.spawned > 1 && api.rng.chance(doubleRate);
      const open = api.rng.int(0, LANES - 1);
      const blocked = two ? [0, 1, 2].filter((l) => l !== open) : [api.rng.pick([0, 1, 2].filter((l) => l !== open))];
      sim.waves.push({ id: ++sim.id, t0: t, blocked, passed: false, needMove: blocked.includes(sim.lane) });
      sim.spawned++;
      sim.nextAt = t + Math.max(fall * 0.45, api.gap(1100));
      api.sfx('cue', 0.5, two ? 0.8 : 1);
      changed = true;
    }
    if (changed) rerender();
  });

  usePointer({
    down: (p) => {
      const lane = Math.max(0, Math.min(LANES - 1, Math.floor(p.x / LANE_W)));
      if (lane === sim.lane) return;
      // moving sideways into a wall that is already level with the ship
      const blocking = sim.waves.find((w) => {
        const y = yOf(w, p.t);
        return !w.passed && Math.abs(y - floorY) < HIT && w.blocked.includes(lane);
      });
      sim.from = sim.lane;
      sim.lane = lane;
      sim.moveT = p.t;
      if (blocking) {
        api.fail('Steered into a wall', { x: laneX(lane), y: floorY });
        return;
      }
      // reaction time: from the wave that forced this move
      const forcing = sim.waves.find((w) => !w.passed && w.needMove && w.blocked.includes(sim.from));
      if (forcing) {
        forcing.needMove = false;
        forcing.close = (floorY - HIT - yOf(forcing, p.t)) / v < CLOSE_MS;
        api.haptic('tap');
      }
      api.sfx('cue', 0.3, 1.6);
      rerender();
    },
  });

  const from = laneX(sim.from);
  const to = laneX(sim.lane);
  const mt = sim.moveT;
  const shipPos = (t: number): [number, number] => {
    'worklet';
    const k = Math.min(1, Math.max(0, (t - mt) / 80));
    return [from + (to - from) * k, floorY];
  };

  return (
    <>
      {sim.waves.map((w) => (
        <WaveView key={w.id} w={w} v={v} />
      ))}
      <Mover pos={shipPos} size={200}>
        <Ship />
      </Mover>
    </>
  );
}

export default defineGame({
  id: 'lane-dodge',
  level: 11,
  title: 'Lane Dodge',
  verb: 'Dodge',
  rule: 'Tap a lane to dodge the walls.',
  hint: 'Your car jumps to the lane you tap. There is always at least one way through.',
  category: 'dodge',
  inputs: ['tap'],
  rtBase: 420,
  accent: ACCENT,
  tall: { spread: 0 },
  burst: 'dot',
  Component: LaneDodge,
});
