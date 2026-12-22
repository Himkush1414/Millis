/**
 * Play-screen overlays: intro card, countdown, clear beat, Beast flash, toasts, pause.
 * Every panel uses the one UI entrance (src/anim/motion.tsx): fade, a short slide, no
 * overshoot. Only `Celebrate` may overshoot, once, and only for real celebrations.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Appear, celebrateSpring, easeOut, exitFade, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import type { TierInfo } from '@/engine/tiers';
import { compareRt } from '@/engine/timing';
import type { GameDef } from '@/games/kit/types';
import { fonts, palette, radius, withAlpha, type TierTheme } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Icon, type IconName } from '@/ui/Icon';
import { AppText } from '@/ui/Text';

export const CATEGORY_ICON: Record<string, IconName> = {
  tap: 'target', track: 'eye', timing: 'timer', memory: 'grid', 'go-no-go': 'flag', choice: 'chevron', rhythm: 'music',
  audio: 'volume', 'multi-touch': 'heart', dodge: 'bolt', estimate: 'stats', peripheral: 'eye', 'fake-out': 'flag', search: 'target', finale: 'trophy',
};

export function Scrim({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return (
    <Animated.View entering={FadeIn.duration(MOTION.enterMs)} exiting={exitFade} style={[StyleSheet.absoluteFill, styles.scrim, strong && { backgroundColor: 'rgba(6,7,13,0.94)' }]}>
      {children}
    </Animated.View>
  );
}

/** Game intro (first level of a run, or after the breather). */
export function IntroCard({ level, def, tier, theme, onReady, needsSoundWarning }: { level: number; def: GameDef; tier: TierInfo; theme: TierTheme; onReady: () => void; needsSoundWarning: boolean }) {
  return (
    <Scrim>
      <Appear style={styles.cardWrap}>
        <Glass strong tint={theme.primary} style={{ gap: 12, paddingVertical: 28, paddingHorizontal: 24 }}>
          <AppText variant="label" color={theme.primary}>Level {level} · {tier.name}</AppText>
          <AppText variant="display">{def.title}</AppText>
          <AppText variant="heading" color={palette.text}>{def.rule}</AppText>
          <AppText variant="small" color={palette.textDim}>{def.hint}</AppText>
          {needsSoundWarning ? (
            <View style={styles.soundWarn}>
              <Icon name="volume" size={18} color={palette.warn} />
              <AppText variant="small" color={palette.warn} style={{ flex: 1 }}>
                Played by ear. Turn sound on, or enable Visual sound cues in Settings.
              </AppText>
            </View>
          ) : null}
          <Button label="I'm ready" icon="play" size="lg" onPress={onReady} style={{ marginTop: 8 }} sound="level_start" />
        </Glass>
      </Appear>
    </Scrim>
  );
}

/** 3-2-1 countdown (after the intro, after pause, and for revives). */
export function Countdown({ onDone, theme, label }: { onDone: () => void; theme: TierTheme; label?: string }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    Audio.play('countdown_tick');
    const t1 = setTimeout(() => { setN(2); Audio.play('countdown_tick'); }, 450);
    const t2 = setTimeout(() => { setN(1); Audio.play('countdown_tick'); }, 900);
    const t3 = setTimeout(() => { Audio.play('countdown_go'); onDone(); }, 1350);
    return () => [t1, t2, t3].forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      <Animated.View key={n} entering={FadeIn.duration(120)} exiting={FadeOut.duration(100)}>
        <AppText style={{ fontFamily: fonts.display, fontSize: 88, lineHeight: 100 }} color={theme.primary} align="center">
          {n}
        </AppText>
      </Animated.View>
      {label ? <AppText variant="label" color={palette.textDim}>{label}</AppText> : null}
    </View>
  );
}

/** Short beat after a level is cleared. */
export function ClearBanner({ theme, avgMs, showComparison }: { theme: TierTheme; avgMs: number | null; showComparison: boolean }) {
  const cmp = avgMs !== null ? compareRt(avgMs) : null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: 'rgba(6,7,13,0.55)' }]}>
      <Appear style={{ alignItems: 'center', gap: 4 }}>
        <AppText variant="label" color={theme.primary}>Level clear</AppText>
        {avgMs !== null ? (
          <>
            <AppText variant="monoBig">
              {Math.round(avgMs)}
              <AppText variant="mono" color={palette.textDim}> ms avg</AppText>
            </AppText>
            {showComparison && cmp ? <AppText variant="caption" color={palette.textDim}>{cmp.label} (approx.)</AppText> : null}
          </>
        ) : null}
      </Appear>
    </View>
  );
}

/** Beast Mode and above: the next game flashes in almost instantly. */
export function NextFlash({ level, def, theme, reduceFlashing }: { level: number; def: GameDef; theme: TierTheme; reduceFlashing: boolean }) {
  const flash = useSharedValue(reduceFlashing ? 0 : 0.35);
  useEffect(() => {
    flash.value = withTiming(0, { duration: 320, easing: easeOut });
  }, [flash]);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.primary }, flashStyle]} />
      <Appear style={{ alignItems: 'center', paddingHorizontal: 28, gap: 8 }}>
        <AppText variant="label" color={theme.primary}>Level {level}</AppText>
        <AppText variant="display" align="center">{def.title}</AppText>
        <AppText variant="heading" align="center" color={palette.text}>{def.rule}</AppText>
      </Appear>
    </View>
  );
}

export interface ToastItem {
  id: number;
  icon: IconName;
  text: string;
  color: string;
}

export function Toasts({ items, top }: { items: ToastItem[]; top: number }) {
  return (
    <View pointerEvents="none" style={[styles.toasts, { top }]}>
      {items.map((t) => (
        <Appear key={t.id} from="above">
          <View style={styles.toast}>
            <Icon name={t.icon} size={16} color={t.color} />
            <AppText variant="small" style={{ fontFamily: fonts.bodyBold }}>{t.text}</AppText>
          </View>
        </Appear>
      ))}
    </View>
  );
}

export function PauseMenu({ theme, onResume, onQuit, level }: { theme: TierTheme; onResume: () => void; onQuit: () => void; level: number }) {
  return (
    <Scrim strong>
      <Appear style={[styles.cardWrap, { maxWidth: 380 }]}>
        <Glass strong style={{ gap: 12 }}>
          <AppText variant="label" color={theme.primary}>Level {level}</AppText>
          <AppText variant="display">Paused</AppText>
          <AppText variant="small" color={palette.textDim} style={{ marginBottom: 8 }}>The clock is stopped.</AppText>
          <Button label="Resume" icon="play" size="lg" onPress={onResume} />
          <Button label="Quit to menu" icon="home" variant="secondary" onPress={onQuit} sound="ui_back" />
        </Glass>
      </Appear>
    </Scrim>
  );
}

/**
 * Celebration entrance (milestones, level 30 and 50 endings only): grows from 90% with
 * one gentle overshoot and settles. Never repeats. Reduce motion: a plain fade.
 */
export function Celebrate({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const reduce = useReduceMotion();
  const s = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      s.value = reduce ? withTiming(1, { duration: MOTION.enterMs }) : withSpring(1, celebrateSpring);
    }, delay);
    return () => clearTimeout(t);
  }, [s, delay, reduce]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, s.value * 1.6), transform: [{ scale: reduce ? 1 : 0.9 + 0.1 * s.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(6,7,13,0.78)', alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cardWrap: { width: '100%', maxWidth: 460, paddingHorizontal: 20 },
  soundWarn: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 12, borderRadius: radius.md, backgroundColor: withAlpha(palette.warn, 0.1) },
  toasts: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 8 },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
    backgroundColor: 'rgba(17,19,32,0.96)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
});
