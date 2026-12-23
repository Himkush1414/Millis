/**
 * Level 9 — Twin Taps. Two linked sparks appear together; tap both before their ring closes.
 * Two fingers at once is fastest, but two quick taps (or clicks) work too.
 */
import { View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { PLAY, dist } from '../kit/geometry';
import { ApproachRing, Glyph, Sprite } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFF1C9';
const R = 80;

interface Twin extends Point {
  hit: boolean;
}
interface Pair {
  id: number;
  t0: number;
  win: number;
  a: Twin;
  b: Twin;
}

function TwinTaps({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ pair: null as Pair | null, nextAt: api.firstEventAt, id: 0 }));
  const minSep = 330 + 160 * api.d.complexity;

  useTicker((t) => {
    const p = sim.pair;
    if (!p && t >= sim.nextAt && api.isActive()) {
      let a: Point = { x: 0, y: 0 };
      let b: Point = { x: 0, y: 0 };
      for (let k = 0; k < 30; k++) {
        a = { x: api.rng.range(PLAY.left + R, PLAY.right - R), y: api.rng.range(PLAY.top + R, PLAY.bottom + api.extra - R) };
        b = { x: api.rng.range(PLAY.left + R, PLAY.right - R), y: api.rng.range(PLAY.top + R, PLAY.bottom + api.extra - R) };
        if (dist(a, b) >= minSep) break;
      }
      sim.pair = { id: ++sim.id, t0: t, win: api.window(), a: { ...a, hit: false }, b: { ...b, hit: false } };
      api.sfx('cue', 0.75);
      rerender();
    } else if (p && t > p.t0 + p.win + EXPIRY_GRACE_MS) {
      api.fail('A twin faded away', p.a.hit ? p.b : p.a);
    }
  });

  usePointer({
    down: (pt) => {
      const p = sim.pair;
      if (!p) return;
      const target = [p.a, p.b].find((s) => !s.hit && dist(pt, s) <= R * 1.4);
      if (!target) {
        if ([p.a, p.b].some((s) => s.hit && dist(pt, s) <= R * 1.4)) return; // re-tapping a done twin is harmless
        api.fail('Tapped empty space', pt);
        return;
      }
      if (pt.t > p.t0 + p.win) {
        api.fail('Just a little too slow', target, Math.round(pt.t - p.t0 - p.win));
        return;
      }
      target.hit = true;
      api.sfx('ok', 0.5, 1.3);
      if (p.a.hit && p.b.hit) {
        sim.pair = null;
        sim.nextAt = pt.t + api.gap(700);
        api.success(pt.t - p.t0, { x: (p.a.x + p.b.x) / 2, y: (p.a.y + p.b.y) / 2 });
      }
      rerender();
    },
  });

  const p = sim.pair;
  return (
    <>
      {p ? (
        <>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
            <Svg width={STAGE_W} height={STAGE_H + api.extra}>
              <Line x1={p.a.x} y1={p.a.y} x2={p.b.x} y2={p.b.y} stroke={ACCENT} strokeOpacity={0.7} strokeWidth={10} strokeDasharray="10 16" />
            </Svg>
          </View>
          {[p.a, p.b].map((s, i) => (
            <View key={`${p.id}-${i}`} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
              {!s.hit ? <ApproachRing x={s.x} y={s.y} size={R * 2} t0={p.t0} window={p.win} color={ACCENT} /> : null}
              <Sprite x={s.x} y={s.y} size={R * 2.4} t0={p.t0}>
                <Glyph shape={s.hit ? 'ring' : 'heart'} size={R * 2} color={s.hit ? 'rgba(255,241,201,0.5)' : ACCENT} />
              </Sprite>
            </View>
          ))}
        </>
      ) : null}
    </>
  );
}

export default defineGame({
  id: 'twin-taps',
  level: 9,
  title: 'Twin Taps',
  verb: 'Tap both',
  rule: 'Two hearts at once. Get them both.',
  hint: 'Use two fingers together, or two quick taps. Both rings are closing.',
  category: 'multi-touch',
  inputs: ['multi-touch', 'tap'],
  rtBase: 380,
  accent: ACCENT,
  tall: { spread: 0.8 },
  burst: 'leaf',
  Component: TwinTaps,
});
