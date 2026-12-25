/**
 * Splash: picks up exactly where the system splash leaves off (the mark on night blue), then the
 * mark glides to its place as the first letter and the name appears on the beat of the logo sound.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Appear, ease, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { getSave } from '@/store/store';
import { Light } from '@/fx/Light';
import { brand } from '@/theme/tokens';
import { Mark, markInWordmark, Wordmark, wordmarkHeight } from '@/ui/Logo';
import { AppText } from '@/ui/Text';

/** Browsers stay silent until the first touch, so the web build waits for one. */
const NEEDS_GESTURE = Platform.OS === 'web';
/** The size of the mark in the system splash picture (scripts/generate-assets.mjs). */
const SYSTEM_MARK = 112;
/** The hit in the logo sound. */
const BEAT = 620;
const LEAVE_AT = 2000;

export default function Splash() {
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const wordW = Math.min(width * 0.76, height * 0.62, 560);
  const wordH = wordmarkHeight(wordW);
  // The mark is the first letter of the name, so it glides there and becomes it.
  const m = markInWordmark(wordW);
  const mark = Math.max(SYSTEM_MARK, m.size);
  const toX = m.x - wordW / 2;
  const toY = m.y - wordH / 2;
  const glow = wordW * 1.9;

  const [landed, setLanded] = useState(false);
  const left = useRef(false);
  const step = useSharedValue(0);
  const stamp = useSharedValue(0);
  const out = useSharedValue(1);

  const leave = () => {
    if (left.current) return;
    left.current = true;
    Audio.unlock();
    out.value = withTiming(0, { duration: MOTION.exitMs });
    setTimeout(() => router.replace(getSave().photoWarningAck ? '/menu' : '/warning'), MOTION.exitMs);
  };

  useEffect(() => {
    if (!NEEDS_GESTURE) Audio.play('splash_logo');
    step.value = withTiming(1, { duration: MOTION.heroMs, easing: ease.move });
    stamp.value = withDelay(BEAT - 80, withTiming(1, { duration: MOTION.moveMs, easing: ease.enter }));
    const beat = setTimeout(() => setLanded(true), BEAT);
    const go = NEEDS_GESTURE ? undefined : setTimeout(leave, LEAVE_AT);
    return () => {
      clearTimeout(beat);
      clearTimeout(go);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const small = SYSTEM_MARK / mark;
  const end = m.size / mark;
  const markStyle = useAnimatedStyle(() => ({
    opacity: reduce ? 1 - Math.min(1, stamp.value * 2) : 1 - Math.max(0, (stamp.value - 0.5) * 2),
    transform: reduce ? [{ scale: small }] : [{ translateX: toX * step.value }, { translateY: toY * step.value }, { scale: small + (end - small) * step.value }],
  }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, stamp.value * 2) }));
  const raysStyle = useAnimatedStyle(() => ({ opacity: step.value }));
  const outStyle = useAnimatedStyle(() => ({ opacity: out.value }));

  return (
    <Pressable style={styles.root} onPress={leave} accessibilityRole="button" accessibilityLabel="Millis. Tap to start">
      <Animated.View style={[StyleSheet.absoluteFill, raysStyle]}>
        <Light kind="glow" color={brand.light} opacity={0.6} style={{ left: (width - glow) / 2, top: (height - glow) / 2, width: glow, height: glow }} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, outStyle]}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: (height - wordH) / 2 }, wordStyle]}>
          <Wordmark height={wordH} />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: (width - mark) / 2, top: (height - mark) / 2 }, markStyle]}>
          <Mark size={mark} />
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: (height + wordH) / 2 + 18 }}>
          {landed ? (
            <Appear>
              <AppText variant="heading" color="#FFFFFF" align="center" style={{ fontSize: Math.max(18, wordH * 0.24), lineHeight: Math.max(24, wordH * 0.32) }}>
                {NEEDS_GESTURE ? 'Tap to start' : 'How fast are you?'}
              </AppText>
            </Appear>
          ) : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.night },
});
