/** The emotional beats: breather, tier stingers, milestones, fail, and the two finales. */
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeInUp, useSharedValue, withDelay, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { CAST, type Expression } from '@/characters/cast';
import { Character } from '@/characters/Character';
import { SpeechBubble } from '@/characters/SpeechBubble';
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
import { CATEGORY_ICON, LightSweep, Pop, Scrim } from './Overlays';
import { plural } from '@/engine/plural';

// ───────────────────────────── confetti ─────────────────────────────

function ConfettiPiece({ x, delay, color, w, h, drift, spin, dur }: { x: number; delay: number; color: string; w: number; h: number; drift: number; spin: number; dur: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(delay, withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false));
  }, [p, delay, dur]);
  const style = useAnimatedStyle(() => ({
    opacity: p.value < 0.9 ? 1 : (1 - p.value) * 10,
    transform: [{ translateX: x + Math.sin(p.value * 6 + drift) * 30 }, { translateY: -40 + p.value * (h + 80) }, { rotate: `${p.value * spin}deg` }, { scaleX: Math.cos(p.value * 9 + drift) }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: w * 1.6, borderRadius: 2, backgroundColor: color }, style]} />;
}

export function Confetti({ colors, count = 36, reduceMotion }: { colors: string[]; count?: number; reduceMotion: boolean }) {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(() => {
    const r = createRng(count * 31);
    return Array.from({ length: count }, (_, i) => ({ x: r.range(0, width), delay: r.range(0, 1600), color: colors[i % colors.length] as string, w: r.range(6, 11), drift: r.range(0, 6), spin: r.range(360, 1080) * r.sign(), dur: r.range(2600, 4200) }));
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
  const charSize = Math.min(milestone ? 190 : 150, width * 0.4);

  return (
    <Scrim strong>
      {milestone ? <Confetti colors={[theme.primary, theme.secondary, theme.tertiary, '#FFFFFF']} reduceMotion={reduceMotion} /> : null}
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }} style={{ width: '100%' }}>
        <View style={{ width: '100%', maxWidth: 520, gap: 14 }}>
          <Animated.View entering={FadeInDown.duration(400)} style={{ alignItems: 'center' }}>
            <AppText variant="label" color={theme.primary}>{clearLabel(cleared)}</AppText>
            {avgMs !== null ? (
              <AppText variant="monoBig" style={{ marginTop: 4 }}>
                {Math.round(avgMs)}<AppText variant="mono" color={palette.textDim}> ms avg</AppText>
              </AppText>
            ) : null}
            {showComparison && cmp ? (
              <AppText variant="caption" color={palette.textDim} align="center">
                <AppText variant="caption" color={theme.primary}>{cmp.label}.</AppText> {cmp.detail} <AppText variant="caption" color={palette.textMute}>(approximate)</AppText>
              </AppText>
            ) : null}
            {bestMs !== null ? <AppText variant="caption" color={palette.textMute} style={{ marginTop: 2 }}>fastest this level · {Math.round(bestMs)} ms</AppText> : null}
          </Animated.View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Animated.View entering={ZoomIn.springify().damping(11)}>
              <Character id={speaker} expression={expression} size={charSize} tier={tier.id} />
            </Animated.View>
            <View style={{ flex: 1 }}>
              <SpeechBubble speaker={speaker} text={line} />
            </View>
          </View>

          <Animated.View entering={FadeInUp.delay(200).duration(400)}>
            <Glass strong tint={nextDef.accent} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={[styles.nextIcon, { borderColor: withAlpha(nextDef.accent, 0.5), backgroundColor: withAlpha(nextDef.accent, 0.14) }]}>
                  <Icon name={CATEGORY_ICON[nextDef.category] ?? 'target'} size={22} color={nextDef.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="label" color={palette.textDim}>Up next · Level {next}{isCheckpoint(next) ? ' · Checkpoint' : ''}</AppText>
                  <AppText variant="title">{nextDef.title}</AppText>
                </View>
              </View>
              <AppText variant="body">{nextDef.rule}</AppText>
              {beastNext ? (
                <AppText variant="small" color={tierThemes.beast.primary} style={{ fontFamily: fonts.bodyBold }}>
                  Beast Mode begins next. From here on there are no breathers.
                </AppText>
              ) : null}
            </Glass>
          </Animated.View>

          <Button label={`Ready · ${left}s`} icon="play" size="lg" onPress={onReady} />
        </View>
      </ScrollView>
    </Scrim>
  );
}

// ───────────────────────────── tier stinger ─────────────────────────────

const STINGER: Record<string, { title: string; sub: string; sound: 'stinger_beast' | 'stinger_legendary' | 'stinger_beyond' }> = {
  rising: { title: 'RISING', sub: 'Now it gets real.', sound: 'stinger_legendary' },
  beast: { title: 'BEAST MODE', sub: 'No breaks. No mercy.', sound: 'stinger_beast' },
  legendary: { title: 'LEGENDARY', sub: 'Few have stood here.', sound: 'stinger_legendary' },
  beyond: { title: 'BEYOND HUMAN', sub: 'Past the limit.', sound: 'stinger_beyond' },
};

export function TierStinger({ tier, speaker, line, expression, onDone, reduceFlashing }: { tier: TierInfo; speaker: CastId; line: string; expression: Expression; onDone: () => void; reduceFlashing: boolean }) {
  const theme = tierThemes[tier.id];
  const s = STINGER[tier.id] ?? { title: tier.name.toUpperCase(), sub: tier.tagline, sound: 'stinger_legendary' as const };
  const flash = useSharedValue(reduceFlashing ? 0 : 0.6);
  useEffect(() => {
    Audio.play(s.sound);
    haptic('heavy');
    Audio.duck(0.4);
    flash.value = withTiming(0, { duration: 500 });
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
      <LightSweep color={withAlpha(theme.primary, 0.5)} delay={200} />
      <View style={{ alignItems: 'center', paddingHorizontal: 20, gap: 12 }}>
        <Pop>
          <AppText style={{ fontFamily: fonts.display, fontSize: 48, lineHeight: 56, letterSpacing: 4, textAlign: 'center' }} color={theme.primary} glow={theme.secondary}>
            {s.title}
          </AppText>
        </Pop>
        <Animated.View entering={FadeIn.delay(400)}>
          <AppText variant="label" color={palette.text} align="center">{s.sub}</AppText>
        </Animated.View>
        <Animated.View entering={ZoomIn.delay(700).springify().damping(10)}>
          <Character id={speaker} expression={expression} size={150} tier={tier.id} />
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(900)} style={{ maxWidth: 420 }}>
          <SpeechBubble speaker={speaker} text={line} tail="top" />
        </Animated.View>
      </View>
    </Scrim>
  );
}

// ───────────────────────────── milestone (Beast and above) ─────────────────────────────

export function Milestone({ level, theme, tier, speaker, line, expression, major, checkpoint, onDone, reduceMotion }: {
  level: number; theme: TierTheme; tier: TierInfo; speaker: CastId; line: string; expression: Expression; major: boolean; checkpoint: boolean; onDone: () => void; reduceMotion: boolean;
}) {
  useEffect(() => {
    Audio.play(major ? 'milestone_major' : 'milestone_minor');
    haptic('milestone');
    const t = setTimeout(onDone, major ? 4200 : 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Scrim strong>
      <Confetti colors={[theme.primary, theme.secondary, theme.tertiary]} count={major ? 44 : 24} reduceMotion={reduceMotion} />
      <View style={{ alignItems: 'center', gap: 10, paddingHorizontal: 20 }}>
        <Pop>
          <AppText variant="label" color={theme.primary} align="center">{checkpoint ? 'Checkpoint cleared' : 'Milestone'}</AppText>
          <AppText style={{ fontFamily: fonts.display, fontSize: major ? 64 : 52, lineHeight: major ? 72 : 60, textAlign: 'center' }} glow={theme.primary}>
            {level}
          </AppText>
        </Pop>
        <Animated.View entering={ZoomIn.delay(250).springify().damping(9)}>
          <Character id={speaker} expression={expression} size={major ? 190 : 150} tier={tier.id} />
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(450)} style={{ maxWidth: 420 }}>
          <SpeechBubble speaker={speaker} text={line} tail="top" />
        </Animated.View>
        <Button label="Continue" variant="ghost" size="sm" onPress={onDone} />
      </View>
    </Scrim>
  );
}

// ───────────────────────────── fail ─────────────────────────────

export function FailPanel({ level, reason, lateByMs, progress, target, speaker, line, expression, keys, canRevive, revived, retryLevel, theme, onRevive, onRetry, onShop, onMenu, tier }: {
  level: number; reason: string; lateByMs?: number; progress: number; target: number; speaker: CastId; line: string; expression: Expression;
  keys: number; canRevive: boolean; revived: boolean; retryLevel: number; theme: TierTheme; onRevive: () => void; onRetry: () => void; onShop: () => void; onMenu: () => void; tier: TierInfo;
}) {
  return (
    <Scrim strong>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }} style={{ width: '100%' }}>
        <View style={{ width: '100%', maxWidth: 460, gap: 14 }}>
          <Animated.View entering={FadeInDown.duration(350)} style={{ alignItems: 'center', gap: 4 }}>
            <AppText variant="label" color={palette.textDim}>Level {level} · {progress} of {target}</AppText>
            <AppText variant="title" align="center">{reason}</AppText>
            {lateByMs !== undefined && lateByMs > 0 ? (
              <AppText variant="mono" color={palette.warn}>late by {Math.max(1, Math.round(lateByMs))} ms</AppText>
            ) : null}
          </Animated.View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Animated.View entering={ZoomIn.springify().damping(12)}>
              <Character id={speaker} expression={expression} size={130} tier={tier.id} />
            </Animated.View>
            <View style={{ flex: 1 }}>
              <SpeechBubble speaker={speaker} text={line} />
            </View>
          </View>
          <Animated.View entering={FadeInUp.delay(200)} style={{ gap: 12 }}>
            {canRevive ? (
              <Button label="Revive" sublabel={`Keep your progress · uses 1 key (you have ${keys})`} icon="key" variant="gold" size="lg" onPress={onRevive} sound={null} />
            ) : !revived && keys === 0 ? (
              <Button label="Get keys to revive" sublabel="Shop (demo purchases)" icon="key" variant="secondary" onPress={onShop} color={palette.gold} />
            ) : (
              <AppText variant="caption" color={palette.textMute} align="center">One revive per run — already used. You were brilliant.</AppText>
            )}
            <Button label="Try again" sublabel={`From checkpoint · Level ${retryLevel}`} icon="refresh" variant={canRevive ? 'secondary' : 'primary'} onPress={onRetry} />
            <Button label="Menu" icon="home" variant="ghost" size="sm" onPress={onMenu} sound="ui_back" color={theme.primary} />
          </Animated.View>
        </View>
      </ScrollView>
    </Scrim>
  );
}

// ───────────────────────────── level 30: Beyond Human ─────────────────────────────

export function BeyondHumanCinematic({ onDone, reduceMotion, bestMs }: { onDone: () => void; reduceMotion: boolean; bestMs: number | null }) {
  const [step, setStep] = useState(0);
  const glow = useSharedValue(0);
  useEffect(() => {
    Audio.duck(0.15);
    Audio.play('beyond_human');
    haptic('milestone');
    glow.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true);
    const ts = [setTimeout(() => setStep(1), 1300), setTimeout(() => setStep(2), 3000), setTimeout(() => setStep(3), 4800)];
    return () => {
      ts.forEach(clearTimeout);
      Audio.duck(1);
    };
  }, [glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.35 + 0.4 * glow.value, transform: [{ scale: 1 + 0.08 * glow.value }] }));
  const t = tierThemes.legendary;
  return (
    <Scrim strong>
      <Confetti colors={[t.primary, t.secondary, '#FFFFFF', t.tertiary]} count={60} reduceMotion={reduceMotion} />
      <LightSweep color="rgba(255,212,94,0.45)" duration={2400} />
      <View style={{ alignItems: 'center', paddingHorizontal: 24, gap: 14 }}>
        <Animated.View style={[{ position: 'absolute', top: -60, width: 320, height: 320, borderRadius: 160, backgroundColor: withAlpha(t.primary, 0.18) }, glowStyle]} />
        <Pop>
          <LogoMark size={120} />
        </Pop>
        {step >= 1 ? (
          <Animated.View entering={FadeIn.duration(900)}>
            <AppText variant="label" color={t.primary} align="center" style={{ letterSpacing: 6 }}>Level 30 cleared</AppText>
            <AppText style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 52, textAlign: 'center', marginTop: 6 }} glow={t.primary}>
              BEYOND{'\n'}HUMAN
            </AppText>
          </Animated.View>
        ) : null}
        {step >= 2 ? (
          <Animated.View entering={ZoomIn.springify().damping(12)} style={[styles.titleCard, { borderColor: withAlpha(t.primary, 0.7) }]}>
            <Icon name="trophy" size={22} color={t.primary} />
            <View>
              <AppText variant="label" color={palette.textDim}>Permanent title unlocked</AppText>
              <AppText variant="title" color={t.primary}>Millis Legend</AppText>
            </View>
          </Animated.View>
        ) : null}
        {step >= 3 ? (
          <Animated.View entering={FadeInUp} style={{ alignItems: 'center', gap: 12 }}>
            <AppText variant="body" color={palette.textDim} align="center" style={{ maxWidth: 380 }}>
              Most people never get here. You did it one millisecond at a time.{bestMs !== null ? ` Your fastest reaction: ${Math.round(bestMs)} ms.` : ''}
            </AppText>
            <Button label="Go beyond" icon="sparkle" variant="gold" size="lg" onPress={onDone} />
          </Animated.View>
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
    haptic('milestone');
    const ts = [1500, 3400, 5600, 7800].map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => {
      ts.forEach(clearTimeout);
      Audio.duck(1);
    };
  }, []);
  const t = tierThemes.beyond;
  const cast: CastId[] = ['milli', 'tock', 'bloop', 'volta', 'glitch', 'kaboom', 'nyx', 'aurum', 'prism'];
  return (
    <Scrim strong>
      <Confetti colors={[t.primary, t.secondary, t.tertiary, '#FFD45E']} count={70} reduceMotion={reduceMotion} />
      <LightSweep color="rgba(160,240,255,0.4)" duration={3000} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 14 }} style={{ width: '100%' }}>
        <Pop>
          <Character id="chrono" expression="cheer" size={150} tier="beyond" />
        </Pop>
        <SpeechBubble speaker="chrono" text="Fifty trials. One human. I have kept the last millisecond for you since the beginning of time. It is yours now." tail="top" />
        {step >= 1 ? (
          <Animated.View entering={FadeIn.duration(1000)} style={{ alignItems: 'center' }}>
            <AppText variant="label" color={t.secondary} style={{ letterSpacing: 6 }}>All 50 levels cleared</AppText>
            <AppText style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 48, textAlign: 'center', marginTop: 6 }} glow={t.secondary}>
              ONE HUMAN{'\n'}LIMIT
            </AppText>
          </Animated.View>
        ) : null}
        {step >= 2 ? (
          <Animated.View entering={FadeInUp} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4, maxWidth: 520 }}>
            {cast.map((id, i) => (
              <Animated.View key={id} entering={ZoomIn.delay(i * 120).springify().damping(10)}>
                <Character id={id} expression="cheer" size={58} tier="beyond" still />
              </Animated.View>
            ))}
          </Animated.View>
        ) : null}
        {step >= 3 ? (
          <Animated.View entering={ZoomIn.springify()} style={[styles.titleCard, { borderColor: withAlpha(t.secondary, 0.8) }]}>
            <Icon name="trophy" size={22} color={palette.gold} />
            <View>
              <AppText variant="label" color={palette.textDim}>Ultimate title</AppText>
              <AppText variant="title" color={palette.gold}>One Human Limit</AppText>
            </View>
          </Animated.View>
        ) : null}
        {step >= 4 ? (
          <Animated.View entering={FadeInUp} style={{ alignItems: 'center', gap: 12 }}>
            <AppText variant="body" color={palette.textDim} align="center" style={{ maxWidth: 400 }}>
              {plural(stats.reactions, 'reaction')}. {plural(stats.runs, 'run')}.{stats.bestMs !== null ? ` A best of ${Math.round(stats.bestMs)} ms.` : ''} Every cast member was cheering for you. Thank you for playing Millis.
            </AppText>
            <Button label="Take a bow" icon="star" variant="gold" size="lg" onPress={onDone} />
          </Animated.View>
        ) : null}
      </ScrollView>
    </Scrim>
  );
}

const styles = StyleSheet.create({
  nextIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  titleCard: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1.5, backgroundColor: 'rgba(20,14,40,0.8)' },
});

export const CAST_NAME = (id: CastId) => CAST[id].name;
