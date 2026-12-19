/**
 * Development-only switches. Every flag is false in production builds because it is
 * gated on __DEV__, so the code behind it is removed from release bundles.
 */

const state = {
  /**
   * Deep-freeze every object a worklet captures (see src/anim/worklets.ts).
   * Native dev builds already freeze captures; this makes web and Jest do the same, but
   * stricter: a write throws instead of being silently dropped.
   */
  strictWorkletCaptures: __DEV__,
};

export function strictWorkletCaptures(): boolean {
  return __DEV__ && state.strictWorkletCaptures;
}

/** For tests and the debug menu. Has no effect in production. */
export function setStrictWorkletCaptures(on: boolean): void {
  state.strictWorkletCaptures = on;
}
