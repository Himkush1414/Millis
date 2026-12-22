/**
 * The play screen: runs a continuous stream of levels from a checkpoint.
 *
 * Step flow (see src/engine/run.ts for the pure state machine):
 *   intro|countdown|flash → play → clear → [cinematic] → [breather | milestone] → [stinger] → next level
 *   play → fail → (revive → countdown → play) | try again | menu
 */
import { useKeepScreenOn } from '@/hooks/useKeepScreenOn';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { withTiming } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { CAST } from '@/characters/cast';
import { pickLine } from '@/characters/director';
import type { Situation } from '@/characters/dialogue';
import { clampLevel, targetFor } from '@/engine/difficulty';
import { isCheckpoint, retryLevelFor, unlockedCheckpoints, type CastId } from '@/engine/progress';
import { attemptSeed, hashSeed } from '@/engine/rng';
import { canRevive, createRun, runReducer, type RunAction, type RunState } from '@/engine/run';
import { hasBreatherAfter, isTierEntry, milestoneAfter, tierFor } from '@/engine/tiers';
import { average } from '@/engine/timing';
import { GameHost } from '@/games/kit/GameHost';
import { gameForLevel } from '@/games/registry';
import { Hud, RuleChip } from '@/play/Hud';
import { BeyondHumanCinematic, Breather, FailPanel, Milestone, TierStinger, UltimateCinematic } from '@/play/Moments';
import { Cameo, ClearBanner, Countdown, IntroCard, NextFlash, PauseMenu, Toasts, type ToastItem } from '@/play/Overlays';
import { playLayout } from '@/stage/layout';
import { nextAttempt, onFail, onLevelClear, onLevelStart, onReaction, onRunEnd, onRunStart, spendKeyForRevive } from '@/store/actions';
import { getSave, useSave } from '@/store/store';
import { palette, tierThemes } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { TierThemeContext } from '@/ui/ThemeContext';

type Step =
  | 'intro' | 'countdown' | 'flash' | 'play' | 'clear' | 'breather' | 'milestone' | 'stinger'
  | 'cinematic30' | 'cinematic50' | 'fail' | 'reviveCount';

/** Full-screen moments: the game layer is hidden under these so its text never shows through. */
const COVERING_STEPS: ReadonlySet<Step> = new Set<Step>(['breather', 'milestone', 'stinger', 'cinematic30', 'cinematic50', 'fail']);

interface Talk {
  speaker: keyof typeof CAST;
  text: string;
  expression: 'idle' | 'cheer' | 'wow' | 'hype' | 'sad' | 'determined';
}

const targetOf = (level: number) => targetFor(level, gameForLevel(level).targetScale ?? 1);

export default function Play() {
  useKeepScreenOn();
  const params = useLocalSearchParams<{ start?: string }>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const settings = useSave((s) => s.settings);
  const keys = useSave((s) => s.progress.keys);

  const requested = clampLevel(Number(params.start ?? 1) || 1);
  const allowed = __DEV__ || isCheckpoint(requested) ? requested : 1;
  const firstLevel = Math.min(allowed, __DEV__ ? 50 : Math.max(...unlockedCheckpoints(getSave().progress.highestReached)));

  const [run, setRun] = useState<RunState>(() => createRun(firstLevel, targetOf(firstLevel)));
  const runRef = useRef(run);
  runRef.current = run;
  const dispatch = useCallback((a: RunAction) => setRun((r) => runReducer(r, a)), []);

  const [step, setStep] = useState<Step>('intro');
  const [paused, setPaused] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [seed, setSeed] = useState(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [cameo, setCameo] = useState<Talk | null>(null);
  const [talk, setTalk] = useState<Talk | null>(null);
  const [justRevived, setJustRevived] = useState(false);
  const stingerNext = useRef<() => void>(() => undefined);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const runStart = useRef(Date.now());
  const toastId = useRef(1);

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const level = run.level;
  const def = gameForLevel(level);
  const tier = tierFor(level);
  const theme = tierThemes[tier.id];
  const layout = playLayout(width, height, insets);

  const toast = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = toastId.current++;
    // at most two toasts at once so the stage stays readable
    setToasts((l) => [...l.slice(-1), { ...t, id }]);
    later(2300, () => setToasts((l) => l.filter((x) => x.id !== id)));
  }, [later]);

  const say = useCallback((situation: Situation, lvl: number, vars?: Record<string, string | number | undefined>, prefer?: keyof typeof CAST): Talk => {
    const unlocked = getSave().progress.unlockedCast;
    const p = pickLine(situation, { level: lvl, unlocked, seed: hashSeed(situation, lvl, Date.now() % 9973), vars, prefer });
    return { speaker: p.speaker, text: p.text, expression: p.line.expression };
  }, []);

  // ── entering a level ──
  const enterLevel = useCallback((lvl: number, mode: 'intro' | 'countdown' | 'flash') => {
    const g = gameForLevel(lvl);
    const attempt = nextAttempt(lvl);
    setSeed(attemptSeed(lvl, attempt));
    const ev = onLevelStart(lvl, g.id);
    setJustRevived(false);
    const t = tierFor(lvl);
    Audio.music(tierThemes[t.id].music, t.id === 'legendary' || t.id === 'beyond');
    if (ev.keyAwarded) {
      later(500, () => {
        Audio.play('key_earned');
        toast({ icon: 'key', text: `Key earned for reaching level ${lvl}!`, color: palette.gold });
      });
    }
    if (ev.newCheckpoint && lvl > 1) later(900, () => toast({ icon: 'flag', text: `Checkpoint unlocked · Level ${lvl}`, color: tierThemes[t.id].primary }));
    if (ev.newCast.length) {
      const first = ev.newCast[0] as CastId;
      later(1300, () => {
        Audio.play('unlock_character');
        const names = ev.newCast.map((id) => CAST[id].name).join(', ');
        toast({ icon: 'sparkle', text: ev.newCast.length > 1 ? `New friends · ${names}` : `New friend · ${names}`, color: CAST[first].colors.glow });
      });
    }
    setStep(mode);
    if (mode === 'flash') {
      Audio.play('beast_flash');
      const c = say('cameo', lvl);
      setCameo(c);
      later(3400, () => setCameo(null));
      later(1600, () => {
        dispatch({ type: 'begin' });
        setStep('play');
      });
    }
  }, [dispatch, later, say, toast]);

  // First level of the run.
  useEffect(() => {
    onRunStart();
    runStart.current = Date.now();
    enterLevel(firstLevel, 'intro');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── moving on after a clear ──
  const goNext = useCallback((cleared: number) => {
    const next = cleared + 1;
    dispatch({ type: 'advance', target: targetOf(next) });
    const mode = tierFor(next).breather ? 'countdown' : 'flash';
    if (isTierEntry(next)) {
      const situation: Situation = tierFor(next).id === 'beast' ? 'beast' : tierFor(next).id === 'legendary' ? 'legendary' : tierFor(next).id === 'beyond' ? 'beyond' : 'cheer';
      const prefer: CastId = situation === 'beast' ? 'kaboom' : situation === 'legendary' ? 'nyx' : situation === 'beyond' ? 'prism' : 'volta';
      const unlockedNow = [...getSave().progress.unlockedCast, prefer];
      const p = pickLine(situation, { level: next, unlocked: unlockedNow, prefer, seed: next });
      setTalk({ speaker: p.speaker, text: p.text, expression: p.line.expression });
      stingerNext.current = () => enterLevel(next, mode);
      setStep('stinger');
    } else {
      enterLevel(next, mode);
    }
  }, [dispatch, enterLevel]);

  const proceedFromClear = useCallback((cleared: number) => {
    const ms = milestoneAfter(cleared);
    const r = runRef.current;
    const avg = average(r.levelRts);
    if (hasBreatherAfter(cleared)) {
      const situation: Situation = ms !== 'none' ? 'milestone' : avg !== null && avg < 300 ? 'fast' : 'cheer';
      const t = say(situation, cleared, { ms: avg !== null ? Math.round(avg) : undefined, game: gameForLevel(cleared + 1).title });
      setTalk(t);
      setStep('breather');
    } else if (ms === 'minor' || ms === 'major') {
      setTalk(say('milestone', cleared));
      setStep('milestone');
    } else {
      goNext(cleared);
    }
  }, [goNext, say]);

  // ── reacting to run phase changes ──
  useEffect(() => {
    if (run.phase === 'cleared' && step === 'play') {
      setStep('clear');
      onLevelClear(run.level, def.id);
      Audio.play('level_complete');
      haptic('clear');
      const cleared = run.level;
      later(1500, () => {
        if (cleared === 50) setStep('cinematic50');
        else if (cleared === 30) setStep('cinematic30');
        else proceedFromClear(cleared);
      });
    }
  }, [run.phase, run.level, step, def.id, later, proceedFromClear]);

  // ── game callbacks ──
  const handleSuccess = useCallback((rt: number | undefined) => {
    dispatch({ type: 'success', rt });
    const { newBest } = onReaction(def.id, rt);
    if (newBest && rt !== undefined) {
      Audio.play('new_best', 0.7);
      toast({ icon: 'star', text: `New personal best · ${Math.round(rt)} ms`, color: palette.gold });
    }
  }, [def.id, dispatch, toast]);

  const handleFail = useCallback((reason: string, lateByMs?: number) => {
    dispatch({ type: 'fail', fail: { reason, lateByMs } });
    const { newCast } = onFail(reason);
    later(850, () => {
      Audio.play('level_fail');
      const first = newCast.includes('glitch');
      setTalk(first ? say('firstFail', runRef.current.level, undefined, 'glitch') : say('fail', runRef.current.level));
      setStep('fail');
    });
  }, [dispatch, later, say]);

  // ── pause handling ──
  const pause = useCallback(() => {
    if (step === 'play' && !paused) {
      setPaused(true);
      Audio.play('ui_close');
    }
  }, [step, paused]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') pause();
    });
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'play') {
        pause();
        return true;
      }
      return false;
    });
    return () => {
      sub.remove();
      back.remove();
    };
  }, [pause, step]);

  const endRun = useCallback(() => {
    onRunEnd(runRef.current.levelsCleared, Date.now() - runStart.current);
  }, []);

  const quit = useCallback(() => {
    endRun();
    Audio.music('menu');
    router.replace('/menu');
  }, [endRun]);

  const retry = useCallback(() => {
    endRun();
    const lvl = retryLevelFor(runRef.current.level);
    const fresh = createRun(lvl, targetOf(lvl));
    setRun({ ...fresh, mountKey: runRef.current.mountKey + 1 });
    setPaused(false);
    setResuming(false);
    onRunStart();
    runStart.current = Date.now();
    const t = say('retry', lvl);
    setCameo(t);
    later(3000, () => setCameo(null));
    enterLevel(lvl, 'intro');
  }, [endRun, enterLevel, later, say]);

  const revive = useCallback(() => {
    if (!canRevive(runRef.current, getSave().progress.keys)) return;
    if (!spendKeyForRevive()) return;
    Audio.play('revive');
    haptic('heavy');
    dispatch({ type: 'revive' });
    setJustRevived(true);
    const t = say('revive', runRef.current.level);
    setCameo(t);
    later(3200, () => setCameo(null));
    setStep('reviveCount');
  }, [dispatch, later, say]);

  const running = step === 'play' && !paused && !resuming;
  const avgMs = useMemo(() => average(run.levelRts), [run.levelRts]);
  const bestMs = run.levelRts.length ? Math.min(...run.levelRts) : null;
  const needsSoundWarning = !!def.needsSound && Audio.isMuted() && !settings.visualSoundCues;
  const nextDef = gameForLevel(Math.min(50, level + 1));
  const covered = COVERING_STEPS.has(step);
  const gameLayerStyle = useAnimatedStyle(() => ({ opacity: withTiming(covered ? 0 : 1, { duration: covered ? 160 : 220 }) }));

  return (
    <TierThemeContext.Provider value={theme}>
      <View style={styles.root}>
        <Background theme={theme} intensity={0.55} />

        <Animated.View pointerEvents={covered ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, gameLayerStyle]}>
          <View style={{ position: 'absolute', left: layout.stageX, top: layout.stageY, width: layout.fit.width, height: layout.fit.height }}>
            <View style={[StyleSheet.absoluteFill, styles.stageFrame, { borderColor: 'rgba(255,255,255,0.07)' }]} />
            <GameHost
              key={`${level}-${seed}-${run.mountKey}`}
              def={def}
              level={level}
              seed={seed}
              target={run.target}
              progressStart={run.progress}
              running={running}
              revived={justRevived}
              scale={layout.fit.scale}
              reduceMotion={settings.reduceMotion}
              reduceFlashing={settings.reduceFlashing}
              visualSoundCues={settings.visualSoundCues}
              onSuccess={handleSuccess}
              onFail={handleFail}
            />
          </View>

          <View style={[styles.hudWrap, { left: insets.left, right: insets.right }]}>
            <Hud level={level} tier={tier} theme={theme} def={def} progress={run.progress} target={run.target} onPause={pause} height={layout.hudTop} top={insets.top} />
          </View>
          <RuleChip text={def.rule} theme={theme} bottom={insets.bottom + 6} />
        </Animated.View>

        {step === 'intro' ? (
          <IntroCard level={level} def={def} tier={tier} theme={theme} needsSoundWarning={needsSoundWarning} onReady={() => setStep('countdown')} />
        ) : null}
        {step === 'countdown' ? (
          <Countdown theme={theme} label={def.title} onDone={() => { dispatch({ type: 'begin' }); setStep('play'); }} />
        ) : null}
        {step === 'flash' ? <NextFlash level={level} def={def} theme={theme} reduceFlashing={settings.reduceFlashing} /> : null}
        {resuming ? <Countdown theme={theme} label="Resuming" onDone={() => setResuming(false)} /> : null}
        {step === 'reviveCount' ? (
          <Countdown theme={theme} label="Revived — progress kept" onDone={() => { dispatch({ type: 'resume' }); setStep('play'); }} />
        ) : null}
        {step === 'clear' ? <ClearBanner theme={theme} avgMs={avgMs} showComparison={settings.showRtComparison} /> : null}

        {step === 'breather' && talk ? (
          <Breather
            cleared={level}
            next={level + 1}
            nextDef={nextDef}
            tier={tier}
            nextTier={tierFor(level + 1)}
            theme={theme}
            speaker={talk.speaker}
            line={talk.text}
            expression={talk.expression}
            avgMs={avgMs}
            bestMs={bestMs}
            showComparison={settings.showRtComparison}
            milestone={milestoneAfter(level) !== 'none'}
            reduceMotion={settings.reduceMotion}
            onReady={() => goNext(level)}
          />
        ) : null}
        {step === 'milestone' && talk ? (
          <Milestone
            level={level}
            theme={theme}
            tier={tier}
            speaker={talk.speaker}
            line={talk.text}
            expression={talk.expression}
            major={milestoneAfter(level) === 'major'}
            checkpoint={isCheckpoint(level)}
            reduceMotion={settings.reduceMotion}
            onDone={() => goNext(level)}
          />
        ) : null}
        {step === 'stinger' && talk ? (
          <TierStinger tier={tierFor(level)} speaker={talk.speaker} line={talk.text} expression={talk.expression} reduceFlashing={settings.reduceFlashing} onDone={() => stingerNext.current()} />
        ) : null}
        {step === 'cinematic30' ? (
          <BeyondHumanCinematic reduceMotion={settings.reduceMotion} bestMs={getSave().stats.bestRt} onDone={() => goNext(30)} />
        ) : null}
        {step === 'cinematic50' ? (
          <UltimateCinematic
            reduceMotion={settings.reduceMotion}
            stats={{ bestMs: getSave().stats.bestRt, reactions: getSave().stats.reactions, runs: getSave().stats.runs }}
            onDone={quit}
          />
        ) : null}
        {step === 'fail' && talk ? (
          <FailPanel
            level={level}
            reason={run.fail?.reason ?? 'Mistake'}
            lateByMs={run.fail?.lateByMs}
            progress={run.progress}
            target={run.target}
            speaker={talk.speaker}
            line={talk.text}
            expression={talk.expression}
            keys={keys}
            canRevive={canRevive(run, keys)}
            revived={run.revived}
            retryLevel={retryLevelFor(level)}
            theme={theme}
            tier={tier}
            onRevive={revive}
            onRetry={retry}
            onShop={() => router.push('/shop')}
            onMenu={quit}
          />
        ) : null}
        {paused ? (
          <PauseMenu
            theme={theme}
            level={level}
            onResume={() => {
              setPaused(false);
              setResuming(true);
            }}
            onQuit={quit}
          />
        ) : null}

        {cameo ? <Cameo speaker={cameo.speaker} text={cameo.text} expression={cameo.expression} tier={tier.id} bottom={layout.hudBottom + 8} /> : null}
        <Toasts items={toasts} top={layout.hudTop + 6} />
      </View>
    </TierThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ink, overflow: 'hidden' },
  hudWrap: { position: 'absolute', top: 0 },
  stageFrame: { borderRadius: 18, borderWidth: 1, backgroundColor: 'rgba(0,0,0,0.22)' },
});
