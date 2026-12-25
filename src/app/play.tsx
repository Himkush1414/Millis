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
import { AppState, BackHandler, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { withTiming } from 'react-native-reanimated';
import { MOTION } from '@/anim/motion';
import { useAnimatedStyle } from '@/anim/worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Audio } from '@/audio';
import { haptic } from '@/audio/haptics';
import { CAST } from '@/characters/cast';
import { pickLine } from '@/characters/director';
import type { Situation } from '@/characters/dialogue';
import { storyBeat, type Beat } from '@/characters/story';
import { clampLevel, sparesFor, targetFor } from '@/engine/difficulty';
import { canStartAt, isCheckpoint, retryLevelFor, type CastId } from '@/engine/progress';
import { attemptSeed, hashSeed } from '@/engine/rng';
import { canRevive, createRun, runReducer, type RunAction, type RunState } from '@/engine/run';
import { hasBreatherAfter, isTierEntry, milestoneAfter, tierFor } from '@/engine/tiers';
import { average } from '@/engine/timing';
import { Corners } from '@/fx/Light';
import { currentStreak, GameHost, resetStreak, SLIP_MS } from '@/games/kit/GameHost';
import { gameForLevel } from '@/games/registry';
import { SceneView } from '@/games/scenes';
import { Hud } from '@/play/Hud';
import { BeyondHumanCinematic, Breather, FailPanel, Milestone, TierStinger, UltimateCinematic, type Talk } from '@/play/Moments';
import { ClearBanner, Countdown, FIRST_COUNT_MS, IntroCard, NextFlash, PauseMenu, SlipNote, Toasts, VerbPop } from '@/play/Overlays';
import { backAction, canPause, needsCountdown, type Step } from '@/play/interrupt';
import { dropToast, pushToast, type ToastItem } from '@/play/toastQueue';
import { placeGame, playLayout } from '@/stage/layout';
import { nextAttempt, onFail, onLevelClear, onLevelReached, onLevelStart, onReaction, onRunEnd, onRunStart, spendKeyForRevive, type LevelStartEvents } from '@/store/actions';
import { getSave, useSave, useSaveProblem } from '@/store/store';
import { palette, tierThemes } from '@/theme/tokens';
import { Background } from '@/ui/Background';
import { TierThemeContext } from '@/ui/ThemeContext';

/** Full-screen moments: the game layer is hidden under these so its text never shows through. */
const COVERING_STEPS: ReadonlySet<Step> = new Set<Step>(['breather', 'milestone', 'stinger', 'cinematic30', 'cinematic50', 'fail']);

/** Steps where a toast may show. Never during play or the moments just before it. */
const TOAST_STEPS: ReadonlySet<Step> = new Set<Step>(['intro', 'clear', 'breather', 'milestone', 'fail']);

/** The HUD belongs to play. Cards that already name the game, and toasts, get the top to themselves. */
const HUD_STEPS: ReadonlySet<Step> = new Set<Step>(['countdown', 'play', 'reviveCount']);

/** After a miss: long enough to see what happened, short enough to go again at once. */
const FAIL_MS = 650;

const targetOf = (level: number) => targetFor(level, gameForLevel(level).targetScale ?? 1);

export default function Play() {
  useKeepScreenOn();
  const params = useLocalSearchParams<{ start?: string; first?: string }>();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const settings = useSave((s) => s.settings);
  const keys = useSave((s) => s.progress.keys);

  const requested = clampLevel(Number(params.start ?? 1) || 1);
  const firstLevel = __DEV__ || canStartAt(requested, getSave().progress.highestReached) ? requested : 1;

  const [run, setRun] = useState<RunState>(() => createRun(firstLevel, targetOf(firstLevel)));
  const runRef = useRef(run);
  runRef.current = run;
  const dispatch = useCallback((a: RunAction) => setRun((r) => runReducer(r, a)), []);

  // The very first level needs no card: the countdown carries its name and rule.
  const opening = params.first === '1' ? 'countdown' : 'intro';
  const [step, setStep] = useState<Step>(opening);
  const [paused, setPaused] = useState(false);
  const [resuming, setResuming] = useState(false);
  const [seed, setSeed] = useState(0);
  const [toasts, setToasts] = useState<readonly ToastItem[]>([]);
  const [talk, setTalk] = useState<Talk | null>(null);
  const [streak, setStreak] = useState(0);
  const [justRevived, setJustRevived] = useState(false);
  const [slip, setSlip] = useState<{ reason: string; n: number } | null>(null);
  /** How often this level was played before. The first two times leave longer to read the rule. */
  const [tries, setTries] = useState(0);
  const learning = tries < 2;
  const [newBest, setNewBest] = useState<number | null>(null);
  const beat = useRef<Beat | null>(null);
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
  const place = placeGame(layout, def.tall);

  const toast = useCallback((t: Omit<ToastItem, 'id'>) => setToasts((l) => pushToast(l, { ...t, id: toastId.current++ })), []);
  const toastDone = useCallback((id: number) => setToasts((l) => dropToast(l, id)), []);

  // Losing progress silently would be the worst surprise of all.
  const unsaved = useSaveProblem();
  useEffect(() => {
    if (unsaved) toast({ icon: 'warn', text: 'Progress is not being saved right now.', color: '#FF9C8A' });
  }, [unsaved, toast]);

  /** Tells the player what reaching a level gave them, in as few toasts as possible. */
  const announce = useCallback((ev: LevelStartEvents, lvl: number) => {
    if (ev.keyAwarded) {
      later(400, () => Audio.play('key_earned'));
      toast({ icon: 'key', text: `Level ${lvl} saved. You got a key!`, color: palette.gold });
    } else if (ev.newCheckpoint && lvl > 1) {
      later(400, () => Audio.play('checkpoint'));
      toast({ icon: 'flag', text: `Checkpoint: level ${lvl}`, color: palette.gold });
    }
    if (ev.newCast.length) later(ev.keyAwarded || ev.newCheckpoint ? 1600 : 400, () => Audio.play('unlock_character'));
    for (const id of ev.newCast) toast({ icon: 'cast', text: `${CAST[id].name} joined the cast`, color: CAST[id].colors.glow });
  }, [later, toast]);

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
    setTries(attempt);
    const ev = onLevelStart(lvl, g.id);
    setJustRevived(false);
    const t = tierFor(lvl);
    Audio.music(tierThemes[t.id].music, t.id === 'legendary' || t.id === 'beyond');
    announce(ev, lvl);
    setNewBest(null);
    setSlip(null);
    setStep(mode);
    if (mode === 'flash') {
      Audio.play('beast_flash');
    }
  }, [announce]);

  // First level of the run.
  useEffect(() => {
    onRunStart();
    resetStreak();
    runStart.current = Date.now();
    enterLevel(firstLevel, opening);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── moving on after a clear ──
  const goNext = useCallback((cleared: number) => {
    const next = cleared + 1;
    dispatch({ type: 'advance', target: targetOf(next) });
    const mode = tierFor(next).breather ? 'countdown' : 'flash';
    if (isTierEntry(next)) {
      const situation: Situation = tierFor(next).id === 'beast' ? 'beast' : tierFor(next).id === 'legendary' ? 'legendary' : tierFor(next).id === 'beyond' ? 'beyond' : 'rising';
      const prefer: CastId = situation === 'beast' ? 'surge' : situation === 'legendary' || situation === 'beyond' ? 'zenith' : 'milli';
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
      const run5 = currentStreak();
      const situation: Situation = ms !== 'none' ? 'milestone' : run5 >= 15 && cleared % 2 === 0 ? 'streak' : avg !== null && avg < 300 ? 'fast' : 'cheer';
      const t = say(situation, cleared, { streak: run5, ms: avg !== null ? Math.round(avg) : undefined, game: gameForLevel(cleared + 1).title });
      setTalk(beat.current ?? t);
      setStep('breather');
    } else if (ms === 'minor' || ms === 'major') {
      setTalk(beat.current ?? say('milestone', cleared));
      setStep('milestone');
    } else {
      goNext(cleared);
    }
  }, [goNext, say]);

  // ── reacting to run phase changes ──
  useEffect(() => {
    if (run.phase === 'cleared' && step === 'play') {
      setStep('clear');
      beat.current = storyBeat(run.level, getSave().progress.highestCleared < run.level);
      onLevelClear(run.level, def.id);
      if (run.level < 50) announce(onLevelReached(run.level + 1), run.level + 1);
      Audio.play('level_complete');
      if (newBest !== null) later(700, () => Audio.play('new_best', 0.7));
      haptic('clear');
      const cleared = run.level;
      later(1500, () => {
        if (cleared === 50) setStep('cinematic50');
        else if (cleared === 30) setStep('cinematic30');
        else proceedFromClear(cleared);
      });
    }
  }, [run.phase, run.level, step, def.id, newBest, announce, later, proceedFromClear]);

  // ── game callbacks ──
  const handleSuccess = useCallback((rt: number | undefined) => {
    setStreak(currentStreak());
    dispatch({ type: 'success', rt });
    // A new best waits for the clear banner: nothing may interrupt play.
    if (onReaction(def.id, rt).newBest && rt !== undefined) setNewBest(rt);
  }, [def.id, dispatch]);

  const handleFail = useCallback((reason: string, lateByMs?: number) => {
    dispatch({ type: 'fail', fail: { reason, lateByMs } });
    setStreak(0);
    const first = getSave().stats.mistakes === 0;
    onFail(reason);
    const r = runRef.current;
    const close = r.target - r.progress <= 3 && r.progress > 0;
    setTalk(say(first ? 'firstFail' : close ? 'nearly' : 'fail', r.level));
    later(FAIL_MS, () => {
      Audio.play('level_fail');
      setStep('fail');
    });
  }, [dispatch, later, say]);

  const handleSlip = useCallback((reason: string) => {
    dispatch({ type: 'slip' });
    setStreak(0);
    setSlip({ reason, n: runRef.current.slips + 1 });
  }, [dispatch]);

  useEffect(() => {
    Audio.preload(['level_start', 'level_complete', 'level_fail', 'revive', 'key_earned', 'checkpoint', 'unlock_character']);
  }, []);

  // ── pause handling ──
  const pause = useCallback(() => {
    // Between the last hit and the next card nothing is running, so there is nothing to pause.
    if (!canPause(step) || paused || (step === 'play' && runRef.current.phase !== 'playing')) return;
    setPaused(true);
    setResuming(false);
    setSlip(null); // or an old note would come back with the game
    Audio.play('ui_close');
  }, [step, paused]);
  const resume = useCallback(() => {
    setPaused(false);
    if (needsCountdown(step)) setResuming(true);
  }, [step]);
  // The app may already be in the background when a step begins.
  useEffect(() => {
    if (AppState.currentState === 'background') pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') pause();
    });
    return () => sub.remove();
  }, [pause]);

  const endRun = useCallback(() => {
    onRunEnd(runRef.current.levelsCleared, Date.now() - runStart.current);
  }, []);

  const quit = useCallback(() => {
    endRun();
    Audio.music('menu');
    router.replace('/menu');
  }, [endRun]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      const action = backAction(step, paused);
      if (action === 'resume') resume();
      else if (action === 'pause') pause();
      else if (action === 'quit') quit();
      return true;
    });
    return () => back.remove();
  }, [step, paused, pause, resume, quit]);

  const retry = useCallback(() => {
    endRun();
    const lvl = retryLevelFor(runRef.current.level);
    const fresh = createRun(lvl, targetOf(lvl));
    setRun({ ...fresh, mountKey: runRef.current.mountKey + 1 });
    setPaused(false);
    setResuming(false);
    onRunStart();
    resetStreak();
    setStreak(0);
    runStart.current = Date.now();
    // You just asked to go again, so no card stands in the way. A game played by ear still warns.
    enterLevel(lvl, gameForLevel(lvl).needsSound && Audio.isMuted() ? 'intro' : 'countdown');
  }, [endRun, enterLevel]);

  const revive = useCallback(() => {
    if (!canRevive(runRef.current, getSave().progress.keys)) return;
    if (!spendKeyForRevive()) return;
    Audio.play('revive');
    haptic('streak');
    dispatch({ type: 'revive' });
    setJustRevived(true);
    setStep('reviveCount');
  }, [dispatch]);

  const running = step === 'play' && !paused && !resuming;
  const avgMs = useMemo(() => average(run.levelRts), [run.levelRts]);
  const needsSoundWarning = !!def.needsSound && Audio.isMuted() && !settings.visualSoundCues;
  const nextDef = gameForLevel(Math.min(50, level + 1));
  const covered = COVERING_STEPS.has(step);
  const tierVisible = covered || run.phase === 'cleared' || run.phase === 'failed';
  const coverMs = covered ? MOTION.exitMs : MOTION.enterMs; // numbers, not MOTION itself: see src/anim/worklets.ts
  const gameLayerStyle = useAnimatedStyle(() => ({ opacity: withTiming(covered ? 0 : 1, { duration: coverMs }) }));

  // A cleared game leaves the stage, so its labels never stand behind your time. Its world stays.
  const pieces = step === 'clear' ? 0 : 1;
  const piecesMs = MOTION.enterMs;
  const piecesStyle = useAnimatedStyle(() => ({ opacity: withTiming(pieces, { duration: piecesMs }) }));

  const hud = HUD_STEPS.has(step);
  const hudMs = hud ? MOTION.enterMs : MOTION.exitMs;
  const hudStyle = useAnimatedStyle(() => ({ opacity: withTiming(hud ? 1 : 0, { duration: hudMs }) }));

  return (
    <TierThemeContext.Provider value={theme}>
      <View style={styles.root}>
        {/* Only drawn when it can be seen: two full-screen paintings would double the fill cost. */}
        {tierVisible ? <Background theme={theme} dim={step === 'stinger' ? 0 : 0.3} /> : null}

        <Animated.View pointerEvents={covered ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, gameLayerStyle]}>
          <SceneView id={def.id} width={width} height={height} stageX={place.x} stageY={place.y + place.sceneDrop * place.scale} scale={place.scale} />
          {/* Quiet corners: depth, and the eye stays on the play. */}
          <Corners color={palette.ink} strength={0.36} />
          {/* The whole screen under the HUD takes touches, not only the stage. */}
          <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: layout.hudTop, bottom: 0 }, piecesStyle]}>
            <GameHost
              key={`${level}-${seed}-${run.mountKey}`}
              def={def}
              level={level}
              seed={seed}
              target={run.target}
              progressStart={run.progress}
              running={running}
              revived={justRevived}
              scale={place.scale}
              frame={{ width, height: height - layout.hudTop, x: place.x, y: place.y - layout.hudTop }}
              extra={place.extra}
              reduceMotion={settings.reduceMotion}
              reduceFlashing={settings.reduceFlashing}
              visualSoundCues={settings.visualSoundCues}
              onSuccess={handleSuccess}
              onFail={handleFail}
              onSlip={handleSlip}
              spares={sparesFor(level) - run.slips}
            />
          </Animated.View>

          <Animated.View pointerEvents={hud ? 'box-none' : 'none'} style={[StyleSheet.absoluteFill, hudStyle]}>
            <Hud level={level} theme={theme} def={def} progress={run.progress} target={run.target} streak={streak} spares={sparesFor(level)} spent={run.slips} onPause={pause} height={layout.hudTop} />
          </Animated.View>
        </Animated.View>

        {step === 'intro' ? (
          <IntroCard level={level} def={def} tier={tier} theme={theme} needsSoundWarning={needsSoundWarning} onReady={() => setStep('countdown')} />
        ) : null}
        {step === 'countdown' && !paused ? (
          <Countdown label={def.title} rule={def.rule} learn={learning ? def : undefined} stepMs={learning ? FIRST_COUNT_MS : undefined} onDone={() => { dispatch({ type: 'begin' }); setStep('play'); }} />
        ) : null}
        {step === 'flash' && !paused ? (
          <NextFlash level={level} def={def} theme={theme} reduceFlashing={settings.reduceFlashing} first={learning} onDone={() => { dispatch({ type: 'begin' }); setStep('play'); }} />
        ) : null}
        {step === 'play' && run.phase === 'playing' && !justRevived ? <VerbPop key={`v${level}-${seed}-${run.mountKey}`} verb={def.verb} /> : null}
        {step === 'play' && run.phase === 'playing' && slip && running ? <SlipNote key={slip.n} reason={slip.reason} rule={def.rule} left={sparesFor(level) - run.slips} ms={SLIP_MS} /> : null}
        {resuming ? <Countdown label="Get ready" onDone={() => setResuming(false)} /> : null}
        {step === 'reviveCount' && !paused ? (
          <Countdown label="You're back in" onDone={() => { dispatch({ type: 'resume' }); setStep('play'); }} />
        ) : null}
        {step === 'clear' ? <ClearBanner level={level} theme={theme} avgMs={avgMs} bestMs={newBest} showComparison={settings.showRtComparison} /> : null}

        {step === 'breather' && talk && !paused ? (
          <Breather
            cleared={level}
            next={level + 1}
            nextDef={nextDef}
            tier={tier}
            nextTier={tierFor(level + 1)}
            theme={theme}
            talk={talk}
            avgMs={avgMs}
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
            talk={talk}
            major={milestoneAfter(level) === 'major'}
            checkpoint={isCheckpoint(level)}
            reduceMotion={settings.reduceMotion}
            onDone={() => goNext(level)}
          />
        ) : null}
        {step === 'stinger' && talk ? (
          <TierStinger tier={tierFor(level)} talk={talk} reduceFlashing={settings.reduceFlashing} onDone={() => stingerNext.current()} />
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
        {step === 'fail' ? (
          <FailPanel
            level={level}
            def={def}
            talk={talk}
            progress={run.progress}
            target={run.target}
            reason={run.fail?.reason ?? 'Missed'}
            lateByMs={run.fail?.lateByMs}
            tip={tries > 0 ? def.hint : undefined}
            avgMs={avgMs}
            keys={keys}
            canRevive={canRevive(run, keys)}
            retryLevel={retryLevelFor(level)}
            onRevive={revive}
            onRetry={retry}
            onMenu={quit}
          />
        ) : null}
        {paused ? (
          <PauseMenu
            theme={theme}
            level={level}
            title={def.title}
            rule={def.rule}
            progress={run.progress}
            target={run.target}
            onResume={resume}
            onQuit={quit}
            quitNote={`Next run starts at level ${retryLevelFor(getSave().progress.highestReached)}`}
          />
        ) : null}

        <Toasts items={toasts} hold={paused || !TOAST_STEPS.has(step)} onDone={toastDone} />
      </View>
    </TierThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  // A browser may scroll a 'hidden' box to a focused button and shift the whole game; 'clip' cannot scroll.
  root: { flex: 1, backgroundColor: palette.ink, overflow: Platform.OS === 'web' ? ('clip' as 'hidden') : 'hidden' },
});
