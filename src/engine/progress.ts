/**
 * Pure progression rules: checkpoints, keys, cast unlocks, titles.
 * The persistent store calls these; tests cover them directly.
 */
import { MAX_LEVEL } from './difficulty';

export const CHECKPOINT_STEP = 5;
export const WELCOME_KEYS = 1;

export function isCheckpoint(level: number): boolean {
  return level === 1 || (level % CHECKPOINT_STEP === 0 && level <= MAX_LEVEL);
}

export function allCheckpoints(): number[] {
  const out = [1];
  for (let l = CHECKPOINT_STEP; l <= MAX_LEVEL; l += CHECKPOINT_STEP) out.push(l);
  return out;
}

/** Checkpoints the player may start from, given the highest level ever reached. */
export function unlockedCheckpoints(highestReached: number): number[] {
  return allCheckpoints().filter((c) => c <= Math.max(1, highestReached));
}

/** Where "Try again" restarts: the highest checkpoint at or below the failed level. */
export function retryLevelFor(failedLevel: number): number {
  if (failedLevel < CHECKPOINT_STEP) return 1;
  return Math.floor(failedLevel / CHECKPOINT_STEP) * CHECKPOINT_STEP;
}

/**
 * Header shown after clearing `level`. Only real checkpoints (5, 10, 15, …) are
 * called checkpoints; other milestones such as 14 and 19 are not.
 */
export function clearLabel(level: number): string {
  return level > 1 && isCheckpoint(level) ? `Checkpoint · Level ${level} cleared` : `Level ${level} cleared`;
}

/** A key is awarded the first time each fifth level is reached. */
export function isKeyLevel(level: number): boolean {
  return level % CHECKPOINT_STEP === 0 && level >= CHECKPOINT_STEP && level <= MAX_LEVEL;
}

export type CastId =
  | 'milli' | 'tock' | 'bloop' | 'volta' | 'glitch' | 'kaboom' | 'nyx' | 'aurum' | 'prism' | 'chrono';

/** Level at which each character is unlocked by *reaching* it (glitch: first fail). */
export const CAST_UNLOCK_LEVEL: Record<CastId, number | 'first-fail'> = {
  milli: 1,
  tock: 1,
  bloop: 3,
  volta: 8,
  glitch: 'first-fail',
  kaboom: 15,
  nyx: 20,
  aurum: 25,
  prism: 31,
  chrono: 50,
};

export type TitleId = 'millis-legend' | 'one-human-limit';

export const TITLES: Record<TitleId, { name: string; description: string; level: number }> = {
  'millis-legend': { name: 'Millis Legend', description: 'Cleared level 30. Beyond human.', level: 30 },
  'one-human-limit': { name: 'One Human Limit', description: 'Cleared all 50 levels.', level: 50 },
};

export interface ProgressState {
  highestReached: number;
  highestCleared: number;
  keys: number;
  keyLevelsAwarded: number[];
  unlockedCast: CastId[];
  titles: TitleId[];
}

export function initialProgress(): ProgressState {
  return {
    highestReached: 1,
    highestCleared: 0,
    keys: WELCOME_KEYS,
    keyLevelsAwarded: [],
    unlockedCast: ['milli', 'tock'],
    titles: [],
  };
}

export interface ReachResult {
  state: ProgressState;
  keyAwarded: boolean;
  newCheckpoint: boolean;
  newCast: CastId[];
}

/** Call when a level *starts*. Grants first-time keys, checkpoints and cast. */
export function reachLevel(prev: ProgressState, level: number): ReachResult {
  const state: ProgressState = {
    ...prev,
    keyLevelsAwarded: prev.keyLevelsAwarded.slice(),
    unlockedCast: prev.unlockedCast.slice(),
  };
  const isNew = level > prev.highestReached;
  if (isNew) state.highestReached = level;

  let keyAwarded = false;
  if (isKeyLevel(level) && !state.keyLevelsAwarded.includes(level)) {
    state.keyLevelsAwarded.push(level);
    state.keys += 1;
    keyAwarded = true;
  }
  const newCheckpoint = isNew && isCheckpoint(level);

  const newCast: CastId[] = [];
  (Object.keys(CAST_UNLOCK_LEVEL) as CastId[]).forEach((id) => {
    const at = CAST_UNLOCK_LEVEL[id];
    if (typeof at === 'number' && at <= level && !state.unlockedCast.includes(id)) {
      state.unlockedCast.push(id);
      newCast.push(id);
    }
  });
  return { state, keyAwarded, newCheckpoint, newCast };
}

export interface ClearResult {
  state: ProgressState;
  newTitles: TitleId[];
  firstClear: boolean;
}

/** Call when a level is cleared. */
export function clearLevel(prev: ProgressState, level: number): ClearResult {
  const state: ProgressState = { ...prev, titles: prev.titles.slice() };
  const firstClear = level > prev.highestCleared;
  if (firstClear) state.highestCleared = level;
  const newTitles: TitleId[] = [];
  (Object.keys(TITLES) as TitleId[]).forEach((id) => {
    if (TITLES[id].level === level && !state.titles.includes(id)) {
      state.titles.push(id);
      newTitles.push(id);
    }
  });
  return { state, newTitles, firstClear };
}

/** Call on any failure. Unlocks Glitch the first time. */
export function registerFail(prev: ProgressState): { state: ProgressState; newCast: CastId[] } {
  if (prev.unlockedCast.includes('glitch')) return { state: prev, newCast: [] };
  return { state: { ...prev, unlockedCast: [...prev.unlockedCast, 'glitch'] }, newCast: ['glitch'] };
}

export function addKeys(prev: ProgressState, count: number): ProgressState {
  if (!Number.isInteger(count) || count <= 0) return prev;
  return { ...prev, keys: prev.keys + count };
}
