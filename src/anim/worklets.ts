/**
 * The app's only door to Reanimated's worklet hooks. Import `useAnimatedStyle` from here,
 * never from 'react-native-reanimated' (ESLint enforces this).
 *
 * Why it exists:
 *
 * 1. No dependency arrays. Reanimated ignores them on native and warns
 *    "Dependencies should only be used on the web". The closure already is the
 *    dependency list on every platform, so this wrapper does not accept one.
 *
 * 2. Captured objects are read-only. When a worklet captures a plain object or array,
 *    native Reanimated copies it to the UI thread. In dev builds it also freezes the
 *    original: its keys become getters whose setters only log a warning, and it can no
 *    longer get new keys. So on a phone, `target.hitAt = t` either throws
 *    ("Cannot add new property") or is silently dropped. In release builds the write
 *    works but never reaches the UI thread. Web does none of this, which is how such
 *    bugs slipped through. In dev this wrapper locks every capture on every platform,
 *    so any write to a captured object throws on web and in Jest too.
 *
 * Rule for worklets: capture only numbers, strings, booleans, shared values, worklet
 * functions and arrays of numbers that never change after they are created. Never an object:
 * copy the fields you need into local constants before the worklet. Two guards enforce it: the
 * `millis/worklet-captures` lint rule on the code, and `assertPlainCaptures` on the real
 * captures in dev builds and in every test that renders a game or a screen.
 */
import { isSharedValue, useAnimatedStyle as reanimatedUseAnimatedStyle } from 'react-native-reanimated';
import { strictWorkletCaptures } from '@/dev/flags';

type WorkletLike = { __closure?: unknown[] | Record<string, unknown>; __initData?: { location?: unknown } };

/**
 * Library worklets (withTiming, withSpring…) capture Reanimated's own module state, which
 * native maps to UI-thread copies instead of freezing. Only the app's worklets are checked.
 */
function isAppWorklet(fn: WorkletLike): boolean {
  const loc = fn.__initData?.location;
  return typeof loc === 'string' && !loc.includes('node_modules');
}

const locked = new WeakSet<object>();

function captureError(what: string): TypeError {
  return new TypeError(
    `${what}: this object was captured by a worklet. On a phone that write throws or is silently ` +
      'dropped. Pass the changing value to the worklet as a number or string prop instead (see src/anim/worklets.ts).',
  );
}

/**
 * Locks an object the way native does in dev, but loudly. Plain Object.freeze is not enough:
 * the app's modules are not strict mode, so on web a write to a frozen object is silently
 * ignored. Throwing setters and a prototype that throws on new keys work in sloppy mode too.
 */
function lock(obj: object): void {
  for (const key of Object.keys(obj)) {
    const d = Object.getOwnPropertyDescriptor(obj, key);
    if (!d || !d.configurable) continue;
    const value = (obj as Record<string, unknown>)[key];
    lockDeep(value);
    Object.defineProperty(obj, key, {
      enumerable: d.enumerable,
      configurable: false,
      get: () => value,
      set: () => {
        throw captureError(`Cannot assign to '${key}'`);
      },
    });
  }
  // A write to a key the object does not own falls through to its prototype's [[Set]].
  const proto = (Object.getPrototypeOf(obj) as object | null) ?? Object.create(null);
  Object.setPrototypeOf(
    obj,
    new Proxy(proto, {
      set: (_t, key) => {
        throw captureError(`Cannot add new property '${String(key)}'`);
      },
    }),
  );
  Object.preventExtensions(obj);
}

function lockDeep(value: unknown): void {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return;
  const obj = value as object;
  if (locked.has(obj)) return;
  if (isSharedValue(value)) return; // mutable by design, through .value
  locked.add(obj);
  if (typeof value === 'function') {
    // An app worklet function carries its own captures; lock those, not the function.
    if (isAppWorklet(value as WorkletLike)) freezeCaptures(value as WorkletLike);
    return;
  }
  if (Object.isFrozen(obj)) return;
  lock(obj);
}

/** Locks every object a worklet captured, recursively. Exported for tests. */
export function freezeCaptures(worklet: WorkletLike): void {
  const c = worklet.__closure;
  if (!c) return;
  const values = Array.isArray(c) ? c : Object.values(c);
  for (const v of values) lockDeep(v);
}

/** What native can copy without surprises: numbers, strings, booleans, shared values, and arrays of those. */
function isPlainData(v: unknown): boolean {
  if (v === null || (typeof v !== 'object' && typeof v !== 'function')) return true;
  if (typeof v === 'function') return true; // checked by name below
  return isSharedValue(v) || (Array.isArray(v) && v.every(isPlainData));
}

/**
 * Throws when an app worklet captures an object, naming the variable. Reading `game.t0` inside a
 * worklet captures all of `game`: native copies it once and never sees a later change, or, for
 * anything that is not a plain literal, warns "Cannot copy value of type Object" and hands the
 * worklet `undefined`. Take the field out first: `const { t0 } = game;`.
 */
export function assertPlainCaptures(worklet: WorkletLike, seen = new Set<WorkletLike>()): void {
  const c = worklet.__closure;
  if (!c || seen.has(worklet)) return;
  seen.add(worklet);
  for (const [name, v] of Object.entries(c)) {
    if (typeof v === 'function') {
      if (isAppWorklet(v as WorkletLike)) assertPlainCaptures(v as WorkletLike, seen);
    } else if (!isPlainData(v)) {
      throw new TypeError(`A worklet captured the object '${name}'. Copy the fields it needs into local constants first (see src/anim/worklets.ts).`);
    }
  }
}

export function useAnimatedStyle<S extends object>(updater: () => S) {
  if (__DEV__ && strictWorkletCaptures()) {
    assertPlainCaptures(updater as WorkletLike);
    freezeCaptures(updater as WorkletLike);
  }
  return reanimatedUseAnimatedStyle(updater as any);
}
