/**
 * Soft light: a bloom, a ring of light and light at the screen's edges. Three small pictures
 * (scripts/generate-fx.mjs), tinted to any colour and moved only by transform and opacity, so
 * they cost no more than any other view. Emphasis in Millis is light, not size.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useMemo, type ComponentProps, type ComponentType } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { ease, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { createRng } from '@/engine/rng';
import { useScreen } from '@/stage/zoom';
import { withAlpha } from '@/theme/tokens';

export const LIGHT = {
  glow: require('../../assets/fx/glow.png'),
  halo: require('../../assets/fx/halo.png'),
  vignette: require('../../assets/fx/vignette.png'),
} as const;

type ViewStyles = ComponentProps<typeof Animated.View>['style'];

/** One light, tinted. Its style may be animated: only transform and opacity ever change. */
export const LightImage = Animated.Image as unknown as ComponentType<{ source: number; tintColor: string; style?: ViewStyles; resizeMode?: 'stretch'; fadeDuration?: number; testID?: string }>;

/** A still light. Give it a size and a place through `style`. */
export function Light({ kind, color, opacity = 1, style }: { kind: keyof typeof LIGHT; color: string; opacity?: number; style?: ViewStyles }) {
  return <LightImage source={LIGHT[kind]} tintColor={color} resizeMode="stretch" fadeDuration={0} style={[{ position: 'absolute', opacity }, style]} />;
}

/**
 * Quiet, darker edges: depth, and the eye stays in the middle. Two plain gradients, because a dark
 * tint of a soft picture shows steps.
 */
export function Corners({ color, strength = 0.45 }: { color: string; strength?: number }) {
  const edge = withAlpha(color, strength);
  const none = withAlpha(color, 0);
  return (
    <>
      <LinearGradient pointerEvents="none" colors={[edge, none, none, edge]} locations={[0, 0.3, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      <LinearGradient pointerEvents="none" colors={[edge, none, none, edge]} locations={[0, 0.22, 0.72, 1]} style={StyleSheet.absoluteFill} />
    </>
  );
}

/** Light that comes up slowly behind something important, and stays. */
export function Halo({ color, size, strength = 0.5, delay = 0 }: { color: string; size: number; strength?: number; delay?: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: MOTION.heroMs, easing: ease.move }));
  }, [p, delay]);
  const style = useAnimatedStyle(() => ({ opacity: strength * p.value }));
  return (
    <View pointerEvents="none" style={styles.centre}>
      <LightImage source={LIGHT.glow} tintColor={color} fadeDuration={0} style={[{ width: size, height: size }, style]} />
    </View>
  );
}

const Mote = memo(function Mote({ x, y, rise, size, color, delay, dur, strength }: { x: number; y: number; rise: number; size: number; color: string; delay: number; dur: number; strength: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: dur, easing: Easing.linear }));
  }, [p, delay, dur]);
  const style = useAnimatedStyle(() => ({ opacity: strength * Math.sin(Math.PI * p.value), transform: [{ translateY: -rise * p.value }] }));
  return <LightImage source={LIGHT.glow} tintColor={color} fadeDuration={0} style={[{ position: 'absolute', left: x, top: y, width: size, height: size }, style]} />;
});

/** A few points of light drift up once and go out. Only for milestones and the two endings. */
export function Motes({ colors, count = 14 }: { colors: string[]; count?: number }) {
  const reduce = useReduceMotion();
  const { width, height } = useScreen();
  const motes = useMemo(() => {
    const r = createRng(count * 31);
    return Array.from({ length: count }, (_, i) => ({
      x: r.range(0, width), y: r.range(height * 0.3, height), rise: r.range(60, 150), size: r.range(8, 22),
      color: colors[i % colors.length] as string, delay: r.range(0, 1100), dur: r.range(2200, 3600), strength: r.range(0.4, 0.9),
    }));
    // One set for the life of the moment: a new array of the same colours must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, width, height]);
  if (reduce) return null;
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{motes.map((m, i) => <Mote key={i} {...m} />)}</View>;
}

const styles = StyleSheet.create({ centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' } });
