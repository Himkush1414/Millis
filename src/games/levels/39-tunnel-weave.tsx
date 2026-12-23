/**
 * Level 39 — Tunnel Weave. Steer your ship (it follows your finger sideways) through a
 * winding tunnel that scrolls toward you and slowly narrows. Touch a wall for longer than
 * the grace time, or lift, and it's over. Every second survived counts.
 */
import { useMemo } from 'react';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Path } from 'react-native-svg';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { clamp } from '../kit/geometry';
import { Mover, StageText } from '../kit/primitives';
import { STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FFB08A';
const WALL = '#B8456C';
const LIP = '#8E2F55';
const SHIP_Y = 1120;
const SHIP_R = 40;
const CHUNK = 1400;
/** Stretches overlap a little, so no hairline of water shows between them. */
const OVER = 20;
/** The reef walls reach past the stage so they meet the screen edge on tablets. */
const WIDE = 700;

function makeTunnel(seed: number, amp: number, w0: number, wMin: number, shrink: number) {
  const p1 = seed * 0.37;
  const p2 = seed * 1.13;
  const center = (w: number) => STAGE_W / 2 + amp * 0.62 * Math.sin(w / 340 + p1) + amp * 0.38 * Math.sin(w / 170 + p2);
  const width = (w: number) => Math.min(w0, Math.max(wMin, w0 - w * shrink));
  return { center, width };
}

/** One stretch of reef. The rim is its own open line, so no seam shows where stretches meet. */
interface Reef {
  walls: string;
  edge: string;
  lip: string;
}

function Chunk({ k, s0, v, start, d }: { k: number; s0: number; v: number; start: number; d: Reef }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const s = start < 0 ? s0 : s0 + Math.max(0, clock.value - start) * v;
    return { transform: [{ translateY: SHIP_Y - ((k + 1) * CHUNK - s) }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -WIDE, top: -OVER, width: STAGE_W + WIDE * 2, height: CHUNK + OVER * 2 }, st]}>
      <Svg width={STAGE_W + WIDE * 2} height={CHUNK + OVER * 2} viewBox={`${-WIDE} ${-OVER} ${STAGE_W + WIDE * 2} ${CHUNK + OVER * 2}`}>
        <Path d={d.walls} fill={WALL} />
        <Path d={d.lip} stroke={LIP} strokeWidth={30} fill="none" />
        <Path d={d.edge} stroke={ACCENT} strokeWidth={14} fill="none" />
      </Svg>
    </Animated.View>
  );
}

function TunnelWeave({ api }: GameProps) {
  const rerender = useRerender();
  const shipX = useSharedValue(STAGE_W / 2);
  const v = 0.3 * api.d.speed;
  const grace = Math.round(110 + 30 * api.d.factor);
  const sim = useSim(() => ({ tunnel: makeTunnel(api.rng.range(0, 100), 140 + 120 * api.d.complexity, 470, 230 - 40 * api.d.complexity, 0.012), start: -1, finger: -1, x: STAGE_W / 2, offSince: -1, ticks: 0, chunk: 0 }));
  const { tunnel } = sim;
  // world distance under the ship before the run starts: the tunnel mouth sits at the ship
  const s0 = 0;

  const paths = useMemo(() => {
    const cache = new Map<number, Reef>();
    return (k: number) => {
      const hit = cache.get(k);
      if (hit) return hit;
      const pts: [number, number, number][] = [];
      for (let y = -OVER; y <= CHUNK + OVER; y += 20) {
        const w = (k + 1) * CHUNK - y;
        const c = tunnel.center(w);
        const half = tunnel.width(w) / 2;
        pts.push([y, c - half, c + half]);
      }
      const line = (side: 1 | 2, dx = 0) => pts.map((p) => `${(p[side] + dx).toFixed(1)} ${p[0]}`).join(' L');
      const out: Reef = {
        walls: `M${-WIDE} ${-OVER} L${line(1)} L${-WIDE} ${CHUNK + OVER} Z M${STAGE_W + WIDE} ${-OVER} L${line(2)} L${STAGE_W + WIDE} ${CHUNK + OVER} Z`,
        edge: `M${line(1)} M${line(2)}`,
        lip: `M${line(1, -16)} M${line(2, 16)}`,
      };
      cache.set(k, out);
      return out;
    };
  }, [tunnel]);

  useTicker((t) => {
    if (sim.start < 0 || !api.isActive()) return;
    const s = s0 + Math.max(0, t - sim.start) * v;
    const c = tunnel.center(s);
    const half = tunnel.width(s) / 2;
    const touching = sim.finger < 0 || Math.abs(sim.x - c) > half - SHIP_R;
    if (!touching) sim.offSince = -1;
    else if (sim.offSince < 0) sim.offSince = t;
    else if (t - sim.offSince > grace) {
      api.fail(sim.finger < 0 ? 'Lifted your finger' : 'Scraped the tunnel wall', { x: sim.x, y: SHIP_Y }, Math.round(t - sim.offSince - grace));
      return;
    }
    const ticks = Math.floor((t - sim.start) / 1000);
    if (ticks > sim.ticks) {
      sim.ticks = ticks;
      api.success(undefined, { x: sim.x, y: SHIP_Y - 140 });
    }
    const chunk = Math.floor(s / CHUNK);
    if (chunk !== sim.chunk) {
      sim.chunk = chunk;
      rerender();
    }
  });

  usePointer({
    down: (p) => {
      sim.finger = p.id;
      sim.x = clamp(p.x, 40, STAGE_W - 40);
      shipX.value = sim.x;
      if (sim.start < 0) {
        sim.start = p.t + 400;
        api.callout('Weave!', 'info');
        api.sfx('cue', 0.7);
        rerender();
      }
    },
    move: (p) => {
      if (p.id !== sim.finger) return;
      sim.x = clamp(p.x, 40, STAGE_W - 40);
      shipX.value = sim.x;
    },
    up: (p) => {
      if (p.id === sim.finger) sim.finger = -1;
    },
  });

  const pos = (): [number, number] => {
    'worklet';
    return [shipX.value, SHIP_Y];
  };
  const visible = [sim.chunk - 1, sim.chunk, sim.chunk + 1];
  return (
    <>
      {visible.map((k) => (
        <Chunk key={k} k={k} s0={s0} v={v} start={sim.start} d={paths(k)} />
      ))}
      <Mover pos={pos} size={SHIP_R * 3}>
        <Svg width={SHIP_R * 3} height={SHIP_R * 3} viewBox="0 0 100 100">
          <Path d="M50 4 L80 80 L50 64 L20 80 Z" fill="#F2FBFF" stroke={ACCENT} strokeWidth={5} strokeLinejoin="round" />
        </Svg>
      </Mover>
      {sim.start < 0 ? (
        <StageText x={STAGE_W / 2} y={SHIP_Y - 200} size={38} color={ACCENT}>
          Touch and slide to steer
        </StageText>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'tunnel-weave',
  level: 39,
  title: 'Tunnel Weave',
  verb: 'Steer',
  rule: 'Steer through the winding tunnel.',
  hint: 'Touch to start, then slide. The ship follows your finger. A brief scrape is forgiven.',
  category: 'track',
  inputs: ['drag'],
  rtBase: 280,
  accent: ACCENT,
  tall: { area: [900, 450, 1230] },
  burst: 'bubble',
  Component: TunnelWeave,
});
