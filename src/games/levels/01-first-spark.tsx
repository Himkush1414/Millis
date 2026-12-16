/**
 * Level 1 — First Spark. Tap each spark before it fades.
 * The gentlest possible introduction: one target at a time, generous window,
 * an approach ring that shows exactly how long is left.
 */
import { useTicker, usePointer, useRerender, useSim } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist, spawnPoint } from '../kit/geometry';
import { ApproachRing, Backdrop, Orb, Sprite } from '../kit/primitives';
import { EXPIRY_GRACE_MS, type GameProps, type Point } from '../kit/types';

const ACCENT = '#5EF2FF';

interface Spark extends Point {
  id: number;
  t0: number;
  win: number;
  r: number;
}

function FirstSpark({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ spark: null as Spark | null, nextAt: api.firstEventAt, last: [] as Point[], id: 0 }));
  const r = 82 - 26 * api.d.complexity;

  useTicker((t) => {
    const s = sim.spark;
    if (!s && t >= sim.nextAt) {
      const p = spawnPoint(api.rng, sim.last, 260, r);
      sim.spark = { ...p, id: ++sim.id, t0: t, win: api.window(), r };
      sim.last = [p];
      api.sfx('cue', 0.7);
      rerender();
    } else if (s && t > s.t0 + s.win + EXPIRY_GRACE_MS) {
      api.fail('A spark faded away', s);
    }
  });

  usePointer({
    down: (p) => {
      const s = sim.spark;
      if (s && dist(p, s) <= s.r * 1.35) {
        if (p.t > s.t0 + s.win) {
          api.fail('Just a little too slow', s, Math.round(p.t - s.t0 - s.win));
          return;
        }
        sim.spark = null;
        sim.nextAt = p.t + api.gap(650);
        api.success(p.t - s.t0, s);
        rerender();
      } else if (s) {
        // Only a miss while a spark is showing counts; idle taps are harmless on level 1.
        api.fail('Tapped empty space', p);
      }
    },
  });

  const s = sim.spark;
  return (
    <>
      <Backdrop motif="dots" color={ACCENT} />
      {s && (
        <>
          <ApproachRing key={`ring${s.id}`} x={s.x} y={s.y} size={s.r * 2} t0={s.t0} window={s.win} color={ACCENT} />
          <Sprite key={s.id} x={s.x} y={s.y} size={s.r * 2.4} t0={s.t0}>
            <Orb size={s.r * 2} color={ACCENT} />
          </Sprite>
        </>
      )}
    </>
  );
}

export default defineGame({
  id: 'first-spark',
  level: 1,
  title: 'First Spark',
  rule: 'Tap each spark before it fades.',
  hint: 'A ring closes in on every spark — tap before it touches. Take your time, this one is a warm hello.',
  category: 'tap',
  inputs: ['tap'],
  rtBase: 240,
  accent: ACCENT,
  Component: FirstSpark,
});
