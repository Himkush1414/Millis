/**
 * Feedback drawn on top of every game. Built for 60 fps on mid-range phones:
 *  - Everything is pooled. Burst slots and their sparks are mounted once; a hit only writes
 *    shared values, so nothing is created or laid out while you play.
 *  - Each effect is short: pop + shockwave + sparks finish in 240 ms. The "+ms" readout and
 *    the grade stay a little longer (600 ms) so they can be read.
 *  - Mistakes show exactly where (an X marker), flash the play field only, and shake it once.
 *    Reduce motion drops the shake and shortens travel; Reduce flashing softens the flash.
 */
import { memo, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { LATENCY_ALLOWANCE_MS } from '@/engine/difficulty';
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
const SPARKS = 8;
const POP_MS = 240;
const READ_MS = 600;
const easeOut = Easing.out(Easing.cubic);

export const GRADE_COLOR: Record<Grade, string> = {
  Close: '#FFB3A0',
  Good: '#D5E2FF',
  Great: '#7CF7C8',
  Perfect: '#FFE37A',
  Blazing: '#FF9A5C',
};
/** How far the burst reaches: a better hit is a bigger one. */
const POWER: Record<Grade, number> = { Close: 0.7, Good: 0.85, Great: 1, Perfect: 1.2, Blazing: 1.4 };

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

/** Size, corner shape, spin (degrees over the flight) and drift (down is positive) of each particle. */
const PARTICLE: Record<BurstKind, { box: ViewStyle; along?: boolean; spin: number; drift: number }> = {
  spark: { box: { width: 52, height: 13, borderRadius: 7 }, along: true, spin: 0, drift: 0 },
  dot: { box: { width: 28, height: 28, borderRadius: 14 }, spin: 0, drift: 10 },
  shard: { box: { width: 30, height: 30, borderRadius: 5 }, spin: 135, drift: 0 },
  leaf: { box: { width: 44, height: 25, borderTopLeftRadius: 25, borderBottomRightRadius: 25 }, spin: 110, drift: 34 },
  drop: { box: { width: 28, height: 28, borderRadius: 14, borderTopLeftRadius: 2 }, spin: 0, drift: 46 },
  bubble: { box: { width: 36, height: 36, borderRadius: 18, borderWidth: 8 }, spin: 0, drift: -38 },
  pixel: { box: { width: 28, height: 28 }, spin: 0, drift: 0 },
  chip: { box: { width: 38, height: 19, borderRadius: 4 }, spin: 260, drift: 40 },
};

function Spark({ i, t, x, y, power, color, kind, reach }: {
  i: number; t: SharedValue<number>; x: SharedValue<number>; y: SharedValue<number>; power: SharedValue<number>; color: string; kind: BurstKind; reach: number;
}) {
  const { box, along, spin, drift } = PARTICLE[kind];
  const angle = (i / SPARKS) * Math.PI * 2 + (i % 2 ? 0.25 : -0.1);
  const far = reach * (i % 3 === 0 ? 1 : 0.78);
  const deg = along ? (angle * 180) / Math.PI : i * 47;
  const stretch = along ? 0.6 : 0;
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / POP_MS);
    const e = (1 - (1 - k) * (1 - k) * (1 - k)) * far * power.value;
    return {
      opacity: t.value > 0 && k < 1 ? 1 - k * k : 0,
      transform: [
        { translateX: x.value + Math.cos(angle) * e },
        { translateY: y.value + Math.sin(angle) * e + drift * k * k },
        { rotate: `${deg + spin * k}deg` },
        { scaleX: 1 + stretch - k * 0.6 },
        { scaleY: 1 - 0.5 * k },
      ],
    };
  });
  const paint = kind === 'bubble' ? { borderColor: color } : { backgroundColor: color };
  return <Animated.View style={[styles.abs00, box, { marginLeft: -Number(box.width) / 2, marginTop: -Number(box.height) / 2 }, paint, style]} />;
}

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

  const ring = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / POP_MS);
    return {
      opacity: t.value > 0 && k < 1 ? 1 - k * k : 0,
      transform: [{ translateX: x.value - 70 }, { translateY: y.value - 70 }, { scale: 0.35 + (1.25 * power.value - 0.05) * (1 - (1 - k) * (1 - k)) }],
    };
  });
  const core = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / 140);
    return {
      opacity: t.value > 0 && k < 1 ? 0.9 * (1 - k) : 0,
      transform: [{ translateX: x.value - 50 }, { translateY: y.value - 50 }, { scale: 0.6 + 0.6 * k }],
    };
  });
  const rise = reduceMotion ? 20 : 60;
  const read = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / READ_MS);
    const lx = Math.max(130, Math.min(STAGE_W - 130, x.value));
    const ly = Math.max(300, y.value);
    return {
      opacity: t.value > 0 && k < 1 ? (k < 0.1 ? k / 0.1 : k > 0.7 ? (1 - k) / 0.3 : 1) : 0,
      transform: [{ translateX: lx - 130 }, { translateY: ly - 240 - rise * (1 - (1 - k) * (1 - k)) }],
    };
  });

  return (
    <>
      <Animated.View testID="fx" style={[styles.abs00, styles.ring, { borderColor: colors[0] }, ring]} />
      <Animated.View testID="fx" style={[styles.abs00, styles.core, { backgroundColor: withAlpha(colors[1], 0.55) }, core]} />
      {Array.from({ length: SPARKS }, (_, i) => (
        <Spark key={i} i={i} t={t} x={x} y={y} power={power} color={i % 2 ? colors[0] : colors[1]} kind={kind} reach={reduceMotion ? 80 : 160} />
      ))}
      <Animated.View style={[styles.abs00, styles.readWrap, read]}>
        {label.grade ? <Text style={[styles.grade, { backgroundColor: GRADE_COLOR[label.grade] }]}>{label.grade}</Text> : null}
        {label.read ? (
          <Text style={styles.rtText}>
            {label.read}
            <Text style={styles.rtUnit}> ms</Text>
          </Text>
        ) : null}
      </Animated.View>
    </>
  );
});

// ───────────────────────────── the layer ─────────────────────────────

export function FxLayer({ ref, reduceMotion, reduceFlashing = false, kind, accent }: {
  ref?: Ref<FxHandle>; reduceMotion: boolean; reduceFlashing?: boolean; kind: BurstKind; accent: string;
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
      flash.value = reduceFlashing ? 0.16 : 0.34;
      flash.value = withTiming(0, { duration: reduceFlashing ? 420 : 260, easing: easeOut });
    },
    callout(text, tone) {
      markId.current += 1;
      setCall({ id: markId.current, text, tone });
    },
  }));

  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.field, flashStyle]} />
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

function Miss({ at }: { at: Point }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 200, easing: easeOut });
  }, [p]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2), transform: [{ scale: 0.8 + 0.2 * p.value }] }));
  const ring = useAnimatedStyle(() => ({ opacity: 0.8 * (1 - p.value), transform: [{ scale: 1 + 0.8 * p.value }] }));
  return (
    <>
      <Animated.View testID="fx" style={[styles.missRing, { left: at.x - 60, top: at.y - 60 }, ring]} />
      <Animated.View testID="fx" style={[styles.miss, { left: at.x - 56, top: at.y - 56 }, style]}>
        <View style={[styles.missBar, { transform: [{ rotate: '45deg' }] }]} />
        <View style={[styles.missBar, { transform: [{ rotate: '-45deg' }] }]} />
      </Animated.View>
    </>
  );
}

function Callout({ text, tone }: { text: string; tone: 'good' | 'bad' | 'info' }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 160, easing: easeOut });
    p.value = withDelay(620, withTiming(2, { duration: 200, easing: easeOut }));
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value <= 1 ? p.value : 2 - p.value,
    transform: [{ scale: p.value <= 1 ? 0.9 + 0.1 * p.value : 1 }],
  }));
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
  // Reaches past the stage: the painted world is the play field, edge to edge. The HUD sits above it.
  field: { position: 'absolute', left: -1700, right: -1700, top: -900, bottom: -900, backgroundColor: palette.bad },
  ring: { width: 140, height: 140, borderRadius: 70, borderWidth: 7 },
  core: { width: 100, height: 100, borderRadius: 50 },
  readWrap: { width: 260, alignItems: 'center' },
  // Solid tabs: the grade and the time read on any of the fifty skies.
  grade: { fontFamily: fonts.display, fontSize: 32, letterSpacing: 1, color: INK, paddingHorizontal: 18, paddingVertical: 4, borderRadius: 16, overflow: 'hidden' },
  rtText: { fontFamily: fonts.monoBold, fontSize: 46, lineHeight: 56, color: palette.white, backgroundColor: withAlpha(INK, 0.86), paddingHorizontal: 18, borderRadius: 18, marginTop: 6, overflow: 'hidden' },
  rtUnit: { fontFamily: fonts.monoBold, fontSize: 28, color: palette.white },
  missRing: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 5, borderColor: palette.bad },
  miss: {
    position: 'absolute', width: 112, height: 112, borderRadius: 56, borderWidth: 6,
    borderColor: palette.bad, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,77,109,0.18)',
  },
  missBar: { position: 'absolute', width: 70, height: 12, borderRadius: 6, backgroundColor: palette.bad },
  callout: { position: 'absolute', left: 0, right: 0, top: 210, alignItems: 'center' },
  calloutText: { fontFamily: fonts.display, fontSize: 64, letterSpacing: 4, ...shadow },
});
