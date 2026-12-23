import { setStrictWorkletCaptures, strictWorkletCaptures } from '@/dev/flags';
import { assertPlainCaptures, freezeCaptures } from '../worklets';

/** Builds a fake worklet the way the worklets Babel plugin does: captures in `__closure`. */
function worklet(...captures: unknown[]) {
  const fn = () => undefined;
  return Object.assign(fn, { __closure: captures, __initData: { location: '/app/src/games/levels/x.tsx' } });
}

describe('freezeCaptures (native capture semantics on every platform)', () => {
  it('is on by default in dev and can be switched off', () => {
    expect(strictWorkletCaptures()).toBe(true);
    setStrictWorkletCaptures(false);
    expect(strictWorkletCaptures()).toBe(false);
    setStrictWorkletCaptures(true);
  });

  it('throws when a captured object gets a new property (the Mole Mash crash)', () => {
    const target: { t0: number; hitAt?: number } = { t0: 10 };
    freezeCaptures(worklet(target));
    expect(() => {
      target.hitAt = 20;
    }).toThrow(TypeError);
  });

  it('throws when a captured field is reassigned (native silently drops it)', () => {
    const note = { at: 5, hit: false };
    freezeCaptures(worklet(note));
    expect(() => {
      note.hit = true;
    }).toThrow(TypeError);
  });

  it('freezes nested objects and arrays', () => {
    const round = { pulses: [1, 2], inner: { x: 1 } };
    freezeCaptures(worklet(round));
    expect(() => round.pulses.push(3)).toThrow(TypeError);
    expect(() => {
      round.inner.x = 2;
    }).toThrow(TypeError);
  });

  it('leaves shared values writable', () => {
    const clock = { value: 0, _isReanimatedSharedValue: true };
    freezeCaptures(worklet(clock));
    clock.value = 16;
    expect(clock.value).toBe(16);
    expect(Object.isFrozen(clock)).toBe(false);
  });

  it("freezes what a captured worklet function captures, like native's recursive copy", () => {
    const path = { xs: [0, 1] };
    const pos = worklet(path);
    freezeCaptures(worklet(pos));
    expect(Object.isFrozen(path)).toBe(true);
  });

  it("leaves library worklets' internal state alone (withTiming's IN_STYLE_UPDATER)", () => {
    const internal = { current: false };
    const withTiming = Object.assign(() => undefined, {
      __closure: [internal],
      __initData: { location: '/app/node_modules/react-native-reanimated/src/animation/timing.ts' },
    });
    freezeCaptures(worklet(withTiming));
    internal.current = true;
    expect(internal.current).toBe(true);
  });

  it('ignores primitives and leaves uncaptured objects alone', () => {
    const sim = { critters: [] as number[] };
    freezeCaptures(worklet(1, 'a', true, null, undefined));
    sim.critters.push(1);
    expect(sim.critters).toEqual([1]);
  });
});

describe('assertPlainCaptures (what reaches the phone)', () => {
  const named = (closure: Record<string, unknown>) => Object.assign(() => undefined, { __closure: closure, __initData: { location: '/app/src/x.tsx' } });

  it('names a captured object', () => {
    expect(() => assertPlainCaptures(named({ MOTION: { exitMs: 150 } }))).toThrow(/'MOTION'/);
  });
  it('looks inside captured worklets and arrays', () => {
    expect(() => assertPlainCaptures(named({ pos: named({ l: { t0: 1 } }) }))).toThrow(/'l'/);
    expect(() => assertPlainCaptures(named({ items: [{ x: 1 }] }))).toThrow(/'items'/);
  });
  it('allows numbers, strings, shared values and arrays of numbers', () => {
    expect(() => assertPlainCaptures(named({ a: 1, b: 'x', c: undefined, xs: [1, 2], clock: { value: 0, _isReanimatedSharedValue: true } }))).not.toThrow();
  });
});
