/**
 * The persisted save file: schema, defaults, validation and migration.
 * Pure functions only — src/store/store.ts handles AsyncStorage.
 */
import { MAX_LEVEL } from './difficulty';
import { CAST_UNLOCK_LEVEL, initialProgress, TITLES, type CastId, type ProgressState, type TitleId } from './progress';

export const SAVE_VERSION = 1;
export const SAVE_KEY = 'millis.save.v1';
/** Where a save that could not be parsed is kept before a fresh one replaces it. */
export const SAVE_BACKUP_KEY = 'millis.save.unreadable';

export interface Settings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  haptics: boolean;
  reduceFlashing: boolean;
  reduceMotion: boolean;
  visualSoundCues: boolean;
  showRtComparison: boolean;
}

export interface GameStats {
  plays: number;
  clears: number;
  bestRt: number | null;
}

export interface Stats {
  runs: number;
  levelsCleared: number;
  reactions: number;
  mistakes: number;
  revivesUsed: number;
  keysBought: number;
  bestRt: number | null;
  rtSum: number;
  rtCount: number;
  bestRunLevels: number;
  playTimeMs: number;
  perGame: Record<string, GameStats>;
  /** Mistake reasons by frequency, for the stats screen. */
  failReasons: Record<string, number>;
}

export interface SaveData {
  version: number;
  progress: ProgressState;
  stats: Stats;
  settings: Settings;
  photoWarningAck: boolean;
  seenCast: CastId[];
  /** Total attempts per level, used to seed each attempt differently. */
  attempts: Record<string, number>;
  createdAt: number;
  /** Purchases whose keys are already counted, newest last. Stops one purchase from paying out twice. */
  receipts: string[];
}

export const MAX_RECEIPTS = 50;

export function defaultSettings(): Settings {
  return {
    masterVolume: 0.9,
    musicVolume: 0.6,
    sfxVolume: 0.9,
    muted: false,
    haptics: true,
    reduceFlashing: false,
    reduceMotion: false,
    visualSoundCues: false,
    showRtComparison: true,
  };
}

export function defaultStats(): Stats {
  return {
    runs: 0,
    levelsCleared: 0,
    reactions: 0,
    mistakes: 0,
    revivesUsed: 0,
    keysBought: 0,
    bestRt: null,
    rtSum: 0,
    rtCount: 0,
    bestRunLevels: 0,
    playTimeMs: 0,
    perGame: {},
    failReasons: {},
  };
}

export function defaultSave(nowMs = Date.now()): SaveData {
  return {
    version: SAVE_VERSION,
    progress: initialProgress(),
    stats: defaultStats(),
    settings: defaultSettings(),
    photoWarningAck: false,
    seenCast: [],
    attempts: {},
    createdAt: nowMs,
    receipts: [],
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number, min = -Infinity, max = Infinity): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const bool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const CAST_IDS = Object.keys(CAST_UNLOCK_LEVEL) as CastId[];
const TITLE_IDS = Object.keys(TITLES) as TitleId[];

/**
 * Accepts anything (corrupt JSON, older versions, hand-edited data) and returns a valid save.
 * Unknown fields are dropped; missing fields get defaults; numbers are clamped.
 */
export function sanitizeSave(raw: unknown, nowMs = Date.now()): SaveData {
  const base = defaultSave(nowMs);
  if (!isObj(raw)) return base;

  const p = isObj(raw.progress) ? raw.progress : {};
  const highestReached = Math.round(num(p.highestReached, 1, 1, MAX_LEVEL));
  const progress: ProgressState = {
    highestReached,
    highestCleared: Math.round(num(p.highestCleared, 0, 0, MAX_LEVEL)),
    keys: Math.round(num(p.keys, base.progress.keys, 0, 9999)),
    keyLevelsAwarded: Array.isArray(p.keyLevelsAwarded)
      ? [...new Set(p.keyLevelsAwarded.filter((l): l is number => typeof l === 'number' && l % 5 === 0 && l >= 5 && l <= MAX_LEVEL))]
      : [],
    unlockedCast: Array.isArray(p.unlockedCast)
      ? [...new Set(p.unlockedCast.filter((c): c is CastId => CAST_IDS.includes(c as CastId)))]
      : base.progress.unlockedCast,
    titles: Array.isArray(p.titles) ? [...new Set(p.titles.filter((t): t is TitleId => TITLE_IDS.includes(t as TitleId)))] : [],
  };
  for (const id of base.progress.unlockedCast) if (!progress.unlockedCast.includes(id)) progress.unlockedCast.push(id);
  // Everyone the player has already reached. Also migrates saves from the old ten-character
  // cast: unknown ids are dropped above, and their replacements are granted here.
  for (const id of CAST_IDS) if (CAST_UNLOCK_LEVEL[id] <= highestReached && !progress.unlockedCast.includes(id)) progress.unlockedCast.push(id);

  const s = isObj(raw.settings) ? raw.settings : {};
  const d = base.settings;
  const settings: Settings = {
    masterVolume: num(s.masterVolume, d.masterVolume, 0, 1),
    musicVolume: num(s.musicVolume, d.musicVolume, 0, 1),
    sfxVolume: num(s.sfxVolume, d.sfxVolume, 0, 1),
    muted: bool(s.muted, d.muted),
    haptics: bool(s.haptics, d.haptics),
    reduceFlashing: bool(s.reduceFlashing, d.reduceFlashing),
    reduceMotion: bool(s.reduceMotion, d.reduceMotion),
    visualSoundCues: bool(s.visualSoundCues, d.visualSoundCues),
    showRtComparison: bool(s.showRtComparison, d.showRtComparison),
  };

  const st = isObj(raw.stats) ? raw.stats : {};
  const perGame: Record<string, GameStats> = {};
  if (isObj(st.perGame)) {
    for (const [k, v] of Object.entries(st.perGame)) {
      if (!isObj(v)) continue;
      perGame[k] = { plays: num(v.plays, 0, 0), clears: num(v.clears, 0, 0), bestRt: numOrNull(v.bestRt) };
    }
  }
  const failReasons: Record<string, number> = {};
  if (isObj(st.failReasons)) {
    for (const [k, v] of Object.entries(st.failReasons)) if (typeof v === 'number' && v > 0) failReasons[k] = v;
  }
  const stats: Stats = {
    runs: num(st.runs, 0, 0),
    levelsCleared: num(st.levelsCleared, 0, 0),
    reactions: num(st.reactions, 0, 0),
    mistakes: num(st.mistakes, 0, 0),
    revivesUsed: num(st.revivesUsed, 0, 0),
    keysBought: num(st.keysBought, 0, 0),
    bestRt: numOrNull(st.bestRt),
    rtSum: num(st.rtSum, 0, 0),
    rtCount: num(st.rtCount, 0, 0),
    bestRunLevels: num(st.bestRunLevels, 0, 0),
    playTimeMs: num(st.playTimeMs, 0, 0),
    perGame,
    failReasons,
  };

  const attempts: Record<string, number> = {};
  if (isObj(raw.attempts)) {
    for (const [k, v] of Object.entries(raw.attempts)) if (typeof v === 'number' && v >= 0) attempts[k] = Math.floor(v);
  }

  return {
    version: SAVE_VERSION,
    progress,
    stats,
    settings,
    photoWarningAck: bool(raw.photoWarningAck, false),
    seenCast: Array.isArray(raw.seenCast) ? raw.seenCast.filter((c): c is CastId => CAST_IDS.includes(c as CastId)) : [],
    attempts,
    createdAt: num(raw.createdAt, nowMs, 0),
    receipts: Array.isArray(raw.receipts) ? raw.receipts.filter((r): r is string => typeof r === 'string').slice(-MAX_RECEIPTS) : [],
  };
}

export function parseSave(json: string | null, nowMs = Date.now()): SaveData {
  if (!json) return defaultSave(nowMs);
  try {
    return sanitizeSave(JSON.parse(json), nowMs);
  } catch {
    return defaultSave(nowMs);
  }
}

/** False for truncated or corrupt JSON (which parseSave replaces with defaults). */
export function isReadableSave(json: string): boolean {
  try {
    return isObj(JSON.parse(json));
  } catch {
    return false;
  }
}

/** Records a successful reaction into stats (pure). */
export function recordReaction(stats: Stats, gameId: string, rt: number | undefined): Stats {
  const next: Stats = { ...stats, reactions: stats.reactions + 1, perGame: { ...stats.perGame } };
  if (typeof rt === 'number' && Number.isFinite(rt) && rt > 0) {
    next.rtSum += rt;
    next.rtCount += 1;
    next.bestRt = stats.bestRt === null ? rt : Math.min(stats.bestRt, rt);
    const g = next.perGame[gameId] ?? { plays: 0, clears: 0, bestRt: null };
    next.perGame[gameId] = { ...g, bestRt: g.bestRt === null ? rt : Math.min(g.bestRt, rt) };
  }
  return next;
}
