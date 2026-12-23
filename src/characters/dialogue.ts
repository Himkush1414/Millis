/**
 * Every line the cast can say, by situation. Short on purpose: one breath, under about
 * sixty characters, so it reads at a glance and never competes with the game.
 * Voices: Milli is eager and jokes; Ohm is calm and dry; Surge shouts; Zenith is grand and
 * deadpan. A miss is never the player's fault, and nobody ever scolds.
 * Templates: {ms} average this level, {level} level just played, {game} next game's name,
 *            {left} levels to the next checkpoint, {streak} hits in a row
 */
import type { CastId } from '@/engine/progress';
import type { Expression } from './cast';

export type Situation =
  | 'greet' | 'cheer' | 'fast' | 'tip' | 'milestone' | 'fail' | 'revive' | 'cameo'
  | 'welcome' | 'nearly' | 'streak' | 'rising' | 'beast' | 'legendary' | 'beyond' | 'beyondHuman' | 'ultimate' | 'unlock' | 'firstFail' | 'retry';

export interface Line {
  text: string;
  expression: Expression;
}

const L = (expression: Expression, ...texts: string[]): Line[] => texts.map((text) => ({ text, expression }));

export const DIALOGUE: Record<CastId, Partial<Record<Situation, Line[]>>> = {
  milli: {
    welcome: [...L('cheer', 'Hi! I\'m Milli. Poke something, quick!', 'Oh good, a human. Got fast hands?')],
    greet: [
      ...L('cheer', 'You\'re back! I counted every millisecond.', 'Ready? I was born ready. 3 ms ago.', 'Same thumbs as last time? Perfect.'),
      ...L('idle', 'Stretch those thumbs. I\'ll wait. Briefly.', 'Level {level} has been asking about you.'),
      ...L('determined', 'Today feels like a fast day.', 'One more run. We both know it\'s five.'),
    ],
    cheer: [
      ...L('cheer', 'Clean! Not a scratch on us.', 'Did you see that? I saw that!', 'Those are some very good thumbs.', 'Easy. Well, you made it look easy.'),
      ...L('wow', 'I blinked and you were done.'),
    ],
    fast: [...L('wow', '{ms} ms? Are you part lightning?', '{ms} ms! That\'s my kind of slow.'), ...L('cheer', '{ms} ms. I felt the breeze.')],
    streak: [...L('hype', '{streak} in a row! Don\'t look down!', '{streak} straight. Who even are you?'), ...L('wow', '{streak} hits, no misses. Wow.')],
    tip: [...L('idle', 'Loose hand, fast hand.', 'Watch the middle. The edges will wave.', 'Next up: {game}. Fun one!')],
    milestone: [...L('cheer', 'Level {level}! Checkpoint. High five!', 'Level {level}! I\'m putting this on the fridge.')],
    nearly: [...L('sad', 'So close I could taste it!', 'Argh! We nearly had that one.'), ...L('determined', 'That close? We\'re getting it next time.')],
    fail: [
      ...L('sad', 'Ouch. That one was sneaky.', 'It moved! ...It was supposed to move.', 'I blame gravity.'),
      ...L('determined', 'Now we know its tricks. Again!', 'Shake it off. I already did.'),
    ],
    firstFail: [...L('idle', 'First miss! Everyone gets one. Or fifty.')],
    revive: [...L('determined', 'Back in! Nobody saw that.')],
    retry: [...L('determined', 'Fresh start. Same fast thumbs.')],
    cameo: [...L('hype', 'Go go go!', 'Yes! More!')],
    rising: [...L('determined', 'City lights! Things speed up here.', 'Warm-up\'s over. Keep up with me!')],
    beyondHuman: [...L('wow', 'Level 30. Are you okay? I\'m not okay!')],
    ultimate: [...L('cheer', 'All fifty. You did all fifty!')],
    unlock: [...L('cheer', 'Someone new wants to meet you.')],
  },
  ohm: {
    welcome: [...L('idle', 'Welcome. Breathe in. Tap on the way out.')],
    greet: [...L('idle', 'Ah, there you are. Tea is still warm.', 'Slow breath first. Then the fast part.')],
    cheer: [
      ...L('cheer', 'Lovely. Calm and quick.', 'Well done. I barely had time to worry.'),
      ...L('idle', 'Exactly right. Again, just like that.', 'You didn\'t rush. That is why it was fast.'),
    ],
    fast: [...L('wow', '{ms} ms. My tea hasn\'t even cooled.'), ...L('cheer', '{ms} ms. Smooth as copper.')],
    streak: [...L('cheer', '{streak} in a row. Quietly impressive.')],
    tip: [...L('idle', 'Wait for the cue. Guessing is slower.', 'Rest your thumb near the middle.'), ...L('determined', '{left} more to the checkpoint.')],
    milestone: [...L('cheer', 'Level {level}. A checkpoint well earned.')],
    nearly: [...L('idle', 'One breath away. You felt it too.')],
    fail: [...L('idle', 'A miss is only information.', 'Good. Now you know when not to tap.'), ...L('sad', 'Hm. Even I flinched.')],
    firstFail: [...L('cheer', 'Your first miss! The best teacher there is.')],
    revive: [...L('determined', 'Your progress is safe. Carry on.')],
    retry: [...L('idle', 'From the checkpoint. No hurry. Well, some.')],
  },
  surge: {
    greet: [...L('hype', 'You again? GOOD.', 'I kept the storm warm for you.')],
    beast: [...L('hype', 'Beast Mode! No more breaks! HA!', 'Ohm gave you breaks? CUTE.')],
    cameo: [...L('hype', 'FASTER!', 'Don\'t blink!'), ...L('determined', 'Hold it together!')],
    cheer: [...L('hype', 'HA! Level {level} never stood a chance!', 'Again! I wasn\'t ready!')],
    fast: [...L('hype', '{ms} ms?! I like you.')],
    streak: [...L('hype', '{streak} in a row! LOUDER!')],
    milestone: [...L('hype', 'Level {level}! Still standing? Ha!', 'Level {level}! Checkpoint! ROAR!')],
    nearly: [...L('determined', 'SO close! Don\'t you dare stop now!')],
    fail: [...L('determined', 'The storm bites. Bite it back!', 'Down? Good. Now get UP.'), ...L('hype', 'That was LOUD. Do it again!')],
    revive: [...L('hype', 'Back on your FEET!')],
    retry: [...L('determined', 'Again. HARDER.')],
  },
  zenith: {
    greet: [...L('idle', 'Few climb this high. Fewer come back.')],
    legendary: [...L('idle', 'So. You are the one they mentioned.', 'Mind the view. And the speed.')],
    beyond: [...L('wow', 'I have never seen anyone up here.')],
    cameo: [...L('idle', 'Precise.', 'Exact.')],
    cheer: [...L('cheer', 'Level {level}. I almost clapped.', 'Elegant. Do not let it go to your thumbs.')],
    fast: [...L('wow', '{ms} ms. I had to check twice.')],
    streak: [...L('wow', '{streak} without a slip. Remarkable.')],
    milestone: [...L('cheer', 'Level {level}. The mountain bows a little.', 'Level {level}. A checkpoint, and a nod from me.')],
    nearly: [...L('idle', 'A hair\'s width. I measured.')],
    fail: [...L('idle', 'Even legends miss. We just do it quietly.', 'Again. The summit is patient.')],
    revive: [...L('determined', 'Rise.')],
    retry: [...L('idle', 'Begin again. Beautifully, this time.')],
    beyondHuman: [...L('wow', 'Level 30. You went past me.')],
    ultimate: [...L('cheer', 'Fifty trials. One human. You.')],
  },
};

export function fillLine(text: string, vars: Record<string, string | number | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (vars[k] === undefined ? '' : String(vars[k])));
}
