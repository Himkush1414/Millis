/**
 * Feedback drawn on top of every game. Built for 60 fps on mid-range phones:
 *  - Everything is pooled. Burst slots and their motes are mounted once; a hit only writes
 *    shared values, so nothing is created or laid out while you play.
 *  - A hit is light: a soft bloom in the game's colour, one thin ring, six fine motes. It is over
 *    in 320 ms. The time and grade stay a little longer (620 ms) so they can be read.
 *  - A miss is quiet and exact: a thin mark where it happened, and red light at the screen's edges.
 *    Nothing shakes. Reduce motion shortens travel; Reduce flashing softens the red.
 */
import { memo, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { ease, MOTION } from '@/anim/motion';
import { LATENCY_ALLOWANCE_MS } from '@/engine/difficulty';
import { LIGHT, LightImage } from '@/fx/Light';
import { fonts, palette, withAlpha } from '@/theme/tokens';
import { INK } from './primitives';
import { STAGE_W, type Point } from './types';

export type Grade = 'Close' | 'Good' | 'Great' | 'Perfect' | 'Blazing';
/** What flies out of a hit. Each game picks the one that belongs in its world. */
export type BurstKind = 'spark' | 'dot' | 'shard' | 'leaf' | 'drop' | 'bubble' | 'pixel' | 'chip';

export interface FxHandle {
  burst(at: Point, c1: string, c2: string, read?: string, grade?: Grade): void;
  miss(at: Point): void;
  flash(): void;
  callout(text: string, tone: 'good' | 'bad' | 'info'): void;
}

const SLOTS = 4;
const MOTES = 6;
const POP_MS = MOTION.lightMs;
const READ_MS = 620;

export const GRADE_COLOR: Record<Grade, string> = {
  Close: '#FFB3A0',
  Good: '#D5E2FF',
  Great: '#7CF7C8',
  Perfect: '#FFE37A',
  Blazing: '#FF9A5C',
};
/** How bright and wide the light is: a better hit gives more of it. */
const POWER: Record<Grade, number> = { Close: 0.72, Good: 0.84, Great: 0.95, Perfect: 1.08, Blazing: 1.2 };

/** Grade from quality: 0 is as good as a person gets, 1 is the very edge of the window. */
export function gradeFor(q: number): Grade {
  if (q <= 0.06) return 'Blazing';
  if (q <= 0.22) return 'Perfect';
  if (q <= 0.5) return 'Great';
  return q < 0.9 ? 'Good' : 'Close';
}

/**
 * Quality of a reaction. The scale runs from a very fast human (15% under the skilled time
 * for this mechanic) to this level's own window, so every grade can be reached on every level.
 */
export function reactionQuality(rt: number, rtBase: number, windowMs: number): number {
  const best = 0.85 * (rtBase + LATENCY_ALLOWANCE_MS);
  return Math.min(1, Math.max(0, (rt - best) / Math.max(1, windowMs - best)));
}

// ───────────────────────────── one pooled burst ─────────────────────────────

interface SlotHandle {
  fire(at: Point, c1: string, c2: string, read: string | undefined, grade: Grade | undefined): void;
}

/** The shape of each mote, and how it drifts (down is positive). Small on purpose. */
const PARTICLE: Record<BurstKind, { box: ViewStyle; along?: boolean; drift: number }> = {
  spark: { box: { width: 26, height: 4, borderRadius: 2 }, along: true, drift: 0 },
  dot: { box: { width: 11, height: 11, borderRadius: 6 }, drift: 0 },
  shard: { box: { width: 12, height: 12, borderRadius: 2 }, along: true, drift: 0 },
  leaf: { box: { width: 18, height: 10, borderTopLeftRadius: 10, borderBottomRightRadius: 10 }, along: true, drift: 14 },
  drop: { box: { width: 11, height: 11, borderRadius: 6, borderTopLeftRadius: 1 }, drift: 20 },
  bubble: { box: { width: 16, height: 16, borderRadius: 8, borderWidth: 2.5 }, drift: -16 },
  pixel: { box: { width: 11, height: 11 }, drift: 0 },
  chip: { box: { width: 16, height: 7, borderRadius: 2 }, along: true, drift: 14 },
};

function Mote({ i, t, x, y, power, color, kind, reach }: {
  i: number; t: SharedValue<number>; x: SharedValue<number>; y: SharedValue<number>; power: SharedValue<number>; color: string; kind: BurstKind; reach: number;
}) {
  const { box, along, drift } = PARTICLE[kind];
  const angle = (i / MOTES) * Math.PI * 2 + (i % 2 ? 0.3 : -0.12);
  const far = reach * (i % 3 === 0 ? 1 : 0.76);
  const near = reach * 0.42;
  const deg = along ? (angle * 180) / Math.PI : 0;
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / POP_MS);
    const left = 1 - k;
    const e = (near + (far - near) * (1 - left * left * left * left)) * power.value;
    return {
      opacity: t.value > 0 && k < 1 ? 0.9 * left : 0,
      transform: [{ translateX: x.value + Math.cos(angle) * e }, { translateY: y.value + Math.sin(angle) * e + drift * k }, { rotate: `${deg}deg` }],
    };
  });
  const paint = kind === 'bubble' ? { borderColor: color } : { backgroundColor: color };
  return <Animated.View testID="fx" style={[styles.abs00, box, { marginLeft: -Number(box.width) / 2, marginTop: -Number(box.height) / 2 }, paint, style]} />;
}

const GLOW = 380;
const HALO = 240;

const BurstSlot = memo(function BurstSlot({ ref, kind, reduceMotion, accent }: { ref: Ref<SlotHandle>; kind: BurstKind; reduceMotion: boolean; accent: string }) {
  const t = useSharedValue(0);
  const x = useSharedValue(-999);
  const y = useSharedValue(-999);
  const power = useSharedValue(1);
  const [label, setLabel] = useState<{ read?: string; grade?: Grade }>({});
  const [colors, setColors] = useState<[string, string]>([accent, palette.white]);

  useImperativeHandle(ref, () => ({
    fire(at, c1, c2, read, grade) {
      x.value = at.x;
      y.value = at.y;
      setColors((c) => (c[0] === c1 && c[1] === c2 ? c : [c1, c2]));
      power.value = grade ? POWER[grade] : 1;
      setLabel({ read, grade });
      t.value = 0.001;
      t.value = withTiming(READ_MS, { duration: READ_MS, easing: Easing.linear });
    },
  }));

  // Light is there at once and only fades: the hit and its answer are one moment.
  const glow = useAnimatedStyle(() => {
    const left = 1 - Math.min(1, t.value / POP_MS);
    return {
      opacity: t.value > 0 ? 0.85 * left * left : 0,
      transform: [{ translateX: x.value - GLOW / 2 }, { translateY: y.value - GLOW / 2 }, { scale: power.value }],
    };
  });
  const from = reduceMotion ? 1 : 0.55;
  const ring = useAnimatedStyle(() => {
    const left = 1 - Math.min(1, t.value / POP_MS);
    return {
      opacity: t.value > 0 ? 0.8 * left : 0,
      transform: [{ translateX: x.value - HALO / 2 }, { translateY: y.value - HALO / 2 }, { scale: power.value * (from + (1 - from) * (1 - left * left * left)) }],
    };
  });
  const rise = reduceMotion ? 0 : 18;
  const read = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / READ_MS);
    const lx = Math.max(140, Math.min(STAGE_W - 140, x.value));
    const ly = Math.max(270, y.value);
    const up = 1 - Math.min(1, t.value / 200);
    return {
      opacity: t.value > 0 && k < 1 ? (k < 0.1 ? k / 0.1 : k > 0.72 ? (1 - k) / 0.28 : 1) : 0,
      transform: [{ translateX: lx - 140 }, { translateY: ly - 230 + rise * up * up * up }],
    };
  });

  return (
    <>
      <LightImage testID="fx" source={LIGHT.glow} tintColor={colors[0]} fadeDuration={0} style={[styles.abs00, { width: GLOW, height: GLOW }, glow]} />
      <LightImage testID="fx" source={LIGHT.halo} tintColor={colors[1]} fadeDuration={0} style={[styles.abs00, { width: HALO, height: HALO }, ring]} />
      {Array.from({ length: MOTES }, (_, i) => (
        <Mote key={i} i={i} t={t} x={x} y={y} power={power} color={i % 2 ? colors[0] : colors[1]} kind={kind} reach={reduceMotion ? 70 : 132} />
      ))}
      <Animated.View style={[styles.abs00, styles.readWrap, read]}>
        {label.read || label.grade ? (
          <View style={styles.read}>
            {label.read ? (
              <Text style={styles.rtText}>
                {label.read}
                <Text style={styles.rtUnit}> ms</Text>
              </Text>
            ) : null}
            {label.grade ? <Text style={[styles.grade, { color: GRADE_COLOR[label.grade] }]}>{label.grade}</Text> : null}
          </View>
        ) : null}
      </Animated.View>
    </>
  );
});

// ───────────────────────────── the layer ─────────────────────────────

/** The part of the stage's own space that the screen shows. */
export interface Field { x: number; y: number; w: number; h: number }

export function FxLayer({ ref, reduceMotion, reduceFlashing = false, kind, accent, field }: {
  ref?: Ref<FxHandle>; reduceMotion: boolean; reduceFlashing?: boolean; kind: BurstKind; accent: string; field: Field;
}) {
  const slots = useRef<(SlotHandle | null)[]>([]);
  const next = useRef(0);
  const markId = useRef(0);
  const [marks, setMarks] = useState<{ id: number; at: Point }[]>([]);
  const [call, setCall] = useState<{ id: number; text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const flash = useSharedValue(0);

  useImperativeHandle(ref, () => ({
    burst(at, c1, c2, read, grade) {
      const i = next.current;
      next.current = (i + 1) % SLOTS;
      slots.current[i]?.fire(at, c1, c2, read, grade);
    },
    miss(at) {
      markId.current += 1;
      const id = markId.current;
      setMarks((m) => [...m.slice(-2), { id, at }]);
    },
    flash() {
      flash.value = reduceFlashing ? 0.35 : 0.8;
      flash.value = withTiming(0, { duration: MOTION.heroMs, easing: ease.move });
    },
    callout(text, tone) {
      markId.current += 1;
      setCall({ id: markId.current, text, tone });
    },
  }));

  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LightImage source={LIGHT.vignette} tintColor={palette.bad} resizeMode="stretch" fadeDuration={0} style={[{ position: 'absolute', left: field.x, top: field.y, width: field.w, height: field.h }, flashStyle]} />
      {Array.from({ length: SLOTS }, (_, i) => (
        <BurstSlot
          key={i}
          ref={(h) => {
            slots.current[i] = h;
          }}
          kind={kind}
          reduceMotion={reduceMotion}
          accent={accent}
        />
      ))}
      {marks.map((m) => (
        <Miss key={m.id} at={m.at} />
      ))}
      {call ? <Callout key={call.id} text={call.text} tone={call.tone} /> : null}
    </View>
  );
}

/** Exactly where it went wrong. It stays: the run stops here. */
function Miss({ at }: { at: Point }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: MOTION.quickMs, easing: ease.enter });
  }, [p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value }));
  return (
    <Animated.View testID="fx" style={[styles.miss, { left: at.x - 52, top: at.y - 52 }, style]}>
      <View style={[styles.missBar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[styles.missBar, { transform: [{ rotate: '-45deg' }] }]} />
    </Animated.View>
  );
}

function Callout({ text, tone }: { text: string; tone: 'good' | 'bad' | 'info' }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: MOTION.quickMs, easing: ease.enter });
    p.value = withDelay(660, withTiming(0, { duration: MOTION.exitMs, easing: ease.exit }));
  }, [p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value }));
  const color = tone === 'good' ? palette.good : tone === 'bad' ? palette.bad : palette.text;
  return (
    <Animated.View style={[styles.callout, style]}>
      <Text style={[styles.calloutText, { color }]}>{text}</Text>
    </Animated.View>
  );
}

const shadow = { textShadowColor: 'rgba(0,0,0,0.65)', textShadowRadius: 8, textShadowOffset: { width: 0, height: 2 } };

const styles = StyleSheet.create({
  abs00: { position: 'absolute', left: 0, top: 0 },
  readWrap: { width: 280, alignItems: 'center' },
  // One dark plate: the time and the grade read on any of the fifty skies.
  read: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 6, paddingBottom: 10, borderRadius: 20, backgroundColor: withAlpha(INK, 0.84), borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.14)' },
  rtText: { fontFamily: fonts.monoBold, fontSize: 46, lineHeight: 56, color: palette.white },
  rtUnit: { fontFamily: fonts.mono, fontSize: 28, color: palette.textDim },
  grade: { fontFamily: fonts.displaySemi, fontSize: 28, lineHeight: 36, letterSpacing: 1 },
  miss: { position: 'absolute', width: 104, height: 104, borderRadius: 52, borderWidth: 4, borderColor: palette.bad, alignItems: 'center', justifyContent: 'center', backgroundColor: withAlpha(INK, 0.5) },
  missBar: { position: 'absolute', width: 48, height: 6, borderRadius: 3, backgroundColor: '#FF8FA3' },
  callout: { position: 'absolute', left: 0, right: 0, top: 210, alignItems: 'center' },
  calloutText: { fontFamily: fonts.displaySemi, fontSize: 52, letterSpacing: 2, ...shadow },
});
