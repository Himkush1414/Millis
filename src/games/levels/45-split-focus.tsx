/**
 * Level 45 — Split Focus. Two games at once. LEFT half: tap on GO (●), never on STOP (⯃).
 * RIGHT half: tap every spark before it fades. Both sides run on their own clocks.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { dist } from '../kit/geometry';
import { ApproachRing, Glyph, Orb, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps, type Point } from '../kit/types';

const GO = '#7CF29A';
const STOP = '#FF5D73';
const SPARK = '#FFE066';
const HALF = STAGE_W / 2;
const SIG_AT = { x: HALF / 2, y: 700 };
const R = 60;

interface Signal {
  id: number;
  go: boolean;
  t0: number;
  win: number;
}
interface Spark extends Point {
  id: number;
  t0: number;
  win: number;
}

function SplitFocus({ api }: GameProps) {
  const rerender = useRerender();
  const SIG = { x: SIG_AT.x, y: SIG_AT.y + api.extra / 2 };
  const sim = useSim(() => ({ sig: null as Signal | null, sigNext: api.firstEventAt + 300, spark: null as Spark | null, sparkNext: api.firstEventAt + 900, id: 0, sigs: 0 }));
  const stopRate = 0.3 + 0.15 * api.d.complexity;

  useTicker((t) => {
    if (!api.isActive()) return;
    const s = sim.sig;
    if (!s && t >= sim.sigNext) {
      sim.sig = { id: ++sim.id, go: sim.sigs++ === 0 || !api.rng.chance(stopRate), t0: t, win: api.window() };
      api.sfx('cue', 0.5, 0.9);
      rerender();
    } else if (s) {
      if (s.go && t > s.t0 + s.win + EXPIRY_GRACE_MS) {
        api.fail('Left side: missed a GO', SIG);
        return;
      }
      if (!s.go && t > s.t0 + s.win) {
        sim.sig = null;
        sim.sigNext = t + api.gap(1200);
        rerender();
      }
    }
    const k = sim.spark;
    if (!k && t >= sim.sparkNext) {
      const p = { x: api.rng.range(HALF + R + 30, STAGE_W - R - 40), y: api.rng.range(260 + R, STAGE_H + api.extra - 200 - R) };
      sim.spark = { ...p, id: ++sim.id, t0: t, win: api.window() };
      api.sfx('cue', 0.5, 1.3);
      rerender();
    } else if (k && t > k.t0 + k.win + EXPIRY_GRACE_MS) {
      api.fail('Right side: a spark faded', k);
    }
  });

  usePointer({
    down: (p) => {
      if (p.x < HALF) {
        const s = sim.sig;
        if (!s) return; // left side idle taps are harmless
        if (!s.go) {
          api.fail('Left side: that was STOP', SIG);
          return;
        }
        if (p.t > s.t0 + s.win) {
          api.fail('Left side: GO had ended', SIG, Math.round(p.t - s.t0 - s.win));
          return;
        }
        sim.sig = null;
        sim.sigNext = p.t + api.gap(1200);
        api.success(p.t - s.t0, SIG);
      } else {
        const k = sim.spark;
        if (!k || dist(p, k) > R * 1.5) return; // right side misses away from the spark are harmless
        if (p.t > k.t0 + k.win) {
          api.fail('Right side: spark just faded', k, Math.round(p.t - k.t0 - k.win));
          return;
        }
        sim.spark = null;
        sim.sparkNext = p.t + api.gap(1000);
        api.success(p.t - k.t0, k);
      }
      rerender();
    },
  });

  const s = sim.sig;
  const k = sim.spark;
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: HALF - 3, top: 160, width: 8, borderRadius: 4, height: STAGE_H + api.extra - 320, backgroundColor: 'rgba(255,255,255,0.7)' }} />
      <StageText x={HALF / 2} y={250} size={30} color="rgba(255,255,255,0.88)">GO / STOP</StageText>
      <StageText x={HALF * 1.5} y={250} size={30} color="rgba(255,255,255,0.88)">SPARKS</StageText>
      <View pointerEvents="none" style={{ position: 'absolute', left: SIG.x - 150, top: SIG.y - 150, width: 300, height: 300, borderRadius: 60, borderWidth: 12, borderColor: '#5A60B8', backgroundColor: '#1C1F54' }} />
      {s ? (
        <Sprite key={s.id} x={SIG.x} y={SIG.y} size={280} t0={s.t0} appear={90}>
          <Glyph shape={s.go ? 'circle' : 'octagon'} size={230} color={s.go ? GO : STOP} />
        </Sprite>
      ) : null}
      {s ? <StageText x={SIG.x} y={SIG.y + 220} size={50} color={s.go ? GO : STOP}>{s.go ? 'GO' : 'STOP'}</StageText> : null}
      {k ? (
        <>
          <ApproachRing key={`r${k.id}`} x={k.x} y={k.y} size={R * 2} t0={k.t0} window={k.win} color={SPARK} />
          <Sprite key={k.id} x={k.x} y={k.y} size={R * 2.4} t0={k.t0}>
            <Orb size={R * 2} color={SPARK} />
          </Sprite>
        </>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'split-focus',
  level: 45,
  title: 'Split Focus',
  verb: 'Watch both',
  rule: 'Left: tap on GO. Right: tap the sparks.',
  hint: 'Both at once, one hand each. And never tap STOP.',
  category: 'multi-touch',
  inputs: ['multi-touch', 'tap'],
  rtBase: 420,
  accent: SPARK,
  tall: { spread: 0.5 },
  burst: 'dot',
  Component: SplitFocus,
});
