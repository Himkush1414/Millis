/**
 * A member of the cast, on stage: spotlight behind, floor shadow below, then the figure
 * (figures.tsx) with its face (face.tsx). If drawn art has been dropped into
 * assets/characters, that is shown instead (art.ts).
 *
 * Motion is subtle on purpose: a slow irregular blink, a small float (the floor shadow
 * tightens as it rises), and eyes that glance toward the last tap, then settle. Reduce
 * motion turns all of it off.
 */
import { memo, useEffect, useId, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, RadialGradient, Stop } from 'react-native-svg';
import { useAnimatedStyle } from '@/anim/worklets';
import type { CastId } from '@/engine/progress';
import { useSave } from '@/store/store';
import { characterArt } from './art';
import { CAST, type Expression } from './cast';
import { EyeWhites, FaceWear, LidsAndBrows, Mouth, Pupils } from './face';
import { Arms, Body, Feet, Hands, poseOf, RIG } from './figures';
import { onGaze } from './gaze';
import { LottieArt } from './LottieArt';

/** The drawing is 200 units square; the frame leaves room for raised hands and horns. */
const VIEW = '-22 -36 244 244';
const UNITS = 244;
/** Every part of a locked character is painted this colour. */
const SHADOW = '#1B1D45';

export interface CharacterProps {
  id: CastId;
  expression?: Expression;
  size?: number;
  /** No blink, float or glance (lists, thumbnails). */
  still?: boolean;
  /** A locked character: a dark silhouette with no face. */
  silhouette?: boolean;
  /** Draw the spotlight and floor shadow (default true). */
  staged?: boolean;
}

export const Character = memo(function Character({ id, expression = 'idle', size = 160, still, silhouette, staged = true }: CharacterProps) {
  const uid = `c${useId().replace(/[^a-zA-Z0-9]/g, '')}${id}`;
  const reduceMotion = useSave((s) => s.settings.reduceMotion);
  const animate = !still && !reduceMotion && !silhouette;
  const [blink, setBlink] = useState(false);
  // The native element: only its on-screen position is needed, to aim the glance.
  const box = useRef<{ measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null>(null);

  // Slow, irregular blink.
  useEffect(() => {
    if (!animate) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const loop = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        timer = setTimeout(() => {
          if (!alive) return;
          setBlink(false);
          loop();
        }, 130);
      }, 3400 + Math.random() * 3000);
    };
    loop();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [animate]);

  // Gentle float: 3 px over 3.2 s, eased both ways. Never a bounce.
  const float = useSharedValue(0);
  useEffect(() => {
    if (!animate) {
      cancelAnimation(float);
      float.value = 0;
      return;
    }
    float.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(float);
  }, [animate, float]);

  // Glance toward the last tap, hold, then drift back to centre.
  const gx = useSharedValue(0);
  const gy = useSharedValue(0);
  useEffect(() => {
    if (!animate) return;
    return onGaze((tx, ty) => {
      box.current?.measureInWindow?.((x, y, w, h) => {
        const dx = tx - (x + w / 2);
        const dy = ty - (y + h * 0.55);
        const len = Math.max(1, Math.hypot(dx, dy));
        const reach = Math.min(1, len / 160);
        const ease = { duration: 220, easing: Easing.out(Easing.cubic) };
        const back = { duration: 600, easing: Easing.inOut(Easing.cubic) };
        gx.value = withTiming((dx / len) * reach, ease, () => {
          gx.value = withDelay(1400, withTiming(0, back));
        });
        gy.value = withTiming((dy / len) * reach, ease, () => {
          gy.value = withDelay(1400, withTiming(0, back));
        });
      });
    });
  }, [animate, gx, gy]);

  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * float.value }] }));
  const shadowStyle = useAnimatedStyle(() => ({ opacity: 1 - 0.25 * float.value, transform: [{ scaleX: 1 - 0.08 * float.value }] }));
  const k = size / UNITS;
  const reachX = (RIG[id].eye.rx - RIG[id].eye.pupil) * 0.8;
  const reachY = (RIG[id].eye.ry - RIG[id].eye.pupil) * 0.6;
  const pupilStyle = useAnimatedStyle(() => ({ transform: [{ translateX: gx.value * reachX * k }, { translateY: gy.value * reachY * k }] }));

  const member = CAST[id];
  const c = member.colors;
  const g = (n: string) => `url(#${uid}${n})`;
  const art = silhouette ? null : characterArt(id, expression);
  const p = (color: string) => (silhouette ? SHADOW : color);
  const pose = poseOf(expression);
  const label = silhouette ? 'Locked character' : `${member.name}, ${expression}`;

  const stage = staged && !silhouette ? (
    <Svg width={size} height={size} viewBox={VIEW} style={{ position: 'absolute' }}>
      <Defs>
        <RadialGradient id={`${uid}spot`} cx="50%" cy="54%" r="50%">
          <Stop offset="0" stopColor={c.glow} stopOpacity={0.26} />
          <Stop offset="0.6" stopColor={c.glow} stopOpacity={0.08} />
          <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={100} cy={108} r={98} fill={g('spot')} />
    </Svg>
  ) : null;

  const floor = staged ? (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, shadowStyle]} pointerEvents="none">
      <Svg width={size} height={size} viewBox={VIEW}>
        <Defs>
          <RadialGradient id={`${uid}floor`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#0A0820" stopOpacity={0.6} />
            <Stop offset="1" stopColor="#000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={100} cy={191} rx={52} ry={7} fill={g('floor')} />
      </Svg>
    </Animated.View>
  ) : null;

  if (art) {
    return (
      <View ref={box as never} style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel={label}>
        {stage}
        {floor}
        <Animated.View style={floatStyle}>
          {art.kind === 'image' ? (
            <Image source={art.source} style={{ width: size, height: size }} resizeMode="contain" />
          ) : (
            <LottieArt source={art.source} size={size} moving={animate} />
          )}
        </Animated.View>
      </View>
    );
  }

  return (
    <View ref={box as never} style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel={label}>
      {stage}
      {floor}
      <Animated.View style={floatStyle}>
        <Svg width={size} height={size} viewBox={VIEW}>
          <Defs>
            <LinearGradient id={`${uid}body`} x1="0.2" y1="0" x2="0.7" y2="1">
              <Stop offset="0" stopColor={p(c.a)} />
              <Stop offset="1" stopColor={p(c.b)} />
            </LinearGradient>
            <LinearGradient id={`${uid}accent`} x1="0" y1="0" x2="0.4" y2="1">
              <Stop offset="0" stopColor={p(c.c)} />
              <Stop offset="1" stopColor={p(c.d)} />
            </LinearGradient>
            <LinearGradient id={`${uid}shade`} x1="0.3" y1="0" x2="0.6" y2="1">
              <Stop offset="0.6" stopColor="#1A0E4A" stopOpacity={0} />
              <Stop offset="1" stopColor="#1A0E4A" stopOpacity={silhouette ? 0 : 0.42} />
            </LinearGradient>
            <LinearGradient id={`${uid}rim`} x1="0" y1="0.1" x2="1" y2="0.5">
              <Stop offset="0.68" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity={silhouette ? 0 : 0.8} />
            </LinearGradient>
          </Defs>
          <Feet id={id} p={p} />
          <G transform={pose}>
            <Arms id={id} expr={expression} p={p} />
            <Body id={id} expr={expression} g={g} p={p} />
            {silhouette ? <Hands id={id} expr={expression} p={p} /> : <EyeWhites id={id} expr={expression} blink={blink} />}
          </G>
        </Svg>
        {silhouette ? null : (
          <>
            {/* the pupils are their own layer, so they can glance */}
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, pupilStyle]}>
              <Svg width={size} height={size} viewBox={VIEW}>
                <G transform={pose}>
                  <Pupils id={id} expr={expression} blink={blink} />
                </G>
              </Svg>
            </Animated.View>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
              <Svg width={size} height={size} viewBox={VIEW}>
                <G transform={pose}>
                  <Mouth id={id} expr={expression} />
                  <LidsAndBrows id={id} expr={expression} blink={blink} />
                  <FaceWear id={id} expr={expression} />
                  <Hands id={id} expr={expression} p={p} />
                </G>
              </Svg>
            </View>
          </>
        )}
      </Animated.View>
    </View>
  );
});
