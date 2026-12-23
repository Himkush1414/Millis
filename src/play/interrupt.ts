/**
 * What happens when the player leaves the app or presses Android's back button, for every step
 * of a run. Pure, so each case is tested. A run must never go on while nobody is looking.
 */
export type Step =
  | 'intro' | 'countdown' | 'flash' | 'play' | 'clear' | 'breather' | 'milestone' | 'stinger'
  | 'cinematic30' | 'cinematic50' | 'fail' | 'reviveCount';

/** Steps with a clock that leads into play. Pausing stops the clock and resuming restarts it. */
const LEADS_TO_PLAY: ReadonlySet<Step> = new Set<Step>(['countdown', 'flash', 'reviveCount', 'breather']);

export function canPause(step: Step): boolean {
  return step === 'play' || LEADS_TO_PLAY.has(step);
}

/** Play needs a fresh 3-2-1 after a pause. The other steps simply start over. */
export function needsCountdown(step: Step): boolean {
  return step === 'play';
}

export type BackAction = 'resume' | 'pause' | 'quit' | 'ignore';

/** Back never drops a run by accident: it pauses first. On a card with a menu button it is that button. */
export function backAction(step: Step, paused: boolean): BackAction {
  if (paused) return 'resume';
  if (canPause(step)) return 'pause';
  if (step === 'intro' || step === 'fail') return 'quit';
  return 'ignore'; // a moment that passes by itself or has one button
}
