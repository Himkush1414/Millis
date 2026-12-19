/**
 * Feedback effects drawn on top of a game: success bursts with the reaction time,
 * miss markers (shape + color, never color alone) and short callouts.
 */
import { useEffect, useImperativeHandle, useState, type Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { fonts, palette } from '@/theme/tokens';
import { STAGE_W, type Point } from './types';

export interface FxHandle {
  burst(at: Point, c1: string, c2: string, rt?: number): void;
  miss(at: Point): void;
  callout(text: string, tone: 'good' | 'bad' | 'info'): void;
}

type Item =
  | { id: number; kind: 'burst'; at: Point; c1: string; c2: string; rt?: number }
  | { id: number; kind: 'miss'; at: Point }
  | { id: number; kind: 'callout'; text: string; tone: 'good' | 'bad' | 'info' };

let nextId = 1;
const MAX_ITEMS = 10;

export function FxLayer({ ref, reduceMotion }: { ref?: Ref<FxHandle>; reduceMotion: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const push = (item: Item, life: number) => {
    setItems((list) => [...list.slice(-MAX_ITEMS + 1), item]);
    setTimeout(() => setItems((list) => list.filter((i) => i.id !== item.id)), life);
  };
  useImperativeHandle(ref, () => ({
    burst: (at, c1, c2, rt) => push({ id: nextId++, kind: 'burst', at, c1, c2, rt }, 800),
    miss: (at) => push({ id: nextId++, kind: 'miss', at }, 4000),
    callout: (text, tone) => push({ id: nextId++, kind: 'callout', text, tone }, 900),
  }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {items.map((it) =>
        it.kind === 'burst' ? (
          <Burst key={it.id} at={it.at} c1={it.c1} c2={it.c2} rt={it.rt} reduceMotion={reduceMotion} />
        ) : it.kind === 'miss' ? (
          <Miss key={it.id} at={it.at} />
        ) : (
          <Callout key={it.id} text={it.text} tone={it.tone} />
        ),
      )}
    </View>
  );
}

const PARTICLES = 10;

function Particle({ at, color, angle, reduceMotion }: { at: Point; color: string; angle: number; reduceMotion: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [p]);
  const dist = reduceMotion ? 40 : 120;
  const style = useAnimatedStyle(() => ({
    opacity: 1 - p.value,
    transform: [
      { translateX: Math.cos(angle) * dist * p.value },
      { translateY: Math.sin(angle) * dist * p.value },
      { scale: 1 - 0.6 * p.value },
    ],
  }));
  return <Animated.View style={[styles.particle, { left: at.x - 9, top: at.y - 9, backgroundColor: color, shadowColor: color }, style]} />;
}

function Burst({ at, c1, c2, rt, reduceMotion }: { at: Point; c1: string; c2: string; rt?: number; reduceMotion: boolean }) {
  const ring = useSharedValue(0);
  const txt = useSharedValue(0);
  useEffect(() => {
    ring.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) });
    txt.value = withTiming(1, { duration: 760, easing: Easing.out(Easing.cubic) });
  }, [ring, txt]);
  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.9 * (1 - ring.value),
    transform: [{ scale: 0.4 + 1.6 * ring.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: txt.value < 0.7 ? 1 : 1 - (txt.value - 0.7) / 0.3,
    transform: [{ translateY: -70 * txt.value }, { scale: 0.8 + 0.25 * Math.min(1, txt.value * 4) }],
  }));
  const labelX = Math.max(110, Math.min(STAGE_W - 110, at.x));
  return (
    <>
      <Animated.View style={[styles.ring, { left: at.x - 60, top: at.y - 60, borderColor: c1 }, ringStyle]} />
      {Array.from({ length: PARTICLES }, (_, i) => (
        <Particle key={i} at={at} color={i % 2 ? c1 : c2} angle={(i / PARTICLES) * Math.PI * 2 + 0.3} reduceMotion={reduceMotion} />
      ))}
      {typeof rt === 'number' && rt > 0 ? (
        <Animated.View style={[styles.rtWrap, { left: labelX - 110, top: at.y - 120 }, textStyle]}>
          <Text style={[styles.rtText, { textShadowColor: c1 }]}>
            {Math.round(rt)}
            <Text style={styles.rtUnit}> ms</Text>
          </Text>
        </Animated.View>
      ) : null}
    </>
  );
}

function Miss({ at }: { at: Point }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 260, easing: Easing.out(Easing.back(2)) });
  }, [p]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ scale: 0.3 + 0.7 * p.value }] }));
  return (
    <Animated.View style={[styles.miss, { left: at.x - 56, top: at.y - 56 }, style]}>
      <View style={[styles.missBar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[styles.missBar, { transform: [{ rotate: '-45deg' }] }]} />
    </Animated.View>
  );
}

function Callout({ text, tone }: { text: string; tone: 'good' | 'bad' | 'info' }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 180 });
    p.value = withDelay(600, withTiming(2, { duration: 260 }));
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value <= 1 ? p.value : 2 - p.value,
    transform: [{ scale: p.value <= 1 ? 0.7 + 0.3 * p.value : 1 + 0.1 * (p.value - 1) }],
  }));
  const color = tone === 'good' ? palette.good : tone === 'bad' ? palette.bad : palette.text;
  return (
    <Animated.View style={[styles.callout, style]}>
      <Text style={[styles.calloutText, { color, textShadowColor: color }]}>{text}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  particle: {
    position: 'absolute', width: 18, height: 18, borderRadius: 9,
    shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 },
  },
  ring: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 6 },
  rtWrap: { position: 'absolute', width: 220, alignItems: 'center' },
  rtText: {
    fontFamily: fonts.monoBold, fontSize: 46, color: palette.white,
    textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 },
  },
  rtUnit: { fontFamily: fonts.mono, fontSize: 26, color: palette.textDim },
  miss: {
    position: 'absolute', width: 112, height: 112, borderRadius: 56, borderWidth: 6,
    borderColor: palette.bad, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,77,109,0.15)',
  },
  missBar: { position: 'absolute', width: 70, height: 12, borderRadius: 6, backgroundColor: palette.bad },
  callout: { position: 'absolute', left: 0, right: 0, top: 210, alignItems: 'center' },
  calloutText: {
    fontFamily: fonts.display, fontSize: 64, letterSpacing: 4,
    textShadowRadius: 24, textShadowOffset: { width: 0, height: 0 },
  },
});
