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
import { Audio, type SoundName } from '@/audio';
import { haptic } from '@/audio/haptics';
import { getDifficulty, windowFor } from '@/engine/difficulty';
import { createRng } from '@/engine/rng';
import { now as perfNow } from '@/engine/timing';
import { tierFor } from '@/engine/tiers';
import { tierThemes } from '@/theme/tokens';
import { GameRuntimeContext } from './context';
import { FxLayer, type FxHandle } from './Fx';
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
  reduceMotion: boolean;
  reduceFlashing: boolean;
  visualSoundCues: boolean;
  onSuccess(rt: number | undefined, at?: Point): void;
  onFail(reason: string, lateByMs?: number, at?: Point): void;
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

  const runtime: GameRuntime = useMemo(() => {
    const tier = tierFor(level);
    const theme = tierThemes[tier.id];
    const d = getDifficulty(level);
    const rng = createRng(seed);
    const soundName = (kind: string) => `g_${def.id}_${kind}` as SoundName;
    const api: GameApi = {
      id: def.id,
      level,
      tier: tier.id,
      theme,
      d,
      rng,
      target,
      firstEventAt: propsRef.current.revived ? 1200 : 700,
      reduceMotion: propsRef.current.reduceMotion,
      reduceFlashing: propsRef.current.reduceFlashing,
      visualSoundCues: propsRef.current.visualSoundCues,
      window: (rtBase = def.rtBase) => windowFor(rtBase, level),
      gap: (base) => base * d.pace * (0.6 + 0.8 * rng.next()),
      success: (rt, at) => {
        if (!live.current) return;
        progress.current += 1;
        if (progress.current >= target) live.current = false;
        if (at) fx.current?.burst(at, theme.primary, def.accent, rt);
        Audio.play(soundName('ok'));
        haptic('success');
        propsRef.current.onSuccess(rt, at);
      },
      fail: (reason, at, lateByMs) => {
        if (!live.current) return;
        live.current = false;
        if (at) fx.current?.miss(at);
        Audio.play(soundName('miss'));
        haptic('fail');
        if (!propsRef.current.reduceMotion) {
          shake.value = withSequence(
            withTiming(-14, { duration: 45 }), withTiming(12, { duration: 60 }),
            withTiming(-8, { duration: 60 }), withTiming(5, { duration: 60 }), withTiming(0, { duration: 70 }),
          );
        }
        propsRef.current.onFail(reason, lateByMs, at);
      },
      sfx: (kind, gain = 1, rate) => Audio.play(soundName(kind), gain, rate),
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
    const base = ['cue', 'ok', 'miss'].map((k) => `g_${def.id}_${k}` as SoundName);
    Audio.preload([...base, ...(def.extraSounds ?? [])]);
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
      if (!propsRef.current.running || !live.current) return;
      const p: Pointer = { id: raw.id, x: raw.x, y: raw.y, t: gameTimeAt(raw.perf) };
      for (const h of Array.from(pointers.current)) {
        h[kind]?.(p);
        if (!live.current) break;
      }
    },
    [gameTimeAt],
  );

  // Dev-only test hook (web): lets automated browser checks drive level flow without
  // hand-playing every game. Compiled out of production bundles via __DEV__.
  useEffect(() => {
    if (!__DEV__ || Platform.OS !== 'web') return;
    const g = globalThis as { __millis?: { win: () => void; lose: () => void } };
    g.__millis = {
      win: () => runtime.api.success(200, { x: STAGE_W / 2, y: STAGE_H / 2 }),
      lose: () => runtime.api.fail('Debug fail', { x: STAGE_W / 2, y: STAGE_H / 2 }),
    };
    return () => {
      delete g.__millis;
    };
  }, [runtime]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const Game = def.Component;
  const boxW = STAGE_W * scale;
  const boxH = STAGE_H * scale;

  return (
    <GameRuntimeContext.Provider value={runtime}>
      <View style={{ width: boxW, height: boxH, overflow: 'hidden' }}>
        <Animated.View style={[StyleSheet.absoluteFill, shakeStyle]} pointerEvents="none">
          <View
            style={{
              position: 'absolute',
              width: STAGE_W,
              height: STAGE_H,
              left: (boxW - STAGE_W) / 2,
              top: (boxH - STAGE_H) / 2,
              transform: [{ scale }],
              overflow: 'hidden',
            }}
          >
            <Game api={runtime.api} />
            <FxLayer ref={fx} reduceMotion={props.reduceMotion} />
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

