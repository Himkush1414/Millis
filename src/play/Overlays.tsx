/**
 * Play-screen overlays: intro card, countdown, clear beat, next-game flash, toasts, pause.
 * Every panel uses the one entrance (src/anim/motion.tsx). Nothing here celebrates: that is
 * kept for milestones and the endings (Moments.tsx).
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useSharedValue, withTiming } from 'react-native-reanimated';
import { Appear, ease, exitFade, FadeAway, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { plural } from '@/engine/plural';
import type { TierInfo } from '@/engine/tiers';
import { compareRt } from '@/engine/timing';
import { Halo, Light } from '@/fx/Light';
import type { GameDef } from '@/games/kit/types';
import { useScreen, Zoom } from '@/stage/zoom';
import { EDGE, fonts, numeral, palette, type TierTheme } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { InputChips } from '@/ui/GameCard';
import { Icon } from '@/ui/Icon';
import { BigTime, Hits, Stretch } from '@/ui/Progress';
import { AppText } from '@/ui/Text';
import { PROGRESS } from './Hud';
import { toastMs, wasRead, type ToastItem } from './toastQueue';

/** soft: the game's world shows through. deep: only just. solid: it does not (pause). none: over tier scenery. */
const TONE = { none: 'transparent', soft: 'rgba(18,16,58,0.58)', deep: 'rgba(18,16,58,0.8)', solid: 'rgba(18,16,58,0.95)' } as const;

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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <AppText style={styles.bigLevel} color={theme.primary}>{level}</AppText>
            <View style={styles.hair} />
            <View style={{ flex: 1 }}>
              <AppText variant="small" color={palette.textDim} style={{ fontFamily: fonts.bodyBold }}>{tier.name}</AppText>
              <AppText variant="display" style={{ fontSize: 26, lineHeight: 32 }}>{def.title}</AppText>
            </View>
          </View>
          <Stretch level={level} color={theme.primary} />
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

/** A count you know, and one that leaves about three seconds to read a rule you have never seen. */
const COUNT_MS = 450;
export const FIRST_COUNT_MS = 800;

/** 3-2-1 countdown (after the intro, after pause, and for revives). */
export function Countdown({ onDone, label, rule, learn, stepMs = COUNT_MS }: { onDone: () => void; label?: string; rule?: string; /** Shows how your fingers play it. */ learn?: GameDef; stepMs?: number }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    Audio.play('countdown_tick');
    const t1 = setTimeout(() => { setN(2); Audio.play('countdown_tick'); }, stepMs);
    const t2 = setTimeout(() => { setN(1); Audio.play('countdown_tick'); }, stepMs * 2);
    const t3 = setTimeout(() => { Audio.play('countdown_go'); onDone(); }, stepMs * 3);
    return () => [t1, t2, t3].forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Zoom pointerEvents="none" style={styles.center}>
      {/* The plate stays and only the number changes. A number leaving its place would be a second thing to look at. */}
      <View style={styles.count}>
        <Animated.View key={n} entering={FadeIn.duration(MOTION.quickMs)}>
          <AppText style={{ fontFamily: fonts.displaySemi, fontSize: 56, lineHeight: 68 }} align="center">{n}</AppText>
        </Animated.View>
      </View>
      {label ? (
        <View style={styles.countLabel}>
          <AppText variant="title" align="center">{label}</AppText>
          {rule ? <AppText variant="title" align="center" style={{ fontFamily: fonts.bodyBold, fontSize: 20 }}>{rule}</AppText> : null}
          {learn ? <View style={{ alignItems: 'center', marginTop: 8 }}><InputChips def={learn} /></View> : null}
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
  const seen = useSharedValue(0);
  useEffect(() => {
    seen.value = withTiming(1, { duration: MOTION.press.downMs });
    const out = setTimeout(() => { seen.value = withTiming(0, { duration: MOTION.exitMs }); }, VERB_MS);
    const gone = setTimeout(() => setOn(false), VERB_MS + MOTION.exitMs);
    return () => [out, gone].forEach(clearTimeout);
  }, [seen]);
  const fade = useAnimatedStyle(() => ({ opacity: seen.value }));
  return (
    <Zoom pointerEvents="none" style={styles.center}>
      {on ? (
        <Animated.View style={[styles.verb, fade]}>
          <AppText style={{ fontFamily: fonts.displaySemi, fontSize: verb.length > 9 ? 26 : 34, lineHeight: 44 }} align="center">{verb}</AppText>
        </Animated.View>
      ) : null}
    </Zoom>
  );
}

/** A forgiven mistake: what went wrong, the rule again, and what is left. Then the game goes on by itself. */
export function SlipNote({ reason, rule, left, ms }: { reason: string; rule: string; left: number; ms: number }) {
  const [on, setOn] = useState(true);
  const seen = useSharedValue(0);
  useEffect(() => {
    seen.value = withTiming(1, { duration: MOTION.quickMs });
    const out = setTimeout(() => { seen.value = withTiming(0, { duration: MOTION.exitMs }); }, ms);
    const gone = setTimeout(() => setOn(false), ms + MOTION.exitMs);
    return () => [out, gone].forEach(clearTimeout);
  }, [seen, ms]);
  const fade = useAnimatedStyle(() => ({ opacity: seen.value }));
  if (!on) return null;
  return (
    <Zoom pointerEvents="none" style={styles.center}>
      <Animated.View accessibilityLiveRegion="polite" style={[styles.countLabel, styles.slip, fade]}>
        <AppText variant="title" align="center">{reason}</AppText>
        <AppText variant="body" align="center" style={{ fontFamily: fonts.bodySemi }}>{rule}</AppText>
        <AppText variant="small" align="center" color={palette.gold} style={{ fontFamily: fonts.bodyBold }}>{left > 0 ? `Keep going. ${plural(left, 'second chance')} left` : 'Keep going. The next miss counts'}</AppText>
      </Animated.View>
    </Zoom>
  );
}

/** Short beat after a level is cleared: your time, and how far the next checkpoint is. */
export function ClearBanner({ level, theme, avgMs, bestMs, showComparison }: { level: number; theme: TierTheme; avgMs: number | null; bestMs: number | null; showComparison: boolean }) {
  const cmp = avgMs !== null && showComparison ? compareRt(avgMs) : null;
  return (
    <Scrim tone="deep">
      <Appear style={styles.beat}>
        <Halo color={palette.good} size={420} strength={0.3} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="check" size={20} color={palette.good} strokeWidth={3.4} />
          <AppText variant="heading" sign>Level {level} clear</AppText>
        </View>
        {/* The time is the prize, so it is the biggest thing here. */}
        {avgMs !== null ? <BigTime ms={avgMs} /> : <AppText variant="display" sign>Every one</AppText>}
        {bestMs !== null ? (
          <View style={styles.best}>
            <Icon name="star" size={18} color={palette.gold} />
            <AppText variant="heading" color={palette.gold}>New best, {Math.round(bestMs)} ms</AppText>
          </View>
        ) : cmp ? (
          <AppText variant="body" sign>{cmp.label}</AppText>
        ) : null}
        <View style={{ alignSelf: 'stretch', marginTop: 18 }}>
          <Stretch level={level} cleared color={theme.primary} />
        </View>
      </Appear>
    </Scrim>
  );
}

/** Long enough to read a title and one rule. */
const NEXT_FLASH_MS = 1600;
/** The first time there is a rule to learn, and the fingers want to know what to do. */
const FIRST_FLASH_MS = 2800;

/** Beast Mode and above: the next game flashes in almost instantly. */
export function NextFlash({ level, def, theme, reduceFlashing, first, onDone }: { level: number; def: GameDef; theme: TierTheme; reduceFlashing: boolean; first?: boolean; onDone: () => void }) {
  const flash = useSharedValue(reduceFlashing ? 0 : 0.8);
  useEffect(() => {
    flash.value = withTiming(0, { duration: MOTION.flashMs, easing: ease.move });
    const t = setTimeout(onDone, first ? FIRST_FLASH_MS : NEXT_FLASH_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <Scrim tone="soft">
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, flashStyle]}>
        <Light kind="vignette" color={theme.primary} style={styles.fill} />
      </Animated.View>
      <Appear style={styles.beat}>
        <AppText sign style={[styles.bigLevel, { fontSize: 64, lineHeight: 72 }]} color={theme.primary}>{level}</AppText>
        <AppText variant="display" align="center" sign>{def.title}</AppText>
        <AppText variant="title" align="center" sign style={{ fontFamily: fonts.bodyBold, fontSize: 20 }}>{def.rule}</AppText>
        {first ? <InputChips def={def} /> : null}
        <View style={{ alignSelf: 'stretch', marginTop: 18 }}>
          <Stretch level={level} color={theme.primary} />
        </View>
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

export function PauseMenu({ theme, title, rule, progress, target, onResume, onQuit, level, quitNote }: { theme: TierTheme; title: string; rule: string; progress: number; target: number; onResume: () => void; onQuit: () => void; level: number; quitNote: string }) {
  return (
    <Scrim tone="solid">
      <Appear style={[styles.cardWrap, { maxWidth: 400 }]}>
        <Card style={{ gap: 14, padding: 22 }}>
          <AppText variant="display" align="center">Paused</AppText>
          <View style={{ gap: 9, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <AppText variant="small" color={theme.primary} style={{ ...numeral }}>{level}</AppText>
              <AppText variant="small" numberOfLines={1} style={{ fontFamily: fonts.bodyBold, flex: 1 }}>{title}</AppText>
              <AppText variant="small" color={palette.textDim} style={{ ...numeral }}>{progress}/{target}</AppText>
            </View>
            <Hits progress={progress} target={target} color={PROGRESS} />
            <AppText variant="body">{rule}</AppText>
          </View>
          <Button label="Resume" icon="play" size="lg" variant="gold" onPress={onResume} />
          <Button label="Quit to menu" sublabel={quitNote} icon="home" variant="secondary" onPress={onQuit} sound="ui_back" />
        </Card>
      </Appear>
    </Scrim>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  cardWrap: { width: '100%', maxWidth: 480, paddingHorizontal: 16 },
  count: { width: 112, height: 112, borderRadius: 56, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)', backgroundColor: 'rgba(16,12,40,0.72)', alignItems: 'center', justifyContent: 'center' },
  slip: { gap: 4, backgroundColor: 'rgba(16,12,40,0.94)' },
  countLabel: { marginTop: 14, maxWidth: 340, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 16, backgroundColor: 'rgba(16,12,40,0.72)' },
  verb: { paddingHorizontal: 28, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: EDGE.panel, backgroundColor: 'rgba(16,12,40,0.86)' },
  fill: { left: 0, top: 0, width: '100%', height: '100%' },
  best: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  beat: { width: '100%', maxWidth: 380, paddingHorizontal: 28, alignItems: 'center', gap: 8 },
  bigLevel: { ...numeral, fontSize: 46, lineHeight: 54, letterSpacing: -1 },
  hair: { width: 1, height: 44, backgroundColor: 'rgba(255,255,255,0.2)' },
  soundWarn: { flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: 16, backgroundColor: palette.lip },
  toasts: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 8, paddingRight: 18, height: 50, borderRadius: 16,
    backgroundColor: palette.surface, borderWidth: 1, borderColor: EDGE.panel,
  },
  toastIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
