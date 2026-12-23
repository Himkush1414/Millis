/**
 * One way to show progress everywhere: a line of fine ticks. A tick is a hit in the HUD, the pause
 * card and the fail card; a level in a stretch between two checkpoints; a level of the whole
 * journey. Lit is done, bright is now, dark is ahead. Numbers are set in the mono face, labels small.
 */
import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useSharedValue, withTiming } from 'react-native-reanimated';
import { ease, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { MAX_LEVEL } from '@/engine/difficulty';
import { stretchOf } from '@/engine/progress';
import { TIERS, tierFor } from '@/engine/tiers';
import { fonts, palette, tierThemes, withAlpha } from '@/theme/tokens';
import { Icon } from './Icon';
import { AppText } from './Text';

const AHEAD = 'rgba(255,255,255,0.18)';
const GAP = 3;

/** The newest hit glows for a moment. One light moves along the line, so a long line costs no more than a short one. */
function Newest({ progress, target }: { progress: number; target: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (progress === 0) return;
    p.value = 1;
    p.value = withTiming(0, { duration: MOTION.heroMs, easing: ease.move });
  }, [progress, p]);
  const bright = useAnimatedStyle(() => ({ opacity: p.value }));
  if (progress === 0) return null;
  return (
    // One gap wider than the line, so a share of it is exactly one tick and its gap.
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: -GAP }}>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: `${((progress - 1) / target) * 100}%`, width: `${100 / target}%`, paddingRight: GAP }, bright]}>
        <View style={{ flex: 1, borderRadius: 1.5, backgroundColor: palette.white }} />
      </Animated.View>
    </View>
  );
}

/** Hits in a level. `missed` marks the tick where the run stopped. */
export function Hits({ progress, target, color, height = 6, live, missed }: { progress: number; target: number; color: string; height?: number; live?: boolean; missed?: boolean }) {
  return (
    <View style={styles.ticks} accessible accessibilityLabel={`${progress} of ${target} done`}>
      {Array.from({ length: target }, (_, i) => (
        <View key={i} style={{ flex: 1, height, borderRadius: 1.5, backgroundColor: missed && i === progress ? palette.bad : i < progress ? color : AHEAD }} />
      ))}
      {live ? <Newest progress={progress} target={target} /> : null}
    </View>
  );
}

/** The stretch from one checkpoint to the next. `level` is where you are; `cleared` counts it as done. */
export function Stretch({ level, cleared, color }: { level: number; cleared?: boolean; color: string }) {
  const { from, to } = stretchOf(level);
  const last = to > MAX_LEVEL;
  const levels = last ? [MAX_LEVEL] : Array.from({ length: to - from }, (_, i) => from + i);
  return (
    <View style={styles.stretch} accessible accessibilityLabel={last ? 'The last level' : `Level ${level}. Next checkpoint: level ${to}`}>
      <AppText style={styles.end} color={palette.textDim}>{from}</AppText>
      <View style={[styles.ticks, { flex: 1, gap: 5 }]}>
        {levels.map((l) => {
          const now = l === level;
          return <View key={l} style={{ flex: 1, height: 5, borderRadius: 2.5, backgroundColor: l < level || (now && cleared) ? color : now ? palette.white : AHEAD }} />;
        })}
      </View>
      <Icon name={last ? 'trophy' : 'flag'} size={14} color={palette.gold} />
      {last ? null : <AppText style={styles.end} color={palette.gold}>{to}</AppText>}
    </View>
  );
}

/** All fifty levels in one line, each chapter in its own colour. */
export const Journey = memo(function Journey({ cleared, here }: { cleared: number; here: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`${cleared} of 50 levels cleared`}>
      {TIERS.map((t) => (
        <View key={t.id} style={[styles.ticks, { flex: t.lastLevel - t.firstLevel + 1, gap: 1.5 }]}>
          {Array.from({ length: t.lastLevel - t.firstLevel + 1 }, (_, i) => t.firstLevel + i).map((l) => (
            <View key={l} style={{ flex: 1, height: 8, borderRadius: 1, backgroundColor: l <= cleared ? tierThemes[t.id].primary : l === here ? palette.white : AHEAD }} />
          ))}
        </View>
      ))}
    </View>
  );
});

/** Which of the five chapters this is. */
export function Chapters({ level }: { level: number }) {
  const now = TIERS.indexOf(tierFor(level));
  return (
    <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }} accessible accessibilityLabel={`Chapter ${now + 1} of ${TIERS.length}`}>
      {TIERS.map((t, i) => (
        <View key={t.id} style={{ width: i === now ? 28 : 8, height: 4, borderRadius: 2, backgroundColor: i <= now ? tierThemes[t.id].primary : AHEAD }} />
      ))}
    </View>
  );
}

export interface Fact {
  label: string;
  value: string;
  unit?: string;
  color?: string;
}

/** A few numbers side by side. Never more than three. */
export function Facts({ items }: { items: readonly Fact[] }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {items.map((f, i) => (
        <View key={f.label} style={[styles.fact, i > 0 && styles.rule]} accessible accessibilityLabel={`${f.label}: ${f.value}${f.unit ? ` ${f.unit}` : ''}`}>
          <AppText style={styles.value} color={f.color ?? palette.text} numberOfLines={1}>
            {f.value}
            {f.unit ? <AppText style={styles.unit} color={palette.textDim}> {f.unit}</AppText> : null}
          </AppText>
          <AppText variant="caption" color={palette.textDim} numberOfLines={1}>{f.label}</AppText>
        </View>
      ))}
    </View>
  );
}

/** A time, large. It counts up once, quickly: the number is the reward. Reduce motion shows it at once. */
export function BigTime({ ms, size = 60 }: { ms: number; size?: number }) {
  const reduce = useReduceMotion();
  const end = Math.round(ms);
  const [n, setN] = useState(reduce ? end : Math.round(end * 0.4));
  useEffect(() => {
    if (reduce) {
      setN(end);
      return;
    }
    const start = Date.now();
    let raf = requestAnimationFrame(function step() {
      const k = Math.min(1, (Date.now() - start) / MOTION.heroMs);
      setN(Math.round(end * (0.4 + 0.6 * ease.enter(k))));
      if (k < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [end, reduce]);
  return (
    <View accessible accessibilityLabel={`${end} milliseconds`} style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}>
      <AppText sign style={{ fontFamily: fonts.monoBold, fontSize: size, lineHeight: size * 1.14, letterSpacing: -1 }}>{n}</AppText>
      <AppText sign style={{ fontFamily: fonts.mono, fontSize: size * 0.36, lineHeight: size * 0.5 }} color={palette.textDim}> ms</AppText>
    </View>
  );
}

const SCALE = { from: 140, to: 420 };
const PEOPLE = [{ ms: 160, label: 'Sprinter' }, { ms: 220, label: 'Most people' }] as const;
const at = (ms: number) => Math.max(0, Math.min(1, (ms - SCALE.from) / (SCALE.to - SCALE.from)));

/** Where your time falls between a sprinter at the gun and a slow blink. Left is faster. */
export function HumanScale({ ms, color }: { ms: number; color: string }) {
  return (
    <View style={{ height: 40, marginHorizontal: 18 }} accessible accessibilityLabel={`${Math.round(ms)} milliseconds. A sprinter needs about 160, most people about 220.`}>
      <View style={styles.scale} />
      {PEOPLE.map((p, i) => (
        <View key={p.label} style={{ position: 'absolute', left: `${at(p.ms) * 100}%`, top: 6 }}>
          <View style={styles.mark} />
          <AppText variant="caption" sign color={palette.textDim} style={{ position: 'absolute', top: 14, width: 110, left: i === 0 ? -18 : -2 }}>{p.label}</AppText>
        </View>
      ))}
      <View style={{ position: 'absolute', left: `${at(ms) * 100}%`, top: 4 }}>
        <View style={[styles.you, { backgroundColor: color, borderColor: withAlpha(palette.white, 0.9) }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ticks: { flexDirection: 'row', alignItems: 'center', gap: GAP, alignSelf: 'stretch' },
  stretch: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' },
  end: { fontFamily: fonts.monoBold, fontSize: 13, lineHeight: 17 },
  fact: { flex: 1, alignItems: 'center', paddingHorizontal: 6, gap: 1 },
  rule: { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.14)' },
  value: { fontFamily: fonts.monoBold, fontSize: 21, lineHeight: 27 },
  unit: { fontFamily: fonts.mono, fontSize: 14 },
  scale: { position: 'absolute', left: 0, right: 0, top: 10, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.4)' },
  mark: { width: 2, height: 10, marginLeft: -1, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.7)' },
  you: { width: 14, height: 14, marginLeft: -7, borderRadius: 7, borderWidth: 2.5 },
});
