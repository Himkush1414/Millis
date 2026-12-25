/**
 * Level 31 — Dual Lanes. Two ships, two halves, two lanes each. Tap a half to switch that
 * half's ship to its other lane. Walls fall independently on each side. Both must survive.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path, Rect } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Mover, INK } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#7CE0FF';
const HOT = '#FF7CF2';
const LANE_W = STAGE_W / 4;
const laneX = (l: number) => LANE_W * l + LANE_W / 2;
const SHIP_Y = 1160;
const SPAWN_Y = 120;
const WALL_H = 64;
const HIT = WALL_H / 2 + 42;
const CLOSE_MS = 150;

interface Wave {
  id: number;
  half: 0 | 1;
  lane: number; // absolute lane 0..3
  t0: number;
  passed: boolean;
  /** The ship left this wall's lane at the last moment. */
  close?: boolean;
}

function WallView({ w, v }: { w: Wave; v: number }) {
  const clock = useClock();
  const t0 = w.t0; // capture the number, not the wave: captured objects are frozen on native
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: SPAWN_Y - WALL_H / 2 + (clock.value - t0) * v }] }));
  const c = w.half === 0 ? ACCENT : HOT;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: LANE_W * w.lane + 6, top: 0, width: LANE_W - 12, height: WALL_H + 14 }, st]}>
      <Svg width={LANE_W - 12} height={WALL_H + 14} viewBox={`0 0 ${LANE_W - 12} ${WALL_H + 14}`}>
        <Rect y={14} width={LANE_W - 12} height={WALL_H} rx={18} fill={INK} />
        <Rect width={LANE_W - 12} height={WALL_H} rx={18} fill={c} />
        {[0, 1, 2, 3].map((k) => (
          <Path key={k} d={`M${k * 54 + 8} ${WALL_H}L${k * 54 + 34} 0H${k * 54 + 58}L${k * 54 + 32} ${WALL_H}Z`} fill={INK} opacity={0.75} />
        ))}
        <Rect x={16} y={6} width={LANE_W - 44} height={7} rx={3.5} fill="#FFFFFF" opacity={0.6} />
      </Svg>
    </Animated.View>
  );
}

function ShipArt({ color }: { color: string }) {
  return (
    <Svg width={180} height={180} viewBox="0 0 100 100">
      <Path d="M42 74L50 97L58 74Z" fill="#FFC53D" />
      <Path d="M50 12L82 70Q84 80 74 78L50 72L26 78Q16 80 18 70Z" fill={INK} />
      <Path d="M50 6L82 64Q84 74 74 72L50 66L26 72Q16 74 18 64Z" fill="#F4F6FF" />
      <Path d="M18 64Q16 74 26 72L36 69.5L40 25ZM82 64Q84 74 74 72L64 69.5L60 25Z" fill={color} />
      <Path d="M50 24Q58 36 57 48Q50 53 43 48Q42 36 50 24Z" fill="#2B3A8C" />
    </Svg>
  );
}

function DualLanes({ api }: GameProps) {
  const rerender = useRerender();
  const floorY = SHIP_Y + api.extra * 0.85; // a taller screen is a longer run-up, in the same time
  const fall = api.window(470) + 380;
  const v = (floorY - SPAWN_Y) / fall;
  const sim = useSim(() => ({
    waves: [] as Wave[],
    next: [api.firstEventAt, api.firstEventAt + 500] as number[],
    id: 0,
    lane: [0, 3] as number[],
    from: [0, 3] as number[],
    moveT: [-1000, -1000] as number[],
  }));

  const yOf = (w: Wave, t: number) => SPAWN_Y + (t - w.t0) * v;

  useTicker((t) => {
    for (const w of sim.waves) {
      if (w.passed) continue;
      const y = yOf(w, t);
      const depth = y - (floorY - HIT);
      if (depth > 0 && y < floorY + HIT && sim.lane[w.half] === w.lane && depth / v > EXPIRY_GRACE_MS) {
        api.fail(w.half === 0 ? 'Left ship hit a wall' : 'Right ship hit a wall', { x: laneX(w.lane), y: floorY });
        return;
      }
      if (y >= floorY + HIT) {
        w.passed = true;
        api.success(undefined, { x: laneX(sim.lane[w.half] as number), y: floorY - 120 }, w.close);
      }
    }
    const before = sim.waves.length;
    sim.waves = sim.waves.filter((w) => yOf(w, t) < 1500 + api.extra);
    let changed = before !== sim.waves.length;
    if (api.isActive()) {
      for (const h of [0, 1] as const) {
        if (t < (sim.next[h] as number)) continue;
        const lane = h * 2 + api.rng.int(0, 1);
        sim.waves.push({ id: ++sim.id, half: h, lane, t0: t, passed: false });
        // each half has its own rhythm; spacing always leaves time for a switch
        sim.next[h] = t + Math.max(fall * 0.42, api.gap(1500));
        changed = true;
      }
    }
    if (changed) rerender();
  });

  usePointer({
    down: (p) => {
      const h = p.x < STAGE_W / 2 ? 0 : 1;
      const cur = sim.lane[h] as number;
      const to = cur === h * 2 ? h * 2 + 1 : h * 2;
      const blocking = sim.waves.find((w) => !w.passed && w.lane === to && Math.abs(yOf(w, p.t) - floorY) < HIT);
      const escaped = sim.waves.find((w) => !w.passed && w.lane === cur);
      if (escaped) escaped.close = (floorY - HIT - yOf(escaped, p.t)) / v < CLOSE_MS;
      sim.from[h] = cur;
      sim.lane[h] = to;
      sim.moveT[h] = p.t;
      if (blocking) {
        api.fail('Switched straight into a wall', { x: laneX(to), y: floorY });
        return;
      }
      api.sfx('cue', 0.3, h === 0 ? 1.4 : 1.6);
      rerender();
    },
  });

  const mk = (h: 0 | 1) => {
    const from = laneX(sim.from[h] as number);
    const to = laneX(sim.lane[h] as number);
    const mt = sim.moveT[h] as number;
    return (t: number): [number, number] => {
      'worklet';
      const k = Math.min(1, Math.max(0, (t - mt) / 80));
      return [from + (to - from) * k, floorY];
    };
  };

  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: STAGE_W / 2 - 11, top: -900, width: 22, height: 3200, backgroundColor: '#F4F6FF', borderRightWidth: 8, borderRightColor: '#A9AEDC' }} />
      {sim.waves.map((w) => (
        <WallView key={w.id} w={w} v={v} />
      ))}
      <Mover pos={mk(0)} size={180}>
        <ShipArt color={ACCENT} />
      </Mover>
      <Mover pos={mk(1)} size={180}>
        <ShipArt color={HOT} />
      </Mover>
    </>
  );
}

export default defineGame({
  id: 'dual-lanes',
  level: 31,
  title: 'Dual Lanes',
  verb: 'Dodge twice',
  rule: 'Two ships. Tap a side to switch its lane.',
  hint: 'Left thumb for the left ship, right thumb for the right one. Keep both alive.',
  category: 'multi-touch',
  inputs: ['multi-touch', 'tap'],
  rtBase: 470,
  targetScale: 1.6,
  accent: ACCENT,
  tall: { spread: 0 },
  burst: 'drop',
  Component: DualLanes,
});
