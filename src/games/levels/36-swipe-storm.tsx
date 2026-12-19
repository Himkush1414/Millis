/**
 * Level 36 — Swipe Storm. An arrow appears. SOLID arrow: swipe the way it points.
 * HOLLOW (outline) arrow: swipe the opposite way. Later, diagonals join in.
 */
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { swipeDirection } from '../kit/geometry';
import { ApproachRing, Backdrop, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#3DF5B5';
const HOLLOW = '#FF7CF2';
const CX = STAGE_W / 2;
const CY = 680;
const NAMES8 = ['right', 'up-right', 'up', 'up-left', 'left', 'down-left', 'down', 'down-right'];

interface Trial {
  id: number;
  dir8: number; // 0 = right, counter-clockwise in 45° steps
  hollow: boolean;
  dirs: 4 | 8;
  t0: number;
  win: number;
}

function SwipeStorm({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ tr: null as Trial | null, nextAt: api.firstEventAt, id: 0, start: null as null | (Point & { id: number; t: number; used: boolean }) }));
  const hollowRate = 0.3 + 0.3 * api.d.complexity;

  useTicker((t) => {
    const tr = sim.tr;
    if (!tr && t >= sim.nextAt && api.isActive()) {
      const eight = api.d.complexity >= 0.8 && api.rng.chance(0.35);
      const dirs: 4 | 8 = eight ? 8 : 4;
      const dir8 = eight ? api.rng.int(0, 7) : api.rng.int(0, 3) * 2;
      sim.tr = { id: ++sim.id, dir8, hollow: sim.id > 1 && api.rng.chance(hollowRate), dirs, t0: t, win: api.window() };
      api.sfx('cue', 0.6);
      rerender();
    } else if (tr && t > tr.t0 + tr.win + EXPIRY_GRACE_MS) {
      api.fail('Too slow to swipe', { x: CX, y: CY });
    }
  });

  const judge = (dx: number, dy: number, t: number) => {
    const tr = sim.tr;
    if (!tr) return;
    const want8 = tr.hollow ? (tr.dir8 + 4) % 8 : tr.dir8;
    const got8 = tr.dirs === 8 ? swipeDirection(dx, dy, 8) : swipeDirection(dx, dy, 4) * 2;
    if (got8 !== want8) {
      api.fail(tr.hollow && got8 === tr.dir8 ? 'Hollow arrow — swipe the OTHER way' : `Wrong way — wanted ${NAMES8[want8]}`, { x: CX, y: CY });
      return;
    }
    if (t > tr.t0 + tr.win) {
      api.fail('Right way, a bit late', { x: CX, y: CY }, Math.round(t - tr.t0 - tr.win));
      return;
    }
    sim.tr = null;
    sim.nextAt = t + api.gap(550);
    api.success(t - tr.t0, { x: CX, y: CY });
    rerender();
  };

  usePointer({
    down: (p) => {
      sim.start = { ...p, used: false };
    },
    move: (p) => {
      const s = sim.start;
      if (!s || s.used || s.id !== p.id || !sim.tr) return;
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      if (Math.hypot(dx, dy) < 80) return;
      s.used = true;
      judge(dx, dy, p.t);
    },
    up: () => {
      sim.start = null;
    },
  });

  const tr = sim.tr;
  return (
    <>
      <Backdrop motif="rays" color={ACCENT} />
      {tr ? (
        <>
          <ApproachRing key={`r${tr.id}`} x={CX} y={CY} size={360} t0={tr.t0} window={tr.win} color="rgba(255,255,255,0.35)" />
          <Sprite key={tr.id} x={CX} y={CY} size={340} t0={tr.t0} appear={90}>
            <Glyph shape="arrow" size={300} color={tr.hollow ? HOLLOW : ACCENT} outline={tr.hollow} strokeWidth={6} rotate={-tr.dir8 * 45} />
          </Sprite>
        </>
      ) : null}
      <StageText x={CX} y={1120} size={32} color="rgba(255,255,255,0.5)">solid → with it · hollow → against it</StageText>
    </>
  );
}

export default defineGame({
  id: 'swipe-storm',
  level: 36,
  title: 'Swipe Storm',
  rule: 'Swipe with solid arrows. Swipe against hollow ones.',
  hint: 'Swipe anywhere. A filled arrow means swipe the way it points; an outline arrow means swipe the opposite way. Diagonals appear later.',
  category: 'choice',
  inputs: ['swipe'],
  rtBase: 520,
  accent: ACCENT,
  Component: SwipeStorm,
});
