import { createContext, useContext, useEffect, useReducer, useRef } from 'react';
import type { GameRuntime, PointerHandlers } from './types';

export const GameRuntimeContext = createContext<GameRuntime | null>(null);

export function useRuntime(): GameRuntime {
  const rt = useContext(GameRuntimeContext);
  if (!rt) throw new Error('Game hooks must be used inside <GameHost>');
  return rt;
}

/** The game clock as a shared value (ms of game time). Read it inside worklets. */
export function useClock() {
  return useRuntime().clock;
}

/** Runs `fn(t, dt)` every animation frame while the game is live. */
export function useTicker(fn: (t: number, dt: number) => void) {
  const rt = useRuntime();
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => rt.addTicker((t, dt) => ref.current(t, dt)), [rt]);
}

/** Receives pointer events in stage coordinates while the game is live. */
export function usePointer(handlers: PointerHandlers) {
  const rt = useRuntime();
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(
    () =>
      rt.addPointer({
        down: (p) => ref.current.down?.(p),
        move: (p) => ref.current.move?.(p),
        up: (p) => ref.current.up?.(p),
      }),
    [rt],
  );
}

/** Returns a function that re-renders the component (for discrete visual changes). */
export function useRerender(): () => void {
  const [, force] = useReducer((x: number) => x + 1, 0);
  return force;
}

/** Test-only window into a game's private state, so a bot can play it (src/games/testing/bots.ts). */
export const simProbe: { current: ((sim: unknown) => void) | null } = { current: null };

/** A mutable simulation object created once per mount. */
export function useSim<T>(init: () => T): T {
  const ref = useRef<T | null>(null);
  if (ref.current === null) {
    ref.current = init();
    if (__DEV__) simProbe.current?.(ref.current);
  }
  return ref.current;
}
