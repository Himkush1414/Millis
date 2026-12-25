/**
 * A member of the cast, staged like a portrait: the light of the chapter they stand in behind them
 * and along their far edge, shoulders that melt into the scene, and a face that changes with the moment. The pictures are painted by
 * scripts/generate-characters.mjs. Art dropped into assets/characters is shown instead (art.ts).
 *
 * Motion is small on purpose: a slow breath, a blink, and a slight turn of the head toward the
 * last tap. Reduce motion turns all of it off.
 */
import { memo, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { ease, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import type { CastId } from '@/engine/progress';
import { Light } from '@/fx/Light';
import { useSave } from '@/store/store';
import { mix, palette } from '@/theme/tokens';
import { useTierTheme } from '@/ui/ThemeContext';
import { characterArt } from './art';
import { CAST, type Expression } from './cast';
import { onGaze } from './gaze';
import { LottieArt } from './LottieArt';
import { FACE, PICTURES } from './pictures';

/** Every part of a locked character is painted this colour. */
const SHADOW = '#191B45';
const BREATH_MS = 3400;
const TURN = { duration: 420, easing: ease.move } as const;
const RETURN = { duration: 900, easing: ease.move } as const;

export interface CharacterProps {
  id: CastId;
  expression?: Expression;
  size?: number;
  /** No breath, blink or turn (games, first frames). */
  still?: boolean;
  /** A locked character: a dark shape with no face. */
  silhouette?: boolean;
  /** Draw the light behind (default true). */
  staged?: boolean;
}

export const Character = memo(function Character({ id, expression = 'idle', size = 160, still, silhouette, staged = true }: CharacterProps) {
  const reduceMotion = useSave((s) => s.settings.reduceMotion);
  const animate = !still && !reduceMotion && !silhouette;
  const blink = useBlink(animate);
  // The native element: only its on-screen position is needed, to aim the glance.
  const box = useRef<{ measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null>(null);

  const breath = useSharedValue(0);
  useEffect(() => {
    if (!animate) {
      cancelAnimation(breath);
      breath.value = 0;
      return;
    }
    breath.value = withRepeat(withTiming(1, { duration: BREATH_MS, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(breath);
  }, [animate, breath]);

  // The head turns a little toward the last tap, holds, then comes back.
  const gx = useSharedValue(0);
  const gy = useSharedValue(0);
  useEffect(() => {
    if (!animate) return;
    return onGaze((tx, ty) => {
      box.current?.measureInWindow?.((x, y, w, h) => {
        const dx = tx - (x + w / 2);
        const dy = ty - (y + h * 0.45);
        const len = Math.max(1, Math.hypot(dx, dy));
        const reach = Math.min(1, len / 160);
        gx.value = withTiming((dx / len) * reach, TURN, () => {
          gx.value = withDelay(1200, withTiming(0, RETURN));
        });
        gy.value = withTiming((dy / len) * reach, TURN, () => {
          gy.value = withDelay(1200, withTiming(0, RETURN));
        });
      });
    });
  }, [animate, gx, gy]);

  const u = size / 100;
  const bodyStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -0.35 * u * breath.value }] }));
  const headStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: 0.9 * u * gx.value }, { translateY: u * (0.6 * gy.value - 0.8 * breath.value) }, { rotate: `${1.2 * gx.value}deg` }],
  }));

  const member = CAST[id];
  // One light for the whole picture: half their own colour, half the place's.
  const place = useTierTheme().primary;
  const rim = mix(place, '#FFFFFF', 0.45);
  const art = silhouette ? null : characterArt(id, expression);
  const box100 = { width: size, height: size };
  const light = staged ? <Light kind="glow" color={mix(member.colors.glow, place, 0.5)} opacity={silhouette ? 0.16 : 0.42} style={{ left: -size * 0.2, top: -size * 0.24, width: size * 1.4, height: size * 1.4 }} /> : null;
  const label = silhouette ? 'Locked character' : `${member.name}, ${expression}`;

  if (silhouette) {
    return (
      <View style={box100} accessibilityRole="image" accessibilityLabel={label}>
        {light}
        <Image source={PICTURES[id].body} tintColor={SHADOW} resizeMethod="resize" fadeDuration={0} style={[styles.layer, box100]} />
        <Image source={PICTURES[id].head} tintColor={SHADOW} resizeMethod="resize" fadeDuration={0} style={[styles.layer, box100]} />
      </View>
    );
  }
  if (art) {
    return (
      <View ref={box as never} style={box100} accessibilityRole="image" accessibilityLabel={label}>
        {light}
        <Animated.View style={bodyStyle}>
          {art.kind === 'image' ? <Image source={art.source} style={box100} resizeMode="contain" /> : <LottieArt source={art.source} size={size} moving={animate} />}
        </Animated.View>
      </View>
    );
  }
  return (
    <View ref={box as never} style={box100} accessibilityRole="image" accessibilityLabel={label}>
      {light}
      <Animated.View style={[styles.layer, bodyStyle]}>
        <Image source={PICTURES[id].body} resizeMethod="resize" fadeDuration={0} style={box100} />
        <Image source={PICTURES[id].bodyRim} tintColor={rim} resizeMethod="resize" fadeDuration={0} style={[styles.layer, box100, styles.rim]} />
      </Animated.View>
      <Animated.View style={[styles.layer, headStyle]}>
        <Image source={PICTURES[id].head} resizeMethod="resize" fadeDuration={0} style={box100} />
        <Image source={PICTURES[id].headRim} tintColor={rim} resizeMethod="resize" fadeDuration={0} style={[styles.layer, box100, styles.rim]} />
        <Face id={id} expression={expression} blink={blink} size={size} instant={!!still} />
      </Animated.View>
    </View>
  );
});

/** Slow, irregular blinks. */
function useBlink(on: boolean): boolean {
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      timer = setTimeout(() => {
        setShut(true);
        timer = setTimeout(() => {
          setShut(false);
          wait();
        }, 110);
      }, 3200 + Math.random() * 3200);
    };
    wait();
    return () => {
      clearTimeout(timer);
      setShut(false);
    };
  }, [on]);
  return shut;
}

/** Eyes, brows and mouth. A new expression melts into the old one; in a game it is there at once. */
function Face({ id, expression, blink, size, instant }: { id: CastId; expression: Expression; blink: boolean; size: number; instant: boolean }) {
  const at = { left: FACE.x * size, top: FACE.y * size };
  const area = { width: FACE.w * size, height: FACE.h * size };
  const [first] = useState(`${id}${expression}`);
  const key = `${id}${expression}`;
  const pictures = (
    <>
      <Image source={PICTURES[id].face[expression]} resizeMethod="resize" fadeDuration={0} style={[area, { opacity: blink ? 0 : 1 }]} />
      <Image source={PICTURES[id].shut[expression]} resizeMethod="resize" fadeDuration={0} style={[styles.layer, area, { opacity: blink ? 1 : 0 }]} />
    </>
  );
  if (instant) return <View style={[styles.layer, at]}>{pictures}</View>;
  return (
    <Animated.View key={key} entering={key === first ? undefined : FadeIn.duration(MOTION.quickMs)} exiting={FadeOut.duration(MOTION.quickMs)} style={[styles.layer, at]}>
      {pictures}
    </Animated.View>
  );
}

/** A small round portrait, for lists and markers. */
export const Portrait = memo(function Portrait({ id, size, silhouette, ring }: { id: CastId; size: number; silhouette?: boolean; ring?: string }) {
  const glow = CAST[id].colors.glow;
  const pic = size * 1.24;
  return (
    <View accessibilityRole="image" accessibilityLabel={silhouette ? 'Locked character' : CAST[id].name} style={[styles.round, { width: size, height: size, borderRadius: size / 2, borderColor: ring ?? 'rgba(255,255,255,0.18)' }]}>
      <Light kind="glow" color={glow} opacity={silhouette ? 0.5 : 0.55} style={{ left: -size * 0.3, top: -size * 0.4, width: size * 1.6, height: size * 1.6 }} />
      <Image source={PICTURES[id].portrait} tintColor={silhouette ? SHADOW : undefined} resizeMethod="resize" fadeDuration={0} style={{ position: 'absolute', left: (size - pic) / 2 - 1.5, top: size * 0.02, width: pic, height: pic }} />
    </View>
  );
});

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
  rim: { opacity: 0.85 },
  round: { overflow: 'hidden', borderWidth: 1.5, backgroundColor: palette.lip },
});
