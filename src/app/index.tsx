/**
 * Animated studio splash: the tick ring sweeps in, the spark ignites at zero,
 * the pulse draws the "M", the wordmark types itself, then the tagline.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { getSave } from '@/store/store';
import { palette, tierThemes } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { MarkPulse, MarkSpark, MarkTicks, WORDMARK, WordmarkLetter } from '@/ui/Logo';
import { AppText } from '@/ui/Text';

const NEEDS_GESTURE = Platform.OS === 'web';

function Letter({ index, height, delay }: { index: number; height: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 380, easing: Easing.out(Easing.back(1.6)) }));
  }, [p, delay]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 1.4), transform: [{ translateY: (1 - p.value) * 14 }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <WordmarkLetter index={index} height={height} />
    </Animated.View>
  );
}

export default function Splash() {
  const { width, height } = useWindowDimensions();
  const mark = Math.min(width * 0.52, height * 0.3, 280);
  const wordH = mark * 0.2;
  const [awaitingTap, setAwaitingTap] = useState(false);
  const left = useRef(false);

  const ring = useSharedValue(0);
  const spark = useSharedValue(0);
  const wipe = useSharedValue(0);
  const tag = useSharedValue(0);
  const out = useSharedValue(1);
  const hint = useSharedValue(0);

  const leave = () => {
    if (left.current) return;
    left.current = true;
    Audio.unlock();
    out.value = withTiming(0, { duration: 380 });
    setTimeout(() => router.replace(getSave().photoWarningAck ? '/menu' : '/warning'), 400);
  };

  useEffect(() => {
    if (!NEEDS_GESTURE) Audio.play('splash_logo');
    ring.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    spark.value = withDelay(560, withSequence(withTiming(1.35, { duration: 180, easing: Easing.out(Easing.quad) }), withTiming(1, { duration: 240 })));
    wipe.value = withDelay(640, withTiming(1, { duration: 560, easing: Easing.inOut(Easing.cubic) }));
    tag.value = withDelay(1750, withTiming(1, { duration: 600 }));
    const t = setTimeout(() => {
      if (NEEDS_GESTURE) {
        setAwaitingTap(true);
        hint.value = withRepeat(withTiming(1, { duration: 900 }), -1, true);
      } else leave();
    }, 2900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ringStyle = useAnimatedStyle(() => ({ opacity: ring.value, transform: [{ rotate: `${(1 - ring.value) * -40}deg` }, { scale: 0.82 + 0.18 * ring.value }] }));
  const sparkStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, spark.value), transform: [{ scale: spark.value }] }));
  const wipeStyle = useAnimatedStyle(() => ({ width: mark * wipe.value }));
  const tagStyle = useAnimatedStyle(() => ({ opacity: tag.value, transform: [{ translateY: (1 - tag.value) * 8 }] }));
  const outStyle = useAnimatedStyle(() => ({ opacity: out.value }));
  const hintStyle = useAnimatedStyle(() => ({ opacity: 0.45 + 0.55 * hint.value }));

  const letters = WORDMARK.paths.length;
  const wordW = (WORDMARK.width / WORDMARK.height) * wordH;

  return (
    <Pressable style={styles.root} onPress={leave} accessibilityRole="button" accessibilityLabel="Millis. Tap to continue">
      <Background theme={tierThemes.warmup} intensity={0.6} />
      <Animated.View style={[styles.center, outStyle]}>
        <View style={{ width: mark, height: mark }}>
          <Animated.View style={[StyleSheet.absoluteFill, ringStyle]}>
            <MarkTicks size={mark} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, sparkStyle]}>
            <MarkSpark size={mark} />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute', left: 0, top: 0, height: mark, overflow: 'hidden' }, wipeStyle]}>
            <MarkPulse size={mark} />
          </Animated.View>
        </View>
        <View style={{ width: wordW, height: wordH, marginTop: mark * 0.14 }}>
          {Array.from({ length: letters }, (_, i) => (
            <Letter key={i} index={i} height={wordH} delay={1150 + i * 75} />
          ))}
        </View>
        <Animated.View style={[{ marginTop: 22 }, tagStyle]}>
          <AppText variant="label" color={palette.spark} align="center" style={{ letterSpacing: 4 }}>
            50 levels. One human limit.
          </AppText>
        </Animated.View>
        {awaitingTap ? (
          <Animated.View style={[{ marginTop: 48 }, hintStyle]}>
            <AppText variant="caption" color={palette.textDim} align="center">
              Click or tap to enter · sound on for the full experience
            </AppText>
          </Animated.View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ink },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
