/**
 * Building blocks for the painted worlds behind the games. A scene is one static SVG, so it
 * costs nothing per frame. Repeating things (stars, windows, bricks) are merged into a single
 * path each, which keeps the element count, and so the mount time, low.
 *
 * Scenes are drawn in stage units (900 × 1400) but reach well past the stage on every side,
 * because the same drawing fills phones, tablets and landscape windows edge to edge.
 */
import { memo, type ReactNode } from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { mix } from '@/theme/tokens';

/** The painted area. It covers a landscape phone, whose view is about 4000 units wide. */
export const L = -1700;
export const R = 2600;
export const T = -900;
export const B = 2400;

/** Small deterministic noise, so a scene looks the same every time. */
export const noise = (i: number, salt = 0) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const f = (n: number) => n.toFixed(1);

export const disc = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0`;
export const box = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;

/** One name per look, so two drawings that share a name also share the paint. Safe in a `url(#…)`. */
const paintId = (...parts: (string | number)[]) => `p${parts.join('_').replace(/[^a-zA-Z0-9_]/g, '')}`;

/**
 * Land under one light: the crest catches the sky, the body is its own colour, and the foot
 * stands in haze. Near land is drawn over the foot of far land, so depth comes for free.
 */
function Land({ fill, top, bottom, flip, children }: { fill: string; top: number; bottom: number; flip?: boolean; children: (paint: string) => ReactNode }) {
  const id = paintId('land', fill, top, bottom);
  const [y1, y2] = flip ? [bottom, top] : [top, bottom];
  return (
    <G>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={y1} x2={0} y2={y2}>
          <Stop offset="0" stopColor={mix(fill, '#FFFFFF', 0.13)} />
          <Stop offset="0.3" stopColor={fill} />
          <Stop offset="1" stopColor={mix(fill, '#0B0A2A', 0.16)} />
        </LinearGradient>
      </Defs>
      {children(`url(#${id})`)}
    </G>
  );
}

/** Rolling hills from edge to edge, filled down to the bottom. */
export const Hills = memo(function Hills({ y, amp = 60, step = 420, fill, shift = 0, flip }: { y: number; amp?: number; step?: number; fill: string; shift?: number; flip?: boolean }) {
  let d = `M${L} ${flip ? T : B}V${y}`;
  let i = 0;
  for (let x = L; x < R; x += step, i++) {
    const s = (i % 2 ? 1 : -1) * amp * (0.7 + 0.6 * noise(i, shift));
    d += `q${step / 2} ${f(s * 2)} ${step} 0`;
  }
  return <Land fill={fill} top={flip ? y - 320 : y - amp * 1.3} bottom={flip ? y + amp * 1.3 : y + 320} flip={flip}>{(paint) => <Path d={`${d}V${flip ? T : B}Z`} fill={paint} />}</Land>;
});

/** Sharp mountains. */
export const Peaks = memo(function Peaks({ y, h, step = 300, fill, shift = 0, flip }: { y: number; h: number; step?: number; fill: string; shift?: number; flip?: boolean }) {
  const s = flip ? 1 : -1;
  let d = `M${L} ${flip ? T : B}V${y}`;
  let i = 0;
  for (let x = L; x < R; x += step, i++) {
    const p = h * (0.55 + 0.45 * noise(i, shift));
    d += `L${f(x + step * (0.35 + 0.3 * noise(i, shift + 3)))} ${f(y + s * p)}L${x + step} ${f(y + s * h * 0.12 * noise(i, shift + 5))}`;
  }
  return <Land fill={fill} top={flip ? y - 160 : y - h} bottom={flip ? y + h : y + 160} flip={flip}>{(paint) => <Path d={`${d}V${flip ? T : B}Z`} fill={paint} />}</Land>;
});

/** Scattered dots merged into one path. */
export const Specks = memo(function Specks({ n, fill, seed = 1, y0 = T, y1 = B, x0 = L, x1 = R, r = 3, vary = 3 }: { n: number; fill: string; seed?: number; y0?: number; y1?: number; x0?: number; x1?: number; r?: number; vary?: number }) {
  let d = '';
  for (let i = 0; i < n; i++) d += disc(x0 + noise(i, seed) * (x1 - x0), y0 + noise(i, seed + 9) * (y1 - y0), r + noise(i, seed + 4) * vary);
  return <Path d={d} fill={fill} />;
});

/** A row of buildings with lit windows. */
export const Skyline = memo(function Skyline({ y, h, fill, lit, seed = 1, w = 130 }: { y: number; h: number; fill: string; lit?: string; seed?: number; w?: number }) {
  let d = '';
  let win = '';
  let i = 0;
  for (let x = L; x < R; i++) {
    const bw = w * (0.7 + 0.8 * noise(i, seed));
    const bh = h * (0.4 + 0.6 * noise(i, seed + 2));
    d += box(x, y - bh, bw + 1, B - y + bh);
    if (noise(i, seed + 6) > 0.6) d += box(x + bw * 0.4, y - bh - 40, 10, 42);
    if (lit) for (let k = 0; k < 7; k++) if (noise(i * 7 + k, seed + 8) > 0.45) win += box(x + 18 + (k % 3) * (bw / 3.4), y - bh + 28 + Math.floor(k / 3) * 54, 18, 26);
    x += bw;
  }
  return (
    <Land fill={fill} top={y - h} bottom={y}>
      {(paint) => (
        <>
          <Path d={d} fill={paint} />
          {lit ? <Path d={win} fill={lit} opacity={0.55} /> : null}
        </>
      )}
    </Land>
  );
});

/** A soft pool of light. Wide and flat it is a bank of mist, round it is a glow. It has no edge to mistake for a target. */
export function Glow({ x, y, rx, ry = rx, fill, opacity = 1 }: { x: number; y: number; rx: number; ry?: number; fill: string; opacity?: number }) {
  const id = paintId('glow', fill, opacity);
  return (
    <G>
      <Defs>
        <RadialGradient id={id} cx="0.5" cy="0.5" r="0.5" fx="0.5" fy="0.5">
          <Stop offset="0" stopColor={fill} stopOpacity={opacity} />
          <Stop offset="0.45" stopColor={fill} stopOpacity={opacity * 0.5} />
          <Stop offset="0.75" stopColor={fill} stopOpacity={opacity * 0.14} />
          <Stop offset="1" stopColor={fill} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id})`} />
    </G>
  );
}

/** A bank of mist: two long, overlapping pools. */
export function Mist({ x, y, s = 1, fill }: { x: number; y: number; s?: number; fill: string }) {
  return (
    <G>
      <Glow x={x + 110 * s} y={y - 40 * s} rx={330 * s} ry={74 * s} fill={fill} opacity={0.75} />
      <Glow x={x + 250 * s} y={y - 78 * s} rx={250 * s} ry={52 * s} fill={fill} opacity={0.6} />
    </G>
  );
}

/** Wedges radiating from a point, like a sunburst. */
export const Burst = memo(function Burst({ x = 450, y = 700, n = 12, fill, r = 3400 }: { x?: number; y?: number; n?: number; fill: string; r?: number }) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const b = a + Math.PI / n;
    d += `M${x} ${y}L${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}L${f(x + Math.cos(b) * r)} ${f(y + Math.sin(b) * r)}Z`;
  }
  return <Path d={d} fill={fill} />;
});

export function Rings({ x = 450, y = 700, rs, stroke, w = 40 }: { x?: number; y?: number; rs: number[]; stroke: string; w?: number }) {
  return <Path d={rs.map((r) => disc(x, y, r)).join('')} fill="none" stroke={stroke} strokeWidth={w} />;
}

/** A sun or moon: a disc shaded from the upper left, in light that falls away without a ring. */
export function Sun({ x, y, r, fill, halo = fill }: { x: number; y: number; r: number; fill: string; halo?: string }) {
  const id = paintId('sun', fill, x, y);
  return (
    <G>
      <Glow x={x} y={y} rx={r * 3.4} fill={halo} opacity={0.42} />
      <Defs>
        <RadialGradient id={id} cx="0.38" cy="0.32" r="0.75" fx="0.38" fy="0.32">
          <Stop offset="0" stopColor={mix(fill, '#FFFFFF', 0.4)} />
          <Stop offset="0.6" stopColor={fill} />
          <Stop offset="1" stopColor={mix(fill, halo, 0.5)} stopOpacity={0.85} />
        </RadialGradient>
      </Defs>
      <Circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
    </G>
  );
}

/** A tile pattern merged into one path, limited to the rows given. */
export const Tiles = memo(function Tiles({ w, h, gap = 8, fill, brick, every, seed = 1, y0 = T, y1 = B, x0 = L, x1 = R }: { w: number; h: number; gap?: number; fill: string; brick?: boolean; every?: number; seed?: number; y0?: number; y1?: number; x0?: number; x1?: number }) {
  let d = '';
  let row = 0;
  for (let y = y0; y < y1; y += h, row++) {
    let col = 0;
    for (let x = x0 + (brick && row % 2 ? -w / 2 : 0); x < x1; x += w, col++) {
      if (every === 2 ? (row + col) % 2 : every && noise(row * 97 + col, seed) > 1 / every) continue;
      d += box(x + gap / 2, y + gap / 2, w - gap, h - gap);
    }
  }
  return <Path d={d} fill={fill} />;
});

/** Vertical or diagonal stripes. */
export const Stripes = memo(function Stripes({ w, fill, slant = 0, y0 = T, y1 = B, x0 = L, x1 = R }: { w: number; fill: string; slant?: number; y0?: number; y1?: number; x0?: number; x1?: number }) {
  let d = '';
  for (let x = x0; x < x1; x += w * 2) d += `M${x} ${y0}h${w}l${slant} ${y1 - y0}h${-w}z`;
  return <Path d={d} fill={fill} />;
});

export function Gear({ x, y, r, fill, teeth = 10, hole = 0.35, bg }: { x: number; y: number; r: number; fill: string; teeth?: number; hole?: number; bg: string }) {
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const w = Math.PI / teeth / 1.7;
    const p = (ang: number, rr: number) => `${f(x + Math.cos(ang) * rr)} ${f(y + Math.sin(ang) * rr)}`;
    d += `M${p(a - w, r * 0.9)}L${p(a - w * 0.7, r * 1.16)}L${p(a + w * 0.7, r * 1.16)}L${p(a + w, r * 0.9)}Z`;
  }
  return (
    <G>
      <Path d={d + disc(x, y, r)} fill={fill} />
      <Circle cx={x} cy={y} r={r * hole} fill={bg} />
    </G>
  );
}
