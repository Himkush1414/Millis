/**
 * Level 24 — Shape Shift. The morphing crystal cycles through shapes. The target is shown
 * above. Tap the instant the crystal becomes the target — tapping any other shape fails,
 * and so does letting the target pass. Look-alike shapes appear as decoys.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Glyph, SHAPE_NAMES, Sprite, StageText, type Shape } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#E9B8FF';
const GOLD = '#FFD45E';
const CX = STAGE_W / 2;
const CY = 760;
const POOL: Shape[] = ['circle', 'square', 'triangle', 'star', 'diamond', 'hex', 'heart', 'cross', 'moon', 'bolt'];
const NEAR: Partial<Record<Shape, Shape[]>> = {
  star: ['spike'],
  hex: ['octagon'],
  square: ['diamond'],
  circle: ['octagon', 'ring'],
  diamond: ['square'],
  moon: ['drop'],
  cross: ['plus'],
  heart: ['drop'],
};

interface Step {
  shape: Shape;
  at: number;
  dur: number;
  target: boolean;
}

function ShapeShift({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ target: 'star' as Shape, steps: [] as Step[], idx: -1, nextAt: api.firstEventAt, round: 0 }));
  const stepMs = 420 * api.d.pace + 140;

  const planRound = (t: number) => {
    const target = api.rng.pick(POOL);
    const decoys = NEAR[target] ?? [];
    const pre = api.rng.int(2, 5);
    const steps: Step[] = [];
    let at = t + 700;
    let prev: Shape | null = null;
    for (let i = 0; i < pre; i++) {
      let s: Shape;
      do {
        s = decoys.length && api.rng.chance(0.3 + 0.4 * api.d.complexity) ? api.rng.pick(decoys) : api.rng.pick(POOL.filter((x) => x !== target));
      } while (s === prev);
      steps.push({ shape: s, at, dur: stepMs, target: false });
      prev = s;
      at += stepMs;
    }
    const win = api.window();
    steps.push({ shape: target, at, dur: win, target: true });
    sim.target = target;
    sim.steps = steps;
    sim.idx = -1;
    sim.round++;
  };

  useTicker((t) => {
    if (sim.steps.length === 0) {
      if (t >= sim.nextAt && api.isActive()) {
        planRound(t);
        api.sfx('cue', 0.5, 0.9);
        rerender();
      }
      return;
    }
    let i = sim.idx;
    while (i + 1 < sim.steps.length && t >= (sim.steps[i + 1] as Step).at) i++;
    if (i !== sim.idx) {
      sim.idx = i;
      const s = sim.steps[i] as Step;
      // identical tick for every shape: the decision must come from the shape itself
      if (s) api.sfx('cue', 0.35, 1);
      rerender();
    }
    const last = sim.steps[sim.steps.length - 1] as Step;
    if (t > last.at + last.dur + EXPIRY_GRACE_MS) api.fail(`The ${SHAPE_NAMES[sim.target].toLowerCase()} came and went`, { x: CX, y: CY });
  });

  usePointer({
    down: (p) => {
      if (sim.steps.length === 0) return;
      // judge by the shape on screen at the moment of the touch
      let cur: Step | undefined;
      for (const s of sim.steps) if (p.t >= s.at) cur = s;
      if (!cur) return; // before the first shape: harmless
      if (!cur.target) {
        api.fail(`That was a ${SHAPE_NAMES[cur.shape].toLowerCase()}`, { x: CX, y: CY });
        return;
      }
      if (p.t > cur.at + cur.dur) {
        api.fail('Just after it changed back', { x: CX, y: CY }, Math.round(p.t - cur.at - cur.dur));
        return;
      }
      api.success(p.t - cur.at, { x: CX, y: CY });
      sim.steps = [];
      sim.nextAt = p.t + api.gap(500);
      rerender();
    },
  });

  const cur = sim.idx >= 0 ? sim.steps[sim.idx] : undefined;
  return (
    <>
      <Backdrop motif="hex" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - 110, top: 210, width: 220, height: 220, borderRadius: 30, borderWidth: 4, borderColor: GOLD, backgroundColor: 'rgba(255,212,94,0.08)', alignItems: 'center', justifyContent: 'center' }}>
        <Glyph shape={sim.target} size={140} color={GOLD} />
      </View>
      <StageText x={CX} y={470} size={30} color={GOLD}>{`TARGET · ${SHAPE_NAMES[sim.target]}`}</StageText>
      {cur ? (
        <Sprite key={`${sim.round}-${sim.idx}`} x={CX} y={CY} size={420} t0={cur.at} appear={90}>
          <Glyph shape={cur.shape} size={360} color={ACCENT} />
        </Sprite>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'shape-shift',
  level: 24,
  title: 'Shape Shift',
  rule: 'Tap the instant it becomes the target shape.',
  hint: 'The crystal keeps changing shape. Tap only when it matches the gold target. Watch for look-alikes.',
  category: 'timing',
  inputs: ['tap'],
  rtBase: 330,
  accent: ACCENT,
  Component: ShapeShift,
});
