/**
 * Level 28 — Pattern Flash. Some cells of the grid flash briefly. Then tap every one of
 * them (any order) before the bar runs out. Tapping a cell that never lit ends the run.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, DrainBar, Glyph, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFD45E';
const GRID = 720;
const TOP = 330;

interface Round {
  id: number;
  n: number;
  cells: number[];
  showAt: number;
  hideAt: number;
  win: number;
  found: number[];
}

const center = (i: number, n: number): Point => {
  const c = GRID / n;
  return { x: (STAGE_W - GRID) / 2 + c * (i % n) + c / 2, y: TOP + c * Math.floor(i / n) + c / 2 };
};

function PatternFlash({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ r: null as Round | null, nextAt: api.firstEventAt, id: 0, phase: 'idle' as 'idle' | 'show' | 'recall' }));
  const n = api.d.complexity > 0.7 ? 5 : 4;
  const lit = Math.min(7, 3 + Math.round(api.d.complexity * 4));
  const showMs = 380 + 500 * api.d.pace;

  useTicker((t) => {
    const r = sim.r;
    if (!r && t >= sim.nextAt && api.isActive()) {
      const cells = api.rng.shuffle(Array.from({ length: n * n }, (_, i) => i)).slice(0, lit);
      const showAt = t + 300;
      sim.r = { id: ++sim.id, n, cells, showAt, hideAt: showAt + showMs, win: api.window(220 + lit * 190), found: [] };
      sim.phase = 'idle';
      rerender();
      return;
    }
    if (!r) return;
    if (sim.phase === 'idle' && t >= r.showAt) {
      sim.phase = 'show';
      api.sfx('cue', 0.7);
      rerender();
    } else if (sim.phase === 'show' && t >= r.hideAt) {
      sim.phase = 'recall';
      rerender();
    } else if (sim.phase === 'recall' && t > r.hideAt + r.win + EXPIRY_GRACE_MS) {
      api.fail(`Ran out of time — ${r.cells.length - r.found.length} left`, center(r.cells.find((c) => !r.found.includes(c)) ?? 0, r.n));
    }
  });

  usePointer({
    down: (p) => {
      const r = sim.r;
      if (!r || sim.phase !== 'recall') return; // taps during the flash are ignored
      const c = GRID / r.n;
      const cx = Math.floor((p.x - (STAGE_W - GRID) / 2) / c);
      const cy = Math.floor((p.y - TOP) / c);
      if (cx < 0 || cy < 0 || cx >= r.n || cy >= r.n) return;
      const i = cy * r.n + cx;
      if (r.found.includes(i)) return;
      if (!r.cells.includes(i)) {
        api.fail('That cell never lit up', center(i, r.n));
        return;
      }
      if (p.t > r.hideAt + r.win) {
        api.fail('Out of time', center(i, r.n), Math.round(p.t - r.hideAt - r.win));
        return;
      }
      r.found.push(i);
      if (r.found.length === r.cells.length) {
        sim.r = null;
        sim.nextAt = p.t + api.gap(800);
        api.callout('Perfect recall', 'good');
        api.success(undefined, center(i, r.n));
      } else {
        api.sfx('ok', 0.4, 1 + 0.07 * r.found.length);
      }
      rerender();
    },
  });

  const r = sim.r;
  const cell = GRID / n;
  return (
    <>
      <Backdrop motif="grid" color={ACCENT} />
      <StageText x={STAGE_W / 2} y={230} size={36} color={sim.phase === 'recall' ? ACCENT : 'rgba(255,255,255,0.55)'}>
        {sim.phase === 'show' ? 'memorise…' : sim.phase === 'recall' ? 'tap them all' : ''}
      </StageText>
      {Array.from({ length: n * n }, (_, i) => {
        const c = center(i, n);
        const on = !!r && sim.phase === 'show' && r.cells.includes(i);
        const found = !!r && r.found.includes(i);
        return (
          <View key={i} pointerEvents="none" style={{ position: 'absolute', left: c.x - cell / 2 + 7, top: c.y - cell / 2 + 7, width: cell - 14, height: cell - 14, borderRadius: 18, borderWidth: 3, borderColor: on || found ? ACCENT : 'rgba(255,255,255,0.14)', backgroundColor: on ? ACCENT : found ? 'rgba(255,212,94,0.25)' : 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center' }}>
            {on ? <Glyph shape="star" size={cell * 0.45} color="#3A2A00" /> : found ? <Glyph shape="ring" size={cell * 0.4} color={ACCENT} /> : null}
          </View>
        );
      })}
      {r && sim.phase === 'recall' ? <DrainBar key={`d${r.id}`} x={STAGE_W / 2} y={TOP + GRID + 60} width={GRID} t0={r.hideAt} dur={r.win} color={ACCENT} /> : null}
    </>
  );
}

export default defineGame({
  id: 'pattern-flash',
  level: 28,
  title: 'Pattern Flash',
  rule: 'Memorise the flashed cells, then tap them all.',
  hint: 'A few cells flash with a star. When they go dark, tap every one of them in any order. Tapping a cell that never lit ends the run.',
  category: 'memory',
  inputs: ['tap'],
  rtBase: 400,
  targetScale: 0.45,
  accent: ACCENT,
  Component: PatternFlash,
});
