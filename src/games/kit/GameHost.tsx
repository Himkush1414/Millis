/**
 * GameHost mounts one mini-game on the scaled logical stage and gives it:
 *  - a paused-aware game clock (JS authority, mirrored to a shared value every frame),
 *  - a frame ticker and pointer events in stage units,
 *  - the GameApi (success / fail / sfx / rng / difficulty),
 *  - feedback FX (bursts, ms pop-ups, miss markers, shake).
 */
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useAnimatedStyle } from '@/anim/worklets';
import { Audio, inTune, type SoundName } from '@/audio';
import { SOUNDS } from '@/audio/manifest';
import { haptic } from '@/audio/haptics';
import { getDifficulty, windowFor } from '@/engine/difficulty';
import { createRng } from '@/engine/rng';
import { now as perfNow } from '@/engine/timing';
import { tierFor } from '@/engine/tiers';
import { palette, tierThemes } from '@/theme/tokens';
import { GameRuntimeContext } from './context';
import { FxLayer, gradeFor, reactionQuality, type FxHandle } from './Fx';
import { InputSurface, type RawPointer } from './InputSurface';
import { STAGE_H, STAGE_W, type GameApi, type GameDef, type GameRuntime, type Point, type Pointer, type PointerHandlers } from './types';

export interface GameHostProps {
  def: GameDef;
  level: number;
  seed: number;
  target: number;
  /** Progress already made (kept after a revive). */
  progressStart: number;
  /** True while the level is being played and not paused. */
  running: boolean;
  revived: boolean;
  scale: number;
  /** The touch area in pixels, and where the stage's corner sits in it. Defaults to the stage alone. */
  frame?: { width: number; height: number; x: number; y: number };
  /** Extra stage height on a tall screen (api.extra). */
  extra?: number;
  reduceMotion: boolean;
  reduceFlashing: boolean;
  visualSoundCues: boolean;
  onSuccess(rt: number | undefined, at?: Point): void;
  onFail(reason: string, lateByMs?: number, at?: Point): void;
}

/** Eight chimes up the scale: scripts/audio/ui.mjs. */
const RUNGS = Array.from({ length: 8 }, (_, i) => `streak_${i}` as SoundName);
const rung = (hits: number, target: number) => RUNGS[target < 2 ? 7 : Math.round((7 * (Math.min(hits, target) - 1)) / (target - 1))] as SoundName;

/**
 * The run's streak of successes. It lives across levels (a level clear keeps it) and resets
 * on any mistake. Sound pitch and intensity climb with it.
 */
let runStreak = 0;
export function resetStreak() {
  runStreak = 0;
}
export function currentStreak() {
  return runStreak;
}

function GameHostImpl(props: GameHostProps) {
  const { def, level, seed, target, scale, running } = props;
  const propsRef = useRef(props);
  propsRef.current = props;

  const clock = useSharedValue(0);
  const fx = useRef<FxHandle>(null);
  const shake = useSharedValue(0);

  // ── clock ──
  const timeRef = useRef({ base: perfNow(), pausedAt: perfNow() as number | null, pausedTotal: 0, last: 0 });
  const gameTimeAt = useCallback((perf: number) => {
    const tm = timeRef.current;
    const end = tm.pausedAt ?? perf;
    return Math.max(0, Math.min(perf, end) - tm.base - tm.pausedTotal);
  }, []);
  const gameNow = useCallback(() => gameTimeAt(perfNow()), [gameTimeAt]);

  const live = useRef(true);
  const progress = useRef(props.progressStart);
  const tickers = useRef(new Set<(t: number, dt: number) => void>());
  const pointers = useRef(new Set<PointerHandlers>());
  /** Fingers on the glass, and the ones the game has been told about. */
  const pressed = useRef(new Map<number, RawPointer>());
  const known = useRef(new Set<number>());

  const runtime: GameRuntime = useMemo(() => {
    const tier = tierFor(level);
    const theme = tierThemes[tier.id];
    const d = getDifficulty(level);
    const rng = createRng(seed);
    const soundName = (kind: string) => `g_${def.id}_${kind}` as SoundName;
    /** One good hit: burst, sound, haptic, then the score. `q` is 0 for the best, 1 for the edge. */
    const land = (at: Point | undefined, q: number | undefined, read?: string, rt?: number) => {
      if (!live.current) return;
      progress.current += 1;
      if (progress.current >= target) live.current = false;
      runStreak += 1;
      const n = runStreak;
      const grade = q === undefined ? undefined : gradeFor(q);
      if (at) fx.current?.burst(at, def.accent, grade === 'Blazing' || grade === 'Perfect' ? palette.white : theme.primary, read, grade);
      if (grade === 'Close') {
        Audio.play(soundName('ok'), 0.6);
        Audio.play('near_miss');
      } else {
        // A chime climbs the scale as the level fills up, so the last hit always lands on the
        // top note. The longer the streak, the louder it rings.
        Audio.play(soundName('ok'), 0.9);
        Audio.play(rung(progress.current, target), 0.45 + 0.55 * Math.min(1, n / 12));
        if (grade === 'Blazing') Audio.play('blazing');
      }
      haptic(n % 10 === 0 ? 'streak' : grade === 'Close' ? 'close' : 'hit');
      propsRef.current.onSuccess(rt, at);
    };
    const api: GameApi = {
      id: def.id,
      level,
      tier: tier.id,
      theme,
      d,
      rng,
      target,
      firstEventAt: propsRef.current.revived ? 1200 : 700,
      extra: propsRef.current.extra ?? 0,
      reduceMotion: propsRef.current.reduceMotion,
      reduceFlashing: propsRef.current.reduceFlashing,
      visualSoundCues: propsRef.current.visualSoundCues,
      window: (rtBase = def.rtBase) => windowFor(rtBase, level),
      gap: (base) => base * d.pace * (0.6 + 0.8 * rng.next()),
      success: (rt, at, close) => {
        const timed = rt !== undefined && rt > 0;
        const q = timed ? reactionQuality(rt, def.rtBase, windowFor(def.rtBase, level)) : undefined;
        land(at, close ? 1 : q, timed ? String(Math.round(rt)) : undefined, rt);
      },
      onTime: (err, tol, at) => land(at, Math.abs(err) / tol, `${err > 0 ? '+' : err < 0 ? '−' : ''}${Math.abs(err)}`),
      fail: (reason, at, lateByMs) => {
        if (!live.current) return;
        live.current = false;
        runStreak = 0;
        if (at) fx.current?.miss(at);
        fx.current?.flash();
        Audio.play(soundName('miss'));
        haptic('fail');
        if (!propsRef.current.reduceMotion) {
          // One short shake of the play field only: 180 ms, at most 6 px.
          shake.value = withSequence(withTiming(-6, { duration: 40 }), withTiming(5, { duration: 45 }), withTiming(-3, { duration: 45 }), withTiming(0, { duration: 50 }));
        }
        propsRef.current.onFail(reason, lateByMs, at);
      },
      sfx: (kind, gain = 1, rate = 1) => Audio.play(soundName(kind), gain, inTune(rate)),
      play: (name, gain = 1) => Audio.play(name, gain),
      haptic: (e) => haptic(e),
      now: gameNow,
      isActive: () => live.current && propsRef.current.running,
      progress: () => progress.current,
      callout: (text, tone = 'info') => fx.current?.callout(text, tone),
    };
    return {
      api,
      clock,
      addTicker: (fn) => {
        tickers.current.add(fn);
        return () => tickers.current.delete(fn);
      },
      addPointer: (h) => {
        pointers.current.add(h);
        return () => pointers.current.delete(h);
      },
    };
    // A new seed or level means a new mount (the parent changes the key), so this is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Preload this game's sounds.
  useEffect(() => {
    const own = ['cue', 'ok', 'miss'].map((k) => `g_${def.id}_${k}`).filter((n) => n in SOUNDS) as SoundName[];
    Audio.preload([...own, ...RUNGS, 'near_miss', 'blazing', ...(def.extraSounds ?? [])]);
  }, [def]);

  // ── pause / resume bookkeeping ──
  useEffect(() => {
    const tm = timeRef.current;
    if (running && tm.pausedAt !== null) {
      tm.pausedTotal += perfNow() - tm.pausedAt;
      tm.pausedAt = null;
    } else if (!running && tm.pausedAt === null) {
      tm.pausedAt = perfNow();
    }
  }, [running]);

  // ── frame loop ──
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = () => {
      const t = gameNow();
      const dt = Math.min(50, Math.max(0, t - timeRef.current.last));
      timeRef.current.last = t;
      clock.value = t;
      if (live.current) {
        for (const fn of Array.from(tickers.current)) {
          fn(t, dt);
          if (!live.current) break;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, gameNow, clock]);

  // ── input ──
  const dispatch = useCallback(
    (kind: 'down' | 'move' | 'up', raw: RawPointer) => {
      const { frame, scale: k } = propsRef.current;
      if (kind === 'up') pressed.current.delete(raw.id);
      else pressed.current.set(raw.id, raw);
      if (!propsRef.current.running || !live.current) return;
      if (kind === 'down') known.current.add(raw.id);
      if (kind === 'up') known.current.delete(raw.id);
      const p: Pointer = { id: raw.id, x: raw.x - (frame?.x ?? 0) / k, y: raw.y - (frame?.y ?? 0) / k, t: gameTimeAt(raw.perf) };
      for (const h of Array.from(pointers.current)) {
        h[kind]?.(p);
        if (!live.current) break;
      }
    },
    [gameTimeAt],
  );

  // A finger may lift or land while the clock stands still. When it starts again, tell the game
  // which fingers left. Games about holding also learn which ones are already down, so resting a
  // thumb during the countdown works. Nowhere else: there it would count as a tap.
  useEffect(() => {
    if (!running) return;
    const perf = perfNow();
    for (const id of Array.from(known.current)) if (!pressed.current.has(id)) dispatch('up', { id, x: -1, y: -1, perf });
    if (!def.inputs.every((i) => i === 'hold' || i === 'drag')) return;
    for (const raw of Array.from(pressed.current.values())) if (!known.current.has(raw.id)) dispatch('down', { ...raw, perf });
  }, [running, def, dispatch]);

  // Dev-only test hook (web): lets automated browser checks drive level flow without
  // hand-playing every game. Compiled out of production bundles via __DEV__.
  useEffect(() => {
    if (!__DEV__ || Platform.OS !== 'web') return;
    const g = globalThis as { __millis?: { win: () => void; lose: (reason?: string) => void } };
    g.__millis = {
      win: () => runtime.api.success(200, { x: STAGE_W / 2, y: STAGE_H / 2 }),
      lose: (reason = 'Too slow') => runtime.api.fail(reason, { x: STAGE_W / 2, y: STAGE_H / 2 }),
    };
    return () => {
      delete g.__millis;
    };
  }, [runtime]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const Game = def.Component;
  const { width: boxW, height: boxH, x: atX, y: atY } = props.frame ?? { width: STAGE_W * scale, height: STAGE_H * scale, x: 0, y: 0 };

  return (
    <GameRuntimeContext.Provider value={runtime}>
      <View style={{ width: boxW, height: boxH }}>
        <Animated.View style={[StyleSheet.absoluteFill, shakeStyle]} pointerEvents="none">
          <View
            style={{
              position: 'absolute',
              width: STAGE_W,
              height: STAGE_H,
              left: atX + (STAGE_W * scale - STAGE_W) / 2,
              top: atY + (STAGE_H * scale - STAGE_H) / 2,
              transform: [{ scale }],
            }}
          >
            <Game api={runtime.api} />
            <FxLayer ref={fx} reduceMotion={props.reduceMotion} reduceFlashing={props.reduceFlashing} kind={def.burst} accent={def.accent} />
          </View>
        </Animated.View>
        <InputSurface
          scale={scale}
          onDown={(p) => dispatch('down', p)}
          onMove={(p) => dispatch('move', p)}
          onUp={(p) => dispatch('up', p)}
        />
      </View>
    </GameRuntimeContext.Provider>
  );
}

export const GameHost = memo(GameHostImpl);

