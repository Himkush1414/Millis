/**
 * The story, told once. Zenith holds the summit and says no human gets under the limit; Milli
 * bets on you. Each beat is one line on a break that exists anyway, never during play, and only
 * the first time a level is cleared. After that the cast goes back to small talk (dialogue.ts).
 */
import type { CastId } from '@/engine/progress';
import type { Expression } from './cast';

export interface Beat {
  speaker: CastId;
  text: string;
  expression: Expression;
}

const b = (speaker: CastId, expression: Expression, text: string): Beat => ({ speaker, expression, text });

/** After clearing this level. Only levels followed by a breather or a milestone can carry one. */
export const STORY: Readonly<Record<number, Beat>> = {
  1: b('milli', 'cheer', 'See that mountain far away? We\'re going up it.'),
  3: b('ohm', 'idle', 'Zenith lives up there and says humans are too slow.'),
  5: b('milli', 'determined', 'Too slow? You? I took that bet.'),
  7: b('ohm', 'cheer', 'You are ready for the city. I packed tea.'),
  10: b('milli', 'wow', 'Level 10! Zenith sent a letter. It says "Hm."'),
  12: b('ohm', 'idle', 'Clouds ahead. That is Surge. Loud, but fair.'),
  14: b('milli', 'determined', 'No more breaks after this. Hold on to me!'),
  19: b('surge', 'hype', 'You beat my STORM! Go tell Zenith!'),
  25: b('zenith', 'wow', 'Halfway up my mountain. That is new.'),
  35: b('zenith', 'idle', 'I stopped here once. You did not even slow down.'),
  40: b('milli', 'hype', 'Ten to go! Zenith is climbing behind us!'),
  45: b('surge', 'hype', 'We all came to watch! No pressure! HA!'),
};

export function storyBeat(cleared: number, firstTime: boolean): Beat | null {
  return firstTime ? (STORY[cleared] ?? null) : null;
}
