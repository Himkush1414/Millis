/**
 * Play-screen overlays: intro card, countdown, clear beat, next-game flash, toasts, pause.
 * Every panel uses the one UI entrance (src/anim/motion.tsx): fade, a short slide, no
 * overshoot. Only `Celebrate` may overshoot, once, and only for real celebrations.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Appear, celebrateSpring, easeOut, exitFade, FadeAway, MOTION, useReduceMotion } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import type { TierInfo } from '@/engine/tiers';
import { compareRt } from '@/engine/timing';
import type { GameDef } from '@/games/kit/types';
import { useScreen, Zoom } from '@/stage/zoom';
import { fonts, palette, type TierTheme } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { InputChips } from '@/ui/GameCard';
import { Icon } from '@/ui/Icon';
import { AppText } from '@/ui/Text';
import { toastMs, wasRead, type ToastItem } from './toastQueue';

/** soft: the game's world shows through. solid: it does not (pause). none: over tier scenery. */
const TONE = { none: 'transparent', soft: 'rgba(18,16,58,0.58)', solid: 'rgba(18,16,58,0.95)' } as const;

export function Scrim({ children, tone = 'none' }: { children: ReactNode; tone?: keyof typeof TONE }) {
  return (
    <Animated.View entering={FadeIn.duration(MOTION.enterMs)} exiting={exitFade} style={[StyleSheet.absoluteFill, { backgroundColor: TONE[tone] }]}>
      <Zoom style={styles.center}>{children}</Zoom>
    </Animated.View>
  );
}

/** The first level of a run: what you do, in one glance, over the game's own world. */
export function IntroCard({ level, def, tier, theme, onReady, needsSoundWarning }: { level: number; def: GameDef; tier: TierInfo; theme: TierTheme; onReady: () => void; needsSoundWarning: boolean }) {
  return (
    <Scrim tone="soft">
      <Appear style={styles.cardWrap}>
        <Card style={{ gap: 14, padding: 22 }}>
          <View style={{ gap: 2 }}>
            <AppText variant="heading" color={theme.primary}>Level {level}, {tier.name}</AppText>
            <AppText variant="display" style={{ fontSize: 28, lineHeight: 34 }}>{def.title}</AppText>
          </View>
          <InputChips def={def} />
          <AppText variant="title" style={{ fontFamily: fonts.bodyBold, fontSize: 20 }}>{def.rule}</AppText>
          <AppText variant="body" color={palette.textDim}>{def.hint}</AppText>
          {needsSoundWarning ? (
            <View style={styles.soundWarn}>
              <Icon name="volume" size={22} color={palette.gold} />
              <AppText variant="small" style={{ flex: 1 }}>You play this one by ear. Turn the sound on, or switch on Visual sound cues in Settings.</AppText>
            </View>
          ) : null}
          <Button label="I'm ready" icon="play" size="lg" variant="gold" onPress={onReady} sound="level_start" />
        </Card>
      </Appear>
    </Scrim>
  );
}

/** 3-2-1 countdown (after the intro, after pause, and for revives). */
export function Countdown({ onDone, label, rule }: { onDone: () => void; label?: string; rule?: string }) {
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
    <Zoom pointerEvents="none" style={styles.center}>
      <Animated.View key={n} entering={FadeIn.duration(MOTION.quickMs)} exiting={FadeOut.duration(MOTION.quickMs)} style={styles.count}>
        <AppText style={{ fontFamily: fonts.display, fontSize: 64, lineHeight: 76 }} align="center">{n}</AppText>
      </Animated.View>
      {label ? (
        <View style={styles.countLabel}>
          <AppText variant="title" align="center">{label}</AppText>
          {rule ? <AppText variant="body" align="center" style={{ fontFamily: fonts.bodySemi }}>{rule}</AppText> : null}
        </View>
      ) : null}
    </Zoom>
  );
}

/** Gone before the first event of any game (700 ms), so it never covers one. */
const VERB_MS = 480;

/** What to do, in a word or two, in the moment play begins. */
export function VerbPop({ verb }: { verb: string }) {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), VERB_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <Zoom pointerEvents="none" style={styles.center}>
      {on ? (
        <Animated.View entering={FadeIn.duration(MOTION.press.downMs)} exiting={exitFade} style={styles.verb}>
          <AppText style={{ fontFamily: fonts.display, fontSize: verb.length > 9 ? 29 : 40, lineHeight: 50 }} align="center">{verb}</AppText>
        </Animated.View>
      ) : null}
    </Zoom>
  );
}

/** Short beat after a level is cleared: your time, and a best if you set one. */
export function ClearBanner({ avgMs, bestMs, showComparison }: { avgMs: number | null; bestMs: number | null; showComparison: boolean }) {
  const cmp = avgMs !== null ? compareRt(avgMs) : null;
  return (
    <Scrim tone="soft">
      <Appear style={{ alignItems: 'center', gap: 6 }}>
        <View style={styles.tick}>
          <Icon name="check" size={52} color="#0B5A38" strokeWidth={4} />
        </View>
        {/* The time is the prize, so it is the biggest thing here. */}
        <AppText style={{ fontFamily: fonts.display, fontSize: avgMs !== null ? 46 : 38, lineHeight: 58 }} sign>{avgMs !== null ? `${Math.round(avgMs)} ms` : 'Clear!'}</AppText>
        {bestMs !== null ? (
          <View style={styles.best}>
            <Icon name="star" size={20} color="#3B2500" />
            <AppText variant="heading" color="#3B2500">New best, {Math.round(bestMs)} ms</AppText>
          </View>
        ) : showComparison && cmp ? (
          <AppText variant="body" sign>{cmp.label}</AppText>
        ) : null}
      </Appear>
    </Scrim>
  );
}

/** Long enough to read a title and one rule. */
const NEXT_FLASH_MS = 1600;

/** Beast Mode and above: the next game flashes in almost instantly. */
export function NextFlash({ level, def, theme, reduceFlashing, onDone }: { level: number; def: GameDef; theme: TierTheme; reduceFlashing: boolean; onDone: () => void }) {
  const flash = useSharedValue(reduceFlashing ? 0 : 0.35);
  useEffect(() => {
    flash.value = withTiming(0, { duration: MOTION.flashMs, easing: easeOut });
    const t = setTimeout(onDone, NEXT_FLASH_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <Scrim tone="soft">
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.primary }, flashStyle]} />
      <Appear style={{ alignItems: 'center', paddingHorizontal: 28, gap: 10 }}>
        <View style={[styles.levelTag, { backgroundColor: theme.primary }]}>
          <AppText variant="heading" color={theme.onPrimary}>Level {level}</AppText>
        </View>
        <AppText variant="display" align="center" sign>{def.title}</AppText>
        <AppText variant="title" align="center" sign style={{ fontFamily: fonts.bodyBold, fontSize: 20 }}>{def.rule}</AppText>
      </Appear>
    </Scrim>
  );
}

/**
 * One toast at a time (rules: toastQueue.ts). `hold` keeps the queue waiting, so nothing ever
 * appears while a game is being played. A toast that play cuts off too early comes back later.
 */
export function Toasts({ items, hold, onDone }: { items: readonly ToastItem[]; hold: boolean; onDone: (id: number) => void }) {
  const t = hold ? undefined : items[0];
  const id = t?.id;
  const text = t?.text ?? '';
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (id === undefined) return;
    const since = Date.now();
    const timer = setTimeout(() => done.current(id), toastMs(text));
    return () => {
      clearTimeout(timer);
      if (wasRead(Date.now() - since)) done.current(id);
    };
  }, [id, text]);
  if (!t) return null;
  return (
    <Zoom pointerEvents="none">
      <ToastPlace>
      <FadeAway key={t.id}>
      <Appear from="above">
        <View style={styles.toast}>
          <View style={[styles.toastIcon, { backgroundColor: t.color }]}>
            <Icon name={t.icon} size={20} color={palette.ink} />
          </View>
          <AppText variant="body" numberOfLines={1} style={{ fontFamily: fonts.bodyBold, flexShrink: 1 }}>{t.text}</AppText>
        </View>
      </Appear>
      </FadeAway>
      </ToastPlace>
    </Zoom>
  );
}

function ToastPlace({ children }: { children: ReactNode }) {
  const { insets } = useScreen();
  return <View style={[styles.toasts, { top: insets.top + 8 }]} accessibilityLiveRegion="polite">{children}</View>;
}

export function PauseMenu({ theme, title, progress, target, onResume, onQuit, level, quitNote }: { theme: TierTheme; title: string; progress: number; target: number; onResume: () => void; onQuit: () => void; level: number; quitNote: string }) {
  return (
    <Scrim tone="solid">
      <Appear style={[styles.cardWrap, { maxWidth: 400 }]}>
        <Card style={{ gap: 14, padding: 22 }}>
          <AppText variant="display" align="center">Paused</AppText>
          <AppText variant="body" align="center" color={palette.textDim} style={{ marginBottom: 6 }}>
            Level {level}, {title}. <AppText variant="body" color={theme.primary} style={{ fontFamily: fonts.bodyBold }}>{progress} of {target} done.</AppText>
          </AppText>
          <Button label="Resume" icon="play" size="lg" variant="gold" onPress={onResume} />
          <Button label="Quit to menu" sublabel={quitNote} icon="home" variant="secondary" onPress={onQuit} sound="ui_back" />
        </Card>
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
  center: { alignItems: 'center', justifyContent: 'center' },
  cardWrap: { width: '100%', maxWidth: 480, paddingHorizontal: 16 },
  count: { width: 124, height: 124, borderRadius: 62, backgroundColor: 'rgba(16,12,40,0.72)', alignItems: 'center', justifyContent: 'center' },
  countLabel: { marginTop: 14, maxWidth: 340, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 18, backgroundColor: 'rgba(16,12,40,0.72)' },
  verb: { paddingHorizontal: 26, paddingVertical: 12, borderRadius: 24, backgroundColor: 'rgba(16,12,40,0.86)' },
  tick: { width: 92, height: 92, borderRadius: 46, backgroundColor: '#6BF0A8', borderBottomWidth: 7, borderColor: '#2A9E68', alignItems: 'center', justifyContent: 'center' },
  best: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, paddingHorizontal: 16, height: 42, borderRadius: 16, backgroundColor: palette.gold },
  levelTag: { paddingHorizontal: 14, paddingVertical: 5, borderRadius: 13 },
  soundWarn: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: 16, backgroundColor: palette.lip },
  toasts: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8, paddingRight: 18, height: 54, borderRadius: 18,
    backgroundColor: palette.surface, borderBottomWidth: 5, borderColor: palette.lip,
  },
  toastIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
