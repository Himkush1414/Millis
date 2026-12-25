/**
 * The in-run moments: breather, tier stinger, milestone, fail, and the two endings. They
 * stand in the tier's own scenery. One rule for all of them: the player's result first, a
 * character who reacts to it, then one clear action. Only milestones and the endings
 * celebrate: light comes up behind the title and a few points of it drift away.
 */
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useSharedValue, withTiming } from 'react-native-reanimated';
import { Appear, Celebrate, ease, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { CAST_ORDER, type Expression } from '@/characters/cast';
import { Character } from '@/characters/Character';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { plural } from '@/engine/plural';
import { type CastId } from '@/engine/progress';
import { BREATHER_SECONDS, type TierInfo } from '@/engine/tiers';
import { Halo, Light, Motes } from '@/fx/Light';
import type { GameDef } from '@/games/kit/types';
import { contentWidth } from '@/stage/layout';
import { useScreen } from '@/stage/zoom';
import { fonts, numeral, numeralSoft, palette, tierThemes, type TierTheme } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { GameCard } from '@/ui/GameCard';
import { Icon } from '@/ui/Icon';
import { Chapters, Facts, Hits, HumanScale, Journey, Stretch, type Fact } from '@/ui/Progress';
import { AppText } from '@/ui/Text';
import { PROGRESS } from './Hud';
import { Scrim } from './Overlays';

export interface Talk {
  speaker: CastId;
  text: string;
  expression: Expression;
}

// ───────────────────────────── shared pieces ─────────────────────────────

/** A portrait with its words across the chest, where the picture melts away. The face stays clear. */
function Says({ talk, size }: { talk: Talk; size: number }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Character id={talk.speaker} expression={talk.expression} size={size} />
      <View style={{ marginTop: -size * 0.13, alignSelf: 'stretch' }}>
        <SpeechBubble speaker={talk.speaker} text={talk.text} align="center" />
      </View>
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
  return Math.min(width * 0.86, height * big, 380);
}

// ───────────────────────────── breather (levels 1–14) ─────────────────────────────

export function Breather({ cleared, next, nextDef, tier, nextTier, theme, talk, avgMs, showComparison, milestone, onReady, reduceMotion }: {
  cleared: number; next: number; nextDef: GameDef; tier: TierInfo; nextTier: TierInfo; theme: TierTheme; talk: Talk;
  avgMs: number | null; showComparison: boolean; milestone: boolean; onReady: () => void; reduceMotion: boolean;
}) {
  const [left, setLeft] = useState(BREATHER_SECONDS);
  const { width, height, insets } = useScreen();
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
  const beastNext = nextTier.id !== tier.id && nextTier.id === 'beast';
  const cw = Math.min(contentWidth(width), 480);

  const short = height < 700;
  return (
    <Scrim>
      {milestone ? <Motes colors={[theme.primary, theme.secondary, '#FFFFFF']} count={12} /> : null}
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 6 }]} style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        <View style={[styles.col, { width: cw, gap: short ? 10 : 18 }]}>
          <Appear>
            <AppText variant="heading" sign align="center">Level {cleared} clear</AppText>
            {avgMs !== null ? (
              <>
                {/* The clear beat has just counted up to it, so here it stands. */}
                <AppText sign align="center" style={{ ...numeral, fontSize: 44, lineHeight: 52, letterSpacing: -0.5 }}>{Math.round(avgMs)}<AppText sign style={{ ...numeralSoft, fontSize: 19 }}> ms</AppText></AppText>
                {showComparison && height >= 840 ? <HumanScale ms={avgMs} color={theme.primary} /> : null}
              </>
            ) : <AppText variant="display" sign align="center">Nicely done</AppText>}
          </Appear>
          <Appear delay={MOTION.stagger * 2}>
            <Says talk={talk} size={Math.min(height * (short ? 0.27 : 0.31), 320)} />
          </Appear>
          <Appear delay={MOTION.stagger * 4}>
            <GameCard def={nextDef} width={cw} kicker={`Next, level ${next}`} bannerHeight={short ? 72 : 92}>
              <Stretch level={next} color={theme.primary} />
              {beastNext ? <AppText variant="body" color="#FF9C8A" style={{ fontFamily: fonts.bodyBold }}>Beast Mode starts here. No more breaks.</AppText> : null}
            </GameCard>
          </Appear>
        </View>
      </ScrollView>
      {/* Outside the scroll: whatever the size of the phone or its text, this button is on the screen. */}
      <Appear delay={MOTION.stagger * 5} style={{ width: cw, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 14) }}>
        <Button label="Ready" sublabel={`Starts in ${left}s`} icon="play" size="lg" variant="gold" onPress={onReady} />
      </Appear>
    </Scrim>
  );
}

// ───────────────────────────── tier stinger ─────────────────────────────

const STINGER: Record<string, 'stinger_rising' | 'stinger_beast' | 'stinger_beyond'> = { rising: 'stinger_rising', beast: 'stinger_beast', beyond: 'stinger_beyond' };

/** A new tier: its place appears, its keeper is standing there. */
export function TierStinger({ tier, talk, onDone, reduceFlashing }: { tier: TierInfo; talk: Talk; onDone: () => void; reduceFlashing: boolean }) {
  const theme = tierThemes[tier.id];
  const size = useCastSize(0.42);
  const flash = useSharedValue(reduceFlashing ? 0 : 0.85);
  useEffect(() => {
    Audio.play(STINGER[tier.id] ?? 'stinger_legendary');
    haptic('streak');
    Audio.duck(0.4);
    flash.value = withTiming(0, { duration: MOTION.flashMs, easing: ease.move });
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
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, flashStyle]}>
        <Light kind="vignette" color={theme.primary} style={styles.cover} />
      </Animated.View>
      <View style={[styles.col, styles.inset, { gap: 26 }]}>
        <Appear>
          <Halo color={theme.primary} size={480} strength={0.5} />
          <Chapters level={tier.firstLevel} />
          <View style={{ height: 14 }} />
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
  const size = useCastSize(0.36);
  useEffect(() => {
    Audio.play(major ? 'milestone_major' : 'milestone_minor');
    haptic('clear');
    const t = setTimeout(onDone, major ? 4200 : 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Scrim>
      <Motes colors={[theme.primary, theme.secondary, '#FFFFFF']} count={major ? 18 : 12} />
      <View style={[styles.col, styles.inset, { gap: 22 }]}>
        <Celebrate>
          <Halo color={theme.primary} size={520} />
          <Sign over={checkpoint ? 'Checkpoint cleared' : 'Milestone'} title={`Level ${level}`} size={major ? 50 : 44} />
        </Celebrate>
        <Appear delay={MOTION.stagger * 3}>
          <Journey cleared={level} here={level + 1} />
        </Appear>
        <Appear delay={MOTION.stagger * 6}>
          <Says talk={talk} size={size} />
        </Appear>
        <Button label="Continue" icon="play" variant="secondary" onPress={onDone} />
      </View>
    </Scrim>
  );
}

// ───────────────────────────── fail ─────────────────────────────

export function FailPanel({ level, def, reason, lateByMs, tip, avgMs, progress, target, keys, canRevive, retryLevel, talk, onRevive, onRetry, onMenu }: {
  level: number; def: GameDef; reason: string; lateByMs?: number; /** From the second miss on: how to do better. */ tip?: string; avgMs: number | null; progress: number; target: number; keys: number; canRevive: boolean; retryLevel: number; talk: Talk | null;
  onRevive: () => void; onRetry: () => void; onMenu: () => void;
}) {
  const { width, height, insets } = useScreen();
  const short = height < 700;
  const late = lateByMs !== undefined && lateByMs > 0 ? Math.max(1, Math.round(lateByMs)) : null;
  const left = Math.max(1, target - progress);
  const close = left <= 3 && progress > 0;
  const cw = Math.min(contentWidth(width), 440);
  const facts: Fact[] = [
    ...(late ? [{ label: 'Late by', value: `${late}`, unit: 'ms', color: '#FF8FA3' }] : []),
    ...(avgMs !== null ? [{ label: 'Your average', value: `${Math.round(avgMs)}`, unit: 'ms' }] : []),
  ];
  return (
    <Scrim>
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        <View style={[styles.col, { width: cw, gap: short ? 10 : 18 }]}>
          {talk ? (
            <Appear>
              <Says talk={talk} size={Math.min(height * (short ? 0.27 : 0.33), 340)} />
            </Appear>
          ) : null}
          <Appear delay={MOTION.stagger}>
            <Card style={{ gap: short ? 10 : 14, padding: short ? 16 : 20 }}>
              <View style={{ gap: 4 }}>
                <AppText variant="title" align="center">{reason}</AppText>
                {/* What went wrong, then the rule it broke: the one thing worth reading before the next try. */}
                <AppText variant="body" align="center" color={palette.textDim}>{def.rule}</AppText>
                {tip ? <AppText variant="body" align="center" color={palette.gold}>{tip}</AppText> : null}
              </View>
              <View style={{ gap: 7 }}>
                <Hits progress={progress} target={target} color={PROGRESS} height={8} missed />
                <AppText variant="small" align="center" color={close ? palette.gold : palette.textDim} style={{ fontFamily: fonts.bodyBold }}>
                  {close ? `Only ${left} to go in level ${level}` : `${progress} of ${target} in level ${level}, ${def.title}`}
                </AppText>
              </View>
              {facts.length ? <Facts items={facts} /> : null}
            </Card>
          </Appear>
        </View>
      </ScrollView>
      {/* Going again is free, gold and always in this place, under the thumb. A key is the quiet second choice. */}
      <Appear delay={MOTION.stagger * 2} style={{ width: cw, gap: 10, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 14) }}>
        <Button label="Try again" sublabel={retryLevel === level ? `Level ${level}` : `From level ${retryLevel}`} icon="refresh" variant="gold" size="lg" onPress={onRetry} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Menu" icon="home" variant="secondary" onPress={onMenu} sound="ui_back" style={{ flex: canRevive ? undefined : 1 }} />
          {canRevive ? <Button label="Carry on" sublabel={`Uses 1 of ${plural(keys, 'key')}`} icon="key" variant="secondary" onPress={onRevive} sound={null} style={{ flex: 1 }} /> : null}
        </View>
      </Appear>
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
  const size = useCastSize(0.3);
  return (
    <Scrim>
      <Motes colors={[t.primary, t.secondary, '#FFFFFF']} count={18} />
      <View style={[styles.col, styles.inset, { gap: 20 }]}>
        <Celebrate>
          <Halo color={t.primary} size={520} />
          <Sign over="Level 30 cleared" title="Beyond Human" size={31} />
        </Celebrate>
        <Journey cleared={30} here={31} />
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
      <Motes colors={[t.primary, t.secondary, palette.gold]} count={18} />
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }} showsVerticalScrollIndicator={false}>
        <View style={[styles.col, { gap: 22 }]}>
          <Celebrate>
            <Halo color={t.primary} size={520} />
            <Sign over="All 50 levels cleared" title="You reached the limit" size={34} />
          </Celebrate>
          <Journey cleared={50} here={50} />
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
              <Facts items={[
                { label: 'Reactions', value: stats.reactions.toLocaleString() },
                { label: 'Runs', value: stats.runs.toLocaleString() },
                ...(stats.bestMs !== null ? [{ label: 'Best', value: `${Math.round(stats.bestMs)}`, unit: 'ms' }] : []),
              ]} />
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
  cover: { left: 0, top: 0, width: '100%', height: '100%' },
});
