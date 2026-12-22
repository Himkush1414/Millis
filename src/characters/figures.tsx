/**
 * The drawings: four bodies on one skeleton. Everything lives in a 200-unit square with the
 * floor at y = 190. Each body is outlined in ink, lit from the top left, darker at the base
 * and rimmed with light on the right, so the four read as one cast.
 */
import type { ReactNode } from 'react';
import { Circle, ClipPath, Defs, Ellipse, G, Path } from 'react-native-svg';
import type { CastId } from '@/engine/progress';
import type { Expression } from './cast';

export const INK = '#14102E';
const CREAM = '#FFF6DD';

export interface Rig {
  /** Half the body's width at the shoulders, and the shoulders' height. */
  half: number;
  shoulder: number;
  arm: number;
  hand: number;
  limb: string;
  eye: { y: number; gap: number; rx: number; ry: number; pupil: number; iris: string };
  mouth: { y: number; scale: number };
  lid: string;
}

export const RIG: Record<CastId, Rig> = {
  milli: {
    half: 60, shoulder: 134, arm: 11, hand: 14, limb: '#2E9BFF',
    eye: { y: 112, gap: 20, rx: 17, ry: 22, pupil: 11, iris: '#7A3CFF' },
    mouth: { y: 148, scale: 1 }, lid: '#4DBBFF',
  },
  ohm: {
    half: 60, shoulder: 126, arm: 11, hand: 14, limb: '#1E9C8A',
    eye: { y: 90, gap: 25, rx: 16, ry: 17, pupil: 8.5, iris: '#8A4A1E' },
    mouth: { y: 137, scale: 0.75 }, lid: '#37C4AC',
  },
  surge: {
    half: 62, shoulder: 124, arm: 19, hand: 20, limb: '#E23B2E',
    eye: { y: 92, gap: 20, rx: 16, ry: 16, pupil: 7.5, iris: '#E08A00' },
    mouth: { y: 130, scale: 1.4 }, lid: '#D8342B',
  },
  zenith: {
    half: 36, shoulder: 134, arm: 15, hand: 12, limb: '#6B3FC4',
    eye: { y: 74, gap: 19, rx: 15, ry: 16, pupil: 8, iris: '#7A3CFF' },
    mouth: { y: 101, scale: 0.75 }, lid: '#E9B53A',
  },
};

/** How the whole body carries the feeling: [lean, stretch]. */
export const POSE: Record<Expression, [number, number]> = {
  idle: [0, 1],
  cheer: [0, 1.04],
  wow: [-3, 1.07],
  hype: [-5, 1.05],
  sad: [2, 0.93],
  determined: [4, 0.98],
};
export const poseOf = (expr: Expression) => {
  const [lean, stretch] = POSE[expr];
  // A lean is a shear, not a turn, so the feet stay flat on the floor.
  return `translate(100 186) skewX(${-lean * 1.6}) scale(${2 - stretch} ${stretch}) translate(-100 -186)`;
};

/** Per side: hand out from the body and height from the shoulder, then the same for the elbow. */
type ArmPose = [number, number, number, number];
const DOWN: ArmPose = [14, 32, 24, 14];
const UP: ArmPose = [22, -58, 34, -8];
const ARMS: Record<Expression, [ArmPose, ArmPose]> = {
  idle: [DOWN, DOWN],
  cheer: [UP, UP],
  wow: [[-6, 0, 26, 26], [-6, 0, 26, 26]],
  hype: [UP, [12, 0, 32, 30]],
  sad: [[0, 44, 12, 22], [0, 44, 12, 22]],
  determined: [[-2, 32, 38, 14], [-2, 32, 38, 14]],
};

const armOf = (id: CastId, expr: Expression, side: -1 | 1) => {
  const r = RIG[id];
  // Ohm never puts his tea down.
  const pose = id === 'ohm' && side === 1 ? ([14, -2, 30, 24] as ArmPose) : ARMS[expr][side === -1 ? 0 : 1];
  const [ho, hy, eo, ey] = pose;
  return {
    from: [100 + side * (r.half - 8), r.shoulder],
    elbow: [100 + side * (r.half + eo), r.shoulder + ey],
    hand: [100 + side * (r.half + ho), r.shoulder + hy],
  } as const;
};

/** Paints a colour, or the flat shadow colour when the character is still locked. */
export type Paint = (color: string) => string;

export function Arms({ id, expr, p }: { id: CastId; expr: Expression; p: Paint }) {
  const r = RIG[id];
  return (
    <G strokeLinecap="round" fill="none">
      {([-1, 1] as const).map((side) => {
        const { from, elbow, hand } = armOf(id, expr, side);
        const d = `M${from[0]} ${from[1]}Q${elbow[0]} ${elbow[1]} ${hand[0]} ${hand[1]}`;
        return (
          <G key={side}>
            <Path d={d} stroke={p(INK)} strokeWidth={r.arm + 9} />
            <Path d={d} stroke={p(r.limb)} strokeWidth={r.arm} />
          </G>
        );
      })}
    </G>
  );
}

export function Hands({ id, expr, p }: { id: CastId; expr: Expression; p: Paint }) {
  const r = RIG[id];
  const glove = id === 'milli' ? '#FFD23F' : id === 'zenith' ? '#FFD45E' : id === 'ohm' ? '#37C4AC' : '#FF6A3D';
  return (
    <G>
      {([-1, 1] as const).map((side) => {
        const [x, y] = armOf(id, expr, side).hand;
        return (
          <G key={side}>
            {id === 'ohm' && side === 1 ? <Mug x={x} y={y} p={p} /> : null}
            <Circle cx={x - side * r.hand * 0.72} cy={y - r.hand * 0.55} r={r.hand * 0.45} fill={p(glove)} stroke={p(INK)} strokeWidth={4.5} />
            <Circle cx={x} cy={y} r={r.hand} fill={p(glove)} stroke={p(INK)} strokeWidth={4.5} />
            <Ellipse cx={x - r.hand * 0.3} cy={y - r.hand * 0.4} rx={r.hand * 0.32} ry={r.hand * 0.2} fill={p('#FFFFFF')} opacity={0.7} />
          </G>
        );
      })}
    </G>
  );
}

function Mug({ x, y, p }: { x: number; y: number; p: Paint }) {
  return (
    <G stroke={p(INK)} strokeWidth={4.5} strokeLinejoin="round">
      <Path d={`M${x + 12} ${y - 20}q12 2 8 14q-3 8 -10 7`} fill="none" />
      <Path d={`M${x - 14} ${y - 26}H${x + 14}L${x + 11} ${y + 8}H${x - 11}Z`} fill={p(CREAM)} />
      <Path d={`M${x - 4} ${y - 34}q-5 -7 0 -12M${x + 6} ${y - 34}q5 -7 0 -12`} stroke={p(CREAM)} strokeWidth={4} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** One outlined, lit volume. `g` names a gradient of this character; `part` keeps clip ids apart. */
function Volume({ d, part, fill, g, p }: { d: string; part: string; fill: string; g: (n: string) => string; p: Paint }) {
  const clip = g(part);
  return (
    <G strokeLinejoin="round">
      <Defs>
        <ClipPath id={clip.slice(5, -1)}>
          <Path d={d} />
        </ClipPath>
      </Defs>
      <Path d={d} fill={fill} />
      <Path d={d} fill={g('shade')} />
      <Path d={d} fill="none" stroke={g('rim')} strokeWidth={15} clipPath={clip} />
      <Path d={d} fill="none" stroke={p(INK)} strokeWidth={6} />
    </G>
  );
}

const Shoes = ({ p, color, gap = 24, w = 21 }: { p: Paint; color: string; gap?: number; w?: number }) => (
  <G fill={p(color)} stroke={p(INK)} strokeWidth={5} strokeLinejoin="round">
    {[-1, 1].map((s) => (
      <Path key={s} d={`M${100 + s * gap - w} 190Q${100 + s * gap - w} 172 ${100 + s * gap} 172T${100 + s * gap + w} 190Z`} />
    ))}
  </G>
);

export const Feet = ({ id, p }: { id: CastId; p: Paint }): ReactNode =>
  id === 'milli' ? <Shoes p={p} color="#FFB020" /> : id === 'surge' ? <Shoes p={p} color="#A81E22" gap={32} w={25} /> : null;

// ───────────────────────────── bodies ─────────────────────────────

const MILLI = 'M100 60C140 60 164 88 164 124C164 160 138 182 100 182S36 160 36 124C36 88 60 60 100 60Z';
const OHM = 'M34 190Q30 164 54 160C36 144 30 122 30 100C30 58 62 32 100 32S170 58 170 100C170 122 164 144 146 160Q170 164 166 190H116Q112 168 100 168T84 190Z';
const SURGE = 'M100 46C122 46 138 50 150 62L178 54L170 82L190 94L172 110L184 134L163 140C158 168 134 184 100 184S42 168 37 140L16 134L28 110L10 94L30 82L22 54L50 62C62 50 78 46 100 46Z';
const ROBE = 'M100 104C128 104 142 122 148 146L162 190H38L52 146C58 122 72 104 100 104Z';
const HEAD = 'M100 26C132 26 150 48 150 76C150 104 130 122 100 122S50 104 50 76C50 48 68 26 100 26Z';

export function Body({ id, expr, g, p }: { id: CastId; expr: Expression; g: (n: string) => string; p: Paint }) {
  const volume = { g, p };
  const line = { stroke: p(INK), strokeWidth: 6, strokeLinejoin: 'round' as const };
  if (id === 'milli') {
    // A living spark. The bolt on top is the mood: up when all is well, flopped when it is not.
    const bolt = expr === 'sad' ? 'M82 72L62 44L88 48L96 24L142 34L122 42L140 62L116 72Z' : 'M78 72L62 34L90 42L86 6L132 -18L116 20L144 18L124 72Z';
    return (
      <G>
        <Path d={bolt} fill={g('accent')} {...line} />
        <Volume part="torso" d={MILLI} fill={g('body')} {...volume} />
        <Ellipse cx={66} cy={86} rx={17} ry={9} transform="rotate(-38 66 86)" fill={p('#FFFFFF')} opacity={0.75} />
      </G>
    );
  }
  if (id === 'ohm') {
    return (
      <G>
        <Volume part="torso" d={OHM} fill={g('body')} {...volume} />
        {/* resistor bands round the brow */}
        <Path d="M56 50Q100 24 144 50" stroke={p('#FFB020')} strokeWidth={8} fill="none" />
        <Path d="M47 62Q100 32 153 62" stroke={p('#7A3B1E')} strokeWidth={6} fill="none" />
        <Path d="M44 92Q44 76 52 68" stroke={p('#FFFFFF')} strokeOpacity={0.6} strokeWidth={7} strokeLinecap="round" fill="none" />
      </G>
    );
  }
  if (id === 'surge') {
    return (
      <G>
        <Path d="M52 68C32 52 26 28 34 2C48 22 66 32 84 48Z" fill={p('#FFE7B0')} {...line} />
        <Path d="M148 68C168 52 174 28 166 2C152 22 134 32 116 48Z" fill={p('#F2C46A')} {...line} />
        <Volume part="torso" d={SURGE} fill={g('body')} {...volume} />
        <Path d="M62 156Q100 138 138 156Q128 178 100 178T62 156Z" fill={p('#FFB36B')} opacity={0.85} />
        <Path d="M58 74Q66 62 82 58" stroke={p('#FFFFFF')} strokeOpacity={0.6} strokeWidth={7} strokeLinecap="round" fill="none" />
      </G>
    );
  }
  return (
    <G>
      {/* tall collar, robe, then a head like a small sun under a floating crown */}
      <Path d="M62 134L18 78L70 92ZM138 134L182 78L130 92Z" fill={p('#4A2A9A')} {...line} />
      <Volume part="torso" d={ROBE} fill={g('accent')} {...volume} />
      <Path d="M44 178H156L160 190H40Z" fill={p('#FFD45E')} {...line} strokeWidth={5} />
      <Path d="M100 134L104 145L115 149L104 153L100 164L96 153L85 149L96 145Z" fill={p('#FFE9A8')} />
      <Path d="M66 160l3 5l5 2l-5 2l-3 5l-3 -5l-5 -2l5 -2ZM134 158l3 5l5 2l-5 2l-3 5l-3 -5l-5 -2l5 -2Z" fill={p('#C9A6FF')} />
      <Volume part="head" d={HEAD} fill={g('body')} {...volume} />
      <Path d="M62 8L74 -14L87 2L100 -20L113 2L126 -14L138 8L132 20Q100 10 68 20Z" fill={p('#FFF1B8')} {...line} strokeWidth={5} />
      <Circle cx={100} cy={4} r={5} fill={p('#B07CFF')} />
      <Ellipse cx={72} cy={46} rx={13} ry={7} transform="rotate(-38 72 46)" fill={p('#FFFFFF')} opacity={0.75} />
    </G>
  );
}
