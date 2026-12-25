/** Drives one game with its bot (bots.ts), frame by frame, through the real GameHost. */
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { targetFor } from '@/engine/difficulty';
import { simProbe } from '../kit/context';
import { GameHost } from '../kit/GameHost';
import { InputSurface, type RawPointer } from '../kit/InputSurface';
import type { GameApi, GameDef } from '../kit/types';
import { GAMES } from '../registry';
import { BOTS, HUMAN, type Bot } from './bots';

const FRAME = 16;
/** A stage drawn at half size and off the corner of the touch area, as on a tall phone. */
const SCALE = 0.5;
const FRAME_AT = { width: 412, height: 819, x: -30, y: 64 };
const raw = (p: RawPointer): RawPointer => ({ ...p, x: p.x + FRAME_AT.x / SCALE, y: p.y + FRAME_AT.y / SCALE });
const LIMIT_MS = 110_000;

export interface Outcome {
  cleared: boolean;
  hits: number;
  target: number;
  seconds: number;
  /** Seconds until the first hit counts, and the longest stretch between two hits. */
  first: number;
  wait: number;
  reason?: string;
  /** Smallest time left over on a timed hit, as a share of the reaction itself. */
  margin?: number;
  /** Most animated views on screen at once, effects layer included. */
  animated: number;
}

const tenth = (ms: number) => Math.round(ms / 100) / 10;

/** jest.setup.js marks every animated style, so the native views that carry one can be counted. */
const isAnimated = (n: ReactTestInstance) => typeof n.type === 'string' && [n.props.style].flat(3).some((s) => s?.__animated === true);

export function playWithBot(level: number, seed: number, extra = 0): Outcome {
  const game = GAMES[level - 1]!;
  const bot = BOTS[game.id]!;
  const target = targetFor(level, game.targetScale);
  let api: GameApi | undefined;
  let lastWindow = 0;
  let margin: number | undefined;
  let hits = 0;
  let ms = 0;
  let first = 0;
  let last = 0;
  let wait = 0;
  let reason: string | undefined;
  let tree!: ReactTestRenderer;
  let sim: unknown = null;
  simProbe.current = (s) => {
    sim = s;
  };
  const Component: GameDef['Component'] = (p) => {
    api ??= {
      ...p.api,
      window: (base) => {
        lastWindow = p.api.window(base);
        return lastWindow;
      },
    };
    return <game.Component api={api} />;
  };
  act(() => {
    tree = create(
      <GameHost
        def={{ ...game, Component }}
        level={level}
        seed={seed}
        target={target}
        progressStart={0}
        running
        revived={false}
        scale={SCALE}
        frame={FRAME_AT}
        extra={extra}
        reduceMotion={false}
        reduceFlashing={false}
        visualSoundCues
        onSuccess={(rt) => {
          hits += 1;
          if (hits === 1) first = ms;
          else wait = Math.max(wait, ms - last);
          last = ms;
          if (rt && lastWindow) margin = Math.min(margin ?? Infinity, (lastWindow - rt) / rt);
        }}
        onFail={(r) => {
          reason = r;
        }}
      />,
    );
  });
  const surface = tree.root.findByType(InputSurface).props as { onDown(p: RawPointer): void; onMove(p: RawPointer): void; onUp(p: RawPointer): void };
  const input = { onDown: (p: RawPointer) => surface.onDown(raw(p)), onMove: (p: RawPointer) => surface.onMove(raw(p)), onUp: (p: RawPointer) => surface.onUp(raw(p)) };

  const done = new Set<string | number>();
  const queue: { after: number; run: () => void }[] = [];
  let id = 0;
  let finger: { id: number; x: number; y: number } | null = null;
  const perf = () => performance.now();
  const b: Bot = {
    t: 0,
    level,
    extra,
    sim,
    held: false,
    at(key, time, fn) {
      if (b.t < time || done.has(key)) return;
      done.add(key);
      fn();
    },
    tap(x, y) {
      const me = ++id;
      input.onDown({ id: me, x, y, perf: perf() });
      queue.push({ after: 3, run: () => input.onUp({ id: me, x, y, perf: perf() }) });
    },
    swipe(from, dx, dy) {
      const me = ++id;
      input.onDown({ id: me, ...from, perf: perf() });
      for (const k of [1, 2, 3]) queue.push({ after: k, run: () => input.onMove({ id: me, x: from.x + (dx * k) / 3, y: from.y + (dy * k) / 3, perf: perf() }) });
      queue.push({ after: 4, run: () => input.onUp({ id: me, x: from.x + dx, y: from.y + dy, perf: perf() }) });
    },
    hold(x, y, instant) {
      if (!finger) {
        finger = { id: ++id, x, y };
        b.held = true;
        input.onDown({ ...finger, perf: perf() });
        return;
      }
      const d = Math.hypot(x - finger.x, y - finger.y);
      const step = instant ? d : Math.min(d, HUMAN.speed * FRAME);
      if (d < 1) return;
      finger.x += ((x - finger.x) * step) / d;
      finger.y += ((y - finger.y) * step) / d;
      input.onMove({ ...finger, perf: perf() });
    },
    lift() {
      if (finger) input.onUp({ ...finger, perf: perf() });
      finger = null;
      b.held = false;
    },
  };

  let animated = 0;
  while (ms < LIMIT_MS && hits < target && reason === undefined) {
    act(() => {
      jest.advanceTimersByTime(FRAME);
      ms += FRAME;
      b.t = api!.now();
      for (let i = queue.length - 1; i >= 0; i--) if (--queue[i]!.after <= 0) queue.splice(i, 1)[0]!.run();
      if (reason === undefined && hits < target) bot(b);
    });
    if (ms % 1008 === 0) animated = Math.max(animated, tree.root.findAll(isAnimated, { deep: true }).length);
  }
  act(() => tree.unmount());
  simProbe.current = null;
  return { cleared: hits >= target, hits, target, seconds: tenth(ms), first: tenth(first), wait: tenth(wait), reason, margin, animated };
}
