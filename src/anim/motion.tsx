/**
 * The motion system. One entrance, one exit, three curves. Spec and sources: docs/RESEARCH-MOTION.md.
 *
 *   arrive: 200 ms on `ease.enter`, opacity 0 to 1 and 8 px of travel
 *   leave:  120 ms fade on `ease.exit`
 *   move:   240 ms on `ease.move`, for something already on screen
 *   hero:   480 ms on `ease.hero`, only for milestones and the endings of levels 30 and 50
 *
 * No springs, bounces, wobble or stretch: lint rejects them. Emphasis is light (src/fx/Light.tsx).
 * Reduce motion keeps the fades and drops the travel.
 */
import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, FadeOut, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useSave } from '@/store/store';

export const MOTION = {
  enterMs: 200,
  exitMs: 120,
  /** Small state changes: a switch, a countdown digit, a bar filling. */
  quickMs: 120,
  /** Something already on screen changing place. */
  moveMs: 240,
  /** Light fading after an event. */
  lightMs: 320,
  /** Milestones and the two endings. */
  heroMs: 480,
  /** The colour wash of a new tier or the next game. Off with Reduce flashing. */
  flashMs: 320,
  slidePx: 8,
  press: { downMs: 80, upMs: 160 },
  stagger: 30,
} as const;

/** `bezierFn` gives plain functions, which a worklet may capture. `Easing.bezier` gives an object, which it may not. */
export const ease = {
  /** Arriving, and answering a finger: most of the way there in the first third. */
  enter: Easing.bezierFn(0.16, 1, 0.3, 1),
  /** Leaving. */
  exit: Easing.bezierFn(0.4, 0, 1, 1),
  /** Already on screen: starts and stops gently. */
  move: Easing.bezierFn(0.3, 0, 0.1, 1),
  /** Rare celebrations: passes the mark by less than 1% and settles. */
  hero: Easing.bezierFn(0.2, 1.1, 0.3, 1),
} as const;

export const exitFade = FadeOut.duration(MOTION.exitMs);

export function useReduceMotion(): boolean {
  return useSave((s) => s.settings.reduceMotion);
}

/**
 * The standard entrance for a panel, card or line of text. It only animates in. The screen it
 * sits on fades out as a whole (Scrim), so nothing here needs an exit of its own. Something that
 * leaves by itself goes inside `FadeAway`.
 */
export function Appear({ children, delay = 0, from = 'below', style }: { children: ReactNode; delay?: number; from?: 'below' | 'above' | 'none'; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: MOTION.enterMs, easing: ease.enter }));
  }, [p, delay]);
  const dir = from === 'below' ? 1 : from === 'above' ? -1 : 0;
  const slide = reduce ? 0 : MOTION.slidePx * dir;
  const anim = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateY: (1 - p.value) * slide }],
  }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

/**
 * Fades its children out when they are removed. A layout animation takes over opacity, so it
 * always gets a view to itself, never the one that carries an animated style.
 */
export function FadeAway({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Animated.View exiting={exitFade} style={style}>{children}</Animated.View>;
}

/**
 * The rare entrance: milestones and the two endings. It rises a little further, a little slower,
 * and passes its mark by a hair. Reduce motion: a plain fade.
 */
export function Celebrate({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const reduce = useReduceMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: MOTION.heroMs, easing: ease.hero }));
  }, [p, delay]);
  const travel = reduce ? 0 : MOTION.slidePx * 3;
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value), transform: [{ translateY: (1 - p.value) * travel }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
