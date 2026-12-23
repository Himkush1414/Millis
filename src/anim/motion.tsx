/**
 * Motion for UI: one smooth ease-out entrance, a quick fade on exit. Nothing oscillates.
 *
 *   enter: 220 ms, cubic ease-out, opacity 0 → 1, 10 px slide, scale 0.98 → 1
 *   exit:  150 ms fade
 *
 * Springs are only for real celebrations (milestones, the level 30 and 50 endings) and
 * live in `celebrate`. Every UI spring elsewhere is critically damped: it settles without
 * overshoot. Reduce motion keeps the fade and drops the slide and scale.
 */
import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, FadeOut, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useSave } from '@/store/store';

export const MOTION = {
  enterMs: 220,
  exitMs: 150,
  /** Small state changes: a toggle, a countdown digit, a bar filling. */
  quickMs: 120,
  /** The colour wash of a new tier or the next game. Off with Reduce flashing. */
  flashMs: 320,
  slidePx: 10,
  scaleFrom: 0.98,
  press: { downMs: 60, upMs: 120 },
  stagger: 40,
} as const;

export const easeOut = Easing.out(Easing.cubic);

/**
 * A critically damped spring: damping = 2·√(stiffness·mass). Settles in about 250 ms
 * with no overshoot. Use for values that follow input (meters, sliders).
 */
export const uiSpring = { stiffness: 320, mass: 1, damping: 2 * Math.sqrt(320), overshootClamping: true } as const;

/** Only for celebrations: one gentle overshoot, never a repeating wobble. */
export const celebrateSpring = { stiffness: 220, mass: 1, damping: 18 } as const;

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
    p.value = withDelay(delay, withTiming(1, { duration: MOTION.enterMs, easing: easeOut }));
  }, [p, delay]);
  const dir = from === 'below' ? 1 : from === 'above' ? -1 : 0;
  const slide = reduce ? 0 : MOTION.slidePx * dir;
  const scaleFrom = reduce ? 1 : MOTION.scaleFrom;
  const anim = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateY: (1 - p.value) * slide }, { scale: scaleFrom + (1 - scaleFrom) * p.value }],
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
