/**
 * All 50 games, one per level. Each game lives in its own file under ./levels and
 * registers itself by being listed here (the order is the level order).
 */
import type { GameDef } from './kit/types';
import g01 from './levels/01-first-spark';
import g02 from './levels/02-mole-mash';
import g03 from './levels/03-green-light';
import g04 from './levels/04-dot-trail';
import g05 from './levels/05-light-chain';
import g06 from './levels/06-zero-stop';
import g07 from './levels/07-pulse-sync';

export const GAMES: readonly GameDef[] = [g01, g02, g03, g04, g05, g06, g07].sort((a, b) => a.level - b.level);

const BY_LEVEL = new Map(GAMES.map((g) => [g.level, g]));

/** The game for a level. Falls back to the closest lower implemented level. */
export function gameForLevel(level: number): GameDef {
  for (let l = level; l >= 1; l--) {
    const g = BY_LEVEL.get(l);
    if (g) return g;
  }
  return GAMES[0] as GameDef;
}

export function gameById(id: string): GameDef | undefined {
  return GAMES.find((g) => g.id === id);
}
