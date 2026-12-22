/** Play-screen overlays: intro card, countdown, clear banner, flash, toasts, cameo, pause. */
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, FadeOutUp, useSharedValue, withDelay, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { Character } from '@/characters/Character';
import { SpeechBubble } from '@/characters/SpeechBubble';
import type { CastId } from '@/engine/progress';
import type { TierInfo } from '@/engine/tiers';
import { compareRt } from '@/engine/timing';
import type { GameDef } from '@/games/kit/types';
import { fonts, palette, radius, withAlpha, type TierTheme } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Icon, type IconName } from '@/ui/Icon';
import { AppText } from '@/ui/Text';
import type { Expression } from '@/characters/cast';

export const CATEGORY_ICON: Record<string, IconName> = {
  tap: 'target', track: 'eye', timing: 'timer', memory: 'sparkle', 'go-no-go': 'flag', choice: 'chevron', rhythm: 'music',
  audio: 'volume', 'multi-touch': 'heart', dodge: 'bolt', estimate: 'stats', peripheral: 'eye', 'fake-out': 'bug', search: 'target', finale: 'trophy',
};

export function Scrim({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return (
    <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(200)} style={[StyleSheet.absoluteFill, styles.scrim, strong && { backgroundColor: 'rgba(5,6,12,0.93)' }]}>
      {children}
    </Animated.View>
  );
}

/** Game intro (first level of a run, or after the breather). */
export function IntroCard({ level, def, tier, theme, onReady, needsSoundWarning }: { level: number; def: GameDef; tier: TierInfo; theme: TierTheme; onReady: () => void; needsSoundWarning: boolean }) {
  return (
    <Scrim>
      <Animated.View entering={ZoomIn.springify().damping(14)} style={{ width: '100%', maxWidth: 460, paddingHorizontal: 20 }}>
        <Glass strong tint={theme.primary} style={{ alignItems: 'center', gap: 10, paddingVertical: 26 }}>
          <AppText variant="label" color={theme.primary}>Level {level} · {tier.name}</AppText>
          <View style={[styles.catIcon, { backgroundColor: withAlpha(def.accent, 0.16), borderColor: withAlpha(def.accent, 0.5) }]}>
            <Icon name={CATEGORY_ICON[def.category] ?? 'target'} size={30} color={def.accent} />
          </View>
          <AppText variant="display" align="center" glow={def.accent}>{def.title}</AppText>
          <AppText variant="heading" align="center" style={{ color: palette.text }}>{def.rule}</AppText>
          <AppText variant="small" align="center" color={palette.textDim}>{def.hint}</AppText>
          {needsSoundWarning ? (
            <View style={styles.soundWarn}>
              <Icon name="volume" size={18} color={palette.warn} />
              <AppText variant="small" color={palette.warn} style={{ flex: 1 }}>
                This level is played by ear. Turn your sound on, or enable Visual sound cues in Settings.
              </AppText>
            </View>
          ) : null}
          <Button label="I'm ready" icon="play" onPress={onReady} style={{ alignSelf: 'stretch', marginTop: 8 }} sound="level_start" />
        </Glass>
      </Animated.View>
    </Scrim>
  );
}

/** 3-2-1 countdown (used after the breather, after pause, and for revives). */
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
      <Animated.View key={n} entering={ZoomIn.duration(220)} exiting={FadeOut.duration(120)}>
        <AppText style={{ fontFamily: fonts.display, fontSize: 96, lineHeight: 110 }} color={theme.primary} glow={theme.primary} align="center">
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
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: 'rgba(5,6,12,0.45)' }]}>
      <Animated.View entering={ZoomIn.springify().damping(10)} style={{ alignItems: 'center' }}>
        <AppText style={{ fontFamily: fonts.display, fontSize: 64, lineHeight: 72, letterSpacing: 6 }} color={theme.primary} glow={theme.primary}>
          CLEAR
        </AppText>
        {avgMs !== null ? (
          <Animated.View entering={FadeInDown.delay(150)} style={{ alignItems: 'center' }}>
            <AppText variant="mono" color={palette.textDim}>average reaction</AppText>
            <AppText variant="monoBig">{Math.round(avgMs)}<AppText variant="mono" color={palette.textDim}> ms</AppText></AppText>
            {showComparison && cmp ? <AppText variant="caption" color={theme.primary}>{cmp.label} · approx.</AppText> : null}
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** Beast Mode and above: the next game flashes in almost instantly. */
export function NextFlash({ level, def, theme, reduceFlashing }: { level: number; def: GameDef; theme: TierTheme; reduceFlashing: boolean }) {
  const flash = useSharedValue(reduceFlashing ? 0 : 0.55);
  useEffect(() => {
    flash.value = withTiming(0, { duration: 380 });
  }, [flash]);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.secondary }, flashStyle]} />
      <Animated.View entering={ZoomIn.springify().damping(12)} exiting={FadeOutUp.duration(200)} style={{ alignItems: 'center', paddingHorizontal: 24 }}>
        <AppText variant="label" color={theme.primary}>Level {level}</AppText>
        <AppText style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 52, textAlign: 'center' }} glow={def.accent}>{def.title}</AppText>
        <View style={[styles.rulePill, { borderColor: withAlpha(def.accent, 0.6) }]}>
          <AppText variant="heading" align="center">{def.rule}</AppText>
        </View>
      </Animated.View>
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
        <Animated.View key={t.id} entering={FadeInDown.springify().damping(14)} exiting={FadeOutUp.duration(250)} style={[styles.toast, { borderColor: withAlpha(t.color, 0.55), shadowColor: t.color }]}>
          <Icon name={t.icon} size={18} color={t.color} />
          <AppText variant="small" style={{ fontFamily: fonts.bodyBold }}>{t.text}</AppText>
        </Animated.View>
      ))}
    </View>
  );
}

/** Non-blocking character cameo for Beast Mode and above. */
export function Cameo({ speaker, text, expression, tier, bottom }: { speaker: CastId; text: string; expression: Expression; tier: TierInfo['id']; bottom: number }) {
  return (
    <Animated.View pointerEvents="none" entering={FadeInDown.springify().damping(13)} exiting={FadeOut.duration(250)} style={[styles.cameo, { bottom }]}>
      <Character id={speaker} expression={expression} size={74} tier={tier} />
      <View style={{ flexShrink: 1 }}>
        <SpeechBubble speaker={speaker} text={text} compact />
      </View>
    </Animated.View>
  );
}

export function PauseMenu({ theme, onResume, onQuit, level }: { theme: TierTheme; onResume: () => void; onQuit: () => void; level: number }) {
  return (
    <Scrim strong>
      <Animated.View entering={ZoomIn.duration(220)} style={{ width: '100%', maxWidth: 380, paddingHorizontal: 20 }}>
        <Glass strong tint={theme.primary} style={{ gap: 14, alignItems: 'stretch' }}>
          <AppText variant="display" align="center">Paused</AppText>
          <AppText variant="small" align="center" color={palette.textDim}>Level {level}. The clock is frozen — take a breath.</AppText>
          <Button label="Resume" icon="play" onPress={onResume} />
          <Button label="Quit to menu" icon="home" variant="secondary" onPress={onQuit} sound="ui_back" />
        </Glass>
      </Animated.View>
    </Scrim>
  );
}

/** Slow golden sweep used by stingers and cinematics. */
export function LightSweep({ color, delay = 0, duration = 1400 }: { color: string; delay?: number; duration?: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration, easing: Easing.inOut(Easing.cubic) }));
  }, [p, delay, duration]);
  const style = useAnimatedStyle(() => ({ opacity: Math.sin(p.value * Math.PI) * 0.5, transform: [{ translateX: -400 + p.value * 900 }, { rotate: '18deg' }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -200, bottom: -200, width: 160, backgroundColor: color }, style]} />;
}

export function Pop({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const s = useSharedValue(0);
  useEffect(() => {
    s.value = withDelay(delay, withSequence(withTiming(1.15, { duration: 260, easing: Easing.out(Easing.back(2)) }), withTiming(1, { duration: 180 })));
  }, [s, delay]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, s.value), transform: [{ scale: s.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: 'rgba(5,6,12,0.72)', alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  catIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, marginVertical: 4 },
  soundWarn: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: 10, borderRadius: radius.md, backgroundColor: 'rgba(255,179,71,0.1)' },
  rulePill: { marginTop: 10, paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.lg, borderWidth: 1.5, backgroundColor: 'rgba(8,9,18,0.75)' },
  toasts: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 8 },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill,
    backgroundColor: 'rgba(12,14,28,0.92)', borderWidth: 1, shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 0 },
  },
  cameo: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
