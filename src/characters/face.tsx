/**
 * Faces, drawn straight onto the body: big eyes with lids, brows that do the talking, and a
 * mouth for every expression. Eye lids are measured in eye heights: -1 is the top of the
 * eye, 1 the bottom.
 */
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import type { CastId } from '@/engine/progress';
import type { Expression } from './cast';
import { INK, RIG } from './figures';

const WHITE = '#FFFFFF';
const CREAM = '#FFF6DD';
const TONGUE = '#FF6F7D';
const SIDES = [-1, 1] as const;

const eyeOf = (id: CastId, expr: Expression, side: -1 | 1) => {
  const { gap, y, rx, ry } = RIG[id].eye;
  const grow = expr === 'wow' ? 1.12 : 1;
  return { cx: 100 + side * gap, cy: y, rx: rx * grow, ry: ry * grow };
};

/** Laughing eyes are closed arcs, so there is no eyeball to draw. */
const shut = (expr: Expression, blink: boolean) => blink || expr === 'cheer';

export function EyeWhites({ id, expr, blink }: { id: CastId; expr: Expression; blink: boolean }) {
  if (shut(expr, blink)) return null;
  return (
    <G>
      {SIDES.map((s) => {
        const e = eyeOf(id, expr, s);
        return <Ellipse key={s} {...e} fill={WHITE} />;
      })}
    </G>
  );
}

export function Pupils({ id, expr, blink }: { id: CastId; expr: Expression; blink: boolean }) {
  if (shut(expr, blink)) return null;
  const { pupil, iris } = RIG[id].eye;
  const r = pupil * (expr === 'wow' ? 0.72 : 1);
  return (
    <G>
      {SIDES.map((s) => {
        const { cx, cy } = eyeOf(id, expr, s);
        const x = cx - s * 2; // eyes meet slightly in front
        const y = cy + (expr === 'sad' ? 4 : 1);
        return (
          <G key={s}>
            <Circle cx={x} cy={y} r={r} fill={iris} />
            <Circle cx={x} cy={y} r={r * 0.72} fill={INK} />
            <Circle cx={x - r * 0.35} cy={y - r * 0.42} r={r * 0.36} fill={WHITE} />
            <Circle cx={x + r * 0.4} cy={y + r * 0.4} r={r * 0.17} fill={WHITE} opacity={0.85} />
          </G>
        );
      })}
    </G>
  );
}

/** Upper lid per expression: [at the outer corner, at the inner corner]; then the lower lid. */
const LIDS: Record<Expression, [number, number, number]> = {
  idle: [-0.78, -0.78, 1],
  cheer: [-1, -1, 1],
  wow: [-1, -1, 1],
  hype: [-1, -1, 0.5],
  sad: [-0.1, -0.68, 1],
  determined: [-0.72, -0.12, 0.72],
};
/** Zenith is never surprised; Surge is always a bit cross; Ohm is relaxed. */
const HEAVY: Record<CastId, [number, number]> = { milli: [0, 0], ohm: [0.12, 0.12], surge: [0, 0.3], zenith: [0.5, 0.5] };

/** The part of an ellipse above (or below) a line between two heights. */
function cap(e: { cx: number; cy: number; rx: number; ry: number }, left: number, right: number, below = false) {
  const x = (h: number) => e.rx * Math.sqrt(Math.max(0, 1 - h * h));
  const big = below ? left + right < 0 : left + right > 0;
  const l = `${e.cx - x(left)} ${e.cy + e.ry * left}`;
  const r = `${e.cx + x(right)} ${e.cy + e.ry * right}`;
  return { area: `M${l}A${e.rx} ${e.ry} 0 ${big ? 1 : 0} ${below ? 0 : 1} ${r}Z`, edge: `M${l}L${r}` };
}

export function LidsAndBrows({ id, expr, blink }: { id: CastId; expr: Expression; blink: boolean }) {
  const rig = RIG[id];
  return (
    <G strokeLinecap="round" strokeLinejoin="round">
      {SIDES.map((s) => {
        const e = eyeOf(id, expr, s);
        if (shut(expr, blink)) {
          // ∩ when laughing, ∪ when blinking
          const bend = blink ? 9 : -20;
          return <Path key={s} d={`M${e.cx - e.rx} ${e.cy + 5}Q${e.cx} ${e.cy + 5 + bend} ${e.cx + e.rx} ${e.cy + 5}`} stroke={INK} strokeWidth={7} fill="none" />;
        }
        const [out, inn, low] = LIDS[expr];
        const heavy = expr === 'wow' ? [0, 0] : HEAVY[id];
        const o = Math.min(0.3, out + heavy[0]!);
        const i = Math.min(0.3, inn + heavy[1]!);
        const top = cap(e, s === -1 ? o : i, s === -1 ? i : o);
        const bottom = cap(e, low, low, true);
        return (
          <G key={s}>
            {o > -0.99 ? <Path d={top.area} fill={rig.lid} /> : null}
            {o > -0.99 ? <Path d={top.edge} stroke={INK} strokeWidth={4} /> : null}
            {low < 0.99 ? <Path d={bottom.area} fill={rig.lid} /> : null}
            {low < 0.99 ? <Path d={bottom.edge} stroke={INK} strokeWidth={4} /> : null}
            <Ellipse {...e} fill="none" stroke={INK} strokeWidth={5} />
          </G>
        );
      })}
      {SIDES.map((s) => (
        <Brow key={s} id={id} expr={expr} side={s} />
      ))}
    </G>
  );
}

/** Brow heights above the eye: [outer end, inner end, arch]. */
const BROWS: Record<Expression, [number, number, number]> = {
  idle: [0, 1, 5],
  cheer: [5, 6, 8],
  wow: [9, 11, 8],
  hype: [7, 3, 6],
  sad: [-2, 9, 2],
  determined: [6, -5, -1],
};

function Brow({ id, expr, side }: { id: CastId; expr: Expression; side: -1 | 1 }) {
  const e = eyeOf(id, 'idle', side);
  const [out, inn, arch] = BROWS[expr];
  const base = e.cy - e.ry - (id === 'ohm' ? 9 : 8);
  const cross = id === 'surge' ? 6 : 0;
  const ox = e.cx + side * e.rx * 1.05;
  const ix = e.cx - side * e.rx * 0.7;
  const d = `M${ox} ${base - out}Q${e.cx} ${base - (out + inn) / 2 - arch} ${ix} ${base - inn + cross}`;
  if (id !== 'ohm') return <Path d={d} stroke={INK} strokeWidth={id === 'surge' ? 10 : 6.5} fill="none" />;
  return (
    <G fill="none">
      <Path d={d} stroke={INK} strokeWidth={15} />
      <Path d={d} stroke={CREAM} strokeWidth={8} />
    </G>
  );
}

export function Mouth({ id, expr }: { id: CastId; expr: Expression }) {
  const { y, scale } = RIG[id].mouth;
  return (
    <G transform={`translate(100 ${y}) scale(${scale})`} strokeLinecap="round" strokeLinejoin="round">
      <Lips expr={expr} />
      {id === 'surge' ? <Fangs expr={expr} /> : null}
    </G>
  );
}

function Lips({ expr }: { expr: Expression }) {
  const line = { stroke: INK, strokeWidth: 5, fill: 'none' };
  switch (expr) {
    case 'cheer':
      return (
        <G>
          <Path d="M-20 -7Q0 -1 20 -7Q19 17 0 17T-20 -7Z" fill={INK} stroke={INK} strokeWidth={5} />
          <Path d="M-11 11Q0 1 11 11Q6 17 0 17T-11 11Z" fill={TONGUE} />
        </G>
      );
    case 'hype':
      return (
        <G>
          <Path d="M-24 -10Q0 -4 24 -10Q24 20 0 20T-24 -10Z" fill={INK} stroke={INK} strokeWidth={5} />
          <Path d="M-21 -7Q0 -1 21 -7L19 1Q0 6 -19 1Z" fill={WHITE} />
          <Path d="M-13 13Q0 3 13 13Q7 20 0 20T-13 13Z" fill={TONGUE} />
        </G>
      );
    case 'wow':
      return (
        <G>
          <Ellipse cx={0} cy={5} rx={9} ry={12} fill={INK} stroke={INK} strokeWidth={4} />
          <Ellipse cx={0} cy={11} rx={6} ry={5} fill={TONGUE} />
        </G>
      );
    case 'sad':
      return <Path d="M-12 8Q-6 -3 2 0T13 6" {...line} />;
    case 'determined':
      return (
        <G>
          <Path d="M-15 -3Q0 -6 16 -6Q17 8 8 9L-9 10Q-17 8 -15 -3Z" fill={WHITE} stroke={INK} strokeWidth={5} />
          <Path d="M-14 3L16 1M-5 -4V9M6 -5V8" stroke={INK} strokeWidth={2.5} />
        </G>
      );
    default:
      return <Path d="M-13 -1Q1 11 14 -4M11 -7L16 -3" {...line} />;
  }
}

function Fangs({ expr }: { expr: Expression }) {
  const y = expr === 'cheer' || expr === 'hype' ? 11 : expr === 'wow' ? 14 : 4;
  const x = expr === 'wow' ? 7 : 12;
  return <Path d={`M${-x - 4} ${y}L${-x} ${y - 13}L${-x + 4} ${y}ZM${x - 4} ${y}L${x} ${y - 13}L${x + 4} ${y}Z`} fill={CREAM} stroke={INK} strokeWidth={3} />;
}

/** What each character wears on the face: Milli blushes, Ohm has spectacles and a moustache. */
export function FaceWear({ id, expr }: { id: CastId; expr: Expression }) {
  if (id === 'milli') {
    const up = expr === 'cheer' || expr === 'hype';
    return (
      <G fill="#FF7FB0" opacity={up ? 0.85 : 0.55}>
        <Ellipse cx={55} cy={136} rx={10} ry={6} />
        <Ellipse cx={145} cy={136} rx={10} ry={6} />
      </G>
    );
  }
  if (id !== 'ohm') return null;
  const { y, gap } = RIG.ohm.eye;
  const lift = expr === 'cheer' || expr === 'hype' || expr === 'wow' ? -4 : 0;
  return (
    <G strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={100 - gap} cy={y} r={22} fill="none" stroke={INK} strokeWidth={9} />
      <Circle cx={100 + gap} cy={y} r={22} fill="none" stroke={INK} strokeWidth={9} />
      <Circle cx={100 - gap} cy={y} r={22} fill="none" stroke="#FFC53D" strokeWidth={4} />
      <Circle cx={100 + gap} cy={y} r={22} fill="none" stroke="#FFC53D" strokeWidth={4} />
      <Path d={`M100 ${118 + lift}Q88 ${110 + lift} 74 ${117 + lift}Q62 ${123 + lift} 54 ${116 + lift}Q58 ${136 + lift} 78 ${134 + lift}Q92 ${133 + lift} 100 ${125 + lift}Q108 ${133 + lift} 122 ${134 + lift}Q142 ${136 + lift} 146 ${116 + lift}Q138 ${123 + lift} 126 ${117 + lift}Q112 ${110 + lift} 100 ${118 + lift}Z`} fill={CREAM} stroke={INK} strokeWidth={5} />
    </G>
  );
}
