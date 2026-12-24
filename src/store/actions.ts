/** Game-facing store actions. Pure rules live in src/engine; this file applies them. */
import { clearLevel, reachLevel, registerFail, addKeys, type CastId, type TitleId } from '@/engine/progress';
import { MAX_RECEIPTS, recordReaction, type Settings } from '@/engine/save';
import { flushSave, getSave, hasSaveProblem, isSaveLoaded, updateSave } from './store';

export function ackPhotoWarning() {
  updateSave((s) => ({ ...s, photoWarningAck: true }));
}

export function updateSettings(patch: Partial<Settings>) {
  updateSave((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

/** Returns a fresh attempt number for the level (used for the seed). */
export function nextAttempt(level: number): number {
  const key = String(level);
  const n = getSave().attempts[key] ?? 0;
  updateSave((s) => ({ ...s, attempts: { ...s.attempts, [key]: n + 1 } }));
  return n;
}

export interface LevelStartEvents {
  keyAwarded: boolean;
  newCheckpoint: boolean;
  newCast: CastId[];
}

/** Clearing a level reaches the next one there and then, so quitting on the break keeps it. */
export function onLevelReached(level: number): LevelStartEvents {
  let events: LevelStartEvents = { keyAwarded: false, newCheckpoint: false, newCast: [] };
  updateSave((s) => {
    const r = reachLevel(s.progress, level);
    events = { keyAwarded: r.keyAwarded, newCheckpoint: r.newCheckpoint, newCast: r.newCast };
    return { ...s, progress: r.state };
  });
  return events;
}

export function onLevelStart(level: number, gameId: string): LevelStartEvents {
  let events: LevelStartEvents = { keyAwarded: false, newCheckpoint: false, newCast: [] };
  updateSave((s) => {
    const r = reachLevel(s.progress, level);
    events = { keyAwarded: r.keyAwarded, newCheckpoint: r.newCheckpoint, newCast: r.newCast };
    const g = s.stats.perGame[gameId] ?? { plays: 0, clears: 0, bestRt: null };
    return {
      ...s,
      progress: r.state,
      stats: { ...s.stats, perGame: { ...s.stats.perGame, [gameId]: { ...g, plays: g.plays + 1 } } },
    };
  });
  return events;
}

export function onReaction(gameId: string, rt: number | undefined): { newBest: boolean } {
  const before = getSave().stats.bestRt;
  updateSave((s) => ({ ...s, stats: recordReaction(s.stats, gameId, rt) }));
  const after = getSave().stats.bestRt;
  return { newBest: after !== null && after !== before && before !== null };
}

export function onLevelClear(level: number, gameId: string): { newTitles: TitleId[]; firstClear: boolean } {
  let res: { newTitles: TitleId[]; firstClear: boolean } = { newTitles: [], firstClear: false };
  updateSave((s) => {
    const r = clearLevel(s.progress, level);
    res = { newTitles: r.newTitles, firstClear: r.firstClear };
    const g = s.stats.perGame[gameId] ?? { plays: 0, clears: 0, bestRt: null };
    return {
      ...s,
      progress: r.state,
      stats: {
        ...s.stats,
        levelsCleared: s.stats.levelsCleared + 1,
        perGame: { ...s.stats.perGame, [gameId]: { ...g, clears: g.clears + 1 } },
      },
    };
  });
  return res;
}

export function onFail(reason: string): { newCast: CastId[] } {
  let newCast: CastId[] = [];
  updateSave((s) => {
    const r = registerFail(s.progress);
    newCast = r.newCast;
    return {
      ...s,
      progress: r.state,
      stats: {
        ...s.stats,
        mistakes: s.stats.mistakes + 1,
        failReasons: { ...s.stats.failReasons, [reason]: (s.stats.failReasons[reason] ?? 0) + 1 },
      },
    };
  });
  return { newCast };
}

/** Spends one key for a revive. Returns false if there is none. */
export function spendKeyForRevive(): boolean {
  if (getSave().progress.keys <= 0) return false;
  updateSave((s) => ({
    ...s,
    progress: { ...s.progress, keys: s.progress.keys - 1 },
    stats: { ...s.stats, revivesUsed: s.stats.revivesUsed + 1 },
  }));
  return true;
}

/** Adds bought keys and remembers the purchase, in one write. The same receipt never counts twice. */
export async function deliverKeys(count: number, receipt: string): Promise<{ added: boolean; saved: boolean }> {
  const added = !getSave().receipts.includes(receipt);
  if (added) {
    updateSave((s) => ({
      ...s,
      progress: addKeys(s.progress, count),
      stats: { ...s.stats, keysBought: s.stats.keysBought + count },
      receipts: [...s.receipts, receipt].slice(-MAX_RECEIPTS),
    }));
  }
  await flushSave();
  return { added, saved: isSaveLoaded() && !hasSaveProblem() };
}

/** Debug-menu only: grant keys without a purchase. */
export function debugGrantKeys(count: number) {
  updateSave((s) => ({ ...s, progress: addKeys(s.progress, count) }));
}

/** Debug-menu only: unlock everything up to a level. */
export function debugReach(level: number) {
  updateSave((s) => {
    let p = s.progress;
    for (let l = 1; l <= level; l++) p = reachLevel(p, l).state;
    return { ...s, progress: { ...p, highestCleared: Math.max(p.highestCleared, level - 1) } };
  });
}

export function onRunStart() {
  updateSave((s) => ({ ...s, stats: { ...s.stats, runs: s.stats.runs + 1 } }));
}

export function onRunEnd(levelsCleared: number, playTimeMs: number) {
  updateSave((s) => ({
    ...s,
    stats: {
      ...s.stats,
      bestRunLevels: Math.max(s.stats.bestRunLevels, levelsCleared),
      playTimeMs: s.stats.playTimeMs + Math.max(0, playTimeMs),
    },
  }));
}

export function markCastSeen(ids: CastId[]) {
  updateSave((s) => {
    const seen = new Set(s.seenCast);
    ids.forEach((i) => seen.add(i));
    if (seen.size === s.seenCast.length) return s;
    return { ...s, seenCast: [...seen] };
  });
}
