/**
 * Level 10 — Word Clash (a shape Stroop task). A word names one shape while the FRAME around
 * it is another. Tap the button matching the FRAME. Reading is automatic; that's the clash.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, DrainBar, Glyph, SHAPE_NAMES, Sprite, StageText, type Shape } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFC24B';
const POOL: Shape[] = ['circle', 'square', 'triangle', 'star', 'diamond', 'hex', 'heart', 'cross'];
const CX = STAGE_W / 2;
const CY = 560;
const BTN_Y = 1070;
const BTN = 170;

interface Trial {
  id: number;
  frame: Shape;
  word: Shape;
  options: Shape[];
  t0: number;
  win: number;
}

const btnPos = (i: number, n: number): Point => ({ x: CX + (i - (n - 1) / 2) * (BTN + 28), y: BTN_Y });

function WordClash({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ trial: null as Trial | null, nextAt: api.firstEventAt, id: 0 }));
  const n = api.d.complexity > 0.3 ? 4 : 3;
  const congruent = Math.max(0.1, 0.3 - 0.3 * api.d.complexity);

  useTicker((t) => {
    const tr = sim.trial;
    if (!tr && t >= sim.nextAt && api.isActive()) {
      const frame = api.rng.pick(POOL);
      const word = api.rng.chance(congruent) ? frame : api.rng.pick(POOL.filter((s) => s !== frame));
      // the word's shape is (usually) among the options: that's the trap
      const rest = api.rng.shuffle(POOL.filter((s) => s !== frame && s !== word)).slice(0, n - (word === frame ? 1 : 2));
      const options = api.rng.shuffle([frame, ...(word === frame ? [] : [word]), ...rest]);
      sim.trial = { id: ++sim.id, frame, word, options, t0: t, win: api.window() };
      api.sfx('cue', 0.7);
      rerender();
    } else if (tr && t > tr.t0 + tr.win + EXPIRY_GRACE_MS) {
      api.fail(`Too slow — the frame was a ${SHAPE_NAMES[tr.frame].toLowerCase()}`, { x: CX, y: CY });
    }
  });

  usePointer({
    down: (p) => {
      const tr = sim.trial;
      if (!tr) return;
      const idx = tr.options.findIndex((_, i) => {
        const b = btnPos(i, tr.options.length);
        return Math.abs(p.x - b.x) < BTN / 2 + 12 && Math.abs(p.y - b.y) < BTN / 2 + 20;
      });
      if (idx < 0) return; // outside the buttons: harmless
      const at = btnPos(idx, tr.options.length);
      const choice = tr.options[idx] as Shape;
      if (choice !== tr.frame) {
        api.fail(choice === tr.word ? `You read the word — the frame was a ${SHAPE_NAMES[tr.frame].toLowerCase()}` : 'Wrong shape', at);
        return;
      }
      if (p.t > tr.t0 + tr.win) {
        api.fail('Right shape, a hair too late', at, Math.round(p.t - tr.t0 - tr.win));
        return;
      }
      sim.trial = null;
      sim.nextAt = p.t + api.gap(650);
      api.success(p.t - tr.t0, at);
      rerender();
    },
  });

  const tr = sim.trial;
  return (
    <>
      <Backdrop motif="grid" color={ACCENT} />
      <StageText x={CX} y={250} size={34} color="rgba(255,255,255,0.55)">TAP THE FRAME</StageText>
      {tr ? (
        <>
          <Sprite key={tr.id} x={CX} y={CY} size={520} t0={tr.t0} appear={150}>
            <Glyph shape={tr.frame} size={460} color={ACCENT} outline strokeWidth={5} />
            <View style={{ position: 'absolute' }}>
              <StageText x={0} y={14} width={400} size={64} color="#FFFFFF">{SHAPE_NAMES[tr.word]}</StageText>
            </View>
          </Sprite>
          <DrainBar key={`d${tr.id}`} x={CX} y={880} width={520} t0={tr.t0} dur={tr.win} color={ACCENT} />
          {tr.options.map((s, i) => {
            const b = btnPos(i, tr.options.length);
            return (
              <View key={`${tr.id}${s}`} style={{ position: 'absolute', left: b.x - BTN / 2, top: b.y - BTN / 2, width: BTN, height: BTN, borderRadius: 32, borderWidth: 3, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
                <Glyph shape={s} size={BTN * 0.62} color="#EAF6FF" />
              </View>
            );
          })}
        </>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'word-clash',
  level: 10,
  title: 'Word Clash',
  rule: 'Tap the shape of the FRAME, not the word.',
  hint: 'The word says one shape, the outline is another. Ignore the word — tap the button that matches the outline.',
  category: 'choice',
  inputs: ['tap'],
  rtBase: 560,
  accent: ACCENT,
  Component: WordClash,
});
