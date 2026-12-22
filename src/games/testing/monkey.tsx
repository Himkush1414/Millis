/**
 * Plays every mini-game with a random "monkey" player while worklet captures are
 * deep-frozen (src/anim/worklets.ts). On a phone, writing to an object a worklet captured
 * either throws or is silently dropped; here any such write throws, so the test fails.
 *
 * The monkey taps, holds, drags and uses two fingers at random points. It cannot play
 * well, so it mostly fails and restarts, but over many attempts it also scores hits,
 * which runs each game's success path (where most state changes happen).
 */
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { setStrictWorkletCaptures } from '@/dev/flags';
import { targetFor } from '@/engine/difficulty';
import { createRng } from '@/engine/rng';
import { GameHost } from '../kit/GameHost';
import { InputSurface, type RawPointer } from '../kit/InputSurface';
import { STAGE_H, STAGE_W } from '../kit/types';
import { GAMES } from '../registry';

const FRAME = 16;
const SIM_MS_PER_GAME = 40_000;
const KNOWN_SILENT = [4, 8, 17, 18, 19, 21, 22, 25, 28, 30, 35, 36, 39, 41, 42, 44, 46];

interface Finger { id: number; x: number; y: number; upAt: number; dx: number; dy: number }

type Node = ReactTestRenderer['root'];

/** Centers of the absolutely placed, target-sized things on stage: likely tap targets. */
function candidates(root: Node): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (const n of root.findAll((x) => typeof x.type === 'string', { deep: true })) {
    // Feedback rings are drawn on top of targets; they are not things to tap.
    if ((n.props as { testID?: string }).testID === 'fx') continue;
    const raw = (n.props as { style?: unknown }).style;
    const st = (Array.isArray(raw) ? Object.assign({}, ...raw.flat(3).filter(Boolean)) : raw ?? {}) as Record<string, unknown>;
    const { left, top, width, height } = st;
    if (typeof left !== 'number' || typeof top !== 'number' || typeof width !== 'number' || typeof height !== 'number') continue;
    if (width < 50 || width > 500 || height < 50 || height > 500) continue;
    out.push({ x: left + width / 2, y: top + height / 2 });
  }
  return out;
}

export function playGame(level: number): { attempts: number; hits: number } {
  const def = GAMES[level - 1]!;
  const rng = createRng(9000 + level);
  let attempts = 0;
  let hits = 0;
  let elapsed = 0;
  while (elapsed < SIM_MS_PER_GAME) {
    attempts += 1;
    let failed = false;
    let tree!: ReactTestRenderer;
    act(() => {
      tree = create(
        <GameHost
          def={def}
          level={level}
          seed={attempts * 7919 + level}
          target={targetFor(level, def.targetScale)}
          progressStart={0}
          running
          revived={false}
          scale={1}
          reduceMotion={false}
          reduceFlashing={false}
          visualSoundCues={attempts % 2 === 0}
          onSuccess={() => {
            hits += 1;
          }}
          onFail={() => {
            failed = true;
          }}
        />,
      );
    });
    const input = tree.root.findByType(InputSurface).props as { onDown(p: RawPointer): void; onMove(p: RawPointer): void; onUp(p: RawPointer): void };
    const fingers: Finger[] = [];
    let nextId = 1;
    // Each attempt picks a temperament: frantic tapping, or patient waits for timing games.
    const touchRate = rng.pick([0.09, 0.04, 0.015]);
    let targets: { x: number; y: number }[] = [];
    for (let t = 0; t < 9000 && !failed && elapsed < SIM_MS_PER_GAME; t += FRAME, elapsed += FRAME) {
      act(() => {
        jest.advanceTimersByTime(FRAME);
        const perf = performance.now();
        for (let i = fingers.length - 1; i >= 0; i--) {
          const f = fingers[i]!;
          f.x = Math.min(STAGE_W, Math.max(0, f.x + f.dx));
          f.y = Math.min(STAGE_H, Math.max(0, f.y + f.dy));
          if (perf >= f.upAt) {
            input.onUp({ id: f.id, x: f.x, y: f.y, perf });
            fingers.splice(i, 1);
          } else if (f.dx || f.dy) input.onMove({ id: f.id, x: f.x, y: f.y, perf });
        }
        if (t % 160 === 0) targets = candidates(tree.root);
        if (fingers.length < 2 && rng.chance(touchRate)) {
          const style = rng.next();
          const aim = targets.length && rng.chance(0.6) ? rng.pick(targets) : null;
          const f: Finger = {
            id: nextId++,
            x: aim ? aim.x + rng.range(-20, 20) : rng.range(40, STAGE_W - 40),
            y: aim ? aim.y + rng.range(-20, 20) : rng.range(150, STAGE_H - 80),
            upAt: perf + (style < 0.6 ? rng.range(40, 110) : rng.range(250, 1400)),
            dx: style > 0.8 ? rng.range(-14, 14) : 0,
            dy: style > 0.8 ? rng.range(-14, 14) : 0,
          };
          fingers.push(f);
          input.onDown({ id: f.id, x: f.x, y: f.y, perf });
        }
      });
    }
    act(() => tree.unmount());
  }
  return { attempts, hits };
}

/** Registers the tests for levels from..to (inclusive). */
export function monkeySuite(from: number, to: number) {
  describe(`levels ${from}-${to} under strict worklet captures`, () => {
    beforeAll(() => {
      setStrictWorkletCaptures(true);
      jest.useFakeTimers();
    });
    afterAll(() => jest.useRealTimers());

    const results: Record<number, { attempts: number; hits: number }> = {};
    const games = GAMES.filter((g) => g.level >= from && g.level <= to);

    it.each(games.map((g) => [g.level, g.title] as const))('level %i %s survives random play', (level) => {
      results[level] = playGame(level);
      expect(results[level]!.attempts).toBeGreaterThan(0);
    });

    it('scored hits in every game except the known precision games', () => {
      const silent = Object.entries(results).filter(([, r]) => r.hits === 0).map(([l]) => Number(l));
      if (process.env.FUZZ_REPORT) console.warn(JSON.stringify(results), 'no hits:', silent);
      // A monkey cannot track a path, hold to an exact fill or keep a rhythm, so these levels
      // stay at zero hits. The run is deterministic (seeded RNG, fake timers): if a level
      // drops out of the success path, or this list should shrink, the test says so.
      expect(silent).toEqual(KNOWN_SILENT.filter((l) => l >= from && l <= to));
    });
  });
}
