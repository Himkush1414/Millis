/**
 * Level 14 — Mirror Tap. A spark appears on one side of the mirror line.
 * Tap where its reflection would be. Tapping the spark itself is the classic trap.
 * Later, the mirror can turn horizontal.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { PLAY, dist } from '../kit/geometry';
import { ApproachRing, Backdrop, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#9EE8FF';
const R = 70;
const MID_X = STAGE_W / 2;
const MID_Y = (PLAY.top + PLAY.bottom) / 2;

interface Spark extends Point {
  id: number;
  t0: number;
  win: number;
  axis: 'v' | 'h';
}

const mirrorOf = (s: Spark): Point => (s.axis === 'v' ? { x: 2 * MID_X - s.x, y: s.y } : { x: s.x, y: 2 * MID_Y - s.y });

function Mirror({ axis }: { axis: 'v' | 'h' }) {
  return axis === 'v' ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: MID_X - 4, top: PLAY.top - 40, width: 8, height: PLAY.bottom - PLAY.top + 80, borderRadius: 4, backgroundColor: 'rgba(158,232,255,0.55)' }} />
  ) : (
    <View pointerEvents="none" style={{ position: 'absolute', left: PLAY.left - 40, top: MID_Y - 4, width: PLAY.right - PLAY.left + 80, height: 8, borderRadius: 4, backgroundColor: 'rgba(158,232,255,0.55)' }} />
  );
}

function MirrorTap({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ spark: null as Spark | null, nextAt: api.firstEventAt, id: 0, axis: 'v' as 'v' | 'h' }));
  const flipRate = 0.15 + 0.5 * api.d.complexity;

  useTicker((t) => {
    const s = sim.spark;
    if (!s && t >= sim.nextAt && api.isActive()) {
      // switch the mirror between sparks only, so a change is always visible beforehand
      let axis = sim.axis;
      if (sim.id >= 2 && api.rng.chance(flipRate)) axis = axis === 'v' ? 'h' : 'v';
      const minOff = 150;
      const p =
        axis === 'v'
          ? { x: api.rng.chance(0.5) ? api.rng.range(PLAY.left + R, MID_X - minOff) : api.rng.range(MID_X + minOff, PLAY.right - R), y: api.rng.range(PLAY.top + R, PLAY.bottom - R) }
          : { x: api.rng.range(PLAY.left + R, PLAY.right - R), y: api.rng.chance(0.5) ? api.rng.range(PLAY.top + R, MID_Y - minOff) : api.rng.range(MID_Y + minOff, PLAY.bottom - R) };
      if (axis !== sim.axis) {
        sim.axis = axis;
        api.callout(axis === 'v' ? 'Mirror: vertical' : 'Mirror: horizontal', 'info');
        sim.nextAt = t + 650; // give the new mirror a beat to be seen
        rerender();
        return;
      }
      sim.spark = { ...p, id: ++sim.id, t0: t, win: api.window(), axis };
      api.sfx('cue', 0.7);
      rerender();
    } else if (s && t > s.t0 + s.win + EXPIRY_GRACE_MS) {
      api.fail('The reflection faded', mirrorOf(s));
    }
  });

  usePointer({
    down: (p) => {
      const s = sim.spark;
      if (!s) return;
      const m = mirrorOf(s);
      if (dist(p, s) <= R * 1.3) {
        api.fail('You tapped the spark — tap its reflection', s);
        return;
      }
      if (dist(p, m) > R * 1.6) {
        api.fail('Not quite the mirror spot', m);
        return;
      }
      if (p.t > s.t0 + s.win) {
        api.fail('Right spot, a little late', m, Math.round(p.t - s.t0 - s.win));
        return;
      }
      sim.spark = null;
      sim.nextAt = p.t + api.gap(700);
      api.success(p.t - s.t0, m);
      rerender();
    },
  });

  const s = sim.spark;
  return (
    <>
      <Backdrop motif="grid" color={ACCENT} />
      <Mirror axis={sim.axis} />
      {s ? (
        <>
          <Sprite key={s.id} x={s.x} y={s.y} size={R * 2.4} t0={s.t0}>
            <Glyph shape="star" size={R * 2} color={ACCENT} />
          </Sprite>
          {/* the reflection's ring closes on the empty mirror spot: shows the time, not the place */}
          <ApproachRing key={`r${s.id}`} x={s.x} y={s.y} size={R * 2} t0={s.t0} window={s.win} color="rgba(158,232,255,0.6)" />
        </>
      ) : null}
      <StageText x={STAGE_W / 2} y={STAGE_H - 70} size={30} color="rgba(255,255,255,0.45)">tap the reflection, not the star</StageText>
    </>
  );
}

export default defineGame({
  id: 'mirror-tap',
  level: 14,
  title: 'Mirror Tap',
  rule: "Tap where the spark's mirror twin would be.",
  hint: 'Picture the reflection across the glowing mirror line and tap there. Touching the star itself is the trap. The mirror may turn sideways.',
  category: 'choice',
  inputs: ['tap'],
  rtBase: 520,
  accent: ACCENT,
  Component: MirrorTap,
});
