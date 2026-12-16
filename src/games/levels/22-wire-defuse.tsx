/**
 * Level 22 — Wire Defuse. The detonator shows a symbol. Swipe across the wire tagged with
 * that symbol before the fuse burns down. One cut per swipe: the first wire you cross is cut.
 */
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { Backdrop, DrainBar, Glyph, Sprite, type Shape } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFD45E';
const WIRE_COLORS = ['#FF5D73', '#5EC8FF', '#7CF29A', '#FFB020', '#C9B8FF'];
const LOOKALIKES: Shape[][] = [
  ['star', 'spike'],
  ['hex', 'octagon'],
  ['square', 'diamond'],
  ['moon', 'drop'],
  ['circle', 'ring'],
];
const BASIC: Shape[] = ['circle', 'triangle', 'square', 'star', 'heart', 'bolt', 'cross', 'hex'];
const TOP = 560;
const SPACING = 150;
const LEFT = 200;
const RIGHT = STAGE_W - 70;

interface Bomb {
  id: number;
  symbols: Shape[];
  target: number;
  t0: number;
  win: number;
  cut: number;
}

const wireY = (i: number) => TOP + i * SPACING;

function Wire({ i, cut }: { i: number; cut: boolean }) {
  const y = wireY(i);
  const c = WIRE_COLORS[i % WIRE_COLORS.length] as string;
  const mid = (LEFT + RIGHT) / 2;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: y - 40 }}>
      <Svg width={STAGE_W} height={80}>
        {cut ? (
          <>
            <Path d={`M${LEFT} 40 C ${LEFT + 120} 20, ${mid - 120} 70, ${mid - 30} 60`} stroke={c} strokeWidth={14} fill="none" strokeLinecap="round" />
            <Path d={`M${mid + 30} 20 C ${mid + 120} 10, ${RIGHT - 120} 60, ${RIGHT} 40`} stroke={c} strokeWidth={14} fill="none" strokeLinecap="round" />
          </>
        ) : (
          <Path d={`M${LEFT} 40 C ${LEFT + 140} 14, ${mid} 66, ${mid + 60} 40 S ${RIGHT - 80} 24, ${RIGHT} 40`} stroke={c} strokeWidth={14} fill="none" strokeLinecap="round" />
        )}
      </Svg>
    </View>
  );
}

function WireDefuse({ api }: GameProps) {
  const rerender = useRerender();
  const sim = useSim(() => ({ b: null as Bomb | null, nextAt: api.firstEventAt, id: 0, swipe: null as null | { id: number; last: Point; used: boolean } }));
  const count = Math.min(5, 3 + Math.round(api.d.complexity * 2.5));

  useTicker((t) => {
    const b = sim.b;
    if (!b && t >= sim.nextAt && api.isActive()) {
      let symbols = api.rng.shuffle(BASIC).slice(0, count);
      // sneak in a look-alike pair as levels rise
      if (api.rng.chance(0.3 + 0.6 * api.d.complexity)) {
        const pair = api.rng.pick(LOOKALIKES);
        symbols = api.rng.shuffle([...pair, ...BASIC.filter((s) => !pair.includes(s)).slice(0, count - 2)]);
      }
      sim.b = { id: ++sim.id, symbols, target: api.rng.int(0, count - 1), t0: t, win: api.window(), cut: -1 };
      api.sfx('cue', 0.7);
      rerender();
    } else if (b && b.cut < 0 && t > b.t0 + b.win + EXPIRY_GRACE_MS) {
      api.fail('The fuse ran out', { x: STAGE_W / 2, y: 300 });
    }
  });

  const tryCut = (from: Point, to: Point): Point | undefined => {
    const b = sim.b;
    if (!b || b.cut >= 0 || !sim.swipe || sim.swipe.used) return;
    // which wire does this segment cross first (in the direction of travel)?
    const crossings: { i: number; k: number }[] = [];
    b.symbols.forEach((_, i) => {
      const y = wireY(i);
      if ((from.y - y) * (to.y - y) <= 0 && from.y !== to.y) {
        const k = (y - from.y) / (to.y - from.y);
        const x = from.x + (to.x - from.x) * k;
        if (x > LEFT + 40 && x < RIGHT) crossings.push({ i, k });
      }
    });
    if (!crossings.length) return;
    crossings.sort((a, c) => a.k - c.k);
    const i = (crossings[0] as { i: number }).i;
    sim.swipe.used = true;
    const at = { x: (from.x + to.x) / 2, y: wireY(i) };
    b.cut = i;
    rerender();
    if (i !== b.target) {
      api.fail('Wrong wire!', at);
      return;
    }
    return at;
  };

  usePointer({
    down: (p) => {
      sim.swipe = { id: p.id, last: p, used: false };
    },
    move: (p) => {
      const s = sim.swipe;
      if (!s || s.id !== p.id) return;
      const b = sim.b;
      const at = tryCut(s.last, p);
      s.last = p;
      if (at && b) {
        if (p.t > b.t0 + b.win) {
          api.fail('Cut it — but the fuse beat you', at, Math.round(p.t - b.t0 - b.win));
          return;
        }
        api.success(p.t - b.t0, at);
        sim.b = null;
        sim.nextAt = p.t + api.gap(800);
        rerender();
      }
    },
    up: () => {
      sim.swipe = null;
    },
  });

  const b = sim.b;
  return (
    <>
      <Backdrop motif="circuit" color={ACCENT} />
      {/* detonator */}
      <View pointerEvents="none" style={{ position: 'absolute', left: STAGE_W / 2 - 170, top: 200, width: 340, height: 230, borderRadius: 30, backgroundColor: '#140F04', borderWidth: 5, borderColor: ACCENT, alignItems: 'center', justifyContent: 'center' }}>
        {b ? <Glyph key={b.id} shape={b.symbols[b.target] as Shape} size={150} color="#FFF3C9" /> : null}
      </View>
      {b ? <DrainBar key={`f${b.id}`} x={STAGE_W / 2} y={470} width={520} t0={b.t0} dur={b.win} color="#FF5D73" /> : null}
      {b
        ? b.symbols.map((s, i) => (
            <View key={`${b.id}-${i}`} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
              <Wire i={i} cut={b.cut === i} />
              <Sprite x={110} y={wireY(i)} size={110} t0={b.t0} appear={120}>
                <View style={{ width: 100, height: 100, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 3, borderColor: WIRE_COLORS[i % WIRE_COLORS.length], alignItems: 'center', justifyContent: 'center' }}>
                  <Glyph shape={s} size={64} color="#EAF6FF" />
                </View>
              </Sprite>
            </View>
          ))
        : null}
    </>
  );
}

export default defineGame({
  id: 'wire-defuse',
  level: 22,
  title: 'Wire Defuse',
  rule: 'Swipe across the wire the detonator shows.',
  hint: 'Match the symbol on the detonator to a wire tag, then swipe through that wire. The first wire your swipe crosses gets cut — careful with look-alikes.',
  category: 'choice',
  inputs: ['swipe'],
  rtBase: 620,
  accent: ACCENT,
  Component: WireDefuse,
});
