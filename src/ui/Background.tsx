/**
 * Layered, tier-themed backdrop: gradient → drifting glow blobs → tier particles
 * (bubbles, embers, heat shimmer, gold dust, prismatic sparks) → fine grain.
 * One shared looping value drives every particle, so it is cheap on the UI thread.
 */
import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import Svg, { Circle } from 'react-native-svg';
import { createRng } from '@/engine/rng';
import { useSave } from '@/store/store';
import { withAlpha, type TierTheme } from '@/theme/tokens';

const LOOP_MS = 24000;

interface ParticleSpec {
  x: number;
  y: number;
  size: number;
  speed: number;
  sway: number;
  phase: number;
  color: string;
}

function Particle({ p, t, w, h, rise, twinkle }: { p: ParticleSpec; t: SharedValue<number>; w: number; h: number; rise: boolean; twinkle: boolean }) {
  const style = useAnimatedStyle(() => {
    const k = (t.value * p.speed + p.phase) % 1;
    const y = rise ? h * (1.05 - k * 1.15) : p.y * h;
    const x = p.x * w + Math.sin((k + p.phase) * Math.PI * 2) * p.sway;
    const fade = rise ? Math.sin(k * Math.PI) : 0.35 + 0.65 * Math.abs(Math.sin((k * 3 + p.phase) * Math.PI));
    return {
      opacity: twinkle ? fade : fade * 0.8,
      transform: [{ translateX: x }, { translateY: y }, { scale: twinkle ? 0.6 + 0.6 * fade : 1 }],
    };
  });
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: 0, top: 0, width: p.size, height: p.size, borderRadius: p.size, backgroundColor: p.color, shadowColor: p.color, shadowOpacity: 0.9, shadowRadius: p.size * 1.5, shadowOffset: { width: 0, height: 0 } },
        style,
      ]}
    />
  );
}

function Blob({ t, color, size, x, y, dx, dy, phase }: { t: SharedValue<number>; color: string; size: number; x: number; y: number; dx: number; dy: number; phase: number }) {
  const style = useAnimatedStyle(() => {
    const a = (t.value + phase) * Math.PI * 2;
    return { transform: [{ translateX: x + Math.sin(a) * dx }, { translateY: y + Math.cos(a * 0.7) * dy }, { scale: 1 + 0.08 * Math.sin(a * 1.3) }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.55 }, style]} />;
}

/** Beast Mode heat shimmer: soft bands rising and wobbling. */
function Shimmer({ t, color, w, h }: { t: SharedValue<number>; color: string; w: number; h: number }) {
  return (
    <>
      {[0, 0.33, 0.66].map((ph) => (
        <ShimmerBand key={ph} t={t} color={color} w={w} h={h} phase={ph} />
      ))}
    </>
  );
}
function ShimmerBand({ t, color, w, h, phase }: { t: SharedValue<number>; color: string; w: number; h: number; phase: number }) {
  const style = useAnimatedStyle(() => {
    const k = (t.value * 6 + phase) % 1;
    return { opacity: 0.22 * Math.sin(k * Math.PI), transform: [{ translateY: h * (1 - k * 1.2) }, { skewX: `${Math.sin(k * 12) * 6}deg` }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: -w * 0.1, width: w * 1.2, height: h * 0.25 }, style]}>
      <LinearGradient colors={['transparent', withAlpha(color, 0.6), 'transparent']} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/** Legendary holographic sweep: a diagonal light band crossing the screen. */
function HoloSweep({ t, colors, w, h }: { t: SharedValue<number>; colors: [string, string, string]; w: number; h: number }) {
  const style = useAnimatedStyle(() => {
    const k = (t.value * 3) % 1;
    return { opacity: 0.16, transform: [{ translateX: -w + k * w * 2.4 }, { rotate: '20deg' }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', top: -h * 0.25, width: w * 0.6, height: h * 1.5 }, style]}>
      <LinearGradient colors={['transparent', colors[0], colors[1], colors[2], 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const Grain = memo(function Grain({ w, h }: { w: number; h: number }) {
  const dots = useMemo(() => {
    const r = createRng(42);
    return Array.from({ length: Math.min(900, Math.round((w * h) / 1400)) }, () => ({ x: r.range(0, w), y: r.range(0, h), o: r.range(0.02, 0.07), s: r.range(0.5, 1.2) }));
  }, [w, h]);
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      {dots.map((d, i) => (
        <Circle key={i} cx={d.x} cy={d.y} r={d.s} fill="#FFFFFF" opacity={d.o} />
      ))}
    </Svg>
  );
});

export function Background({ theme, intensity = 1, particles = true }: { theme: TierTheme; intensity?: number; particles?: boolean }) {
  const { width: w, height: h } = useWindowDimensions();
  const reduceMotion = useSave((s) => s.settings.reduceMotion);
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: LOOP_MS, easing: Easing.linear }), -1, false);
  }, [t, reduceMotion]);

  const id = theme.id;
  const specs = useMemo(() => {
    const r = createRng(id.length * 97 + 13);
    const count = id === 'beast' ? 26 : id === 'legendary' || id === 'beyond' ? 30 : 16;
    const colors = [theme.primary, theme.secondary, theme.tertiary];
    return Array.from({ length: Math.round(count * intensity) }, (_, i): ParticleSpec => ({
      x: r.next(),
      y: r.next(),
      size: id === 'beast' ? r.range(2, 4.5) : id === 'warmup' ? r.range(3, 7) : r.range(2, 5),
      speed: id === 'beast' ? r.int(5, 9) : id === 'warmup' ? r.int(1, 2) : r.int(2, 4),
      sway: r.range(8, 40),
      phase: r.next(),
      color: colors[i % (id === 'beyond' || id === 'legendary' ? 3 : 2)] as string,
    }));
  }, [id, intensity, theme.primary, theme.secondary, theme.tertiary]);

  const rise = id !== 'legendary' && id !== 'beyond';
  const big = Math.max(w, h);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      <LinearGradient colors={[theme.bg[0], theme.bg[1], theme.bg[2]]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <Blob t={t} color={withAlpha(theme.primary, 0.16)} size={big * 0.9} x={w * 0.15} y={h * 0.18} dx={w * 0.12} dy={h * 0.05} phase={0} />
      <Blob t={t} color={withAlpha(theme.secondary, 0.13)} size={big * 0.8} x={w * 0.9} y={h * 0.78} dx={w * 0.1} dy={h * 0.06} phase={0.5} />
      {id === 'beast' && !reduceMotion ? <Shimmer t={t} color={theme.secondary} w={w} h={h} /> : null}
      {(id === 'legendary' || id === 'beyond') && !reduceMotion ? (
        <HoloSweep t={t} colors={[withAlpha(theme.primary, 0.5), withAlpha(theme.secondary, 0.5), withAlpha(theme.tertiary, 0.5)]} w={w} h={h} />
      ) : null}
      {particles && !reduceMotion ? specs.map((p, i) => <Particle key={`${id}${i}`} p={p} t={t} w={w} h={h} rise={rise} twinkle={!rise} />) : null}
      <Grain w={Math.round(w)} h={Math.round(h)} />
      <LinearGradient colors={['transparent', 'rgba(0,0,0,0.55)']} locations={[0.55, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}
