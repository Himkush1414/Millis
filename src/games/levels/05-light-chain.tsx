/**
 * Level 5 — Light Chain. A few lamps on the wire wake up. Draw one stroke through all of them
 * before they go cold. Lifting early only puts them back to sleep; the clock is what beats you.
 * Chains grow from three lamps to five. Touching a sleeping lamp does nothing.
 */
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { usePointer, useRerender, useSim, useTicker } from '../kit/context';
import { defineGame } from '../kit/define';
import { ApproachRing, Sprite } from '../kit/primitives';
import { EXPIRY_GRACE_MS, STAGE_H, STAGE_W, type GameProps, type Point } from '../kit/types';

const ACCENT = '#FFD45E';
const COLS = 3;
const ROWS = 4;
const CELL = 240;
const LEFT = (STAGE_W - CELL * COLS) / 2 + CELL / 2;
const TOP = 330;
const LAMP_R = 82;
/** How near the stroke must pass. Wider than the glass, so a quick finger is enough. */
const REACH = 92;

/** On a tall screen (`extra`) the rows move apart, so the wall fills it. */
const lampOn = (i: number, extra: number): Point => ({ x: LEFT + CELL * (i % COLS), y: TOP + extra * 0.1 + (CELL + extra * 0.28) * Math.floor(i / COLS) });
const neighbours = (i: number) => [i % COLS ? i - 1 : -1, i % COLS < COLS - 1 ? i + 1 : -1, i - COLS, i + COLS].filter((n) => n >= 0 && n < COLS * ROWS);

/** Distance from a point to the stretch the finger just crossed, so a fast stroke skips nothing. */
function toStroke(c: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const k = len ? Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / len)) : 0;
  return Math.hypot(c.x - a.x - dx * k, c.y - a.y - dy * k);
}

type State = 'off' | 'awake' | 'lit';

function Bulb({ state }: { state: State }) {
  const lit = state === 'lit';
  const line = lit ? '#7A4A00' : state === 'awake' ? '#FFE9A8' : '#C98A94';
  return (
    <Svg width={LAMP_R * 2.2} height={LAMP_R * 2.2} viewBox="0 0 100 100">
      {lit
        ? Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2;
            return <Path key={k} d={`M${50 + Math.cos(a) * 40} ${46 + Math.sin(a) * 40} L${50 + Math.cos(a) * 48} ${46 + Math.sin(a) * 48}`} stroke={ACCENT} strokeWidth={4} strokeLinecap="round" />;
          })
        : null}
      <Circle cx={50} cy={44} r={30} fill={lit ? ACCENT : state === 'awake' ? '#A85A2E' : '#4A2036'} stroke={lit ? '#FFF6D0' : state === 'awake' ? ACCENT : '#C98A94'} strokeWidth={state === 'awake' ? 6 : 4} />
      <Path d="M40 52 L45 40 L50 52 L55 40 L60 52" stroke={line} strokeWidth={3.5} fill="none" strokeLinejoin="round" />
      <Path d="M38 74 H62 M40 82 H60 M44 90 H56" stroke="#F0C8B0" strokeWidth={4} strokeLinecap="round" />
    </Svg>
  );
}

interface Chain {
  id: number;
  lamps: number[];
  lit: Set<number>;
  t0: number;
  win: number;
  doneAt: number;
}

function LightChain({ api }: GameProps) {
  const rerender = useRerender();
  const lampAt = (i: number) => lampOn(i, api.extra);
  const sim = useSim(() => ({ chain: null as Chain | null, nextAt: api.firstEventAt, id: 0, finger: null as null | (Point & { id: number }) }));

  const grow = (n: number): number[] => {
    // A walk along the board. It can corner itself, so try again until it is long enough.
    for (;;) {
      const path = [api.rng.int(0, COLS * ROWS - 1)];
      while (path.length < n) {
        const next = neighbours(path[path.length - 1] as number).filter((i) => !path.includes(i));
        if (!next.length) break;
        path.push(api.rng.pick(next));
      }
      if (path.length === n) return path;
    }
  };

  useTicker((t) => {
    const c = sim.chain;
    if (c && c.doneAt < 0 && t > c.t0 + c.win + EXPIRY_GRACE_MS) {
      const cold = c.lamps.find((i) => !c.lit.has(i)) as number;
      api.fail(c.lit.size ? 'The chain went cold half way' : 'The chain went cold', lampAt(cold));
      return;
    }
    if (c && c.doneAt >= 0 && t > c.doneAt + 240) {
      sim.chain = null;
      rerender();
    }
    if (!sim.chain && api.isActive() && t >= sim.nextAt) {
      const n = 3 + Math.min(2, Math.floor((3 * api.progress()) / api.target));
      sim.chain = { id: ++sim.id, lamps: grow(n), lit: new Set(), t0: t, win: api.window(260 + 90 * n), doneAt: -1 };
      api.sfx('cue', 0.6);
      rerender();
    }
  });

  const stroke = (a: Point, b: Point, t: number) => {
    const c = sim.chain;
    if (!c || c.doneAt >= 0) return;
    const before = c.lit.size;
    for (const i of c.lamps) if (!c.lit.has(i) && toStroke(lampAt(i), a, b) <= REACH) c.lit.add(i);
    if (c.lit.size === before) return;
    if (c.lit.size < c.lamps.length) {
      api.sfx('cue', 0.4, 1 + 0.12 * c.lit.size);
      api.haptic('hit');
    } else {
      c.doneAt = t;
      sim.nextAt = t + 260 + api.gap(420);
      api.success(undefined, lampAt(c.lamps[c.lamps.length - 1] as number), t - c.t0 > c.win * 0.85);
    }
    rerender();
  };

  usePointer({
    down: (p) => {
      sim.finger = { ...p };
      stroke(p, p, p.t);
    },
    move: (p) => {
      const f = sim.finger;
      if (!f || f.id !== p.id) return;
      sim.finger = { ...p };
      stroke(f, p, p.t);
    },
    up: (p) => {
      if (sim.finger?.id !== p.id) return;
      sim.finger = null;
      const c = sim.chain;
      if (c && c.doneAt < 0 && c.lit.size) {
        c.lit.clear();
        rerender();
      }
    },
  });

  const c = sim.chain;
  const wire = c ? c.lamps.map((i, k) => `${k ? 'L' : 'M'}${lampAt(i).x} ${lampAt(i).y}`).join('') : '';
  return (
    <>
      {c ? (
        <Svg pointerEvents="none" width={STAGE_W} height={STAGE_H + api.extra} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Path d={wire} stroke="#35142A" strokeWidth={34} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          <Path d={wire} stroke={ACCENT} strokeWidth={16} strokeLinejoin="round" strokeLinecap="round" fill="none" opacity={c.doneAt >= 0 ? 1 : 0.75} />
        </Svg>
      ) : null}
      {Array.from({ length: COLS * ROWS }, (_, i) => {
        const p = lampAt(i);
        const on = c?.lamps.includes(i);
        if (!on || !c) {
          return (
            <View key={i} pointerEvents="none" style={{ position: 'absolute', left: p.x - LAMP_R * 1.1, top: p.y - LAMP_R * 1.1 }}>
              <Bulb state="off" />
            </View>
          );
        }
        const lit = c.lit.has(i);
        return (
          <View key={`${c.id}-${i}`} pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
            {lit ? null : <ApproachRing x={p.x} y={p.y - 10} size={LAMP_R * 1.6} t0={c.t0} window={c.win} color={ACCENT} thickness={5} />}
            <Sprite x={p.x} y={p.y} size={LAMP_R * 2.2} t0={c.t0} appear={140}>
              <Bulb state={lit ? 'lit' : 'awake'} />
            </Sprite>
          </View>
        );
      })}
    </>
  );
}

export default defineGame({
  id: 'light-chain',
  level: 5,
  title: 'Light Chain',
  verb: 'Draw a line',
  rule: 'Draw through the chain in one stroke.',
  hint: 'Start at any lamp and follow the wire. If you lift too soon, just start it again.',
  category: 'track',
  inputs: ['drag'],
  rtBase: 530,
  targetScale: 0.75,
  accent: ACCENT,
  tall: { spread: 1 },
  burst: 'spark',
  Component: LightChain,
});
