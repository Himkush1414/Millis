/**
 * Character renderer. Each cast member is a small vector rig (200×200 units):
 * a signature body silhouette with gradients and rim light, a shared expressive face
 * system (6 expressions + blink), accessories, and idle motion (breathing, bob, glow).
 */
import { memo, useEffect, useId, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { CastId } from '@/engine/progress';
import type { TierId } from '@/engine/tiers';
import { useSave } from '@/store/store';
import { CAST, type Expression } from './cast';

const DARK = '#141428';

// ───────────────────────────── face ─────────────────────────────

type EyeStyle = 'gloss' | 'pixel' | 'single' | 'ember';

interface FaceSpec {
  eyes: [number, number][];
  eyeR: number;
  mouth: [number, number];
  mouthW: number;
  style?: EyeStyle;
  brows?: boolean;
  blush?: string;
  ink?: string;
}

function Eye({ x, y, r, expr, blink, style, ink, uid }: { x: number; y: number; r: number; expr: Expression; blink: boolean; style: EyeStyle; ink: string; uid: string }) {
  if (blink && expr !== 'cheer') {
    return <Path d={`M${x - r} ${y} Q${x} ${y + r * 0.35} ${x + r} ${y}`} stroke={ink} strokeWidth={r * 0.32} strokeLinecap="round" fill="none" />;
  }
  if (expr === 'cheer') {
    return <Path d={`M${x - r * 0.95} ${y + r * 0.25} Q${x} ${y - r * 1.15} ${x + r * 0.95} ${y + r * 0.25}`} stroke={ink} strokeWidth={r * 0.36} strokeLinecap="round" fill="none" />;
  }
  if (style === 'pixel') {
    const s = r * 1.5;
    const h = expr === 'determined' ? s * 0.55 : expr === 'sad' ? s * 0.7 : expr === 'wow' ? s * 1.2 : s;
    return (
      <G>
        <Rect x={x - s / 2} y={y - h / 2} width={s} height={h} fill={ink} />
        <Rect x={x - s / 2 + s * 0.12} y={y - h / 2 + h * 0.12} width={s * 0.3} height={s * 0.3} fill="#FFFFFF" />
      </G>
    );
  }
  if (style === 'ember') {
    const ry = expr === 'determined' ? r * 0.5 : expr === 'sad' ? r * 0.65 : expr === 'wow' ? r * 1.2 : r * 0.85;
    return (
      <G>
        <Ellipse cx={x} cy={y} rx={r * 1.2} ry={ry * 1.25} fill={`url(#${uid}ember)`} opacity={0.8} />
        <Ellipse cx={x} cy={y} rx={r * 0.7} ry={ry * 0.8} fill="#FFF6D6" />
      </G>
    );
  }
  const big = expr === 'wow' ? 1.18 : 1;
  const rr = r * big;
  const lidY = expr === 'determined' ? y - rr * 0.25 : expr === 'sad' ? y - rr * 0.45 : null;
  return (
    <G>
      <Ellipse cx={x} cy={y} rx={rr * 0.86} ry={rr} fill={ink} />
      {expr === 'hype' ? (
        <Path d={starD(x, y - rr * 0.05, rr * 0.62, rr * 0.27)} fill="#FFF7B0" />
      ) : (
        <>
          <Circle cx={x - rr * 0.28} cy={y - rr * 0.35} r={rr * 0.32} fill="#FFFFFF" />
          <Circle cx={x + rr * 0.3} cy={y + rr * 0.3} r={rr * 0.14} fill="#FFFFFF" opacity={0.85} />
        </>
      )}
      {lidY !== null ? (
        <Path
          d={expr === 'sad'
            ? `M${x - rr * 1.05} ${lidY - rr * 0.1} L${x + rr * 1.05} ${lidY - rr * 0.6} L${x + rr * 1.05} ${y - rr * 1.3} L${x - rr * 1.05} ${y - rr * 1.3} Z`
            : `M${x - rr * 1.05} ${lidY} L${x + rr * 1.05} ${lidY} L${x + rr * 1.05} ${y - rr * 1.3} L${x - rr * 1.05} ${y - rr * 1.3} Z`}
          fill={`url(#${uid}lid)`}
        />
      ) : null}
    </G>
  );
}

function starD(cx: number, cy: number, o: number, i: number): string {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? o : i;
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    d += `${k === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`;
  }
  return `${d}Z`;
}

function Mouth({ x, y, w, expr, ink }: { x: number; y: number; w: number; expr: Expression; ink: string }) {
  const h = w / 2;
  switch (expr) {
    case 'cheer':
    case 'hype':
      return (
        <G>
          <Path d={`M${x - h * (expr === 'hype' ? 1.25 : 1)} ${y} Q${x} ${y + w * (expr === 'hype' ? 1.05 : 0.85)} ${x + h * (expr === 'hype' ? 1.25 : 1)} ${y} Z`} fill={ink} />
          <Ellipse cx={x} cy={y + w * 0.42} rx={h * 0.45} ry={w * 0.16} fill="#FF7A9A" />
        </G>
      );
    case 'wow':
      return <Ellipse cx={x} cy={y + 3} rx={w * 0.2} ry={w * 0.26} fill={ink} />;
    case 'sad':
      return <Path d={`M${x - h * 0.7} ${y + 6} Q${x} ${y - 3} ${x + h * 0.7} ${y + 6}`} stroke={ink} strokeWidth={w * 0.13} strokeLinecap="round" fill="none" />;
    case 'determined':
      return <Path d={`M${x - h * 0.65} ${y + 2} Q${x + h * 0.1} ${y + 6} ${x + h * 0.7} ${y - 2}`} stroke={ink} strokeWidth={w * 0.13} strokeLinecap="round" fill="none" />;
    default:
      return <Path d={`M${x - h * 0.6} ${y} Q${x} ${y + w * 0.4} ${x + h * 0.6} ${y}`} stroke={ink} strokeWidth={w * 0.13} strokeLinecap="round" fill="none" />;
  }
}

function Face({ spec, expr, blink, uid }: { spec: FaceSpec; expr: Expression; blink: boolean; uid: string }) {
  const ink = spec.ink ?? DARK;
  const style = spec.style ?? 'gloss';
  return (
    <G>
      {spec.blush && expr !== 'determined' ? (
        <G opacity={expr === 'sad' ? 0.35 : 0.55}>
          {spec.eyes.map(([x, y], i) => (
            <Ellipse key={i} cx={x + (i === 0 ? -spec.eyeR * 0.7 : spec.eyeR * 0.7)} cy={y + spec.eyeR * 1.55} rx={spec.eyeR * 0.75} ry={spec.eyeR * 0.42} fill={spec.blush} />
          ))}
        </G>
      ) : null}
      {spec.eyes.map(([x, y], i) => (
        <Eye key={i} x={x} y={y} r={spec.eyeR} expr={expr} blink={blink} style={style} ink={ink} uid={uid} />
      ))}
      {spec.brows && (expr === 'determined' || expr === 'sad' || expr === 'wow') ? (
        <G>
          {spec.eyes.map(([x, y], i) => {
            const dir = i === 0 ? 1 : -1;
            const by = y - spec.eyeR * 1.6;
            const tilt = expr === 'determined' ? 6 * dir : expr === 'sad' ? -6 * dir : 0;
            const lift = expr === 'wow' ? -6 : 0;
            return <Line key={i} x1={x - spec.eyeR} y1={by - tilt + lift} x2={x + spec.eyeR} y2={by + tilt + lift} stroke={ink} strokeWidth={spec.eyeR * 0.35} strokeLinecap="round" />;
          })}
        </G>
      ) : null}
      {style !== 'single' ? <Mouth x={spec.mouth[0]} y={spec.mouth[1]} w={spec.mouthW} expr={expr} ink={ink} /> : null}
    </G>
  );
}

// ───────────────────────────── bodies ─────────────────────────────

interface RigCtx {
  uid: string;
  a: string;
  b: string;
  c: string;
  expr: Expression;
  tier: TierId;
}

/** Shared gradient defs for a rig. */
function RigDefs({ uid, a, b, c, glow }: { uid: string; a: string; b: string; c: string; glow: string }) {
  return (
    <Defs>
      <LinearGradient id={`${uid}body`} x1="0.2" y1="0" x2="0.8" y2="1">
        <Stop offset="0" stopColor={a} />
        <Stop offset="0.5" stopColor={b} />
        <Stop offset="1" stopColor={c} />
      </LinearGradient>
      <LinearGradient id={`${uid}lid`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={b} />
        <Stop offset="1" stopColor={b} />
      </LinearGradient>
      <RadialGradient id={`${uid}aura`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={glow} stopOpacity={0.55} />
        <Stop offset="0.6" stopColor={glow} stopOpacity={0.15} />
        <Stop offset="1" stopColor={glow} stopOpacity={0} />
      </RadialGradient>
      <RadialGradient id={`${uid}ember`} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#FFE29A" stopOpacity={1} />
        <Stop offset="1" stopColor="#FF9A3D" stopOpacity={0} />
      </RadialGradient>
      <RadialGradient id={`${uid}sheen`} cx="35%" cy="25%" r="60%">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.55} />
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
      </RadialGradient>
    </Defs>
  );
}

const fill = (uid: string) => `url(#${uid}body)`;
const sheen = (uid: string) => `url(#${uid}sheen)`;

function Milli({ uid, a, expr, tier }: RigCtx) {
  const crown = tier === 'legendary' || tier === 'beyond';
  const flame = tier === 'beast';
  const body = 'M100 18 C108 44 152 66 152 116 C152 150 129 174 100 174 C71 174 48 150 48 116 C48 84 74 70 82 42 C90 56 97 52 100 18 Z';
  return (
    <G>
      {flame ? <Path d="M100 4 C114 30 128 40 124 66 C118 52 110 50 100 34 C92 50 82 52 76 66 C72 40 88 28 100 4 Z" fill="#FF8A00" opacity={0.85} /> : null}
      <Path d={body} fill={fill(uid)} stroke={a} strokeOpacity={0.9} strokeWidth={3} />
      <Path d={body} fill={sheen(uid)} />
      <Path d="M70 70 C64 86 62 100 64 112" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={5} strokeLinecap="round" fill="none" />
      {/* hands */}
      <Circle cx={expr === 'cheer' || expr === 'hype' ? 36 : 42} cy={expr === 'cheer' || expr === 'hype' ? 96 : 138} r={11} fill={fill(uid)} stroke={a} strokeWidth={2} />
      <Circle cx={expr === 'cheer' || expr === 'hype' ? 164 : 158} cy={expr === 'cheer' || expr === 'hype' ? 96 : 138} r={11} fill={fill(uid)} stroke={a} strokeWidth={2} />
      {crown ? (
        <G>
          <Ellipse cx={100} cy={20} rx={34} ry={8} fill="none" stroke="#FFD45E" strokeWidth={4} />
          <Path d={starD(100, 8, 9, 4)} fill="#FFF3C4" />
        </G>
      ) : (
        <G>
          <Path d={starD(60, 40, 7, 3)} fill="#FFFFFF" opacity={0.9} />
          <Path d={starD(146, 52, 5, 2)} fill="#FFFFFF" opacity={0.7} />
        </G>
      )}
    </G>
  );
}

function Tock({ uid, a, b, c }: RigCtx) {
  return (
    <G>
      {/* ear tufts */}
      <Path d="M52 58 L40 18 L80 44 Z" fill={c} />
      <Path d="M148 58 L160 18 L120 44 Z" fill={c} />
      {/* wings */}
      <Path d="M30 110 C14 132 22 160 46 166 C40 146 42 126 50 112 Z" fill={c} />
      <Path d="M170 110 C186 132 178 160 154 166 C160 146 158 126 150 112 Z" fill={c} />
      <Circle cx={100} cy={108} r={66} fill={fill(uid)} stroke={a} strokeWidth={3} />
      <Circle cx={100} cy={108} r={66} fill={sheen(uid)} />
      {/* clock belly */}
      <Circle cx={100} cy={140} r={26} fill="#0E2C36" stroke="#E8C46A" strokeWidth={3} />
      {Array.from({ length: 12 }, (_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        return <Line key={i} x1={100 + Math.cos(ang) * 19} y1={140 + Math.sin(ang) * 19} x2={100 + Math.cos(ang) * 23} y2={140 + Math.sin(ang) * 23} stroke="#E8C46A" strokeWidth={2} />;
      })}
      <Line x1={100} y1={140} x2={100} y2={124} stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />
      <Line x1={100} y1={140} x2={112} y2={146} stroke="#E8C46A" strokeWidth={3} strokeLinecap="round" />
      {/* beak */}
      <Path d="M92 102 L108 102 L100 114 Z" fill="#E8C46A" />
      {/* monocle */}
      <Circle cx={124} cy={84} r={19} fill="none" stroke="#E8C46A" strokeWidth={4} />
      <Path d="M141 92 C150 110 146 124 140 132" stroke="#E8C46A" strokeWidth={2} fill="none" />
      <G opacity={b ? 1 : 0} />
    </G>
  );
}

function Bloop({ uid, a, c, expr }: RigCtx) {
  const wob = expr === 'sad' ? 6 : 0;
  const body = `M100 40 C150 40 170 82 168 120 C166 150 160 166 150 168 C142 170 140 158 132 160 C124 162 126 174 114 174 C102 174 104 162 96 162 C86 162 86 172 74 170 C62 168 66 156 56 160 C44 164 34 150 32 128 C28 84 52 ${40 + wob} 100 40 Z`;
  return (
    <G>
      <Line x1={100} y1={42} x2={110} y2={18} stroke={a} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={112} cy={15} r={9} fill={c} opacity={0.9} />
      <Path d={body} fill={fill(uid)} opacity={0.94} stroke={a} strokeWidth={3} />
      <Path d={body} fill={sheen(uid)} />
      <Ellipse cx={64} cy={78} rx={12} ry={7} fill="#FFFFFF" opacity={0.7} />
      <Circle cx={138} cy={140} r={5} fill="#FFFFFF" opacity={0.4} />
      <Circle cx={124} cy={150} r={3} fill="#FFFFFF" opacity={0.4} />
    </G>
  );
}

function Volta({ uid, a, b, c, expr }: RigCtx) {
  const glassesUp = expr === 'wow' || expr === 'cheer' || expr === 'hype';
  return (
    <G>
      {/* lightning hair */}
      <Path d="M44 70 L58 24 L76 52 L92 10 L106 46 L126 14 L132 50 L156 28 L152 74 Z" fill={a} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} />
      <Path d="M44 76 C44 50 70 40 100 40 C130 40 156 50 156 76 L156 132 C156 158 132 172 100 172 C68 172 44 158 44 132 Z" fill={fill(uid)} stroke={a} strokeWidth={3} />
      <Path d="M44 76 C44 50 70 40 100 40 C130 40 156 50 156 76 L156 132 C156 158 132 172 100 172 C68 172 44 158 44 132 Z" fill={sheen(uid)} />
      {/* headphones */}
      <Path d="M36 104 C36 46 164 46 164 104" stroke={c} strokeWidth={9} fill="none" strokeLinecap="round" />
      <Rect x={22} y={92} width={24} height={44} rx={10} fill={c} stroke={a} strokeWidth={3} />
      <Rect x={154} y={92} width={24} height={44} rx={10} fill={c} stroke={a} strokeWidth={3} />
      {/* shades */}
      <G transform={glassesUp ? 'translate(0 -40)' : undefined}>
        <Path d="M58 84 H96 L92 102 H62 Z M104 84 H142 L138 102 H108 Z" fill={DARK} stroke={a} strokeWidth={2} opacity={glassesUp ? 0.9 : 1} />
        <Line x1={96} y1={88} x2={104} y2={88} stroke={a} strokeWidth={3} />
        <Line x1={66} y1={88} x2={74} y2={88} stroke="#FFFFFF" strokeWidth={2} opacity={0.6} />
      </G>
      <Path d="M150 150 L162 138 L158 150 L170 146" stroke={a} strokeWidth={3} fill="none" opacity={b ? 1 : 0} />
    </G>
  );
}

function Glitch({ uid, a, b }: RigCtx) {
  const body = 'M52 52 H72 V42 H128 V52 H148 V72 H158 V140 H148 V160 H128 V170 H72 V160 H52 V140 H42 V72 H52 Z';
  return (
    <G>
      <Path d={body} fill={a} opacity={0.55} transform="translate(-6 0)" />
      <Path d={body} fill={b} opacity={0.55} transform="translate(6 0)" />
      <Path d={body} fill={fill(uid)} />
      <Rect x={96} y={20} width={8} height={22} fill={a} />
      <Rect x={90} y={12} width={20} height={10} fill={b} />
      <Rect x={60} y={146} width={14} height={6} fill={a} opacity={0.7} />
      <Rect x={130} y={64} width={10} height={6} fill={b} opacity={0.7} />
    </G>
  );
}

function Kaboom({ uid, a, expr, tier }: RigCtx) {
  const fire = expr === 'hype' || tier === 'beast' ? 1.35 : 1;
  return (
    <G>
      <Path d="M118 46 C124 30 136 26 146 22" stroke="#C8A27A" strokeWidth={6} fill="none" strokeLinecap="round" />
      <G transform={`translate(150 18) scale(${fire})`}>
        <Path d="M0 -18 C10 -6 12 4 0 12 C-12 4 -10 -6 0 -18 Z" fill="#FF8A00" />
        <Path d="M0 -8 C5 -2 6 4 0 8 C-6 4 -5 -2 0 -8 Z" fill="#FFF3A0" />
      </G>
      <Rect x={98} y={40} width={30} height={18} rx={4} fill="#3A0A10" stroke={a} strokeWidth={2} transform="rotate(-20 113 49)" />
      <Circle cx={100} cy={112} r={64} fill={fill(uid)} stroke={a} strokeWidth={3} />
      <Ellipse cx={74} cy={80} rx={20} ry={12} fill="#FFFFFF" opacity={0.35} transform="rotate(-30 74 80)" />
      <Path d="M48 140 C70 168 130 168 152 140" stroke={a} strokeOpacity={0.4} strokeWidth={3} fill="none" />
    </G>
  );
}

function Nyx({ uid, a, b, c }: RigCtx) {
  return (
    <G>
      {/* wings */}
      <Path d="M92 96 C60 40 8 44 12 92 C16 128 60 132 92 112 Z" fill={b} opacity={0.85} stroke={a} strokeWidth={2} />
      <Path d="M108 96 C140 40 192 44 188 92 C184 128 140 132 108 112 Z" fill={b} opacity={0.85} stroke={a} strokeWidth={2} />
      <Path d="M92 118 C60 128 34 160 56 174 C74 182 92 152 96 128 Z" fill={c} stroke={a} strokeWidth={2} />
      <Path d="M108 118 C140 128 166 160 144 174 C126 182 108 152 104 128 Z" fill={c} stroke={a} strokeWidth={2} />
      <Circle cx={48} cy={84} r={12} fill={a} opacity={0.7} />
      <Circle cx={48} cy={84} r={5} fill={c} />
      <Circle cx={152} cy={84} r={12} fill={a} opacity={0.7} />
      <Circle cx={152} cy={84} r={5} fill={c} />
      {/* antennae */}
      <Path d="M90 62 C82 36 66 30 58 26" stroke={a} strokeWidth={3} fill="none" />
      <Path d="M110 62 C118 36 134 30 142 26" stroke={a} strokeWidth={3} fill="none" />
      {/* body */}
      <Ellipse cx={100} cy={112} rx={34} ry={56} fill={fill(uid)} stroke={a} strokeWidth={3} />
      <Ellipse cx={100} cy={112} rx={34} ry={56} fill={sheen(uid)} />
      {/* crescent */}
      <Path d="M108 44 A16 16 0 1 0 116 66 A12 12 0 1 1 108 44 Z" fill="#FFF3C4" />
    </G>
  );
}

function Aurum({ uid, a, b, c }: RigCtx) {
  return (
    <G>
      {/* geometric feather wings */}
      {[0, 1, 2].map((i) => (
        <G key={i}>
          <Polygon points={`${70 - i * 18},${100 + i * 10} ${30 - i * 14},${70 + i * 22} ${54 - i * 16},${126 + i * 10}`} fill={i % 2 ? b : a} stroke={c} strokeWidth={2} />
          <Polygon points={`${130 + i * 18},${100 + i * 10} ${170 + i * 14},${70 + i * 22} ${146 + i * 16},${126 + i * 10}`} fill={i % 2 ? b : a} stroke={c} strokeWidth={2} />
        </G>
      ))}
      {/* crest */}
      <Path d="M100 10 L112 46 L100 40 L88 46 Z" fill={a} stroke={c} strokeWidth={2} />
      <Path d="M78 22 L94 50 L80 48 Z" fill={b} stroke={c} strokeWidth={2} />
      <Path d="M122 22 L106 50 L120 48 Z" fill={b} stroke={c} strokeWidth={2} />
      {/* shield body */}
      <Path d="M100 42 L150 70 L146 130 C140 156 118 170 100 176 C82 170 60 156 54 130 L50 70 Z" fill={fill(uid)} stroke={a} strokeWidth={3} />
      <Path d="M100 42 L150 70 L146 130 C140 156 118 170 100 176 C82 170 60 156 54 130 L50 70 Z" fill={sheen(uid)} />
      <Path d="M100 146 L108 160 L100 170 L92 160 Z" fill="#FFFFFF" opacity={0.8} />
      <Ellipse cx={100} cy={8} rx={26} ry={6} fill="none" stroke="#FFF3C4" strokeWidth={3} opacity={0.9} />
    </G>
  );
}

function Prism({ uid, a, b, c }: RigCtx) {
  return (
    <G>
      <Polygon points="30,60 44,52 40,72" fill={b} opacity={0.8} />
      <Polygon points="166,140 180,128 178,150" fill={c} opacity={0.8} />
      <Polygon points="160,44 172,40 168,58" fill={a} opacity={0.9} />
      <Polygon points="100,20 154,56 154,140 100,178 46,140 46,56" fill={fill(uid)} stroke={a} strokeWidth={3} />
      <Polygon points="100,20 154,56 100,84" fill={b} opacity={0.45} />
      <Polygon points="46,56 100,84 100,20" fill="#FFFFFF" opacity={0.35} />
      <Polygon points="46,140 100,178 100,140" fill={c} opacity={0.4} />
      <Polygon points="154,140 100,178 100,140" fill={b} opacity={0.3} />
      <Polygon points="100,20 154,56 154,140 100,178 46,140 46,56" fill={sheen(uid)} />
      {/* the single eye socket */}
      <Ellipse cx={100} cy={102} rx={30} ry={24} fill="#FFFFFF" />
    </G>
  );
}

function Chrono({ uid, a, b, c }: RigCtx) {
  return (
    <G>
      {/* orbiting rings */}
      <Ellipse cx={100} cy={100} rx={92} ry={24} fill="none" stroke={a} strokeWidth={3} opacity={0.6} transform="rotate(-18 100 100)" />
      {/* frame */}
      <Rect x={44} y={18} width={112} height={14} rx={6} fill={b} stroke={a} strokeWidth={2} />
      <Rect x={44} y={168} width={112} height={14} rx={6} fill={b} stroke={a} strokeWidth={2} />
      <Rect x={50} y={30} width={8} height={140} fill={c} />
      <Rect x={142} y={30} width={8} height={140} fill={c} />
      {/* glass */}
      <Path d="M62 32 H138 C138 72 108 88 104 100 C108 112 138 128 138 168 H62 C62 128 92 112 96 100 C92 88 62 72 62 32 Z" fill={fill(uid)} opacity={0.85} stroke={a} strokeWidth={3} />
      {/* sand */}
      <Path d="M70 42 H130 C128 66 108 80 100 92 C92 80 72 66 70 42 Z" fill={a} opacity={0.35} />
      <Path d="M100 104 L100 150" stroke={a} strokeWidth={3} strokeDasharray="4 5" />
      <Path d="M72 166 C80 146 120 146 128 166 Z" fill={a} />
      {/* runes */}
      <Path d="M54 60 L54 70 M54 100 L54 110 M146 60 L146 70 M146 130 L146 140" stroke={a} strokeWidth={3} strokeLinecap="round" />
    </G>
  );
}

const RIGS: Record<CastId, { Body: (c: RigCtx) => ReactNode; face: FaceSpec }> = {
  milli: { Body: Milli, face: { eyes: [[83, 110], [117, 110]], eyeR: 11, mouth: [100, 134], mouthW: 20, blush: '#FF9BD0', brows: false } },
  tock: { Body: Tock, face: { eyes: [[76, 84], [124, 84]], eyeR: 12, mouth: [100, 116], mouthW: 0.1, brows: true, ink: '#08151C' } },
  bloop: { Body: Bloop, face: { eyes: [[82, 104], [118, 104]], eyeR: 8, mouth: [100, 124], mouthW: 16, blush: '#FF8FC8' } },
  volta: { Body: Volta, face: { eyes: [[78, 94], [122, 94]], eyeR: 10, mouth: [100, 136], mouthW: 24, brows: true } },
  glitch: { Body: Glitch, face: { eyes: [[80, 96], [120, 96]], eyeR: 11, mouth: [100, 130], mouthW: 22, style: 'pixel', ink: '#0B0D1E' } },
  kaboom: { Body: Kaboom, face: { eyes: [[80, 108], [120, 108]], eyeR: 12, mouth: [100, 136], mouthW: 30, brows: true, ink: '#FFE3D6' } },
  nyx: { Body: Nyx, face: { eyes: [[88, 100], [112, 100]], eyeR: 8, mouth: [100, 122], mouthW: 12, ink: '#140A30', blush: '#FF9BD0' } },
  aurum: { Body: Aurum, face: { eyes: [[84, 96], [116, 96]], eyeR: 9, mouth: [100, 122], mouthW: 16, brows: true, ink: '#3A2300' } },
  prism: { Body: Prism, face: { eyes: [[100, 102]], eyeR: 17, mouth: [100, 140], mouthW: 16, ink: '#2A1550' } },
  chrono: { Body: Chrono, face: { eyes: [[86, 62], [114, 62]], eyeR: 8, mouth: [100, 76], mouthW: 0.1, style: 'ember' } },
};

/** Tier-evolved colors for Milli; other characters keep their signature palette. */
function paletteFor(id: CastId, tier: TierId) {
  const base = CAST[id].colors;
  if (id !== 'milli') return base;
  switch (tier) {
    case 'rising': return { a: '#FFF6D6', b: '#FFC857', c: '#FF7A3D', glow: '#FFB020' };
    case 'beast': return { a: '#FFE3C2', b: '#FF6A3D', c: '#C2182B', glow: '#FF3B3B' };
    case 'legendary': return { a: '#FFF8E1', b: '#FFD45E', c: '#A66BFF', glow: '#FFD45E' };
    case 'beyond': return { a: '#FFFFFF', b: '#7CF7FF', c: '#FF7CF2', glow: '#BFF6FF' };
    default: return base;
  }
}

export interface CharacterProps {
  id: CastId;
  expression?: Expression;
  size?: number;
  tier?: TierId;
  /** Disable idle motion (e.g. in lists). */
  still?: boolean;
  silhouette?: boolean;
}

export const Character = memo(function Character({ id, expression = 'idle', size = 160, tier = 'warmup', still, silhouette }: CharacterProps) {
  const rawId = useId();
  const uid = `c${rawId.replace(/[^a-zA-Z0-9]/g, '')}${id}`;
  const reduceMotion = useSave((s) => s.settings.reduceMotion);
  const animate = !still && !reduceMotion && !silhouette;
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (!animate) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        timer = setTimeout(() => {
          if (!alive) return;
          setBlink(false);
          loop();
        }, 120);
      }, 2200 + Math.random() * 2600);
    };
    loop();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [animate]);

  const breath = useSharedValue(0);
  const hop = useSharedValue(0);
  useEffect(() => {
    if (!animate) {
      breath.value = 0;
      return;
    }
    const period = expression === 'hype' ? 520 : expression === 'sad' ? 2600 : 1700;
    breath.value = withRepeat(withTiming(1, { duration: period, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [animate, expression, breath]);
  useEffect(() => {
    if (!animate) return;
    if (expression === 'cheer' || expression === 'hype' || expression === 'wow') {
      hop.value = withSequence(withTiming(-1, { duration: 160, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 260, easing: Easing.bounce }));
    }
  }, [expression, animate, hop]);

  const motionStyle = useAnimatedStyle(() => {
    const sad = expression === 'sad';
    return {
      transform: [
        { translateY: (sad ? 4 : -5) * breath.value + hop.value * size * 0.16 },
        { scaleY: 1 + 0.025 * breath.value },
        { scaleX: 1 - 0.012 * breath.value },
        { rotate: expression === 'hype' ? `${(breath.value - 0.5) * 6}deg` : '0deg' },
      ],
    };
  });
  const auraStyle = useAnimatedStyle(() => ({ opacity: 0.7 + 0.3 * breath.value, transform: [{ scale: 0.95 + 0.08 * breath.value }] }));

  const col = paletteFor(id, tier);
  const rig = RIGS[id];
  const ctx: RigCtx = { uid, a: col.a, b: col.b, c: col.c, expr: expression, tier };
  const Body = rig.Body;

  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel={`${CAST[id].name}, ${expression}`}>
      {!silhouette ? (
        <Animated.View style={[{ position: 'absolute', left: -size * 0.15, top: -size * 0.15, width: size * 1.3, height: size * 1.3 }, auraStyle]}>
          <Svg width={size * 1.3} height={size * 1.3} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id={`${uid}a2`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={col.glow} stopOpacity={0.5} />
                <Stop offset="0.6" stopColor={col.glow} stopOpacity={0.12} />
                <Stop offset="1" stopColor={col.glow} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={100} cy={100} r={100} fill={`url(#${uid}a2)`} />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View style={motionStyle}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <RigDefs uid={uid} a={silhouette ? '#2A2E48' : col.a} b={silhouette ? '#1B1E33' : col.b} c={silhouette ? '#10121F' : col.c} glow={col.glow} />
          <G opacity={silhouette ? 0.9 : 1}>
            <Body {...ctx} a={silhouette ? '#2A2E48' : col.a} b={silhouette ? '#1B1E33' : col.b} c={silhouette ? '#10121F' : col.c} />
            {!silhouette ? <Face spec={rig.face} expr={expression} blink={blink} uid={uid} /> : null}
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
});
