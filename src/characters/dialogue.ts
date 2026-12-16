/**
 * Every line the cast can say, by situation. Templates:
 *   {ms} average reaction this level · {best} best reaction · {level} level just played
 *   {next} next level · {game} next game's name · {left} levels to the next checkpoint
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
    greet: [
      ...L('cheer', 'Hi hi hi! Ready to be fast?', 'Every millisecond is a tiny adventure. Let\'s go!', 'I saved you a spark. It\'s warm.'),
      ...L('idle', 'I timed your last blink. Very elegant.', 'Fun fact: I was born 0.001 seconds ago. Still counting!'),
    ],
    cheer: [
      ...L('cheer', 'YES! That was electric!', 'You and me? Same frequency.', 'Level {level}, done and dusted!', 'Zap-zap! Look at you go!', 'I felt that one in my sparkles.'),
      ...L('wow', 'Whoa. Did your fingers just teleport?', 'Okay, show-off. I love it.'),
      ...L('hype', 'Faster than gossip! Faster than light! Okay, maybe not light.'),
    ],
    fast: [
      ...L('wow', '{ms} ms average?! That\'s spark speed!', 'Your reflexes just made me flicker.', '{ms} ms. I\'m telling everyone.'),
    ],
    tip: [
      ...L('idle', 'Breathe out before you start. Calm fingers are fast fingers.', 'Look at the middle of the screen. Let the edges come to you.', 'Next up: {game}. I believe in you a normal amount. Which is a LOT.'),
      ...L('determined', 'Relax your hand. Tense muscles are slow muscles!'),
    ],
    milestone: [
      ...L('hype', 'Level {level}! That\'s a whole checkpoint of you!', 'Checkpoint! I\'m making it a holiday.'),
      ...L('cheer', 'Look how far we\'ve come. Okay, you came. I sparkled nearby.'),
    ],
    fail: [
      ...L('sad', 'Ouch. That one was sneaky.', 'Hey. Shake it off. I still think you\'re electric.'),
      ...L('determined', 'Close! The next one is yours.', 'Mistakes are just sparks that went sideways. Again?'),
    ],
    revive: [...L('hype', 'Back in the fight! Sparks don\'t quit!', 'Second wind, first-class reflexes. GO!')],
    cameo: [...L('hype', 'GO GO GO!', 'Zap it!', 'Keep the spark!', 'Faster!', 'You\'re glowing!')],
    beast: [...L('determined', 'Beast Mode. No breaks now. I\'ll be right here, burning bright.')],
    legendary: [...L('wow', 'Gold?! I\'ve gone GOLD! That means YOU went legendary!')],
    beyond: [...L('wow', 'Everything is... prismatic. Are we still allowed to be here?')],
    beyondHuman: [...L('hype', 'You did it. Level 30. That isn\'t human anymore. That\'s LEGEND.')],
    ultimate: [...L('cheer', 'Fifty. All fifty. I was there for every millisecond. Thank you for taking me with you.')],
    retry: [...L('determined', 'Back to the checkpoint. We know the way now.', 'Warm-up round two. This time with style.')],
  },
  tock: {
    greet: [
      ...L('idle', 'Ah, punctual as ever. Shall we begin?', 'Tick. Tock. That is all the theory you need today.', 'Welcome back. I have polished my monocle for the occasion.'),
    ],
    cheer: [
      ...L('cheer', 'Splendid timing. Truly splendid.', 'Precisely as I predicted. Well, roughly.', 'Level {level}: complete. My gears are positively whirring.', 'Textbook. I may add you to the textbook.'),
      ...L('idle', 'Most satisfactory. Onward.', 'Your rhythm improves with every tick.'),
    ],
    fast: [...L('wow', '{ms} milliseconds. I had to check my own calibration.', 'Remarkable. The average human needs about 220 ms. You needed {ms}.')],
    tip: [
      ...L('idle', 'Next: {game}. Read the rule twice, react once.', 'A secret: do not chase the target. Wait for it to come to you.', 'The ring closing in is your clock. Trust it.', 'Uncertainty slows us down. Decide what you will do before it happens.', 'Choices cost time. That is Hick\'s law, and it is rather rude.'),
      ...L('determined', 'Keep your thumb hovering, not resting. Every millimetre counts.'),
    ],
    milestone: [...L('cheer', 'A checkpoint! Your future self thanks you.', 'Level {level}. I shall note it in my ledger in gold ink.')],
    fail: [
      ...L('sad', 'Hm. Even clocks skip a beat now and then.', 'A small slip. Nothing a fresh tick cannot fix.'),
      ...L('determined', 'Observe what happened, then try once more. That is how mastery is built.'),
    ],
    revive: [...L('determined', 'A second chance. Use it wisely, and quickly.')],
    cameo: [...L('idle', 'Steady.', 'On time!', 'Precisely.')],
    retry: [...L('idle', 'From the checkpoint, then. Practice is never wasted time.')],
    unlock: [...L('cheer', 'I shall be your guide through the early ticks.')],
  },
  bloop: {
    greet: [...L('cheer', 'Oh! H-hi! I wobbled all morning waiting for you.', 'Bloop! That means hello. And also bloop.')],
    cheer: [
      ...L('cheer', 'Y-you did it! I\'m so happy I\'m jiggling!', 'Wobble wobble! That\'s my victory dance!', 'Eee! Level {level}!'),
      ...L('wow', 'H-how are you so fast?! I\'m still finishing my cheer from last time!'),
    ],
    fast: [...L('wow', '{ms} ms... I need to sit down. I\'m always sitting down. But still.')],
    tip: [...L('idle', 'P-psst. {game} is next. It\'s a bit scary. But you\'re braver than me!', 'If you feel nervous, wobble a little. It helps. Trust me.')],
    fail: [...L('sad', 'Oh no oh no. It\'s okay! It\'s okay. Bloop.', 'I-I\'d give you a hug but I\'m very sticky.')],
    revive: [...L('hype', 'You\'re back! I knew it! I mean I hoped it! I KNEW it!')],
    cameo: [...L('cheer', 'Bloop!', 'Go go!', 'Eee!')],
    unlock: [...L('wow', 'Oh! You found me. I was hiding behind level 3. Hi!')],
  },
  volta: {
    greet: [...L('hype', 'YO! The crowd\'s here! The crowd is me! LET\'S GO!', 'Mic check, reflex check — both CRANKED.')],
    cheer: [
      ...L('hype', 'DROP THAT BEAT! Level {level} is DONE!', 'That combo? Pure voltage!', 'The bass is dropping and so are the targets!', 'Ten out of ten. Turn it up to eleven!'),
      ...L('cheer', 'Smooth! Like a perfect crossfade.'),
    ],
    fast: [...L('wow', '{ms} MILLISECONDS?! Somebody check the speakers, they\'re smoking!')],
    tip: [...L('determined', 'Next track: {game}. Feel the rhythm, then break it.', 'Don\'t think. Vibe. Then hit.')],
    fail: [...L('sad', 'Record scratch... It happens to the best DJs.'), ...L('determined', 'Rewind, remix, replay. You got this!')],
    revive: [...L('hype', 'ENCORE! The crowd wants MORE!')],
    cameo: [...L('hype', 'TURN IT UP!', 'BOOM!', 'VOLTAGE!', 'Don\'t stop!', 'Louder!')],
    beast: [...L('hype', 'Beast Mode, baby! No breaks, all bass!')],
    unlock: [...L('hype', 'Level 8 and the party just started. Volta\'s in the house!')],
  },
  glitch: {
    fail: [
      ...L('idle', 'Hi. I\'m Glitch. I show up when things go sideways. Nothing personal.', 'Error 404: perfect run not found. Try again?'),
      ...L('determined', 'Fun fact: I\'m made of mistakes and I\'m doing great. You will too.', 'Look at the X. That\'s where it went wrong. Now you know.', 'Plot twist: the game didn\'t beat you. It taught you.'),
      ...L('sad', 'Bzzt. My pixels feel that one too.'),
    ],
    firstFail: [...L('cheer', 'First mistake! Congrats, you unlocked me. Every legend has met me at least once.')],
    retry: [...L('idle', 'Rebooting from checkpoint... done. Your move.')],
    cameo: [...L('idle', 'bzzt!', '01100111 01101111!')],
  },
  kaboom: {
    beast: [...L('hype', 'BEAST. MODE. No breathers, no brakes, just BOOM!', 'I\'ve been waiting ALL GAME for this. LIGHT THE FUSE!')],
    cheer: [...L('hype', 'KA-BOOM! That level just exploded!', 'Level {level}? DEMOLISHED.', 'My fuse got SHORTER just watching that!')],
    fast: [...L('wow', '{ms} ms?! That\'s faster than my fuse!')],
    cameo: [...L('hype', 'BOOM!', 'NO BRAKES!', 'FASTER!', 'KEEP BURNING!', 'IGNITE!', 'NEXT!')],
    fail: [...L('sad', 'Fizzle... Even bombs misfire sometimes.'), ...L('determined', 'Relight the fuse. Again!')],
    revive: [...L('hype', 'FUSE RELIT! GO GO GO!')],
    milestone: [...L('hype', 'CHECKPOINT! That deserves fireworks. I AM the fireworks!')],
    unlock: [...L('hype', 'Level 15! Welcome to the Beast. I\'m Kaboom. I explode with joy. Literally.')],
  },
  nyx: {
    legendary: [...L('idle', 'You have stepped into gold. Few hands are this quick. Fewer hearts are this steady.')],
    cheer: [...L('idle', 'Like moonlight on water. Effortless.', 'Level {level} bows to you.', 'I saw that. The stars saw it too.'), ...L('cheer', 'Beautiful. Truly.')],
    fast: [...L('wow', '{ms} ms... you move like a shadow chasing light.')],
    cameo: [...L('idle', 'Breathe.', 'See it.', 'Now.', 'Graceful.')],
    fail: [...L('sad', 'Even the moon has phases. You will rise again.')],
    revive: [...L('determined', 'Rise, little light.')],
    milestone: [...L('cheer', 'A checkpoint under a golden sky. Rest your eyes for half a heartbeat.')],
    unlock: [...L('wow', 'You found the light. I am Nyx. I will watch over your legend.')],
  },
  aurum: {
    cheer: [...L('hype', 'GLORIOUS! Level {level} falls before you!', 'The golden wing salutes you!'), ...L('cheer', 'Magnificent form. Truly regal reflexes.')],
    fast: [...L('wow', '{ms} milliseconds. They will write songs about this. I will write them.')],
    cameo: [...L('hype', 'RISE!', 'GLORY!', 'SOAR!', 'GOLDEN!')],
    milestone: [...L('hype', 'A legend\'s checkpoint! Let the trumpets sound!')],
    fail: [...L('determined', 'A phoenix falls only to rise brighter. Again!')],
    revive: [...L('hype', 'FROM THE ASHES! RISE!')],
    unlock: [...L('hype', 'Level 25! I, Aurum, rise only for the relentless. That means you.')],
    beyondHuman: [...L('hype', 'BEYOND HUMAN! The golden wing bows to the Millis Legend!')],
  },
  prism: {
    beyond: [...L('idle', 'Beyond the limit, time splits like light. I will show you every colour of a millisecond.')],
    cheer: [...L('idle', 'Every facet of you is sharp.', 'Level {level}, refracted to perfection.'), ...L('wow', 'Your reaction just split into a rainbow.')],
    fast: [...L('wow', '{ms} ms. I can see it in ultraviolet.')],
    cameo: [...L('idle', 'Clarity.', 'Shine.', 'See all.', 'Refract!')],
    fail: [...L('sad', 'A crack lets the light in. Try again.')],
    revive: [...L('determined', 'Realign. Refocus. Release.')],
    unlock: [...L('wow', 'You crossed level 30. Few have seen me. Welcome, Legend.')],
  },
  chrono: {
    ultimate: [...L('idle', 'Fifty trials. One human. I have kept the last millisecond for you since the beginning of time. It is yours now.')],
    unlock: [...L('idle', 'So. You have reached the end of the road. I am Chrono. Show me what one human can do.')],
    cameo: [...L('idle', 'Time watches.', 'Steady, mortal.', 'Now.')],
    cheer: [...L('idle', 'Time itself paused to watch that.', 'The sand fell slower for you just now.', 'Level {level}. I will remember it for a thousand years.')],
    fast: [...L('wow', '{ms} milliseconds. In all my ages, rarely have I seen it.')],
    fail: [...L('determined', 'Time is patient. So am I. Again.', 'Every grain of sand gets another turn. So do you.')],
    milestone: [...L('idle', 'A checkpoint in the river of time. Drink, then continue.')],
  },
};

/** Fills in {placeholders}. Unknown keys are left out cleanly. */
export function fillLine(text: string, vars: Record<string, string | number | undefined>): string {
  return text.replace(/\{(\w+)\}/g, (_m, k: string) => {
    const v = vars[k];
    return v === undefined ? '' : String(v);
  });
}
