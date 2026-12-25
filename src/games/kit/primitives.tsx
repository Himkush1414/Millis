/**
 * Visual building blocks for mini-games. Everything time-based reads the game clock
 * shared value, so visuals freeze on pause and always match what the judge sees.
 */
import { memo, type ReactNode } from 'react';
import { Text, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { LinearGradient as LinearGradientView } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { fonts, mix, numeral, palette } from '@/theme/tokens';
import { useClock } from './context';

// ─────────────────────────────── Glyphs ───────────────────────────────

export type Shape =
  | 'circle' | 'ring' | 'square' | 'triangle' | 'diamond' | 'star' | 'hex' | 'cross' | 'plus'
  | 'spike' | 'heart' | 'arrow' | 'octagon' | 'bolt' | 'moon' | 'drop';

export const SHAPE_NAMES: Record<Shape, string> = {
  circle: 'CIRCLE', ring: 'RING', square: 'SQUARE', triangle: 'TRIANGLE', diamond: 'DIAMOND', star: 'STAR',
  hex: 'HEXAGON', cross: 'CROSS', plus: 'PLUS', spike: 'SPIKE', heart: 'HEART', arrow: 'ARROW',
  octagon: 'OCTAGON', bolt: 'BOLT', moon: 'MOON', drop: 'DROP',
};

function starPath(points: number, outer: number, inner: number): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    d += `${i === 0 ? 'M' : 'L'}${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)} `;
  }
  return `${d}Z`;
}
function polyPath(sides: number, r: number, rot = -Math.PI / 2): string {
  let d = '';
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + rot;
    d += `${i === 0 ? 'M' : 'L'}${(50 + Math.cos(a) * r).toFixed(2)} ${(50 + Math.sin(a) * r).toFixed(2)} `;
  }
  return `${d}Z`;
}

const PATHS: Partial<Record<Shape, string>> = {
  square: 'M14 14 H86 V86 H14 Z',
  triangle: 'M50 10 L90 84 H10 Z',
  diamond: 'M50 6 L92 50 L50 94 L8 50 Z',
  star: starPath(5, 46, 20),
  hex: polyPath(6, 44, 0),
  octagon: polyPath(8, 44, Math.PI / 8),
  spike: starPath(10, 46, 26),
  heart: 'M50 88 C20 66 6 50 10 32 C14 14 38 10 50 28 C62 10 86 14 90 32 C94 50 80 66 50 88 Z',
  arrow: 'M8 40 H58 V18 L94 50 L58 82 V60 H8 Z',
  bolt: 'M58 4 L18 56 H46 L38 96 L82 40 H54 Z',
  moon: 'M64 8 A44 44 0 1 0 92 62 A34 34 0 1 1 64 8 Z',
  drop: 'M50 6 C50 6 16 46 16 64 A34 34 0 0 0 84 64 C84 46 50 6 50 6 Z',
  cross: 'M24 14 L50 40 L76 14 L86 24 L60 50 L86 76 L76 86 L50 60 L24 86 L14 76 L40 50 L14 24 Z',
  plus: 'M40 10 H60 V40 H90 V60 H60 V90 H40 V60 H10 V40 H40 Z',
};

export interface GlyphProps {
  shape: Shape;
  size: number;
  color: string;
  /** Draw as outline instead of filled. */
  outline?: boolean;
  strokeWidth?: number;
  rotate?: number;
}

/** The dark ink used for lips and outlines. Every world's darkest tone sits near it. */
export const INK = '#14102E';
const isHex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);

/**
 * A game piece. Filled glyphs look machined: clean edges, light falling from above, a darker foot
 * and a fine bright rim. The light stays put when the piece turns. The two gradients are plain
 * white and ink, so every piece on screen can share their names on the web.
 */
export const Glyph = memo(function Glyph({ shape, size, color, outline, strokeWidth = 7, rotate = 0 }: GlyphProps) {
  const solid = !outline && isHex(color);
  const turn = `rotate(${rotate} 50 50)`;
  const body = (fill: string, stroke: string, sw: number) =>
    shape === 'circle' ? (
      <Circle cx={50} cy={50} r={outline ? 42 : 43} fill={fill} stroke={stroke} strokeWidth={sw} />
    ) : shape === 'ring' ? (
      <Circle cx={50} cy={50} r={37} fill="none" stroke={stroke === 'none' ? fill : stroke} strokeWidth={outline ? strokeWidth : 17} />
    ) : (
      <Path d={PATHS[shape] ?? ''} transform={turn} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
    );
  if (!solid) {
    return (
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {outline ? body('none', color, strokeWidth) : body(color, shape === 'ring' ? color : 'none', 0)}
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="-5 -5 110 110">
      <Defs>
        <LinearGradient id="pieceLight" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.34} />
          <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="pieceShade" x1="0" y1="0" x2="0" y2="100" gradientUnits="userSpaceOnUse">
          <Stop offset="0.45" stopColor={INK} stopOpacity={0} />
          <Stop offset="1" stopColor={INK} stopOpacity={0.36} />
        </LinearGradient>
      </Defs>
      <G transform="translate(0 3.5)" opacity={0.55}>{body(INK, INK, 4)}</G>
      {body(color, color, 4)}
      {shape === 'ring' ? (
        <>
          <Circle cx={50} cy={50} r={45} stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={1.6} fill="none" />
          <Circle cx={50} cy={50} r={28.5} stroke={INK} strokeOpacity={0.35} strokeWidth={1.6} fill="none" />
        </>
      ) : (
        <>
          {body('url(#pieceShade)', 'none', 0)}
          {rotate % 360 === 0 || shape === 'circle' ? body('url(#pieceLight)', 'none', 0) : null}
          <G opacity={0.42}>{body('none', '#FFFFFF', 1.6)}</G>
        </>
      )}
    </Svg>
  );
});

// ─────────────────────────────── Orbs ───────────────────────────────

/** The round spark: a small light. A soft bloom, a lit body and a bright core. */
export const Orb = memo(function Orb({ size, color, core = palette.white, glow = true }: { size: number; color: string; core?: string; glow?: boolean }) {
  // The gradient's name carries its colours: names are shared by the whole page on the web.
  const id = `orb${(color + core).replace(/[^a-z0-9]/gi, '')}`;
  const deep = isHex(color) ? mix(color, INK, 0.42) : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: 'visible' }}>
      <Defs>
        <RadialGradient id={`${id}g`} cx="50" cy="50" r="76" gradientUnits="userSpaceOnUse">
          <Stop offset="0.5" stopColor={color} stopOpacity={0.42} />
          <Stop offset="0.75" stopColor={color} stopOpacity={0.12} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={id} cx="50" cy="44" r="52" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={core} />
          <Stop offset="0.24" stopColor={isHex(color) && isHex(core) ? mix(core, color, 0.45) : core} />
          <Stop offset="0.6" stopColor={color} />
          <Stop offset="1" stopColor={deep} />
        </RadialGradient>
      </Defs>
      {glow ? <Circle cx={50} cy={50} r={76} fill={`url(#${id}g)`} /> : null}
      <Circle cx={50} cy={50} r={46} fill={`url(#${id})`} />
      <Circle cx={50} cy={50} r={45} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1.6} />
    </Svg>
  );
});

/** A solid slab: keys, tiles, answer buttons. Light from above, a fine foot. `down` draws it pressed in. */
export function Slab({ w, h = w, color, r = 24, down, lip = 6, children, style }: { w: number; h?: number; color: string; r?: number; down?: boolean; lip?: number; children?: ReactNode; style?: ViewStyle }) {
  const solid = isHex(color);
  const d = down ? lip * 0.7 : 0;
  return (
    <View style={[{ width: w, height: h, borderRadius: r, backgroundColor: solid ? mix(color, INK, 0.62) : 'rgba(0,0,0,0.3)' }, style]}>
      <LinearGradientView
        colors={solid ? [mix(color, '#FFFFFF', down ? 0.04 : 0.14), mix(color, INK, down ? 0.2 : 0.12)] : [color, color]}
        style={{ position: 'absolute', left: 0, right: 0, top: d, height: h - lip, borderRadius: r, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}
      >
        {children}
      </LinearGradientView>
    </View>
  );
}

// ─────────────────────────────── Clock-driven sprites ───────────────────────────────

export interface SpriteProps {
  x: number;
  y: number;
  /** Size of the box the content is centered in. */
  size: number;
  /** Game time the sprite appeared; drives the pop-in. */
  t0: number;
  /** Pop-in duration (ms). 0 disables it. */
  appear?: number;
  /** Fade out starting at this game time (optional). */
  fadeAt?: number;
  fadeDur?: number;
  children: ReactNode;
  style?: ViewStyle;
}

/**
 * A positioned element with a clean lifecycle on the game clock:
 *  - spawn: it comes up out of light, from 94% to full size in 120 ms, with a fine ring around it,
 *    so the eye finds it the moment it exists. It is readable from the first frame;
 *  - exit: optional plain fade from `fadeAt`.
 */
export function Sprite({ x, y, size, t0, appear = 120, fadeAt, fadeDur = 160, children, style }: SpriteProps) {
  const clock = useClock();
  const dur = appear > 0 ? Math.min(appear, 140) : 0;
  const anim = useAnimatedStyle(() => {
    const age = clock.value - t0;
    const k = dur > 0 ? Math.min(1, Math.max(0, age / dur)) : 1;
    const e = 1 - (1 - k) * (1 - k) * (1 - k);
    let opacity = Math.min(1, k * 2);
    if (fadeAt !== undefined && clock.value > fadeAt) opacity *= 1 - Math.min(1, (clock.value - fadeAt) / fadeDur);
    return { opacity, transform: [{ scale: dur > 0 ? 0.94 + 0.06 * e : 1 }] };
  });
  const tele = useAnimatedStyle(() => {
    const k = dur > 0 ? Math.min(1, Math.max(0, (clock.value - t0) / (dur + 60))) : 1;
    return { opacity: k > 0 && k < 1 ? 0.6 * (1 - k) : 0, transform: [{ scale: 1.16 - 0.14 * (1 - (1 - k) * (1 - k)) }] };
  });
  return (
    <>
      {dur > 0 ? (
        <Animated.View testID="fx" pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: 'rgba(255,255,255,0.9)' }, tele]} />
      ) : null}
      <Animated.View style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style, anim]}>
        {children}
      </Animated.View>
    </>
  );
}

/**
 * The approach ring: starts wide and closes onto the target exactly when its window ends.
 * Players read "time left" from it without any numbers.
 */
export function ApproachRing({ x, y, size, t0, window: win, color, thickness = 6 }: { x: number; y: number; size: number; t0: number; window: number; color: string; thickness?: number }) {
  const clock = useClock();
  const anim = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - t0) / win));
    return { opacity: 0.45 + 0.55 * k, transform: [{ scale: 2.1 - 1.1 * k }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: thickness, borderColor: color }, anim]}
    />
  );
}

/** Horizontal bar that drains from full to empty over [t0, t0 + dur]. */
export function DrainBar({ x, y, width, height = 18, t0, dur, color, track = 'rgba(12,8,36,0.45)' }: { x: number; y: number; width: number; height?: number; t0: number; dur: number; color: string; track?: string }) {
  const clock = useClock();
  const anim = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - t0) / dur));
    return { transform: [{ translateX: (-width * k) / 2 }, { scaleX: Math.max(0.001, 1 - k) }] };
  });
  return (
    <View style={{ position: 'absolute', left: x - width / 2, top: y - height / 2, width, height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ width, height, borderRadius: height / 2, backgroundColor: color, borderTopWidth: 2, borderTopColor: 'rgba(255,255,255,0.4)' }, anim]} />
    </View>
  );
}

/** A soft pulsing halo (decorative). */
export function Pulse({ x, y, size, color, period = 1200, clock }: { x: number; y: number; size: number; color: string; period?: number; clock: SharedValue<number> }) {
  const anim = useAnimatedStyle(() => {
    const k = (clock.value % period) / period;
    return { opacity: 0.4 * (1 - k), transform: [{ scale: 0.8 + 0.4 * k }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: color }, anim]} />;
}

// ─────────────────────────────── Text ───────────────────────────────

/**
 * Text on the stage. Small text (up to 44 units) is a hint: it sits on its own dark pill in
 * the body face, so it reads on any scene. Larger text is a sign: display face, ink shadow.
 */
export function StageText({ x, y, width = 820, size = 40, color = palette.text, children, mono, weight = 'display', align = 'center' }: {
  x: number; y: number; width?: number; size?: number; color?: string; children: ReactNode; mono?: boolean; weight?: 'display' | 'body'; align?: 'center' | 'left' | 'right';
}) {
  if (size <= HINT_MAX && !mono) {
    if (!children) return null;
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left: x - width / 2, top: y - 40, width, alignItems: 'center' }}>
        <View style={{ backgroundColor: 'rgba(16,12,40,0.66)', borderRadius: 22, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 30, paddingVertical: 12 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: Math.max(HINT_MIN, size), lineHeight: Math.max(HINT_MIN, size) * 1.3, color: color.startsWith('rgba(255') ? palette.white : color, textAlign: 'center' }}>{children}</Text>
        </View>
      </View>
    );
  }
  const family = mono ? numeral.fontFamily : weight === 'display' ? fonts.display : fonts.bodyBold;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - width / 2, top: y - size * 0.7, width }}>
      <Text style={{ fontFamily: family, fontVariant: mono ? numeral.fontVariant : undefined, fontSize: size, lineHeight: size * 1.3, color, textAlign: align, letterSpacing: weight === 'display' ? 1 : 0, textShadowColor: 'rgba(12,8,36,0.55)', textShadowOffset: { width: 0, height: Math.max(2, size * 0.06) }, textShadowRadius: 1 }}>{children}</Text>
    </View>
  );
}
const HINT_MAX = 44;
const HINT_MIN = 36;

// ─────────────────────────────── Movers ───────────────────────────────

/**
 * A sprite whose position is a worklet function of game time. The same function is
 * called on the JS thread for hit-testing, so what you see is exactly what is judged.
 */
export function Mover({ pos, size, children, rotate }: { pos: (t: number) => [number, number]; size: number; children: ReactNode; rotate?: (t: number) => number }) {
  const clock = useClock();
  const anim = useAnimatedStyle(() => {
    const [x, y] = pos(clock.value);
    const r = rotate ? rotate(clock.value) : 0;
    return { transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }, { rotate: `${r}rad` }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size, alignItems: 'center', justifyContent: 'center' }, anim]}>{children}</Animated.View>;
}
