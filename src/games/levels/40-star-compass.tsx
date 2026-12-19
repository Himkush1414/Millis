/**
 * Level 40 — Star Compass. Keep your eyes on the center, where symbols flicker to distract
 * you. A star appears somewhere at the edge: swipe toward it. Directions grow from 4 to 8.
 */
import { View } from 'react-native';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { swipeDirection } from '../kit/geometry';
import { Backdrop, Glyph, Sprite, type Shape } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#B4A6FF';
const CX = STAGE_W / 2;
const CY = STAGE_H / 2;
const DISTRACT: Shape[] = ['circle', 'square', 'triangle', 'hex', 'cross', 'diamond'];

interface Trial {
  id: number;
  dir8: number;
  t0: number;
  win: number;
}

const edgeAt = (dir8: number): Point => {
  const a = (dir8 * Math.PI) / 4;
  const rx = STAGE_W / 2 - 110;
  const ry = STAGE_H / 2 - 150;
  return { x: CX + Math.cos(a) * rx, y: CY - Math.sin(a) * ry };
};

function StarCompass({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ tr: null as Trial | null, nextAt: api.firstEventAt, id: 0, center: 'circle' as Shape, flickAt: 0, start: null as null | (Point & { id: number; used: boolean }) }));
  const eight = api.d.complexity >= 0.85;

  useTicker((t) => {
    if (t >= sim.flickAt) {
      sim.center = api.rng.pick(DISTRACT.filter((s) => s !== sim.center));
      sim.flickAt = t + api.rng.range(260, 520);
      rerender();
    }
    const tr = sim.tr;
    if (!tr && t >= sim.nextAt && api.isActive()) {
      const dir8 = eight ? api.rng.int(0, 7) : api.rng.int(0, 3) * 2;
      sim.tr = { id: ++sim.id, dir8, t0: t, win: api.window() };
      api.sfx('cue', 0.6);
      rerender();
    } else if (tr && t > tr.t0 + tr.win + EXPIRY_GRACE_MS) {
      api.fail('The star faded before you swiped', edgeAt(tr.dir8));
    }
  });

  usePointer({
    down: (p) => {
      sim.start = { ...p, used: false };
    },
    move: (p) => {
      const s = sim.start;
      const tr = sim.tr;
      if (!s || s.used || s.id !== p.id || !tr) return;
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      if (Math.hypot(dx, dy) < 80) return;
      s.used = true;
      const got = eight ? swipeDirection(dx, dy, 8) : swipeDirection(dx, dy, 4) * 2;
      if (got !== tr.dir8) {
        api.fail('Swiped the wrong way', edgeAt(tr.dir8));
        return;
      }
      if (p.t > tr.t0 + tr.win) {
        api.fail('Right way, just late', edgeAt(tr.dir8), Math.round(p.t - tr.t0 - tr.win));
        return;
      }
      sim.tr = null;
      sim.nextAt = p.t + api.gap(650);
      api.success(p.t - tr.t0, edgeAt(tr.dir8));
      rerender();
    },
    up: () => {
      sim.start = null;
    },
  });

  const tr = sim.tr;
  return (
    <>
      <Backdrop motif="rays" color={ACCENT} />
      <View pointerEvents="none" style={{ position: 'absolute', left: CX - 90, top: CY - 90, width: 180, height: 180, borderRadius: 90, borderWidth: 3, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' }}>
        <Glyph shape={sim.center} size={100} color="rgba(255,255,255,0.8)" />
      </View>
      {tr ? (
        <Sprite key={tr.id} x={edgeAt(tr.dir8).x} y={edgeAt(tr.dir8).y} size={150} t0={tr.t0} appear={80}>
          <Glyph shape="star" size={130} color={ACCENT} />
        </Sprite>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'star-compass',
  level: 40,
  title: 'Star Compass',
  rule: 'Eyes on the center. Swipe toward the star at the edge.',
  hint: 'Keep looking at the flickering center. When a star appears near the edge, swipe in its direction from anywhere.',
  category: 'peripheral',
  inputs: ['swipe'],
  rtBase: 460,
  accent: ACCENT,
  Component: StarCompass,
});
