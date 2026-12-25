/** Drives one game with its bot (bots.ts), frame by frame, through the real GameHost. */
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { sparesFor, targetFor } from '@/engine/difficulty';
import { createRng } from '@/engine/rng';
import { simProbe } from '../kit/context';
import { GameHost } from '../kit/GameHost';
import { InputSurface, type RawPointer } from '../kit/InputSurface';
import type { GameApi, GameDef } from '../kit/types';
import { GAMES } from '../registry';
import { BOTS, HUMAN, SKILLS, type Bot } from './bots';

const FRAME = 16;
/** A stage drawn at half size and off the corner of the touch area, as on a tall phone. */
const SCALE = 0.5;
const FRAME_AT = { width: 412, height: 819, x: -30, y: 64 };
const raw = (p: RawPointer): RawPointer => ({ ...p, x: p.x + FRAME_AT.x / SCALE, y: p.y + FRAME_AT.y / SCALE });
const LIMIT_MS = 110_000;
/** Stage units in one dp on a phone 360 dp wide: how far a finger's error reaches in the game. */
const UNITS_PER_DP = 2.55;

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
  /** Mistakes the level forgave. */
  slips: string[];
  /** Most animated views on screen at once, effects layer included. */
  animated: number;
}

const tenth = (ms: number) => Math.round(ms / 100) / 10;

/** jest.setup.js marks every animated style, so the native views that carry one can be counted. */
const isAnimated = (n: ReactTestInstance) => typeof n.type === 'string' && [n.props.style].flat(3).some((s) => s?.__animated === true);

export function playWithBot(level: number, seed: number, extra = 0, skill: keyof typeof SKILLS = 'practised', slipAfter = -1): Outcome {
  Object.assign(HUMAN, SKILLS[skill]);
  const me = createRng(seed * 7919 + level);
  /** Bell-shaped, cut off at two and a half times the spread. */
  const bell = (sd: number) => (sd ? Math.max(-2.5, Math.min(2.5, Math.sqrt(-2 * Math.log(1 - me.next())) * Math.cos(2 * Math.PI * me.next()))) * sd : 0);
  const off = () => bell(HUMAN.aim * UNITS_PER_DP);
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
  const slips: string[] = [];
  let tree!: ReactTestRenderer;
  let sim: unknown = null;
  const done = new Set<string | number>();
  let letGo = false;
  const when = new Map<string | number, number>();
  simProbe.current = (s) => {
    sim = s;
    // A game that starts again after a slip counts its things from one again.
    done.clear();
    when.clear();
    letGo = true;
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
        spares={slipAfter >= 0 ? 1 : skill === 'practised' ? 0 : sparesFor(level)}
        onSlip={(r) => {
          slips.push(r);
        }}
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

  const queue: { after: number; run: () => void }[] = [];
  let id = 0;
  let acted = 0;
  /** When this person really acts, decided once per thing: how late, how early, or badly wrong. */
  const moment = (key: string | number, time: number, spread: () => number) => {
    const known = when.get(key);
    if (known !== undefined) return known;
    const lost = me.chance(HUMAN.slip / 2) ? me.range(250, 500) : 0;
    const t = time + spread() + lost;
    when.set(key, t);
    return t;
  };
  const act1 = (key: string | number, time: number, fn: () => void) => {
    if (b.t < time || done.has(key)) return;
    done.add(key);
    acted++;
    fn();
  };
  let finger: { id: number; x: number; y: number } | null = null;
  const perf = () => performance.now();
  const b: Bot = {
    t: 0,
    level,
    extra,
    get sim() {
      return sim;
    },
    held: false,
    at: (key, time, fn) => act1(key, time <= 0 ? time : moment(key, time, () => me.range(-HUMAN.jitter, HUMAN.jitter) + (acted === 0 ? me.range(0.5, 1) * HUMAN.puzzled : 0)), fn),
    beat: (key, time, fn) => act1(key, moment(key, time, () => HUMAN.late + bell(HUMAN.beat * (acted === 0 && HUMAN.puzzled > 300 ? 1.6 : 1))), fn),
    tempt(key, time, fn) {
      if (!HUMAN.fooled || b.t < time || done.has(key)) return;
      done.add(key);
      if (me.chance(HUMAN.fooled)) fn();
    },
    tap(x0, y0) {
      const press = (x: number, y: number) => {
        const n = ++id;
        input.onDown({ id: n, x, y, perf: perf() });
        queue.push({ after: 3, run: () => input.onUp({ id: n, x, y, perf: perf() }) });
      };
      press(x0 + off(), y0 + off());
      // The other half of the slips: a second touch nobody meant, a moment later.
      if (me.chance(HUMAN.slip / 2)) queue.push({ after: Math.round(me.range(100, 700) / FRAME), run: () => press(x0 + off(), y0 + off()) });
    },
    swipe(at, dx, dy) {
      const from = { x: at.x + off(), y: at.y + off() };
      const n = ++id;
      input.onDown({ id: n, ...from, perf: perf() });
      for (const k of [1, 2, 3]) queue.push({ after: k, run: () => input.onMove({ id: n, x: from.x + (dx * k) / 3, y: from.y + (dy * k) / 3, perf: perf() }) });
      queue.push({ after: 4, run: () => input.onUp({ id: n, x: from.x + dx, y: from.y + dy, perf: perf() }) });
    },
    hold(x0, y0, instant) {
      // A finger that follows something wanders around it, slowly.
      if (HUMAN.aim && b.t >= drift.until) drift = { x: off() * 1.6, y: off() * 1.6, until: b.t + me.range(250, 600) };
      const x = x0 + drift.x;
      const y = y0 + drift.y;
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

  let drift = { x: 0, y: 0, until: -1 };
  let animated = 0;
  while (ms < LIMIT_MS && hits < target && reason === undefined) {
    act(() => {
      jest.advanceTimersByTime(FRAME);
      ms += FRAME;
      b.t = api!.now();
      if (letGo) b.lift();
      letGo = false;
      if (hits === slipAfter && slips.length === 0) api!.fail('A mistake on purpose');
      for (let i = queue.length - 1; i >= 0; i--) if (--queue[i]!.after <= 0) queue.splice(i, 1)[0]!.run();
      if (reason === undefined && hits < target) bot(b);
    });
    if (skill === 'practised' && ms % 1008 === 0) animated = Math.max(animated, tree.root.findAll(isAnimated, { deep: true }).length);
  }
  act(() => tree.unmount());
  simProbe.current = null;
  return { cleared: hits >= target, hits, target, seconds: tenth(ms), first: tenth(first), wait: tenth(wait), reason, margin, animated, slips };
}
