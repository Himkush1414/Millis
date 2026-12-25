/**
 * Level 20 — Gravity Flip. You run along the floor or the ceiling of a corridor.
 * Spikes slide in from the right; tap to flip gravity and dodge to the other side.
 * Every spike passed counts. Spikes are always far enough apart to be dodgeable.
 */
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Mover } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFA8D8';
const FLOOR = 980;
const CEIL = 420;
const PX = 230;
const PR = 46;
const SPAWN_X = STAGE_W + 80;
const SPIKE_W = 90;
const FLIP_MS = 140;

interface Spike {
  id: number;
  t0: number;
  side: 'floor' | 'ceil';
  passed: boolean;
  /** Flipped away from this spike at the last moment. */
  close?: boolean;
}

function SpikeView({ s, v }: { s: Spike; v: number }) {
  const clock = useClock();
  const t0 = s.t0; // capture the number, not the spike: captured objects are frozen on native
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: SPAWN_X - (clock.value - t0) * v - SPIKE_W / 2 }] }));
  const y = s.side === 'floor' ? FLOOR + PR - 110 : CEIL - PR;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: y, width: SPIKE_W, height: 110 }, st]}>
      <Svg width={SPIKE_W} height={110} viewBox="0 0 90 110">
        <Path d={s.side === 'floor' ? 'M0 110 L22 20 L45 110 L68 0 L90 110 Z' : 'M0 0 L22 90 L45 0 L68 110 L90 0 Z'} fill="#FF5D73" stroke="#FFC2CC" strokeWidth={5} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

function GravityFlip({ api }: GameProps) {
  const rerender = useRerender();
  const travel = api.window(330) + 180;
  const v = (SPAWN_X - PX) / travel;
  const sim = useSim(() => ({ spikes: [] as Spike[], nextAt: api.firstEventAt + 300, id: 0, side: 'floor' as 'floor' | 'ceil', flipAt: -1000, spawned: 0 }));
  const pairRate = 0.15 + 0.45 * api.d.complexity;

  const yAt = (t: number) => {
    const to = sim.side === 'floor' ? FLOOR : CEIL;
    const from = sim.side === 'floor' ? CEIL : FLOOR;
    const k = Math.min(1, Math.max(0, (t - sim.flipAt) / FLIP_MS));
    return from + (to - from) * k;
  };
  const xOf = (s: Spike, t: number) => SPAWN_X - (t - s.t0) * v;

  useTicker((t) => {
    for (const s of sim.spikes) {
      if (s.passed) continue;
      const x = xOf(s, t);
      const front = PX + PR + SPIKE_W / 2;
      const overlapping = x < front && x > PX - PR - SPIKE_W / 2;
      const surfaceY = s.side === 'floor' ? FLOOR : CEIL;
      if (overlapping && Math.abs(yAt(t) - surfaceY) < 120 && (front - x) / v > EXPIRY_GRACE_MS) {
        api.fail('Ran into a spike', { x: PX, y: surfaceY });
        return;
      }
      if (x <= PX - PR - SPIKE_W / 2) {
        s.passed = true;
        api.success(undefined, { x: PX, y: surfaceY === FLOOR ? FLOOR - 140 : CEIL + 140 }, s.close);
      }
    }
    const before = sim.spikes.length;
    sim.spikes = sim.spikes.filter((s) => xOf(s, t) > -200);
    let changed = before !== sim.spikes.length;
    if (api.isActive() && t >= sim.nextAt && sim.spawned < api.target + 4) {
      // the very first spike is always on your side, so you learn the flip immediately
      const side: Spike['side'] = sim.spawned === 0 ? 'floor' : api.rng.chance(0.5) ? 'floor' : 'ceil';
      sim.spikes.push({ id: ++sim.id, t0: t, side, passed: false });
      sim.spawned++;
      const paired = api.rng.chance(pairRate);
      // a quick opposite spike right after forces a double flip; spacing always leaves time for it
      const minSpace = (2 * PR + SPIKE_W) / v + FLIP_MS + api.window(170);
      sim.nextAt = t + (paired ? minSpace : Math.max(minSpace, api.gap(1100)));
      changed = true;
    }
    if (changed) rerender();
  });

  usePointer({
    down: (p) => {
      const cur = yAt(p.t);
      const ahead = sim.spikes.find((s) => !s.passed && s.side === sim.side);
      if (ahead) ahead.close = (xOf(ahead, p.t) - PX - PR - SPIKE_W / 2) / v < FLIP_MS + 130;
      sim.side = sim.side === 'floor' ? 'ceil' : 'floor';
      // start the flip from wherever we are (supports flipping mid-flip)
      const to = sim.side === 'floor' ? FLOOR : CEIL;
      const from = sim.side === 'floor' ? CEIL : FLOOR;
      const k = (cur - from) / (to - from);
      sim.flipAt = p.t - k * FLIP_MS;
      api.sfx('cue', 0.35, sim.side === 'floor' ? 0.8 : 1.2);
      rerender();
    },
  });

  const side = sim.side;
  const flipAt = sim.flipAt;
  const pos = (t: number): [number, number] => {
    'worklet';
    const to = side === 'floor' ? FLOOR : CEIL;
    const from = side === 'floor' ? CEIL : FLOOR;
    const k = Math.min(1, Math.max(0, (t - flipAt) / FLIP_MS));
    return [PX, from + (to - from) * k];
  };
  const rot = (t: number): number => {
    'worklet';
    const k = Math.min(1, Math.max(0, (t - flipAt) / FLIP_MS));
    return side === 'floor' ? Math.PI * (1 - k) : Math.PI * k;
  };

  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: FLOOR + PR, width: STAGE_W, height: 10, backgroundColor: ACCENT, opacity: 0.7 }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: CEIL - PR - 10, width: STAGE_W, height: 10, backgroundColor: ACCENT, opacity: 0.7 }} />
      {sim.spikes.map((s) => (
        <SpikeView key={s.id} s={s} v={v} />
      ))}
      <Mover pos={pos} rotate={rot} size={PR * 2.8}>
        <Svg width={PR * 2.4} height={PR * 2.4} viewBox="0 0 100 100">
          <Path d="M10 90 L50 8 L90 90 Z" fill="#FFD94A" stroke="#FFF6D0" strokeWidth={5} strokeLinejoin="round" />
          <Path d="M50 8 L90 90 H50 Z" fill="#C98A14" opacity={0.55} />
          <Path d="M50 34 L68 74 H32 Z" fill="#FFF8DC" />
        </Svg>
      </Mover>
    </>
  );
}

export default defineGame({
  id: 'gravity-flip',
  level: 20,
  title: 'Gravity Flip',
  verb: 'Flip',
  rule: 'Tap to flip gravity and dodge the spikes.',
  hint: 'Floor to ceiling and back. Some spikes come in pairs and need a double flip.',
  category: 'dodge',
  inputs: ['tap'],
  rtBase: 330,
  accent: ACCENT,
  tall: { area: [900, 280, 1120] },
  burst: 'dot',
  Component: GravityFlip,
});
