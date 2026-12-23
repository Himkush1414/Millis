/**
 * The in-run moments: breather, tier stinger, milestone, fail, and the two endings. They
 * stand in the tier's own scenery. One rule for all of them: the player's result first, a
 * character who reacts to it, then one clear action. Only milestones and the endings
 * celebrate (confetti, one gentle overshoot).
 */
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Appear, easeOut, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { CAST_ORDER, type Expression } from '@/characters/cast';
import { Character } from '@/characters/Character';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { plural } from '@/engine/plural';
import { isCheckpoint, type CastId } from '@/engine/progress';
import { createRng } from '@/engine/rng';
import { BREATHER_SECONDS, type TierInfo } from '@/engine/tiers';
import { compareRt } from '@/engine/timing';
import type { GameDef } from '@/games/kit/types';
import { contentWidth } from '@/stage/layout';
import { useScreen } from '@/stage/zoom';
import { fonts, palette, tierThemes, type TierTheme } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { GameCard, InputChips } from '@/ui/GameCard';
import { Icon } from '@/ui/Icon';
import { AppText } from '@/ui/Text';
import { Celebrate, Scrim } from './Overlays';

export interface Talk {
  speaker: CastId;
  text: string;
  expression: Expression;
}

// ───────────────────────────── confetti (celebrations only) ─────────────────────────────

function ConfettiPiece({ x, delay, color, w, h, drift, spin, dur }: { x: number; delay: number; color: string; w: number; h: number; drift: number; spin: number; dur: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    // One fall, then gone. Never loops.
    p.value = withDelay(delay, withTiming(1, { duration: dur, easing: Easing.in(Easing.quad) }));
  }, [p, delay, dur]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value === 0 ? 0 : p.value < 0.85 ? 1 : (1 - p.value) / 0.15,
    transform: [{ translateX: x + Math.sin(p.value * 5 + drift) * 24 }, { translateY: -30 + p.value * (h + 60) }, { rotate: `${p.value * spin}deg` }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: w * 1.8, borderRadius: 1.5, backgroundColor: color }, style]} />;
}

export function Confetti({ colors, count = 28, reduceMotion }: { colors: string[]; count?: number; reduceMotion: boolean }) {
  const { width, height } = useScreen();
  const pieces = useMemo(() => {
    const r = createRng(count * 31);
    return Array.from({ length: count }, (_, i) => ({ x: r.range(0, width), delay: r.range(0, 900), color: colors[i % colors.length] as string, w: r.range(5, 9), drift: r.range(0, 6), spin: r.range(180, 540) * r.sign(), dur: r.range(2200, 3400) }));
  }, [colors, count, width]);
  if (reduceMotion) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <ConfettiPiece key={i} {...p} h={height} />
      ))}
    </View>
  );
}

// ───────────────────────────── shared pieces ─────────────────────────────

/** The character stands under their own line. */
function Says({ talk, size }: { talk: Talk; size: number }) {
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <SpeechBubble speaker={talk.speaker} text={talk.text} align="center" />
      <Character id={talk.speaker} expression={talk.expression} size={size} />
    </View>
  );
}

/** A big sign on the scenery: a small line, then the words that matter. */
function Sign({ over, title, size = 40 }: { over: string; title: string; size?: number }) {
  return (
    <View style={{ alignItems: 'center', gap: 2 }}>
      <AppText variant="heading" sign align="center">{over}</AppText>
      <AppText sign align="center" style={{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.22 }}>{title}</AppText>
    </View>
  );
}

/** Character size that leaves room for the rest on short phones. */
function useCastSize(big = 0.26) {
  const { width, height } = useScreen();
  return Math.min(width * 0.6, height * big, 300);
}

// ───────────────────────────── breather (levels 1–14) ─────────────────────────────

export function Breather({ cleared, next, nextDef, tier, nextTier, theme, talk, avgMs, showComparison, milestone, onReady, reduceMotion }: {
  cleared: number; next: number; nextDef: GameDef; tier: TierInfo; nextTier: TierInfo; theme: TierTheme; talk: Talk;
  avgMs: number | null; showComparison: boolean; milestone: boolean; onReady: () => void; reduceMotion: boolean;
}) {
  const [left, setLeft] = useState(BREATHER_SECONDS);
  const { width, height } = useScreen();
  useEffect(() => {
    const t = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          setTimeout(onReady, 0);
          return 0;
        }
        if (s <= 4) Audio.play('breather_tick');
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const cmp = avgMs !== null && showComparison ? compareRt(avgMs) : null;
  const beastNext = nextTier.id !== tier.id && nextTier.id === 'beast';
  const cw = Math.min(contentWidth(width), 480);
  const over = `Level ${cleared} clear`;

  return (
    <Scrim>
      {milestone ? <Confetti colors={[theme.primary, theme.secondary, '#FFFFFF']} reduceMotion={reduceMotion} /> : null}
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        <View style={[styles.col, { width: cw, gap: height < 700 ? 10 : 16 }]}>
          <Appear>
            <Sign over={over} title={avgMs !== null ? `${Math.round(avgMs)} ms` : 'Nicely done'} />
            {cmp ? <AppText variant="body" sign align="center">{cmp.label}</AppText> : null}
          </Appear>
          <Appear delay={MOTION.stagger * 2}>
            <Says talk={talk} size={Math.min(height * 0.19, 190)} />
          </Appear>
          <Appear delay={MOTION.stagger * 4}>
            <GameCard def={nextDef} width={cw} kicker={`Next, level ${next}`} bannerHeight={84} right={isCheckpoint(next) ? <Icon name="flag" size={24} color={palette.gold} /> : null}>
              <InputChips def={nextDef} />
              {beastNext ? <AppText variant="body" color="#FF9C8A" style={{ fontFamily: fonts.bodyBold }}>Beast Mode starts here. No more breaks.</AppText> : null}
            </GameCard>
          </Appear>
          <Appear delay={MOTION.stagger * 5}>
            <Button label="Ready" sublabel={`Starts in ${left}s`} icon="play" size="lg" variant="gold" onPress={onReady} />
          </Appear>
        </View>
      </ScrollView>
    </Scrim>
  );
}

// ───────────────────────────── tier stinger ─────────────────────────────

const STINGER: Record<string, 'stinger_rising' | 'stinger_beast' | 'stinger_beyond'> = { rising: 'stinger_rising', beast: 'stinger_beast', beyond: 'stinger_beyond' };

/** A new tier: its place appears, its keeper is standing there. */
export function TierStinger({ tier, talk, onDone, reduceFlashing }: { tier: TierInfo; talk: Talk; onDone: () => void; reduceFlashing: boolean }) {
  const theme = tierThemes[tier.id];
  const size = useCastSize(0.34);
  const flash = useSharedValue(reduceFlashing ? 0 : 0.4);
  useEffect(() => {
    Audio.play(STINGER[tier.id] ?? 'stinger_legendary');
    haptic('streak');
    Audio.duck(0.4);
    flash.value = withTiming(0, { duration: MOTION.flashMs, easing: easeOut });
    const t = setTimeout(() => {
      Audio.duck(1);
      onDone();
    }, 3400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <Scrim>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.primary }, flashStyle]} />
      <View style={[styles.col, styles.inset, { gap: 26 }]}>
        <Appear>
          <Sign over={`Levels ${tier.firstLevel} to ${tier.lastLevel}`} title={tier.name} size={44} />
        </Appear>
        <Appear delay={MOTION.stagger * 6}>
          <Says talk={talk} size={size} />
        </Appear>
      </View>
    </Scrim>
  );
}

// ───────────────────────────── milestone (Beast and above) ─────────────────────────────

export function Milestone({ level, theme, talk, major, checkpoint, onDone, reduceMotion }: { level: number; theme: TierTheme; talk: Talk; major: boolean; checkpoint: boolean; onDone: () => void; reduceMotion: boolean }) {
  const size = useCastSize(0.28);
  useEffect(() => {
    Audio.play(major ? 'milestone_major' : 'milestone_minor');
    haptic('clear');
    const t = setTimeout(onDone, major ? 4200 : 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Scrim>
      <Confetti colors={[theme.primary, theme.secondary, '#FFFFFF']} count={major ? 36 : 22} reduceMotion={reduceMotion} />
      <View style={[styles.col, styles.inset, { gap: 22 }]}>
        <Celebrate>
          <Sign over={checkpoint ? 'Checkpoint cleared' : 'Milestone'} title={`Level ${level}`} size={major ? 50 : 44} />
        </Celebrate>
        <Appear delay={MOTION.stagger * 6}>
          <Says talk={talk} size={size} />
        </Appear>
        <Button label="Continue" icon="play" variant="secondary" onPress={onDone} />
      </View>
    </Scrim>
  );
}

// ───────────────────────────── fail ─────────────────────────────

export function FailPanel({ level, def, reason, lateByMs, avgMs, progress, target, keys, canRevive, retryLevel, talk, onRevive, onRetry, onMenu }: {
  level: number; def: GameDef; reason: string; lateByMs?: number; avgMs: number | null; progress: number; target: number; keys: number; canRevive: boolean; retryLevel: number; talk: Talk | null;
  onRevive: () => void; onRetry: () => void; onMenu: () => void;
}) {
  const { width, height } = useScreen();
  const late = lateByMs !== undefined && lateByMs > 0 ? Math.max(1, Math.round(lateByMs)) : null;
  const left = Math.max(1, target - progress);
  const close = left <= 3 && progress > 0;
  const retryLabel = retryLevel === level ? `Try level ${level} again` : `Restart from level ${retryLevel}`;
  const cw = Math.min(contentWidth(width), 440);
  const facts = [avgMs !== null ? `${Math.round(avgMs)} ms average` : null, late ? `${late} ms late` : null].filter(Boolean).join(', ');
  return (
    <Scrim>
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        <View style={[styles.col, { width: cw, gap: height < 700 ? 10 : 18 }]}>
          {talk ? (
            <Appear>
              <Says talk={talk} size={Math.min(height * 0.24, 230)} />
            </Appear>
          ) : null}
          <Appear delay={MOTION.stagger}>
            <Card style={{ gap: 12, padding: 18 }}>
              <AppText variant="title" align="center">{reason}</AppText>
              <View style={{ gap: 7 }}>
                <View style={styles.track} accessible accessibilityLabel={`${progress} of ${target} done`}>
                  <View style={[styles.fill, { width: `${Math.max(3, (progress / Math.max(1, target)) * 100)}%` }]} />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <AppText variant="small" style={{ fontFamily: fonts.bodyBold }} numberOfLines={1}>Level {level}, {def.title}</AppText>
                  <AppText variant="small" style={{ fontFamily: fonts.bodyBold }} color={close ? palette.gold : palette.text}>{close ? `Only ${left} to go!` : `${progress} of ${target}`}</AppText>
                </View>
              </View>
              {facts ? <AppText variant="small" align="center" color={palette.textDim}>{facts}</AppText> : null}
            </Card>
          </Appear>
          <Appear delay={MOTION.stagger * 3} style={{ gap: 10 }}>
            {canRevive ? <Button label="Revive" sublabel={`Carry on from here. Uses 1 of ${plural(keys, 'key')}`} icon="key" variant="gold" size="lg" onPress={onRevive} sound={null} /> : null}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Menu" icon="home" variant="secondary" onPress={onMenu} sound="ui_back" size={canRevive ? 'md' : 'lg'} />
              <Button label={retryLabel} icon={canRevive ? undefined : 'refresh'} variant={canRevive ? 'secondary' : 'gold'} size={canRevive ? 'md' : 'lg'} onPress={onRetry} style={{ flex: 1 }} />
            </View>
          </Appear>
        </View>
      </ScrollView>
    </Scrim>
  );
}

// ───────────────────────────── level 30: Beyond Human ─────────────────────────────

/** Reveals its parts one after another, in time with the music. */
function useSteps(times: number[], sound: 'beyond_human' | 'ultimate', duck: number) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    Audio.duck(duck);
    Audio.play(sound);
    haptic('clear');
    const ts = times.map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => {
      ts.forEach(clearTimeout);
      Audio.duck(1);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return step;
}

export function BeyondHumanCinematic({ onDone, reduceMotion, bestMs }: { onDone: () => void; reduceMotion: boolean; bestMs: number | null }) {
  const step = useSteps([1100, 2600, 4000], 'beyond_human', 0.15);
  const t = tierThemes.legendary;
  const size = useCastSize(0.26);
  return (
    <Scrim>
      <Confetti colors={[t.primary, t.secondary, '#FFFFFF']} count={40} reduceMotion={reduceMotion} />
      <View style={[styles.col, styles.inset, { gap: 20 }]}>
        <Celebrate>
          <Sign over="Level 30 cleared" title="Beyond Human" size={31} />
        </Celebrate>
        <View style={{ height: size, alignItems: 'center' }}>
          {step >= 1 ? (
            <Celebrate>
              <Character id="zenith" expression="wow" size={size} />
            </Celebrate>
          ) : null}
        </View>
        {step >= 2 ? (
          <Appear style={{ gap: 14 }}>
            <SpeechBubble speaker="zenith" text="You passed me. Go on. I want to see this." align="center" />
            <TitleCard label="You earned a title" title="Millis Legend" />
          </Appear>
        ) : null}
        {step >= 3 ? (
          <Appear style={{ gap: 14 }}>
            <AppText variant="body" sign align="center">
              {bestMs !== null ? `Your fastest reaction is ${Math.round(bestMs)} ms.` : 'Most people never get here.'}
            </AppText>
            <Button label="Go beyond" icon="bolt" variant="gold" size="lg" onPress={onDone} />
          </Appear>
        ) : null}
      </View>
    </Scrim>
  );
}

// ───────────────────────────── level 50: the ending ─────────────────────────────

export function UltimateCinematic({ onDone, reduceMotion, stats }: { onDone: () => void; reduceMotion: boolean; stats: { bestMs: number | null; reactions: number; runs: number } }) {
  const step = useSteps([1400, 3000, 4600], 'ultimate', 0.1);
  const { width } = useScreen();
  const each = Math.min((Math.min(width, 520) - 32) / 4, 124);
  const t = tierThemes.beyond;
  return (
    <Scrim>
      <Confetti colors={[t.primary, t.secondary, palette.gold]} count={48} reduceMotion={reduceMotion} />
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        <View style={[styles.col, { gap: 22 }]}>
          <Celebrate>
            <Sign over="All 50 levels cleared" title="You reached the limit" size={34} />
          </Celebrate>
          <View style={{ flexDirection: 'row', justifyContent: 'center', height: each }}>
            {step >= 1
              ? CAST_ORDER.map((id, i) => (
                  <Celebrate key={id} delay={i * 120}>
                    <Character id={id} expression={i % 2 ? 'hype' : 'cheer'} size={each} />
                  </Celebrate>
                ))
              : null}
          </View>
          {step >= 2 ? (
            <Appear>
              <SpeechBubble speaker="zenith" text="I lost my bet. I have never been so glad." align="center" />
            </Appear>
          ) : null}
          {step >= 3 ? (
            <Appear style={{ gap: 16 }}>
              <TitleCard label="The last title" title="One Human Limit" />
              <AppText variant="body" sign align="center">
                {plural(stats.reactions, 'reaction')} in {plural(stats.runs, 'run')}{stats.bestMs !== null ? `, best ${Math.round(stats.bestMs)} ms` : ''}
              </AppText>
              <Button label="Take a bow" icon="star" variant="gold" size="lg" onPress={onDone} />
            </Appear>
          ) : null}
        </View>
      </ScrollView>
    </Scrim>
  );
}

function TitleCard({ label, title }: { label: string; title: string }) {
  return (
    <Card tint={palette.gold} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 20 }}>
      <Icon name="trophy" size={32} color={palette.gold} />
      <View>
        <AppText variant="small" color={palette.textDim}>{label}</AppText>
        <AppText variant="title" color={palette.gold}>{title}</AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  col: { width: '100%', maxWidth: 480 },
  /** For moments that do not scroll, so nothing touches the screen's edges. */
  inset: { paddingHorizontal: 16, maxWidth: 512 },
  track: { height: 14, borderRadius: 7, backgroundColor: palette.lip, overflow: 'hidden' },
  fill: { height: 14, borderRadius: 7, backgroundColor: '#FFE066' },
});
