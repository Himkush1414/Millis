/**
 * The Millis cast, drawn in code. Four characters, one shape language: bold geometric
 * silhouettes (circle, arch, shield, crystal), two-tone gradients, a dark ink face plate
 * and minimal white features. Motion is subtle on purpose: a slow blink and a gentle
 * float. No bouncing, no pulsing. Reduce motion turns both off.
 */
import { memo, useEffect, useId, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useSharedValue, withRepeat, withTiming, cancelAnimation } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useAnimatedStyle } from '@/anim/worklets';
import type { CastId } from '@/engine/progress';
import { useSave } from '@/store/store';
import { CAST, type Expression } from './cast';

const INK = '#0B0D1A';
const WHITE = '#F7FBFF';

interface Look {
  /** Face plate centre and size, in the 200×200 drawing. */
  face: { x: number; y: number; w: number; h: number; r: number };
  eyeGap: number;
  eyeH: number;
}

const LOOKS: Record<CastId, Look> = {
  milli: { face: { x: 100, y: 118, w: 84, h: 52, r: 26 }, eyeGap: 17, eyeH: 20 },
  ohm: { face: { x: 100, y: 100, w: 78, h: 44, r: 22 }, eyeGap: 16, eyeH: 16 },
  surge: { face: { x: 100, y: 104, w: 80, h: 42, r: 12 }, eyeGap: 18, eyeH: 16 },
  zenith: { face: { x: 100, y: 112, w: 64, h: 46, r: 16 }, eyeGap: 13, eyeH: 16 },
};

// ───────────────────────────── bodies ─────────────────────────────

function Body({ id, g }: { id: CastId; g: (n: string) => string }) {
  switch (id) {
    case 'milli':
      // A charged orb with a bolt-shaped tuft: the spark of a reflex.
      return (
        <G>
          <Path d="M104 22 L84 58 L100 58 L92 80 L120 46 L104 46 L114 22 Z" fill={g('accent')} />
          <Circle cx={100} cy={118} r={62} fill={g('body')} />
          <Path d="M52 92 A62 62 0 0 1 132 62" stroke={WHITE} strokeOpacity={0.55} strokeWidth={6} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'ohm':
      // The Ω arch: steady resistance. Calm, grounded, patient.
      return (
        <G>
          <Path
            d="M44 170 L44 150 C26 132 24 112 24 100 C24 58 58 28 100 28 C142 28 176 58 176 100 C176 112 174 132 156 150 L156 170 L120 170 L120 146 C136 136 146 120 146 100 C146 74 126 56 100 56 C74 56 54 74 54 100 C54 120 64 136 80 146 L80 170 Z"
            fill={g('body')}
          />
          <Circle cx={100} cy={100} r={44} fill={g('accent')} />
        </G>
      );
    case 'surge':
      // A horned shield, all edges: Beast Mode heat.
      return (
        <G>
          <Path d="M34 30 L70 58 L130 58 L166 30 L160 96 C156 140 132 166 100 182 C68 166 44 140 40 96 Z" fill={g('body')} />
          <Path d="M100 182 C132 166 156 140 160 96 L166 30 L130 58 L100 58 Z" fill={g('accent')} opacity={0.55} />
        </G>
      );
    case 'zenith':
      // A tall crystal under a halo: the top of the curve.
      return (
        <G>
          <Ellipse cx={100} cy={30} rx={38} ry={9} stroke={g('accent')} strokeWidth={5} fill="none" />
          <Path d="M100 46 L148 80 L148 150 L100 186 L52 150 L52 80 Z" fill={g('body')} />
          <Path d="M100 46 L148 80 L148 150 L100 186 Z" fill={g('accent')} opacity={0.45} />
        </G>
      );
  }
}

// ───────────────────────────── face ─────────────────────────────

function Eye({ x, y, h, expr, blink, side }: { x: number; y: number; h: number; expr: Expression; blink: boolean; side: -1 | 1 }) {
  const w = h * 0.55;
  if (blink) return <Rect x={x - w / 2} y={y - 1.5} width={w} height={3} rx={1.5} fill={WHITE} />;
  switch (expr) {
    case 'cheer':
      return <Path d={`M${x - w / 1.4} ${y + 3} Q${x} ${y - h / 2} ${x + w / 1.4} ${y + 3}`} stroke={WHITE} strokeWidth={4} strokeLinecap="round" fill="none" />;
    case 'wow':
      return <Circle cx={x} cy={y} r={w * 0.75} fill={WHITE} />;
    case 'sad':
      return (
        <G>
          <Rect x={x - w / 2} y={y - h * 0.3} width={w} height={h * 0.7} rx={w / 2} fill={WHITE} />
          <Path d={`M${x - w * 0.9} ${y - h * 0.45 - side * 3} L${x + w * 0.9} ${y - h * 0.45 + side * 3}`} stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
        </G>
      );
    case 'determined':
    case 'hype':
      // A flat lid cut: focused.
      return <Path d={`M${x - w / 2} ${y - h * 0.15 + side * -2} L${x + w / 2} ${y - h * 0.15 + side * 2} L${x + w / 2} ${y + h / 2 - w / 2} Q${x} ${y + h / 2 + 2} ${x - w / 2} ${y + h / 2 - w / 2} Z`} fill={WHITE} />;
    default:
      return <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={w / 2} fill={WHITE} />;
  }
}

function Mouth({ x, y, expr }: { x: number; y: number; expr: Expression }) {
  switch (expr) {
    case 'cheer':
    case 'hype':
      return <Path d={`M${x - 9} ${y - 2} Q${x} ${y + 10} ${x + 9} ${y - 2} Z`} fill={WHITE} />;
    case 'wow':
      return <Ellipse cx={x} cy={y + 2} rx={4} ry={5} fill={WHITE} />;
    case 'sad':
      return <Path d={`M${x - 7} ${y + 4} Q${x} ${y - 3} ${x + 7} ${y + 4}`} stroke={WHITE} strokeWidth={3} strokeLinecap="round" fill="none" />;
    case 'determined':
      return <Path d={`M${x - 7} ${y + 1} L${x + 7} ${y + 1}`} stroke={WHITE} strokeWidth={3} strokeLinecap="round" />;
    default:
      return <Path d={`M${x - 6} ${y} Q${x} ${y + 5} ${x + 6} ${y}`} stroke={WHITE} strokeWidth={3} strokeLinecap="round" fill="none" />;
  }
}

function Face({ look, expr, blink }: { look: Look; expr: Expression; blink: boolean }) {
  const { face, eyeGap, eyeH } = look;
  const ey = face.y - face.h * 0.1;
  const my = face.y + face.h * 0.3;
  return (
    <G>
      <Rect x={face.x - face.w / 2} y={face.y - face.h / 2} width={face.w} height={face.h} rx={face.r} fill={INK} />
      <Eye x={face.x - eyeGap} y={ey} h={eyeH} expr={expr} blink={blink} side={-1} />
      <Eye x={face.x + eyeGap} y={ey} h={eyeH} expr={expr} blink={blink} side={1} />
      <Mouth x={face.x} y={my} expr={expr} />
    </G>
  );
}

// ───────────────────────────── component ─────────────────────────────

export interface CharacterProps {
  id: CastId;
  expression?: Expression;
  size?: number;
  /** No blink, no float (lists, thumbnails). */
  still?: boolean;
  /** A locked character: a dark silhouette with no face. */
  silhouette?: boolean;
}

export const Character = memo(function Character({ id, expression = 'idle', size = 160, still, silhouette }: CharacterProps) {
  const uid = `c${useId().replace(/[^a-zA-Z0-9]/g, '')}${id}`;
  const reduceMotion = useSave((s) => s.settings.reduceMotion);
  const animate = !still && !reduceMotion && !silhouette;
  const [blink, setBlink] = useState(false);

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
        }, 140);
      }, 3600 + Math.random() * 2800);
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
  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * float.value }] }));

  const c = CAST[id].colors;
  const g = (n: string) => `url(#${uid}${n})`;
  const look = LOOKS[id];

  return (
    <View style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel={silhouette ? 'Locked character' : `${CAST[id].name}, ${expression}`}>
      <Animated.View style={floatStyle}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id={`${uid}body`} x1="0.2" y1="0" x2="0.8" y2="1">
              <Stop offset="0" stopColor={silhouette ? '#262A40' : c.a} />
              <Stop offset="1" stopColor={silhouette ? '#171A2B' : c.b} />
            </LinearGradient>
            <LinearGradient id={`${uid}accent`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={silhouette ? '#20233A' : c.c} />
              <Stop offset="1" stopColor={silhouette ? '#141626' : c.b} />
            </LinearGradient>
            <RadialGradient id={`${uid}glow`} cx="50%" cy="55%" r="50%">
              <Stop offset="0" stopColor={c.glow} stopOpacity={0.28} />
              <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {!silhouette ? <Circle cx={100} cy={110} r={96} fill={g('glow')} /> : null}
          <Body id={id} g={g} />
          {!silhouette ? <Face look={look} expr={expression} blink={blink} /> : null}
        </Svg>
      </Animated.View>
    </View>
  );
});
