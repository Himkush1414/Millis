/**
 * Splash: picks up exactly where the system splash leaves off (Milli on night blue), then Milli
 * steps forward, the wordmark lands on the beat of the logo sound, and Milli cheers.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Appear, ease, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { Character } from '@/characters/Character';
import { getSave } from '@/store/store';
import { Light } from '@/fx/Light';
import { brand } from '@/theme/tokens';
import { Wordmark } from '@/ui/Logo';
import { AppText } from '@/ui/Text';

/** Browsers stay silent until the first touch, so the web build waits for one. */
const NEEDS_GESTURE = Platform.OS === 'web';
/** The size Milli has in the system splash picture (app.config.ts). */
const SYSTEM_MILLI = 150;
/** The hit in the logo sound. */
const BEAT = 620;
const LEAVE_AT = 2000;

export default function Splash() {
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const wordW = Math.min(width * 0.76, height * 0.62, 560);
  const wordH = wordW * 0.28;
  const milli = Math.min(width * 0.72, height * 0.4, 460);
  const up = wordH * 0.72;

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

  const from = reduce ? 1 : SYSTEM_MILLI / milli;
  const milliStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -up * step.value }, { scale: from + (1 - from) * step.value }] }));
  const lift = reduce ? 0 : MOTION.slidePx;
  const wordStyle = useAnimatedStyle(() => ({ opacity: stamp.value, transform: [{ translateY: lift * (1 - stamp.value) }] }));
  const raysStyle = useAnimatedStyle(() => ({ opacity: step.value }));
  const outStyle = useAnimatedStyle(() => ({ opacity: out.value }));

  return (
    <Pressable style={styles.root} onPress={leave} accessibilityRole="button" accessibilityLabel="Millis. Tap to start">
      <Animated.View style={[StyleSheet.absoluteFill, raysStyle]}>
        <Backdrop width={width} cy={height / 2 - up} size={milli} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, outStyle]}>
        <Animated.View style={[{ position: 'absolute', left: (width - milli) / 2, top: (height - milli) / 2 }, milliStyle]}>
          <Character id="milli" expression={landed ? 'cheer' : 'idle'} size={milli} still />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: height / 2 - up + milli * 0.46 }, wordStyle]}>
          <Wordmark height={wordH} />
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: height / 2 - up + milli * 0.46 + wordH + 14 }}>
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

/** The light behind Milli and its fine ring, the same scene as the app icon. */
function Backdrop({ width, cy, size }: { width: number; cy: number; size: number }) {
  const glow = size * 2.6;
  const ring = size * 0.98;
  const face = cy - size * 0.1;
  return (
    <>
      <Light kind="glow" color={brand.light} opacity={0.75} style={{ left: (width - glow) / 2, top: face - glow / 2, width: glow, height: glow }} />
      <Light kind="halo" color="#BFEFFF" opacity={0.42} style={{ left: (width - ring) / 2, top: face - ring / 2, width: ring, height: ring }} />
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.night },
});
