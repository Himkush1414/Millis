import type { GameDef } from './types';

/** Identity helper that type-checks a game definition. */
export function defineGame(def: GameDef): GameDef {
  return def;
}
