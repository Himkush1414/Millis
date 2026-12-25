/**
 * The run state machine. A run starts at a checkpoint and climbs level by level
 * until the player fails without reviving, or clears level 50.
 *
 *   intro ──begin──▶ playing ──(progress = target)──▶ cleared ──advance──▶ intro (next level)
 *                       │                                  └──(level 50)──▶ complete
 *                       └──fail──▶ failed ──revive──▶ reviving ──resume──▶ playing
 *                                     └──giveUp──▶ over
 */
import { MAX_LEVEL } from './difficulty';

export type RunPhase = 'intro' | 'playing' | 'cleared' | 'failed' | 'reviving' | 'over' | 'complete';

export interface FailInfo {
  reason: string;
  /** How late the player was, when the failure was a timeout on a known window. */
  lateByMs?: number;
}

export interface RunState {
  startLevel: number;
  level: number;
  /** Attempt counter for the current level, used for the seed. */
  attempt: number;
  progress: number;
  target: number;
  /** Mistakes forgiven so far in this level (sparesFor in difficulty.ts). */
  slips: number;
  phase: RunPhase;
  revived: boolean;
  fail: FailInfo | null;
  levelsCleared: number;
  /** Reaction times (ms) recorded during this level. */
  levelRts: number[];
  /** All reaction times this run. */
  runRts: number[];
  /** Monotonic counter bumped whenever the game must remount (new level or revive). */
  mountKey: number;
}

export type RunAction =
  | { type: 'begin' }
  | { type: 'success'; rt?: number }
  | { type: 'slip' }
  | { type: 'fail'; fail: FailInfo }
  | { type: 'revive' }
  | { type: 'resume' }
  | { type: 'giveUp' }
  | { type: 'advance'; target: number };

export function createRun(startLevel: number, target: number, attempt = 0): RunState {
  return {
    startLevel,
    level: startLevel,
    attempt,
    progress: 0,
    target,
    slips: 0,
    phase: 'intro',
    revived: false,
    fail: null,
    levelsCleared: 0,
    levelRts: [],
    runRts: [],
    mountKey: 0,
  };
}

export function canRevive(run: RunState, keys: number): boolean {
  return run.phase === 'failed' && !run.revived && keys > 0;
}

export function runReducer(state: RunState, action: RunAction): RunState {
  switch (action.type) {
    case 'begin':
      if (state.phase !== 'intro') return state;
      return { ...state, phase: 'playing' };

    case 'success': {
      if (state.phase !== 'playing') return state;
      const rt = action.rt;
      const valid = typeof rt === 'number' && Number.isFinite(rt) && rt >= 0;
      const progress = state.progress + 1;
      return {
        ...state,
        progress,
        levelRts: valid ? [...state.levelRts, rt] : state.levelRts,
        runRts: valid ? [...state.runRts, rt] : state.runRts,
        phase: progress >= state.target ? 'cleared' : 'playing',
        levelsCleared: progress >= state.target ? state.levelsCleared + 1 : state.levelsCleared,
      };
    }

    case 'slip':
      return state.phase === 'playing' ? { ...state, slips: state.slips + 1 } : state;

    case 'fail':
      if (state.phase !== 'playing') return state;
      return { ...state, phase: 'failed', fail: action.fail };

    case 'revive':
      // Only one revive per run. The store spends the key.
      if (state.phase !== 'failed' || state.revived) return state;
      return { ...state, phase: 'reviving', revived: true };

    case 'resume':
      if (state.phase !== 'reviving') return state;
      return { ...state, phase: 'playing', fail: null, mountKey: state.mountKey + 1 };

    case 'giveUp':
      if (state.phase !== 'failed') return state;
      return { ...state, phase: 'over' };

    case 'advance': {
      if (state.phase !== 'cleared') return state;
      if (state.level >= MAX_LEVEL) return { ...state, phase: 'complete' };
      return {
        ...state,
        level: state.level + 1,
        attempt: 0,
        progress: 0,
        target: action.target,
        slips: 0,
        phase: 'intro',
        fail: null,
        levelRts: [],
        mountKey: state.mountKey + 1,
      };
    }
    default:
      return state;
  }
}
