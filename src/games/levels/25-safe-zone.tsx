/**
 * Level 25 — Safe Zone. Keep your finger inside the safe zone as it drifts and shrinks.
 * Some stretches it darts at four times the speed. Every second safely inside counts.
 * Starts when you touch the zone.
 */
import { useMemo } from 'react';
import Animated, { useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useClock, usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { PLAY } from '../kit/geometry';
import { buildPath, pathPoint, randomWaypoints } from '../kit/path';
import { Backdrop, StageText } from '../kit/primitives';
import { STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#7CF29A';
const R_START = 210;
const R_MIN = 105;
const TICK = 1000;

function radiusAt(t: number, total: number): number {
  'worklet';
  const k = Math.min(1, Math.max(0, t / total));
  return R_START - (R_START - R_MIN) * k;
}

function Zone({ pos, total, start, warn }: { pos: (t: number) => [number, number]; total: number; start: number; warn: SharedValue<number> }) {
  const clock = useClock();
  const st = useAnimatedStyle(() => {
    const [x, y] = pos(clock.value);
    const r = radiusAt(start < 0 ? 0 : clock.value - start, total);
    return {
      width: r * 2,
      height: r * 2,
      borderRadius: r,
      borderColor: warn.value > 0 ? '#FFB020' : ACCENT,
      transform: [{ translateX: x - r }, { translateY: y - r }],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, borderWidth: 8, backgroundColor: 'rgba(124,242,154,0.12)' }, st]} />;
}

function SafeZone({ api }: GameProps) {
  const rerender = useRerender();
  const warn = useSharedValue(0);
  const grace = Math.round(120 + 30 * api.d.factor);
  const total = api.target * TICK + 1500;
  const sim = useSim(() => {
    const pts = randomWaypoints(api.rng, api.target + 4, R_START, 240, { x: STAGE_W / 2, y: (PLAY.top + PLAY.bottom) / 2 });
    const speed = 150 * api.d.speed;
    const path = buildPath(pts, speed);
    // dart segments: the leg after a dart point runs 4x faster (indices, so edits don't shift them)
    for (let i = 2; i < path.ts.length - 1; i++) {
      if (!api.rng.chance(0.25 + 0.3 * api.d.complexity)) continue;
      const cut = ((path.ts[i + 1] as number) - (path.ts[i] as number)) * 0.75;
      for (let k = i + 1; k < path.ts.length; k++) path.ts[k] = (path.ts[k] as number) - cut;
    }
    return { path, start: -1, finger: null as null | (Point & { id: number }), offSince: -1, ticks: 0 };
  });
  const { xs, ys, ts } = sim.path;

  const pos = useMemo(() => {
    const start = sim.start;
    return (t: number): [number, number] => {
      'worklet';
      return pathPoint(xs, ys, ts, start < 0 ? 0 : t - start);
    };
  }, [xs, ys, ts, sim.start]);

  useTicker((t) => {
    if (sim.start < 0 || !api.isActive()) return;
    const local = t - sim.start;
    const [x, y] = pathPoint(xs, ys, ts, local);
    const r = radiusAt(local, total);
    const f = sim.finger;
    const inside = !!f && Math.hypot(f.x - x, f.y - y) <= r + 12;
    if (inside) {
      sim.offSince = -1;
      warn.value = 0;
    } else if (sim.offSince < 0) {
      sim.offSince = t;
      warn.value = 1;
    } else if (t - sim.offSince > grace) {
      api.fail(f ? 'Slipped out of the safe zone' : 'Lifted your finger', { x, y }, Math.round(t - sim.offSince - grace));
      return;
    }
    const ticks = Math.floor(local / TICK);
    if (ticks > sim.ticks) {
      sim.ticks = ticks;
      api.success(undefined, { x, y: y - r - 40 });
    }
  });

  usePointer({
    down: (p) => {
      if (sim.start < 0) {
        if (Math.hypot(p.x - (xs[0] as number), p.y - (ys[0] as number)) <= R_START) {
          sim.start = p.t + 300;
          sim.finger = { ...p };
          api.sfx('cue', 0.7);
          api.callout('Stay inside!', 'info');
          rerender();
        }
        return;
      }
      sim.finger = { ...p };
    },
    move: (p) => {
      if (sim.finger && sim.finger.id === p.id) sim.finger = { ...p };
    },
    up: (p) => {
      if (sim.finger && sim.finger.id === p.id) sim.finger = null;
    },
  });

  return (
    <>
      <Backdrop motif="grid" color={ACCENT} />
      <Zone pos={pos} total={total} start={sim.start} warn={warn} />
      {sim.start < 0 ? (
        <StageText x={STAGE_W / 2} y={(ys[0] as number) + R_START + 70} size={38} color={ACCENT}>
          Touch & hold inside the zone
        </StageText>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'safe-zone',
  level: 25,
  title: 'Safe Zone',
  rule: 'Keep your finger inside the shrinking safe zone.',
  hint: 'Hold inside the green zone. It drifts, shrinks and sometimes darts away fast. Every second inside counts. The rim turns amber if you slip.',
  category: 'track',
  inputs: ['drag'],
  rtBase: 280,
  accent: ACCENT,
  Component: SafeZone,
});
