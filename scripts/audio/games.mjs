/**
 * One signature per game: a cue (something appeared) and an ok (you hit it), made from the game's
 * own material and one short motif. A few games have a sound of their own for a rule you hear.
 *
 * Each chapter has a palette and a room, so a new chapter sounds like a new place:
 *   Warm-up  felt, wood, water      close and warm
 *   Rising   keys, strings, latches a small bright room
 *   Beast    steel, skin, current   dry and near
 *   Legendary bowls, glass, stone   a hall
 *   Beyond   pure tones, pulses     space
 *
 * Notes stay in A minor pentatonic (A C D E G), the key of all the music, between A3 and A5 for the
 * most part. The miss is shared by a whole chapter: it is the one sound a player must know at once.
 */
import { decay, drive, echo, filter, fm, hz, mix, osc, pink, space, swell } from './dsp.mjs';
import {
  air, bass, bowl, card, choir, chord, clap, current, drop, drum, felt, glass, gong, hat, horn, impact, keys, kick, knock, latch,
  mallet, pluck, pulse, run, sine, snare, steel, stone, synth, tick, wood,
} from './instruments.mjs';

/** What every hit shares: a small contact on top and a knock underneath. The game's own body is between them. */
const hit = (body, low = 0.5) => mix([body], [tick(1700, 0.006, 41), 0, 0.2], [knock('A2', 0.1), 0, low * 0.5]);
const swish = (from, to, dur = 0.12) => air(dur, from, to, 42);
const grain = (dur, f, seed) => filter(pink(dur, (t) => 1.4 * swell(t, dur, dur * 0.2, dur * 0.6), seed), 'bp', f, 0.8);

const ROOMS = {
  warmup: { t60: 0.32, wet: 0.1, size: 0.7, tone: 2600 },
  rising: { t60: 0.28, wet: 0.09, size: 0.55, tone: 3600 },
  beast: { t60: 0.2, wet: 0.07, size: 0.45, tone: 2400 },
  legendary: { t60: 0.6, wet: 0.13, size: 1.2, tone: 2800 },
  beyond: { t60: 0.5, wet: 0.12, size: 1, tone: 3400 },
};

export const CHAPTERS = {
  warmup: {
    'first-spark': { cue: () => felt('E4', 0.3), ok: () => hit(run(felt, ['A4', 'E5'], 0.05, 0.5)) },
    'mole-mash': { cue: () => mix([wood('D4', 0.09)], [grain(0.08, 700, 43), 0.01, 0.6]), ok: () => hit(mix([drum('A3', 0.16)], [mallet('D5', 0.25), 0.012, 0.7]), 1),
      bomb: () => mix([impact(0.5, 44)], [steel('D3', 0.3), 0, 0.4]) },
    'green-light': { cue: () => mix([latch(1500, 0.02)], [keys('G4', 0.22, 0.6), 0.02, 0.6]), ok: () => hit(run(keys, ['C5', 'G5'], 0.06, 0.4, 0.8)) },
    'dot-trail': { cue: () => drop('D4', 0.18), ok: () => hit(mix([drop('A4', 0.16)], [drop('D5', 0.18), 0.06, 0.9]), 0.2) },
    'light-chain': { cue: () => glass('C5', 0.22), ok: () => hit(run(glass, ['E5', 'G5'], 0.055, 0.4), 0.3) },
    'zero-stop': { cue: () => pulse('A4', 0.08), ok: () => hit(mix([pulse('A4', 0.06)], [pulse('A5', 0.16), 0.06], [swish(400, 1800, 0.2), 0, 0.4])) },
    'pulse-sync': { ok: () => hit(mix([drum('A3', 0.14), 0, 0.7], [chord(['C4', 'E4', 'A4'], 0.26, 1500)]), 0.8),
      beat: () => mix([kick(0.2), 0, 0.8], [mallet('A3', 0.22)], [wood('A4', 0.09)], [hat(0.03), 0, 0.12]) },
  },
  rising: {
    'orbit': { cue: () => sine('G4', 0.16, 2), ok: () => hit(mix([sine('A4', 0.24, 3)], [glass('E5', 0.36), 0.04, 0.6]), 0.3) },
    'twin-taps': { cue: () => mix([wood('G4', 0.07)], [wood('A4', 0.07), 0.05]), ok: () => hit(mix([pluck('C5', 0.4)], [pluck('E5', 0.4), 0.004])) },
    'word-clash': { cue: () => mix([card(45, 1000)], [pluck('A3', 0.16, 0.8), 0, 0.8]), ok: () => hit(mix([card(46, 1000), 0, 0.7], [run(pluck, ['A3', 'E4', 'A4'], 0.028, 0.35, 0.3), 0.01])) },
    'lane-dodge': { cue: () => mix([bass('A2', 0.14, 900)], [swish(300, 900, 0.14), 0, 0.7]), ok: () => hit(mix([swish(1900, 420, 0.18)], [mallet('D4', 0.3), 0.02, 0.8]), 0.7) },
    'odd-one-out': { cue: () => run(wood, ['C5', 'E5'], 0.04, 0.06), ok: () => hit(mix([wood('G4', 0.08)], [mallet('E5', 0.4), 0.035])) },
    'sound-snap': { ok: () => hit(mix([chord(['C4', 'G4'], 0.22, 1300)], [keys('C5', 0.4), 0.03, 0.7])),
      snap: () => mix([tick(1100, 0.04, 47), 0, 1.6], [tick(1900, 0.014, 48), 0.004], [wood('A4', 0.1), 0, 1.1]) },
    'mirror-tap': { cue: () => echo(drop('G4', 0.12), 0.09, 0.2, 0.4, 0.12), ok: () => hit(echo(felt('A4', 0.35), 0.08, 0.3, 0.5, 0.2)) },
  },
  beast: {
    'laser-gate': { cue: () => mix([synth('A3', 0.16, 1500)], [latch(1300), 0.01, 0.6]), ok: () => hit(mix([steel('D4', 0.2), 0, 0.5], [run(synth, ['D4', 'A4'], 0.05, 0.2, 2200)]), 0.8),
      laser: () => mix([drive(osc('saw', 0.32, (t) => 110 + 90 * Math.exp(-t * 9), (t) => 0.5 * swell(t, 0.32, 0.006, 0.2)), 2), 0, 0.7], [swish(2400, 500, 0.28), 0, 0.7]) },
    'peripheral-ping': { cue: () => echo(sine('E5', 0.12), 0.11, 0.35, 0.35, 0.22), ok: () => hit(echo(sine('A4', 0.22), 0.11, 0.35, 0.4, 0.25), 0.8) },
    'number-rush': { cue: () => mix([run(wood, ['G4', 'A4', 'C5'], 0.04, 0.06)], [tick(1300, 0.006, 65), 0, 0.4]), ok: () => hit(mix([latch(1500), 0, 0.6], [pluck('G4', 0.35, 0.3)]), 0.7) },
    'ghost-tracking': { cue: () => mix([choir('D4', 0.3)], [swish(500, 1100, 0.26), 0, 0.4]), ok: () => hit(mix([choir('A4', 0.3)], [keys('A4', 0.45), 0, 0.8], [keys('C5', 0.4), 0.05, 0.4])) },
    'lights-out': { cue: () => mix([synth('D4', 0.2, 1900)], [keys('A4', 0.22, 1), 0.012, 0.9]), ok: () => hit(mix([synth('A3', 0.3, 2600)], [synth('E4', 0.28, 2600), 0.02], [swish(250, 1500, 0.24), 0, 0.7]), 1),
      light: () => mix([latch(1000, 0.014), 0, 0.8], [keys('A3', 0.2, 0.7), 0.012]),
      abort: () => mix([stone('G3', 0.08), 0, 0.8], [wood('E4', 0.07), 0.04, 0.6]) },
  },
  legendary: {
    'gravity-flip': { cue: () => mix([sine('D5', 0.18, -3), 0, 0.8], [swish(600, 1500, 0.12), 0, 0.6]), ok: () => hit(mix([knock('G3', 0.12), 0, 0.7], [run(glass, ['G4', 'D5'], 0.045, 0.4)]), 0.9) },
    'echo-rhythm': { ok: () => hit(echo(mix([drum('E3', 0.16)], [mallet('A4', 0.3)]), 0.125, 0.35, 0.4, 0.22), 0.7),
      beat: () => echo(mix([drum('A3', 0.16)], [wood('E4', 0.08), 0, 0.8]), 0.125, 0.25, 0.25, 0.12) },
    'wire-defuse': { cue: () => run(pulse, ['E5', 'E5'], 0.09, 0.04), ok: () => hit(mix([tick(1200, 0.018, 49), 0, 1.2], [steel('A4', 0.14), 0.012, 0.6], [pulse('C5', 0.12), 0.06, 0.8]), 0.6) },
    'magnet-core': { cue: () => fm(0.18, hz('G3'), 1, (t) => 0.4 + 5 * t, (t) => 0.7 * swell(t, 0.18, 0.01, 0.08)), ok: () => hit(mix([steel('D4', 0.32)], [fm(0.16, hz('D3'), 1, (t) => 2 * Math.exp(-t * 20), (t) => 0.6 * decay(t, 0.16, 0.2))]), 1) },
    'shape-shift': { cue: () => glass('G5', 0.2), ok: () => hit(run(glass, ['A4', 'C5', 'E5'], 0.035, 0.42)) },
    'sand-tower': { cue: () => mix([grain(0.22, 900, 50)], [mallet('E4', 0.22), 0, 0.4]), ok: () => hit(mix([kick(0.16), 0, 0.8], [grain(0.18, 900, 51), 0, 0.8], [bowl('A4', 0.5), 0.03, 0.5]), 0.6) },
    'orb-catcher': { cue: () => pluck('C5', 0.2, 0.5), ok: () => hit(mix([wood('G3', 0.1)], [pluck('G4', 0.45, 0.5), 0.02], [pluck('C5', 0.4, 0.5), 0.05, 0.5]), 0.7) },
    'clean-cut': { cue: () => mix([stone('D4', 0.09), 0, 0.7], [run(glass, ['D4', 'A4'], 0.06, 0.22), 0.03, 0.8]), ok: () => hit(mix([swish(1900, 700, 0.1), 0, 0.8], [run(glass, ['E5', 'A5'], 0.03, 0.4), 0.03, 0.9], [stone('A3', 0.07), 0.02, 0.6]), 0.5) },
    'pattern-flash': { cue: () => bowl('C5', 0.26), ok: () => hit(run(mallet, ['C4', 'E4', 'C5'], 0.04, 0.32)) },
    'gap-hop': { cue: () => mix([sine('E4', 0.14)], [swish(1000, 2000, 0.13), 0, 0.5]), ok: () => hit(mix([drum('E3', 0.12), 0, 0.7], [sine('E4', 0.2, 3)], [glass('E5', 0.3), 0.05, 0.4]), 0.7) },
    'zeniths-trial': { cue: () => run(bowl, ['A4', 'E5'], 0.03, 0.34), ok: () => hit(mix([drum('A2', 0.24), 0, 0.8], [bowl('A4', 0.5)], [bowl('E5', 0.45), 0.02, 0.7]), 1),
      act: () => mix([gong('A2', 1), 0, 0.7], [horn('A3', 0.9), 0, 0.7], [horn('E4', 0.9), 0.03, 0.6], [bowl('A4', 0.8), 0.12, 0.5]) },
  },
  beyond: {
    'dual-lanes': { cue: () => synth('D4', 0.1, 1700), ok: () => hit(run(synth, ['D4', 'G4'], 0.05, 0.18, 2200)) },
    'clock-stop': { cue: () => mix([tick(1900, 0.006, 52)], [wood('A4', 0.05), 0, 0.8], [wood('E4', 0.05), 0.07, 0.8]), ok: () => hit(mix([steel('E5', 0.08), 0, 0.7], [bowl('G4', 0.6), 0.02])) },
    'quick-count': { cue: () => run(drop, ['E4', 'G4', 'E4'], 0.05, 0.07), ok: () => hit(mix([drop('C4', 0.12)], [felt('G4', 0.45), 0.035])) },
    'blackout-arrival': { cue: () => mix([sine('A5', 0.28, -4), 0, 0.8], [swish(1800, 500, 0.26), 0, 0.5]), ok: () => hit(run(bowl, ['A4', 'D5'], 0.06, 0.6), 0.8) },
    'hold-rings': { cue: () => mix([grain(0.18, 520, 53), 0, 0.8], [mallet('C4', 0.28)]), ok: () => hit(mix([sine('C4', 0.24, 4)], [keys('G4', 0.45, 0.9), 0.05])) },
    'swipe-storm': { cue: () => swish(500, 2300, 0.2), ok: () => hit(mix([swish(1700, 500, 0.14), 0, 0.8], [drum('A3', 0.24), 0.03], [current(0.18, 54, 1000), 0.04, 0.5]), 0.8) },
    'liar-lights': { cue: () => mix([card(55, 1500), 0, 0.6], [pulse('G4', 0.12), 0.006]), ok: () => hit(run(pulse, ['A4', 'C5', 'E5'], 0.055, 0.09)) },
    'bounce-keeper': { cue: () => knock('A4', 0.07), ok: () => hit(mix([drum('D4', 0.14)], [mallet('D4', 0.24), 0, 0.7]), 1) },
    'tunnel-weave': { cue: () => run(drop, ['D4', 'G4', 'C5'], 0.04, 0.09), ok: () => hit(mix([glass('D5', 0.36)], [drop('D4', 0.14), 0.02]), 0.4) },
    'star-compass': { cue: () => glass('D5', 0.32), ok: () => hit(mix([swish(800, 2600, 0.13), 0, 0.8], [run(glass, ['D5', 'G5'], 0.055, 0.5), 0.02]), 0.4) },
    'code-burst': { cue: () => run(pulse, ['A4', 'E5'], 0.055, 0.05), ok: () => hit(run(pulse, ['C4', 'E4', 'G4', 'C5'], 0.038, 0.07)),
      digit: () => mix([pulse('E4', 0.08)], [tick(1500, 0.005, 56), 0, 0.4]) },
    'change-spot': { cue: () => mix([latch(1300, 0.045), 0, 0.8], [wood('D5', 0.08)], [wood('A4', 0.09), 0.045]), ok: () => hit(mix([latch(1200), 0, 0.7], [run(pluck, ['G4', 'C5'], 0.055, 0.45, 0.7), 0.02])) },
    'meteor-shield': { cue: () => mix([stone('G3', 0.18), 0, 1.4], [stone('D4', 0.1), 0.05], [swish(1700, 500, 0.18), 0, 0.35]), ok: () => hit(mix([steel('G4', 0.4)], [steel('G3', 0.3), 0, 0.5], [impact(0.22, 58), 0, 0.5]), 0.6) },
    'beat-lanes': { ok: () => hit(mix([clap(0.12)], [keys('A4', 0.24, 1.6), 0, 0.5]), 0.6),
      lane0: () => mix([synth('A3', 0.26, 2200)], [keys('A3', 0.3, 1.4), 0, 0.7], [kick(0.14), 0, 0.6]), lane1: () => mix([synth('C4', 0.26, 2200)], [keys('C4', 0.3, 1.4), 0, 0.7], [hat(0.04), 0, 0.3]), lane2: () => mix([synth('E4', 0.26, 2200)], [keys('E4', 0.3, 1.4), 0, 0.7], [clap(0.1), 0, 0.4]), lane3: () => mix([synth('A4', 0.26, 2200)], [keys('A4', 0.3, 1.4), 0, 0.7], [hat(0.08), 0, 0.3]) },
    'split-focus': { cue: () => mix([wood('G4', 0.07), 0, 0.8], [pluck('D4', 0.22, 0.5)]), ok: () => hit(mix([mallet('D4', 0.34)], [glass('A4', 0.42), 0.03, 0.9])) },
    'hot-swarm': { cue: () => mix([current(0.16, 59, 1300), 0, 1.2], [steel('E4', 0.14), 0, 0.5]), ok: () => hit(mix([steel('A4', 0.42)], [grain(0.24, 1900, 60), 0.02, 0.5]), 1) },
    'photo-finish': { cue: () => mix([wood('A4', 0.08)], [swish(400, 1100, 0.2), 0.02, 0.6]), ok: () => hit(mix([latch(1500, 0.03), 0, 0.8], [bowl('A4', 0.5), 0.03], [bowl('E5', 0.45), 0.09, 0.7]), 0.7) },
    'pitch-sort': { ok: () => hit(run(keys, ['A3', 'C4', 'E4', 'A4'], 0.014, 0.4, 1.2)),
      high: () => mix([keys('A5', 0.42, 0.8)], [glass('A5', 0.34), 0, 0.4]), low: () => mix([keys('A3', 0.46, 1.8)], [mallet('A3', 0.4), 0, 0.6]) },
    'task-switch': { cue: () => mix([card(62, 900)], [keys('E4', 0.2, 0.8), 0.02, 0.7]), ok: () => hit(mix([keys('G4', 0.3, 1)], [keys('D5', 0.32, 1), 0.045], [card(63, 1200), 0, 0.4])) },
    'final-pulse': { cue: () => mix([drum('E3', 0.18), 0, 0.8], [synth('E4', 0.24, 2600)], [glass('E5', 0.3), 0, 0.4]), ok: () => hit(mix([chord(['A3', 'E4', 'C5'], 0.32, 2500)], [bowl('E5', 0.5), 0.02, 0.5]), 1),
      nogo: () => mix([wood('E3', 0.12)], [steel('C4', 0.2), 0, 0.5], [pulse('E3', 0.18), 0, 0.6]),
      phase: () => mix([gong('A2', 1.1), 0, 0.8], [choir('A3', 1)], [choir('E4', 1), 0.04, 0.8], [run(bowl, ['A4', 'E5'], 0.14, 0.9), 0, 0.5]) },
  },
};

export const GAMES = Object.fromEntries(Object.entries(CHAPTERS).flatMap(([tier, games]) => Object.entries(games).map(([id, voice]) => [
  id, Object.fromEntries(Object.entries(voice).map(([kind, fn]) => [kind, () => space(fn(), ROOMS[tier])])),
])));

/** A miss is exact and quiet: contact, then two low notes stepping down. The same shape in every chapter, in its own material. */
const fall = (fn, a, b, ...rest) => mix([tick(900, 0.012, 64), 0, 0.5], [fn(a, ...rest), 0, 0.9], [fn(b, ...rest), 0.11], [knock('A2', 0.22), 0.11, 0.5]);
export const MISSES = {
  miss_warmup: () => space(fall(felt, 'E4', 'C4', 0.45), ROOMS.warmup),
  miss_rising: () => space(fall(keys, 'D4', 'A3', 0.36, 1.2), ROOMS.rising),
  miss_beast: () => space(mix([fall(synth, 'C4', 'G3', 0.3, 900)], [steel('G2', 0.3), 0.11, 0.4]), ROOMS.beast),
  miss_legendary: () => space(mix([fall(bowl, 'D4', 'A3', 0.6)], [stone('A3', 0.12), 0.11, 0.5]), ROOMS.legendary),
  miss_beyond: () => space(mix([fall(sine, 'E4', 'A3', 0.3, -1)], [drive(sine('A2', 0.36, -2), 2), 0.11, 0.5]), ROOMS.beyond),
};
