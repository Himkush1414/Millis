/**
 * Splash: picks up exactly where the system splash leaves off (Milli on coral), then Milli
 * steps forward, the wordmark lands on the beat of the logo sound, and Milli cheers.
 */
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Appear, easeOut, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { Character } from '@/characters/Character';
import { getSave } from '@/store/store';
import { coral } from '@/theme/tokens';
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
    step.value = withTiming(1, { duration: 480, easing: easeOut });
    stamp.value = withDelay(BEAT - 160, withTiming(1, { duration: 160, easing: Easing.in(Easing.quad) }));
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
  const grow = reduce ? 0 : 0.35;
  const wordStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, stamp.value * 2), transform: [{ scale: 1 + grow * (1 - stamp.value) }] }));
  const raysStyle = useAnimatedStyle(() => ({ opacity: step.value }));
  const outStyle = useAnimatedStyle(() => ({ opacity: out.value }));

  return (
    <Pressable style={styles.root} onPress={leave} accessibilityRole="button" accessibilityLabel="Millis. Tap to start">
      <Animated.View style={[StyleSheet.absoluteFill, raysStyle]}>
        <Backdrop width={width} height={height} cy={height / 2 - up} ground={height / 2 - up + milli * 0.39} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, outStyle]}>
        <Animated.View style={[{ position: 'absolute', left: (width - milli) / 2, top: (height - milli) / 2 }, milliStyle]}>
          <Character id="milli" expression={landed ? 'cheer' : 'idle'} size={milli} still />
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center', top: height / 2 - up + milli * 0.47 }, wordStyle]}>
          <Wordmark height={wordH} />
        </Animated.View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: height / 2 - up + milli * 0.47 + wordH + 14 }}>
          {landed ? (
            <Appear exit={false}>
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

/** Rays from behind Milli and a hill to stand on, the same scene as the app icon. */
function Backdrop({ width: w, height: h, cy, ground }: { width: number; height: number; cy: number; ground: number }) {
  const cx = w / 2;
  const far = Math.hypot(w, h);
  const count = 12;
  const rays = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + 0.13;
    const b = a + Math.PI / count;
    return `M${cx} ${cy}L${cx + Math.cos(a) * far} ${cy + Math.sin(a) * far}L${cx + Math.cos(b) * far} ${cy + Math.sin(b) * far}Z`;
  }).join('');
  return (
    <Svg width={w} height={h}>
      <Path d={rays} fill={coral.ray} />
      <Path d={`M0 ${ground + 34}Q${cx} ${ground - 46} ${w} ${ground + 34}V${h}H0Z`} fill={coral.ground} />
      <Path d={`M0 ${h * 0.84}Q${w * 0.3} ${h * 0.77} ${w * 0.62} ${h * 0.85}T${w} ${h * 0.82}V${h}H0Z`} fill={coral.near} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: coral.base },
});
