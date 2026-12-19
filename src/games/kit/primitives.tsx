/**
 * Visual building blocks for mini-games. Everything time-based reads the game clock
 * shared value, so visuals freeze on pause and always match what the judge sees.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle, Defs, G, Line, LinearGradient, Mask, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { fonts, palette, withAlpha } from '@/theme/tokens';
import { useClock } from './context';
import { STAGE_H, STAGE_W } from './types';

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

export const Glyph = memo(function Glyph({ shape, size, color, outline, strokeWidth = 7, rotate = 0 }: GlyphProps) {
  const fill = outline ? 'none' : color;
  const stroke = outline ? color : 'none';
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" style={rotate ? { transform: [{ rotate: `${rotate}deg` }] } : undefined}>
      {shape === 'circle' ? (
        <Circle cx={50} cy={50} r={outline ? 42 : 44} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
      ) : shape === 'ring' ? (
        <Circle cx={50} cy={50} r={38} fill="none" stroke={color} strokeWidth={outline ? strokeWidth : 16} />
      ) : (
        <Path d={PATHS[shape] ?? ''} fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      )}
    </Svg>
  );
});

// ─────────────────────────────── Orbs ───────────────────────────────

export const Orb = memo(function Orb({ size, color, core = palette.white, glow = true }: { size: number; color: string; core?: string; glow?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        ...(glow ? { shadowColor: color, shadowOpacity: 0.9, shadowRadius: size * 0.35, shadowOffset: { width: 0, height: 0 }, elevation: 10 } : null),
      }}
    >
      <View style={{ width: size * 0.62, height: size * 0.62, borderRadius: size, backgroundColor: withAlpha(core, 0.55) }} />
      <View style={{ position: 'absolute', width: size * 0.26, height: size * 0.26, borderRadius: size, backgroundColor: core, top: size * 0.18, left: size * 0.24, opacity: 0.85 }} />
    </View>
  );
});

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
 *  - spawn: a thin ring closes onto it while it scales in from 60% (120 ms, ease-out, no
 *    overshoot), so the eye is pulled to it the moment it exists;
 *  - exit: optional fade with a slight shrink from `fadeAt`.
 */
export function Sprite({ x, y, size, t0, appear = 120, fadeAt, fadeDur = 160, children, style }: SpriteProps) {
  const clock = useClock();
  const dur = appear > 0 ? Math.min(appear, 140) : 0;
  const anim = useAnimatedStyle(() => {
    const age = clock.value - t0;
    const k = dur > 0 ? Math.min(1, Math.max(0, age / dur)) : 1;
    const e = 1 - (1 - k) * (1 - k) * (1 - k);
    let opacity = Math.min(1, k * 1.6);
    let out = 0;
    if (fadeAt !== undefined && clock.value > fadeAt) {
      out = Math.min(1, (clock.value - fadeAt) / fadeDur);
      opacity *= 1 - out;
    }
    return { opacity, transform: [{ scale: (dur > 0 ? 0.6 + 0.4 * e : 1) * (1 - 0.12 * out) }] };
  });
  const tele = useAnimatedStyle(() => {
    const k = dur > 0 ? Math.min(1, Math.max(0, (clock.value - t0) / (dur + 60))) : 1;
    return { opacity: k > 0 && k < 1 ? 0.55 * (1 - k) : 0, transform: [{ scale: 1.5 - 0.5 * (1 - (1 - k) * (1 - k)) }] };
  });
  return (
    <>
      {dur > 0 ? (
        <Animated.View testID="fx" pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: 'rgba(255,255,255,0.8)' }, tele]} />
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
    return { opacity: 0.25 + 0.75 * k, transform: [{ scale: 2.1 - 1.1 * k }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: thickness, borderColor: color }, anim]}
    />
  );
}

/** Horizontal bar that drains from full to empty over [t0, t0 + dur]. */
export function DrainBar({ x, y, width, height = 14, t0, dur, color, track = 'rgba(255,255,255,0.08)' }: { x: number; y: number; width: number; height?: number; t0: number; dur: number; color: string; track?: string }) {
  const clock = useClock();
  const anim = useAnimatedStyle(() => {
    const k = Math.min(1, Math.max(0, (clock.value - t0) / dur));
    return { transform: [{ translateX: (-width * k) / 2 }, { scaleX: Math.max(0.001, 1 - k) }] };
  });
  return (
    <View style={{ position: 'absolute', left: x - width / 2, top: y - height / 2, width, height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ width, height, borderRadius: height / 2, backgroundColor: color }, anim]} />
    </View>
  );
}

/** A soft pulsing halo (decorative). */
export function Pulse({ x, y, size, color, period = 1200, clock }: { x: number; y: number; size: number; color: string; period?: number; clock: SharedValue<number> }) {
  const anim = useAnimatedStyle(() => {
    const k = (clock.value % period) / period;
    return { opacity: 0.5 * (1 - k), transform: [{ scale: 0.6 + 0.8 * k }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2, borderWidth: 4, borderColor: color }, anim]} />;
}

// ─────────────────────────────── Text ───────────────────────────────

export function StageText({ x, y, width = 600, size = 40, color = palette.text, children, mono, weight = 'display', align = 'center' }: {
  x: number; y: number; width?: number; size?: number; color?: string; children: ReactNode; mono?: boolean; weight?: 'display' | 'body'; align?: 'center' | 'left' | 'right';
}) {
  const family = mono ? fonts.monoBold : weight === 'display' ? fonts.display : fonts.bodyBold;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - width / 2, top: y - size * 0.7, width }}>
      <Text style={{ fontFamily: family, fontSize: size, lineHeight: size * 1.3, color, textAlign: align, letterSpacing: weight === 'display' ? 1 : 0 }}>{children}</Text>
    </View>
  );
}

// ─────────────────────────────── Backdrops ───────────────────────────────

export type Motif = 'grid' | 'dots' | 'rings' | 'rays' | 'hex' | 'waves' | 'stars' | 'lanes' | 'circuit' | 'none';

/**
 * Each game's atmosphere, static so it costs nothing per frame: a field tinted with the
 * game's own accent (strong at the top, falling to black), a soft focal glow where play
 * happens, and the game's motif. No hard edges, so the field blends into the screen.
 */
export const Backdrop = memo(function Backdrop({ motif, color, lanes = 3 }: { motif: Motif; color: string; lanes?: number }) {
  const c = withAlpha(color, 0.11);
  const c2 = withAlpha(color, 0.22);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={STAGE_W} height={STAGE_H}>
        <Defs>
          <LinearGradient id="field" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="0.2" stopColor={color} stopOpacity={0.15} />
            <Stop offset="0.6" stopColor={color} stopOpacity={0.05} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
          <RadialGradient id="fadeGrad" cx="50%" cy="50%" r="60%">
            <Stop offset="0.55" stopColor="#fff" stopOpacity={1} />
            <Stop offset="1" stopColor="#fff" stopOpacity={0} />
          </RadialGradient>
          <Mask id="fade" x="0" y="0" width={STAGE_W} height={STAGE_H} maskUnits="userSpaceOnUse">
            <Rect width={STAGE_W} height={STAGE_H} fill="url(#fadeGrad)" />
          </Mask>
          <RadialGradient id="focus" cx="50%" cy="52%" r="48%">
            <Stop offset="0" stopColor={color} stopOpacity={0.16} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
          <Pattern id="grid" width={75} height={75} patternUnits="userSpaceOnUse">
            <Path d="M75 0 H0 V75" fill="none" stroke={c} strokeWidth={2} />
          </Pattern>
          <Pattern id="dots" width={60} height={60} patternUnits="userSpaceOnUse">
            <Circle cx={30} cy={30} r={3} fill={c2} />
          </Pattern>
          <Pattern id="hex" width={104} height={180} patternUnits="userSpaceOnUse">
            <Path d="M52 0 L104 30 V90 L52 120 L0 90 V30 Z M52 120 V180" fill="none" stroke={c} strokeWidth={2} />
          </Pattern>
          <Pattern id="circuit" width={150} height={150} patternUnits="userSpaceOnUse">
            <Path d="M0 40 H50 L70 60 H150 M40 150 V100 L60 80 V0 M110 150 V120 H150" fill="none" stroke={c} strokeWidth={2} />
            <Circle cx={70} cy={60} r={5} fill={c2} />
            <Circle cx={60} cy={80} r={5} fill={c2} />
          </Pattern>
        </Defs>
        <Rect width={STAGE_W} height={STAGE_H} fill="url(#field)" />
        <Rect width={STAGE_W} height={STAGE_H} fill="url(#focus)" />
        <G mask="url(#fade)">
        {motif === 'grid' && <Rect width={STAGE_W} height={STAGE_H} fill="url(#grid)" />}
        {motif === 'dots' && <Rect width={STAGE_W} height={STAGE_H} fill="url(#dots)" />}
        {motif === 'hex' && <Rect width={STAGE_W} height={STAGE_H} fill="url(#hex)" />}
        {motif === 'circuit' && <Rect width={STAGE_W} height={STAGE_H} fill="url(#circuit)" />}
        {motif === 'rings' && (
          <G>
            {[120, 240, 360, 480, 600, 720].map((r) => (
              <Circle key={r} cx={STAGE_W / 2} cy={STAGE_H / 2} r={r} fill="none" stroke={c} strokeWidth={2} />
            ))}
          </G>
        )}
        {motif === 'rays' && (
          <G>
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i / 24) * Math.PI * 2;
              return <Line key={i} x1={STAGE_W / 2} y1={STAGE_H / 2} x2={STAGE_W / 2 + Math.cos(a) * 1000} y2={STAGE_H / 2 + Math.sin(a) * 1000} stroke={c} strokeWidth={2} />;
            })}
          </G>
        )}
        {motif === 'waves' && (
          <G>
            {Array.from({ length: 12 }, (_, i) => (
              <Path key={i} d={`M0 ${120 * i + 60} Q 225 ${120 * i + 10} 450 ${120 * i + 60} T 900 ${120 * i + 60}`} fill="none" stroke={c} strokeWidth={2} />
            ))}
          </G>
        )}
        {motif === 'stars' && (
          <G>
            {Array.from({ length: 70 }, (_, i) => {
              const x = (i * 337) % STAGE_W;
              const y = (i * 521) % STAGE_H;
              return <Circle key={i} cx={x} cy={y} r={(i % 3) + 1.5} fill={withAlpha(color, 0.15 + (i % 4) * 0.08)} />;
            })}
          </G>
        )}
        {motif === 'lanes' && (
          <G>
            {Array.from({ length: lanes - 1 }, (_, i) => (
              <Line key={i} x1={((i + 1) * STAGE_W) / lanes} y1={0} x2={((i + 1) * STAGE_W) / lanes} y2={STAGE_H} stroke={c2} strokeWidth={3} strokeDasharray="30 30" />
            ))}
          </G>
        )}
        </G>
      </Svg>
    </View>
  );
});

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
