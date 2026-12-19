/**
 * Every line the cast can say, by situation. Short on purpose: one breath, under about
 * sixty characters, so it reads at a glance and never competes with the game.
 * Templates: {ms} average this level · {best} best · {level} level just played
 *            {next} next level · {game} next game's name · {left} levels to the next checkpoint
 */
import type { CastId } from '@/engine/progress';
import type { Expression } from './cast';

export type Situation =
  | 'greet' | 'cheer' | 'fast' | 'tip' | 'milestone' | 'fail' | 'revive' | 'cameo'
  | 'beast' | 'legendary' | 'beyond' | 'beyondHuman' | 'ultimate' | 'unlock' | 'firstFail' | 'retry';

export interface Line {
  text: string;
  expression: Expression;
}

const L = (expression: Expression, ...texts: string[]): Line[] => texts.map((text) => ({ text, expression }));

export const DIALOGUE: Record<CastId, Partial<Record<Situation, Line[]>>> = {
  milli: {
    greet: [...L('cheer', 'Ready when you are.', 'One more run?'), ...L('idle', 'Every millisecond counts.')],
    cheer: [...L('cheer', 'Clean. Level {level} done.', 'That was quick.', 'Nice hands.'), ...L('wow', 'Faster than I expected.')],
    fast: [...L('wow', '{ms} ms. Sharp.', '{ms} ms average. Keep that rhythm.')],
    tip: [...L('idle', 'Relax your hand. Tense is slow.', 'Watch the centre. Let the edges come.', 'Next: {game}.')],
    milestone: [...L('cheer', 'Level {level}. Checkpoint saved.', 'Level {level}. Look how far you came.')],
    fail: [...L('sad', 'Close. Shake it off.', 'Everyone misses. Breathe.'), ...L('determined', 'Again. You have this.')],
    firstFail: [...L('idle', 'First miss. Now you know the timing.')],
    revive: [...L('determined', 'Back in. Same focus.')],
    retry: [...L('determined', 'From the checkpoint. Fresh start.')],
    cameo: [...L('hype', 'Keep going.', 'Stay sharp.')],
    beyondHuman: [...L('wow', 'Level 30. Beyond human.')],
    ultimate: [...L('cheer', 'All fifty. That was you.')],
    unlock: [...L('cheer', 'Someone new is watching.')],
  },
  ohm: {
    greet: [...L('idle', 'Slow breath. Then begin.', 'Steady first. Speed follows.')],
    cheer: [...L('cheer', 'Well done. Level {level} clear.', 'Good. Calm and quick.'), ...L('idle', 'Exactly right.')],
    fast: [...L('wow', '{ms} ms. Well above average.')],
    tip: [
      ...L('idle', 'Next is {game}. Read the rule once.', 'Wait for the cue. Never guess.', 'Rest your thumb near the middle.'),
      ...L('determined', '{left} more to the checkpoint.'),
    ],
    milestone: [...L('cheer', 'Level {level}. A checkpoint well earned.')],
    fail: [...L('idle', 'A miss teaches the timing.', 'Pause. Then try again.'), ...L('sad', 'Too early. Wait for it.')],
    firstFail: [...L('idle', 'Everyone misses once. Look again.')],
    revive: [...L('determined', 'Your progress is safe. Continue.')],
    retry: [...L('idle', 'Back to the checkpoint. Calm start.')],
  },
  surge: {
    greet: [...L('hype', 'No breaks from here.')],
    beast: [...L('hype', 'Beast Mode. No breathers now.', 'Breaks are over. Go.')],
    cameo: [...L('hype', 'Faster.', 'Don\'t blink.', 'More.'), ...L('determined', 'Hold it together.')],
    cheer: [...L('hype', 'Level {level} crushed.', 'Again. Faster.')],
    fast: [...L('hype', '{ms} ms. That\'s heat.')],
    milestone: [...L('hype', 'Level {level}. Still standing.', 'Level {level}. Checkpoint. Keep the fire.')],
    fail: [...L('determined', 'Shake it out. Back in.', 'The beast bites. Bite back.')],
    revive: [...L('hype', 'Back on. No mercy.')],
    retry: [...L('determined', 'Again. Harder.')],
  },
  zenith: {
    greet: [...L('idle', 'Few reach this far.')],
    legendary: [...L('idle', 'Legendary. Few have stood here.', 'This is the top of the curve.')],
    beyond: [...L('wow', 'Beyond human now.')],
    cameo: [...L('idle', 'Precise.', 'Steady.', 'Exact.')],
    cheer: [...L('cheer', 'Level {level}. Flawless enough.', 'Graceful.')],
    fast: [...L('wow', '{ms} ms. Rare air.')],
    milestone: [...L('cheer', 'Level {level}. The checkpoint holds.', 'Level {level}. Remarkable.')],
    fail: [...L('idle', 'Even legends miss.', 'Breathe. The limit waits.')],
    revive: [...L('determined', 'Rise again.')],
    retry: [...L('idle', 'Begin again, calmly.')],
    beyondHuman: [...L('wow', 'Level 30. You went beyond.')],
    ultimate: [...L('cheer', 'Fifty trials. One human. You.')],
  },
};

export function fillLine(text: string, vars: Record<string, string | number | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] === undefined ? '' : String(vars[k])));
}
