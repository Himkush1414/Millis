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
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { fonts, palette, withAlpha } from '@/theme/tokens';
import { STAGE_W, type Point } from './types';

export type Grade = 'Good' | 'Great' | 'Perfect' | 'Blazing';
export type SparkStyle = 'spark' | 'dot' | 'shard';

export interface FxHandle {
  burst(at: Point, c1: string, c2: string, rt?: number, grade?: Grade): void;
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
  Good: '#BFD3FF',
  Great: '#7CF7C8',
  Perfect: '#FFE37A',
  Blazing: '#FF8A5C',
};

/** Grade a reaction against this level's own window (see docs/DECISIONS.md §19). */
export function gradeFor(rt: number, windowMs: number): Grade {
  const r = rt / Math.max(1, windowMs);
  if (r <= 0.45 && rt < 240) return 'Blazing';
  if (r <= 0.6) return 'Perfect';
  if (r <= 0.8) return 'Great';
  return 'Good';
}

// ───────────────────────────── one pooled burst ─────────────────────────────

interface SlotHandle {
  fire(at: Point, c1: string, c2: string, rt: number | undefined, grade: Grade | undefined): void;
}

const SPARK_BOX: Record<SparkStyle, object> = {
  spark: { width: 26, height: 7, borderRadius: 4, marginLeft: -13, marginTop: -3.5 },
  shard: { width: 14, height: 14, borderRadius: 2, marginLeft: -7, marginTop: -7 },
  dot: { width: 14, height: 14, borderRadius: 7, marginLeft: -7, marginTop: -7 },
};

function Spark({ i, t, x, y, color, kind, reach }: { i: number; t: SharedValue<number>; x: SharedValue<number>; y: SharedValue<number>; color: string; kind: SparkStyle; reach: number }) {
  const angle = (i / SPARKS) * Math.PI * 2 + (i % 2 ? 0.25 : -0.1);
  const dist = reach * (i % 3 === 0 ? 1 : 0.78);
  const deg = (angle * 180) / Math.PI + (kind === 'shard' ? 45 : 0);
  const stretch = kind === 'spark' ? 1 : 0;
  const style = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / POP_MS);
    const e = 1 - (1 - k) * (1 - k) * (1 - k);
    return {
      opacity: t.value > 0 && k < 1 ? 1 - k : 0,
      transform: [
        { translateX: x.value + Math.cos(angle) * dist * e },
        { translateY: y.value + Math.sin(angle) * dist * e },
        { rotate: `${deg}deg` },
        { scaleX: 1 + stretch * 0.6 - k * 0.6 },
        { scaleY: 1 - 0.5 * k },
      ],
    };
  });
  return <Animated.View style={[styles.abs00, SPARK_BOX[kind], { backgroundColor: color }, style]} />;
}

const BurstSlot = memo(function BurstSlot({ ref, kind, reduceMotion, accent }: { ref: Ref<SlotHandle>; kind: SparkStyle; reduceMotion: boolean; accent: string }) {
  const t = useSharedValue(0);
  const x = useSharedValue(-999);
  const y = useSharedValue(-999);
  const [label, setLabel] = useState<{ rt?: number; grade?: Grade }>({});
  const [colors, setColors] = useState<[string, string]>([accent, palette.white]);

  useImperativeHandle(ref, () => ({
    fire(at, c1, c2, rt, grade) {
      x.value = at.x;
      y.value = at.y;
      setColors((c) => (c[0] === c1 && c[1] === c2 ? c : [c1, c2]));
      setLabel({ rt, grade });
      t.value = 0.001;
      t.value = withTiming(READ_MS, { duration: READ_MS, easing: Easing.linear });
    },
  }));

  const ring = useAnimatedStyle(() => {
    const k = Math.min(1, t.value / POP_MS);
    return {
      opacity: t.value > 0 && k < 1 ? 0.85 * (1 - k) : 0,
      transform: [{ translateX: x.value - 70 }, { translateY: y.value - 70 }, { scale: 0.35 + 1.25 * (1 - (1 - k) * (1 - k)) }],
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
    const ly = Math.max(170, y.value);
    return {
      opacity: t.value > 0 && k < 1 ? (k < 0.1 ? k / 0.1 : k > 0.7 ? (1 - k) / 0.3 : 1) : 0,
      transform: [{ translateX: lx - 130 }, { translateY: ly - 160 - rise * (1 - (1 - k) * (1 - k)) }],
    };
  });

  return (
    <>
      <Animated.View testID="fx" style={[styles.abs00, styles.ring, { borderColor: colors[0] }, ring]} />
      <Animated.View testID="fx" style={[styles.abs00, styles.core, { backgroundColor: withAlpha(colors[1], 0.55) }, core]} />
      {Array.from({ length: SPARKS }, (_, i) => (
        <Spark key={i} i={i} t={t} x={x} y={y} color={i % 2 ? colors[0] : colors[1]} kind={kind} reach={reduceMotion ? 60 : 130} />
      ))}
      <Animated.View style={[styles.abs00, styles.readWrap, read]}>
        {label.grade ? <Text style={[styles.grade, { color: GRADE_COLOR[label.grade] }]}>{label.grade}</Text> : null}
        {typeof label.rt === 'number' && label.rt > 0 ? (
          <Text style={styles.rtText}>
            {Math.round(label.rt)}
            <Text style={styles.rtUnit}> ms</Text>
          </Text>
        ) : null}
      </Animated.View>
    </>
  );
});

// ───────────────────────────── the layer ─────────────────────────────

export function FxLayer({ ref, reduceMotion, reduceFlashing = false, sparkStyle = 'spark', accent = palette.white }: {
  ref?: Ref<FxHandle>; reduceMotion: boolean; reduceFlashing?: boolean; sparkStyle?: SparkStyle; accent?: string;
}) {
  const slots = useRef<(SlotHandle | null)[]>([]);
  const next = useRef(0);
  const markId = useRef(0);
  const [marks, setMarks] = useState<{ id: number; at: Point }[]>([]);
  const [call, setCall] = useState<{ id: number; text: string; tone: 'good' | 'bad' | 'info' } | null>(null);
  const flash = useSharedValue(0);

  useImperativeHandle(ref, () => ({
    burst(at, c1, c2, rt, grade) {
      const i = next.current;
      next.current = (i + 1) % SLOTS;
      slots.current[i]?.fire(at, c1, c2, rt, grade);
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
          kind={sparkStyle}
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
  grade: { fontFamily: fonts.display, fontSize: 34, letterSpacing: 1.5, ...shadow },
  rtText: { fontFamily: fonts.monoBold, fontSize: 44, color: palette.white, ...shadow },
  rtUnit: { fontFamily: fonts.mono, fontSize: 24, color: palette.textDim },
  missRing: { position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 5, borderColor: palette.bad },
  miss: {
    position: 'absolute', width: 112, height: 112, borderRadius: 56, borderWidth: 6,
    borderColor: palette.bad, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,77,109,0.18)',
  },
  missBar: { position: 'absolute', width: 70, height: 12, borderRadius: 6, backgroundColor: palette.bad },
  callout: { position: 'absolute', left: 0, right: 0, top: 210, alignItems: 'center' },
  calloutText: { fontFamily: fonts.display, fontSize: 64, letterSpacing: 4, ...shadow },
});
