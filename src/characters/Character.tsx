/**
 * The Millis cast, drawn in layered vector art (or replaced by drawn PNGs, see ./art.ts).
 *
 * Every character is built the same way, so the four read as one family:
 *   stage    a soft spotlight behind and a floor shadow below
 *   body     gradient fill, rim light on one edge, inner shadow at the base, glossy highlight
 *   face     a glass face plate (the "screen" of a reaction machine) with eyes, brows, mouth
 *   eyes     sclera, tinted iris, pupil, two catchlights, and lids that shape the expression
 *
 * Motion is subtle on purpose: a slow irregular blink, a 3 px float over 3.2 s (the floor
 * shadow tightens as it rises), and pupils that glance toward the last tap, then settle.
 * Reduce motion turns all of it off.
 */
import { memo, useEffect, useId, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useAnimatedStyle } from '@/anim/worklets';
import type { CastId } from '@/engine/progress';
import { useSave } from '@/store/store';
import { characterArt } from './art';
import { CAST, type Expression } from './cast';
import { onGaze } from './gaze';

const INK = '#0A0C18';
const SCLERA = '#F2FAFF';
const LIGHT = '#F7FBFF';

/** Face plate and eye placement in the 200×200 drawing. */
interface Look {
  plate: { x: number; y: number; w: number; h: number; r: number };
  eyeGap: number;
  eyeW: number;
  eyeH: number;
}

const LOOKS: Record<CastId, Look> = {
  milli: { plate: { x: 100, y: 122, w: 92, h: 62, r: 28 }, eyeGap: 19, eyeW: 18, eyeH: 22 },
  ohm: { plate: { x: 100, y: 104, w: 80, h: 56, r: 26 }, eyeGap: 17, eyeW: 16, eyeH: 19 },
  surge: { plate: { x: 100, y: 108, w: 88, h: 54, r: 14 }, eyeGap: 20, eyeW: 18, eyeH: 18 },
  zenith: { plate: { x: 100, y: 116, w: 70, h: 58, r: 18 }, eyeGap: 15, eyeW: 15, eyeH: 19 },
};

// ───────────────────────────── bodies ─────────────────────────────

/** The silhouette as one path, so fill, rim light and inner shadow share the exact shape. */
const SHAPE: Record<CastId, string> = {
  // A charged orb.
  milli: 'M100 58 C134 58 160 85 160 120 C160 154 134 180 100 180 C66 180 40 154 40 120 C40 85 66 58 100 58 Z',
  // The Ω arch: steady resistance.
  ohm: 'M44 176 L44 156 C27 140 22 120 22 104 C22 60 57 30 100 30 C143 30 178 60 178 104 C178 120 173 140 156 156 L156 176 L120 176 L120 150 C138 140 148 122 148 104 C148 76 127 56 100 56 C73 56 52 76 52 104 C52 122 62 140 80 150 L80 176 Z',
  // A horned shield, all edges.
  surge: 'M30 26 L72 56 L128 56 L170 26 L163 98 C158 142 134 168 100 184 C66 168 42 142 37 98 Z',
  // A tall crystal.
  zenith: 'M100 48 L150 82 L150 152 L100 186 L50 152 L50 82 Z',
};

function Body({ id, g, silhouette }: { id: CastId; g: (n: string) => string; silhouette?: boolean }) {
  const d = SHAPE[id];
  return (
    <G>
      {/* back details that sit behind the body */}
      {id === 'milli' ? <Path d="M106 8 L80 54 L99 54 L90 82 L124 38 L104 38 L117 8 Z" fill={g('accent')} /> : null}
      {id === 'zenith' ? <Ellipse cx={100} cy={30} rx={40} ry={9} stroke={g('halo')} strokeWidth={5} fill="none" /> : null}
      <Path d={d} fill={g('body')} />
      {silhouette ? null : (
        <>
          {/* inner shadow: darkens the base so the form turns away from the light */}
          <Path d={d} fill={g('shade')} />
          {/* rim light along the right edge */}
          <Path d={d} fill="none" stroke={g('rim')} strokeWidth={4} />
          {/* facets and details */}
          {id === 'ohm' ? <Circle cx={100} cy={104} r={46} fill={g('accent')} /> : null}
          {id === 'surge' ? <Path d="M100 184 C134 168 158 142 163 98 L170 26 L128 56 L100 56 Z" fill={g('accent')} opacity={0.4} /> : null}
          {id === 'surge' ? <Path d="M100 160 L92 172 L102 172 L96 184" stroke={LIGHT} strokeOpacity={0.5} strokeWidth={3} fill="none" strokeLinejoin="round" /> : null}
          {id === 'zenith' ? <Path d="M100 48 L150 82 L150 152 L100 186 Z" fill={g('accent')} opacity={0.35} /> : null}
          {id === 'zenith' ? <Path d="M50 82 L100 100 L150 82 M100 100 L100 186" stroke={LIGHT} strokeOpacity={0.18} strokeWidth={2} fill="none" /> : null}
          {/* glossy highlight, top left */}
          {id === 'milli' ? <Ellipse cx={74} cy={84} rx={20} ry={11} transform="rotate(-35 74 84)" fill={g('gloss')} /> : null}
          {id === 'ohm' ? <Ellipse cx={56} cy={70} rx={16} ry={8} transform="rotate(-45 56 70)" fill={g('gloss')} /> : null}
          {id === 'surge' ? <Path d="M46 44 L66 60 L54 92" stroke={LIGHT} strokeOpacity={0.45} strokeWidth={5} strokeLinecap="round" fill="none" /> : null}
          {id === 'zenith' ? <Path d="M60 90 L60 140" stroke={LIGHT} strokeOpacity={0.5} strokeWidth={5} strokeLinecap="round" /> : null}
        </>
      )}
    </G>
  );
}

// ───────────────────────────── face ─────────────────────────────

interface EyeGeom {
  cx: number;
  cy: number;
  w: number;
  h: number;
  side: -1 | 1;
}

/** Lids are drawn in the plate's ink over the eye, so they read as the eye's shape. */
function Lids({ e, expr, blink }: { e: EyeGeom; expr: Expression; blink: boolean }) {
  const { cx, cy, w, h, side } = e;
  const L = cx - w;
  const R = cx + w;
  const top = cy - h / 2;
  const bot = cy + h / 2;
  const inner = side === -1 ? R : L; // the corner nearer the nose
  const outer = side === -1 ? L : R;
  if (blink) return <Rect x={L} y={top - 4} width={w * 2} height={h + 8} fill={INK} />;
  switch (expr) {
    case 'cheer': // smiling eyes: the lower lid rises in an arc
      return <Path d={`M${L} ${bot + 4} L${L} ${cy + h * 0.05} Q${cx} ${cy - h * 0.45} ${R} ${cy + h * 0.05} L${R} ${bot + 4} Z`} fill={INK} />;
    case 'hype':
      return <Path d={`M${L} ${bot + 4} L${L} ${cy + h * 0.2} Q${cx} ${cy - h * 0.1} ${R} ${cy + h * 0.2} L${R} ${bot + 4} Z`} fill={INK} />;
    case 'sad': // the lid falls toward the outer corner
      return <Path d={`M${inner} ${top - 4} L${inner} ${top + h * 0.12} L${outer} ${top + h * 0.48} L${outer} ${top - 4} Z`} fill={INK} />;
    case 'determined': // the lid drops toward the nose: focus
      return <Path d={`M${outer} ${top - 4} L${outer} ${top + h * 0.18} L${inner} ${top + h * 0.42} L${inner} ${top - 4} Z`} fill={INK} />;
    case 'wow':
      return null;
    default: // relaxed: a little lid at the top
      return <Rect x={L} y={top - 4} width={w * 2} height={h * 0.16 + 4} fill={INK} />;
  }
}

function Brow({ e, expr, color }: { e: EyeGeom; expr: Expression; color: string }) {
  const { cx, cy, w, h, side } = e;
  const y = cy - h / 2 - 7;
  const innerX = cx - side * w * 0.9;
  const outerX = cx + side * w * 0.9;
  let iy = y;
  let oy = y;
  let lift = -3;
  switch (expr) {
    case 'cheer':
      iy = y - 3; oy = y - 3; lift = -5; break;
    case 'wow':
      iy = y - 6; oy = y - 6; lift = -6; break;
    case 'hype':
      iy = y - 2; oy = y - 5; lift = -3; break;
    case 'sad':
      iy = y - 5; oy = y + 1; lift = 1; break;
    case 'determined':
      iy = y + 4; oy = y - 3; lift = 0; break;
  }
  return <Path d={`M${outerX} ${oy} Q${cx} ${Math.min(iy, oy) + lift} ${innerX} ${iy}`} stroke={color} strokeWidth={3.5} strokeLinecap="round" fill="none" />;
}

function Mouth({ x, y, expr, tongue }: { x: number; y: number; expr: Expression; tongue: string }) {
  switch (expr) {
    case 'cheer':
      return (
        <G>
          <Path d={`M${x - 11} ${y - 3} Q${x} ${y + 13} ${x + 11} ${y - 3} Z`} fill={LIGHT} />
          <Path d={`M${x - 6} ${y + 5} Q${x} ${y + 1} ${x + 6} ${y + 5} Q${x} ${y + 9} ${x - 6} ${y + 5} Z`} fill={tongue} />
        </G>
      );
    case 'hype':
      return (
        <G>
          <Path d={`M${x - 14} ${y - 4} L${x + 14} ${y - 4} Q${x + 12} ${y + 10} ${x} ${y + 10} Q${x - 12} ${y + 10} ${x - 14} ${y - 4} Z`} fill={LIGHT} />
          <Path d={`M${x - 13} ${y + 1} L${x + 13} ${y + 1}`} stroke={INK} strokeWidth={1.5} />
        </G>
      );
    case 'wow':
      return <Ellipse cx={x} cy={y + 2} rx={5} ry={6.5} fill={LIGHT} />;
    case 'sad':
      return <Path d={`M${x - 8} ${y + 5} Q${x} ${y - 3} ${x + 8} ${y + 5}`} stroke={LIGHT} strokeWidth={3.5} strokeLinecap="round" fill="none" />;
    case 'determined':
      return <Path d={`M${x - 8} ${y + 2} L${x + 5} ${y + 2} L${x + 9} ${y - 1}`} stroke={LIGHT} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
    default:
      return <Path d={`M${x - 7} ${y} Q${x} ${y + 6} ${x + 7} ${y}`} stroke={LIGHT} strokeWidth={3.5} strokeLinecap="round" fill="none" />;
  }
}

function eyesOf(look: Look, expr: Expression): EyeGeom[] {
  const { plate, eyeGap, eyeW, eyeH } = look;
  const cy = plate.y - plate.h * 0.08;
  const grow = expr === 'wow' ? 1.12 : 1;
  return ([-1, 1] as const).map((side) => ({ cx: plate.x + side * eyeGap, cy, w: (eyeW / 2) * grow, h: eyeH * grow, side }));
}

// ───────────────────────────── component ─────────────────────────────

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
  const k = size / 200;
  const look = LOOKS[id];
  const reachX = look.eyeW * 0.22;
  const reachY = look.eyeH * 0.16;
  const pupilStyle = useAnimatedStyle(() => ({ transform: [{ translateX: gx.value * reachX * k }, { translateY: gy.value * reachY * k }] }));

  const member = CAST[id];
  const c = member.colors;
  const g = (n: string) => `url(#${uid}${n})`;
  const art = silhouette ? null : characterArt(id, expression);
  const eyes = eyesOf(look, expression);
  const plate = look.plate;
  const label = silhouette ? 'Locked character' : `${member.name}, ${expression}`;

  const stage = staged && !silhouette ? (
    <Svg width={size} height={size} viewBox="0 0 200 200" style={{ position: 'absolute' }}>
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
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Defs>
          <RadialGradient id={`${uid}floor`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#000" stopOpacity={0.55} />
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
          <Image source={art} style={{ width: size, height: size }} resizeMode="contain" />
        </Animated.View>
      </View>
    );
  }

  return (
    <View ref={box as never} style={{ width: size, height: size }} accessibilityRole="image" accessibilityLabel={label}>
      {stage}
      {floor}
      <Animated.View style={floatStyle}>
        {/* layer 1: body, plate and the whites of the eyes */}
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id={`${uid}body`} x1="0.15" y1="0" x2="0.85" y2="1">
              <Stop offset="0" stopColor={silhouette ? '#262A40' : c.a} />
              <Stop offset="1" stopColor={silhouette ? '#151828' : c.b} />
            </LinearGradient>
            <LinearGradient id={`${uid}shade`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.55" stopColor="#000" stopOpacity={0} />
              <Stop offset="1" stopColor="#000" stopOpacity={0.38} />
            </LinearGradient>
            <LinearGradient id={`${uid}rim`} x1="0" y1="0" x2="1" y2="0.4">
              <Stop offset="0.55" stopColor={c.c} stopOpacity={0} />
              <Stop offset="1" stopColor={c.c} stopOpacity={0.9} />
            </LinearGradient>
            <LinearGradient id={`${uid}accent`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={silhouette ? '#20233A' : c.c} />
              <Stop offset="1" stopColor={silhouette ? '#141626' : c.b} />
            </LinearGradient>
            <LinearGradient id={`${uid}halo`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={silhouette ? '#262A40' : c.c} stopOpacity={0.6} />
              <Stop offset="0.5" stopColor={silhouette ? '#262A40' : LIGHT} stopOpacity={1} />
              <Stop offset="1" stopColor={silhouette ? '#262A40' : c.c} stopOpacity={0.6} />
            </LinearGradient>
            <RadialGradient id={`${uid}gloss`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={LIGHT} stopOpacity={0.75} />
              <Stop offset="1" stopColor={LIGHT} stopOpacity={0} />
            </RadialGradient>
            <LinearGradient id={`${uid}plate`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#1A1E33" />
              <Stop offset="0.14" stopColor={INK} />
              <Stop offset="1" stopColor={INK} />
            </LinearGradient>
            <RadialGradient id={`${uid}iris`} cx="50%" cy="40%" r="60%">
              <Stop offset="0" stopColor={c.c} />
              <Stop offset="1" stopColor={c.glow} />
            </RadialGradient>
          </Defs>
          <Body id={id} g={g} silhouette={silhouette} />
          {silhouette ? null : (
            <G>
              <Rect x={plate.x - plate.w / 2} y={plate.y - plate.h / 2} width={plate.w} height={plate.h} rx={plate.r} fill={g('plate')} />
              <Rect x={plate.x - plate.w / 2} y={plate.y - plate.h / 2} width={plate.w} height={plate.h} rx={plate.r} fill="none" stroke={LIGHT} strokeOpacity={0.12} strokeWidth={1.5} />
              {eyes.map((e) => (
                <Ellipse key={e.side} cx={e.cx} cy={e.cy} rx={e.w} ry={e.h / 2} fill={SCLERA} />
              ))}
            </G>
          )}
        </Svg>
        {silhouette ? null : (
          <>
            {/* layer 2: irises and pupils, which glance */}
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, pupilStyle]}>
              <Svg width={size} height={size} viewBox="0 0 200 200">
                {eyes.map((e) => {
                  const r = Math.min(e.w, e.h / 2) * 0.78;
                  return (
                    <G key={e.side}>
                      <Circle cx={e.cx} cy={e.cy + 1} r={r} fill={g('iris')} />
                      <Circle cx={e.cx} cy={e.cy + 1} r={r * 0.52} fill={INK} />
                      <Circle cx={e.cx + r * 0.38} cy={e.cy - r * 0.3} r={r * 0.3} fill={LIGHT} />
                      <Circle cx={e.cx - r * 0.3} cy={e.cy + r * 0.42} r={r * 0.13} fill={LIGHT} opacity={0.8} />
                    </G>
                  );
                })}
              </Svg>
            </Animated.View>
            {/* layer 3: lids, brows, mouth and the plate's reflection */}
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }}>
              <Svg width={size} height={size} viewBox="0 0 200 200">
                {eyes.map((e) => (
                  <G key={e.side}>
                    <Lids e={e} expr={expression} blink={blink} />
                    {/* the eye's rim cleans up the lid's edge */}
                    <Ellipse cx={e.cx} cy={e.cy} rx={e.w + 2} ry={e.h / 2 + 2} fill="none" stroke={INK} strokeWidth={4} />
                    <Brow e={e} expr={expression} color={c.c} />
                  </G>
                ))}
                <Mouth x={plate.x} y={plate.y + plate.h * 0.27} expr={expression} tongue={c.glow} />
                <Path
                  d={`M${plate.x - plate.w / 2 + plate.r * 0.6} ${plate.y - plate.h / 2 + 5} L${plate.x + plate.w * 0.1} ${plate.y - plate.h / 2 + 5}`}
                  stroke={LIGHT}
                  strokeOpacity={0.22}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          </>
        )}
      </Animated.View>
    </View>
  );
});
