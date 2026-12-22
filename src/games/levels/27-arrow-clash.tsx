/**
 * Level 27 — Arrow Clash (the Simon effect). An arrow appears on the left or right.
 * Tap the side it POINTS to — not the side it sits on. Two big halves are the buttons.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, Glyph, Sprite, StageText } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps } from '../kit/types';

const ACCENT = '#FF7AC8';
const CY = 640;

interface Trial {
  id: number;
  side: 'L' | 'R'; // where it appears
  dir: 'L' | 'R'; // where it points
  t0: number;
  win: number;
}

function ArrowClash({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ tr: null as Trial | null, nextAt: api.firstEventAt, id: 0 }));
  const incongruent = 0.5 + 0.3 * api.d.complexity;

  useTicker((t) => {
    const tr = sim.tr;
    if (!tr && t >= sim.nextAt && api.isActive()) {
      const dir: Trial['dir'] = api.rng.chance(0.5) ? 'L' : 'R';
      const side: Trial['side'] = api.rng.chance(incongruent) ? (dir === 'L' ? 'R' : 'L') : dir;
      sim.tr = { id: ++sim.id, side, dir, t0: t, win: api.window() };
      api.sfx('cue', 0.6, side === 'L' ? 0.95 : 1.05);
      rerender();
    } else if (tr && t > tr.t0 + tr.win + EXPIRY_GRACE_MS) {
      api.fail(`Too slow — it pointed ${tr.dir === 'L' ? 'left' : 'right'}`, { x: STAGE_W / 2, y: CY });
    }
  });

  usePointer({
    down: (p) => {
      const tr = sim.tr;
      if (!tr) return;
      const tapped: Trial['dir'] = p.x < STAGE_W / 2 ? 'L' : 'R';
      const at = { x: tapped === 'L' ? STAGE_W * 0.25 : STAGE_W * 0.75, y: CY };
      if (tapped !== tr.dir) {
        api.fail(tapped === tr.side ? 'You tapped where it sat — follow where it points' : 'Wrong side', at);
        return;
      }
      if (p.t > tr.t0 + tr.win) {
        api.fail('Right side, a little late', at, Math.round(p.t - tr.t0 - tr.win));
        return;
      }
      sim.tr = null;
      sim.nextAt = p.t + api.gap(650);
      api.success(p.t - tr.t0, at);
      rerender();
    },
  });

  const tr = sim.tr;
  return (
    <>
      <Backdrop motif="rays" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: STAGE_W / 2 - 2, top: 200, width: 4, height: STAGE_H - 400, backgroundColor: 'rgba(255,255,255,0.12)' }} />
      <StageText x={STAGE_W * 0.25} y={STAGE_H - 220} size={34} color="rgba(255,255,255,0.4)">◀ LEFT</StageText>
      <StageText x={STAGE_W * 0.75} y={STAGE_H - 220} size={34} color="rgba(255,255,255,0.4)">RIGHT ▶</StageText>
      {tr ? (
        <Sprite key={tr.id} x={tr.side === 'L' ? STAGE_W * 0.25 : STAGE_W * 0.75} y={CY} size={300} t0={tr.t0} appear={90}>
          <Glyph shape="arrow" size={260} color={ACCENT} rotate={tr.dir === 'R' ? 0 : 180} />
        </Sprite>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'arrow-clash',
  level: 27,
  title: 'Arrow Clash',
  rule: 'Tap the side the arrow POINTS to, wherever it appears.',
  hint: 'The screen is two big buttons: left half and right half. Ignore where the arrow sits — tap the half it points at.',
  category: 'choice',
  inputs: ['tap'],
  rtBase: 420,
  accent: ACCENT,
  Component: ArrowClash,
});
