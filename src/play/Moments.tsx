/**
 * The in-run moments: breather, tier stinger, milestone, fail, and the two endings.
 * One rule for all of them: the player's numbers first, one clear action, nothing that
 * moves without a reason. Only milestones and the endings celebrate (confetti, one gentle
 * overshoot); everything else uses the standard UI entrance.
 */
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Appear, easeOut, MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { CAST, CAST_ORDER, type Expression } from '@/characters/cast';
import { Character } from '@/characters/Character';
import { SpeechBubble } from '@/characters/SpeechBubble';
import { plural } from '@/engine/plural';
import { clearLabel, isCheckpoint, type CastId } from '@/engine/progress';
import { createRng } from '@/engine/rng';
import { BREATHER_SECONDS, type TierInfo } from '@/engine/tiers';
import { compareRt } from '@/engine/timing';
import type { GameDef } from '@/games/kit/types';
import { fonts, palette, radius, tierThemes, withAlpha, type TierTheme } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Glass } from '@/ui/Glass';
import { Icon } from '@/ui/Icon';
import { LogoMark } from '@/ui/Logo';
import { AppText } from '@/ui/Text';
import { Celebrate, Scrim } from './Overlays';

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
  const { width, height } = useWindowDimensions();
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

/** A big number with its unit and a small caps label: the player's result. */
function Stat({ label, value, unit, color = palette.text, align = 'center' }: { label: string; value: string; unit?: string; color?: string; align?: 'center' | 'flex-start' }) {
  return (
    <View style={{ alignItems: align, gap: 2 }}>
      <AppText variant="label" color={palette.textMute}>{label}</AppText>
      <AppText style={{ fontFamily: fonts.monoBold, fontSize: 40, lineHeight: 46 }} color={color}>
        {value}
        {unit ? <AppText variant="mono" color={palette.textDim}> {unit}</AppText> : null}
      </AppText>
    </View>
  );
}

/** A character with their line beside them. */
function Says({ speaker, line, expression, size }: { speaker: CastId; line: string; expression: Expression; size: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Character id={speaker} expression={expression} size={size} />
      <View style={{ flex: 1 }}>
        <SpeechBubble speaker={speaker} text={line} />
      </View>
    </View>
  );
}

// ───────────────────────────── breather (levels 1–14) ─────────────────────────────

export function Breather({ cleared, next, nextDef, tier, nextTier, theme, speaker, line, expression, avgMs, bestMs, showComparison, milestone, onReady, reduceMotion }: {
  cleared: number; next: number; nextDef: GameDef; tier: TierInfo; nextTier: TierInfo; theme: TierTheme; speaker: CastId; line: string; expression: Expression;
  avgMs: number | null; bestMs: number | null; showComparison: boolean; milestone: boolean; onReady: () => void; reduceMotion: boolean;
}) {
  const [left, setLeft] = useState(BREATHER_SECONDS);
  const { width } = useWindowDimensions();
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
  const cmp = avgMs !== null ? compareRt(avgMs) : null;
  const beastNext = nextTier.id !== tier.id && nextTier.id === 'beast';
  const charSize = Math.min(124, width * 0.29);

  return (
    <Scrim strong>
      {milestone ? <Confetti colors={[theme.primary, theme.secondary, '#FFFFFF']} reduceMotion={reduceMotion} /> : null}
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }}>
        <View style={styles.col}>
          <Appear style={{ alignItems: 'center', gap: 4 }}>
            <AppText variant="title" color={theme.primary} align="center">{clearLabel(cleared)}</AppText>
            {avgMs !== null ? (
              <>
                <AppText style={{ fontFamily: fonts.monoBold, fontSize: 48, lineHeight: 56, marginTop: 6 }}>
                  {Math.round(avgMs)}
                  <AppText variant="mono" color={palette.textDim}> ms</AppText>
                </AppText>
                <AppText variant="small" color={palette.textDim} align="center">
                  Average reaction{showComparison && cmp ? ` · ${cmp.label.toLowerCase()}` : ''}
                </AppText>
              </>
            ) : null}
          </Appear>

          <Appear delay={MOTION.stagger * 2}>
            <Says speaker={speaker} line={line} expression={expression} size={charSize} />
          </Appear>

          <Appear delay={MOTION.stagger * 4}>
            <Glass tint={nextDef.accent} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppText variant="label" color={palette.textDim}>Next · Level {next}</AppText>
                {isCheckpoint(next) ? <Icon name="flag" size={13} color={theme.primary} /> : null}
              </View>
              <AppText variant="title">{nextDef.title}</AppText>
              <AppText variant="body" color={palette.textDim}>{nextDef.rule}</AppText>
              {beastNext ? (
                <AppText variant="small" color={tierThemes.beast.primary} style={{ fontFamily: fonts.bodyBold, marginTop: 4 }}>
                  Beast Mode begins. No more breathers after this.
                </AppText>
              ) : null}
            </Glass>
          </Appear>

          <Appear delay={MOTION.stagger * 5}>
            <Button label="Ready" sublabel={`Starts in ${left}s`} icon="play" size="lg" onPress={onReady} />
          </Appear>
        </View>
      </ScrollView>
    </Scrim>
  );
}

// ───────────────────────────── tier stinger ─────────────────────────────

const STINGER: Record<string, { title: string; sound: 'stinger_rising' | 'stinger_beast' | 'stinger_legendary' | 'stinger_beyond' }> = {
  rising: { title: 'Rising', sound: 'stinger_rising' },
  beast: { title: 'Beast Mode', sound: 'stinger_beast' },
  legendary: { title: 'Legendary', sound: 'stinger_legendary' },
  beyond: { title: 'Beyond Human', sound: 'stinger_beyond' },
};

export function TierStinger({ tier, speaker, line, expression, onDone, reduceFlashing }: { tier: TierInfo; speaker: CastId; line: string; expression: Expression; onDone: () => void; reduceFlashing: boolean }) {
  const theme = tierThemes[tier.id];
  const s = STINGER[tier.id] ?? { title: tier.name, sound: 'stinger_legendary' as const };
  const flash = useSharedValue(reduceFlashing ? 0 : 0.35);
  useEffect(() => {
    Audio.play(s.sound);
    haptic('streak');
    Audio.duck(0.4);
    flash.value = withTiming(0, { duration: 450, easing: easeOut });
    const t = setTimeout(() => {
      Audio.duck(1);
      onDone();
    }, 3400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <Scrim strong>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.primary }, flashStyle]} />
      <View style={[styles.col, { alignItems: 'center' }]}>
        <Appear style={{ alignItems: 'center', gap: 8 }}>
          <AppText variant="label" color={palette.textDim}>Levels {tier.firstLevel}–{tier.lastLevel}</AppText>
          <AppText style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 48, textAlign: 'center' }} color={theme.primary}>
            {s.title}
          </AppText>
        </Appear>
        <Appear delay={MOTION.stagger * 6} style={{ alignSelf: 'stretch' }}>
          <Says speaker={speaker} line={line} expression={expression} size={128} />
        </Appear>
      </View>
    </Scrim>
  );
}

// ───────────────────────────── milestone (Beast and above) ─────────────────────────────

export function Milestone({ level, theme, speaker, line, expression, major, checkpoint, onDone, reduceMotion }: {
  level: number; theme: TierTheme; tier: TierInfo; speaker: CastId; line: string; expression: Expression; major: boolean; checkpoint: boolean; onDone: () => void; reduceMotion: boolean;
}) {
  useEffect(() => {
    Audio.play(major ? 'milestone_major' : 'milestone_minor');
    haptic('clear');
    const t = setTimeout(onDone, major ? 4200 : 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Scrim strong>
      <Confetti colors={[theme.primary, theme.secondary, '#FFFFFF']} count={major ? 36 : 22} reduceMotion={reduceMotion} />
      <View style={[styles.col, { alignItems: 'center' }]}>
        <Celebrate>
          <View style={{ alignItems: 'center' }}>
            <AppText variant="label" color={theme.primary}>{checkpoint ? 'Checkpoint cleared' : 'Milestone'}</AppText>
            <AppText style={{ fontFamily: fonts.display, fontSize: major ? 72 : 60, lineHeight: major ? 80 : 68 }}>{level}</AppText>
          </View>
        </Celebrate>
        <Appear delay={MOTION.stagger * 6} style={{ alignSelf: 'stretch' }}>
          <Says speaker={speaker} line={line} expression={expression} size={128} />
        </Appear>
        <Button label="Continue" variant="ghost" size="sm" onPress={onDone} color={theme.primary} />
      </View>
    </Scrim>
  );
}

// ───────────────────────────── fail ─────────────────────────────

export function FailPanel({ level, reason, lateByMs, avgMs, keys, canRevive, retryLevel, theme, onRevive, onRetry, onMenu }: {
  level: number; reason: string; lateByMs?: number; avgMs: number | null; keys: number; canRevive: boolean; retryLevel: number; theme: TierTheme;
  onRevive: () => void; onRetry: () => void; onMenu: () => void;
}) {
  const late = lateByMs !== undefined && lateByMs > 0 ? ` · ${Math.max(1, Math.round(lateByMs))} ms late` : '';
  const retryLabel = retryLevel === level ? `Retry level ${level}` : `Retry from level ${retryLevel}`;
  return (
    <Scrim strong>
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }}>
        <Appear style={[styles.col, { maxWidth: 420 }]}>
          <View style={styles.statRow}>
            <Stat label="Level" value={String(level)} color={theme.primary} />
            {avgMs !== null ? (
              <>
                <View style={styles.divider} />
                <Stat label="Avg reaction" value={String(Math.round(avgMs))} unit="ms" />
              </>
            ) : null}
          </View>

          <AppText variant="heading" align="center" style={{ fontFamily: fonts.bodySemi }}>
            {reason}
            <AppText variant="heading" color={palette.textMute} style={{ fontFamily: fonts.bodySemi }}>{late}</AppText>
          </AppText>

          <View style={{ gap: 12, marginTop: 8 }}>
            {canRevive ? (
              <>
                <Button label="Revive" sublabel={`Keep your progress · 1 of ${plural(keys, 'key')}`} icon="key" variant="gold" size="lg" onPress={onRevive} sound={null} />
                <Button label={retryLabel} icon="refresh" variant="secondary" onPress={onRetry} />
              </>
            ) : (
              <Button label={retryLabel} icon="refresh" size="lg" onPress={onRetry} />
            )}
            <Button label="Menu" icon="home" variant={canRevive ? 'ghost' : 'secondary'} color={canRevive ? palette.textDim : undefined} onPress={onMenu} sound="ui_back" />
          </View>
        </Appear>
      </ScrollView>
    </Scrim>
  );
}

// ───────────────────────────── level 30: Beyond Human ─────────────────────────────

export function BeyondHumanCinematic({ onDone, reduceMotion, bestMs }: { onDone: () => void; reduceMotion: boolean; bestMs: number | null }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    Audio.duck(0.15);
    Audio.play('beyond_human');
    haptic('clear');
    const ts = [setTimeout(() => setStep(1), 1100), setTimeout(() => setStep(2), 2600), setTimeout(() => setStep(3), 4000)];
    return () => {
      ts.forEach(clearTimeout);
      Audio.duck(1);
    };
  }, []);
  const t = tierThemes.legendary;
  return (
    <Scrim strong>
      <Confetti colors={[t.primary, t.secondary, '#FFFFFF']} count={40} reduceMotion={reduceMotion} />
      <View style={[styles.col, { alignItems: 'center' }]}>
        <Celebrate>
          <LogoMark size={96} />
        </Celebrate>
        {step >= 1 ? (
          <Appear style={{ alignItems: 'center', gap: 6 }}>
            <AppText variant="label" color={t.primary}>Level 30 cleared</AppText>
            <AppText style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 48, textAlign: 'center' }}>Beyond Human</AppText>
          </Appear>
        ) : null}
        {step >= 2 ? (
          <Appear>
            <TitleCard label="Title unlocked" title="Millis Legend" color={t.primary} />
          </Appear>
        ) : null}
        {step >= 3 ? (
          <Appear style={{ alignItems: 'center', gap: 16, alignSelf: 'stretch' }}>
            <AppText variant="body" color={palette.textDim} align="center">
              Most people never get here.{bestMs !== null ? ` Your fastest reaction: ${Math.round(bestMs)} ms.` : ''}
            </AppText>
            <Button label="Go beyond" icon="bolt" variant="gold" size="lg" onPress={onDone} style={{ alignSelf: 'stretch' }} />
          </Appear>
        ) : null}
      </View>
    </Scrim>
  );
}

// ───────────────────────────── level 50: the ending ─────────────────────────────

export function UltimateCinematic({ onDone, reduceMotion, stats }: { onDone: () => void; reduceMotion: boolean; stats: { bestMs: number | null; reactions: number; runs: number } }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    Audio.duck(0.1);
    Audio.play('ultimate');
    haptic('clear');
    const ts = [1400, 3000, 4600].map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => {
      ts.forEach(clearTimeout);
      Audio.duck(1);
    };
  }, []);
  const t = tierThemes.beyond;
  return (
    <Scrim strong>
      <Confetti colors={[t.primary, t.secondary, palette.gold]} count={48} reduceMotion={reduceMotion} />
      <ScrollView contentContainerStyle={styles.scroll} style={{ width: '100%' }}>
        <View style={[styles.col, { alignItems: 'center' }]}>
          <Appear style={{ alignItems: 'center', gap: 6 }}>
            <AppText variant="label" color={t.secondary}>All 50 levels cleared</AppText>
            <AppText style={{ fontFamily: fonts.display, fontSize: 36, lineHeight: 44, textAlign: 'center' }}>You reached the limit</AppText>
          </Appear>
          {step >= 1 ? (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {CAST_ORDER.map((id, i) => (
                <Celebrate key={id} delay={i * 120}>
                  <Character id={id} expression="cheer" size={72} still />
                </Celebrate>
              ))}
            </View>
          ) : null}
          {step >= 2 ? (
            <Appear style={{ alignSelf: 'stretch' }}>
              <SpeechBubble speaker="zenith" text="Fifty trials. One human. You." />
            </Appear>
          ) : null}
          {step >= 3 ? (
            <Appear style={{ alignItems: 'center', gap: 16, alignSelf: 'stretch' }}>
              <TitleCard label="Ultimate title" title="One Human Limit" color={palette.gold} />
              <AppText variant="body" color={palette.textDim} align="center">
                {plural(stats.reactions, 'reaction')} · {plural(stats.runs, 'run')}{stats.bestMs !== null ? ` · best ${Math.round(stats.bestMs)} ms` : ''}
              </AppText>
              <Button label="Take a bow" icon="star" variant="gold" size="lg" onPress={onDone} style={{ alignSelf: 'stretch' }} />
            </Appear>
          ) : null}
        </View>
      </ScrollView>
    </Scrim>
  );
}

function TitleCard({ label, title, color }: { label: string; title: string; color: string }) {
  return (
    <View style={[styles.titleCard, { borderColor: withAlpha(color, 0.5) }]}>
      <Icon name="trophy" size={22} color={color} />
      <View>
        <AppText variant="label" color={palette.textDim}>{label}</AppText>
        <AppText variant="title" color={color}>{title}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  col: { width: '100%', maxWidth: 480, gap: 20, paddingHorizontal: 4 },
  statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 },
  divider: { width: 1, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.1)' },
  titleCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1, backgroundColor: 'rgba(17,19,32,0.9)' },
});

export const CAST_NAME = (id: CastId) => CAST[id].name;
