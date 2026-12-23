/**
 * One voice per game, taken from its world: a cue (something appeared), an ok (you hit it)
 * and a miss. Notes stay in A minor pentatonic (A C D E G), the key of all the music, so any
 * hit over any tune is in tune. Games that never play a cue do not get one.
 */
import { decay, drive, echo, filter, fm, hz, mix, noise, osc, room, swell } from './dsp.mjs';
import {
  air, bell, blast, boing, can, card, chip, choir, clap, click, chord, drip, glass, glock, gong, hat, horn, kalimba, kick,
  marimba, pop, run, slide, snare, spark, stone, string, synth, thud, tom, woodblock,
} from './instruments.mjs';

/** The contact under every hit: a bright tick and a quick low knock, the same for all fifty. */
const hit = (body, weight = 0.5) => mix([body], [woodblock('A5', 0.03), 0, 0.22], [thud('A2', 0.09), 0, weight * 0.45]);
/** A miss: the game's own material, two notes falling, then the floor. */
const fall = (fn, a, b, gap = 0.1, ...rest) => mix([fn(a, ...rest), 0, 0.9], [fn(b, ...rest), gap], [thud('A2', 0.26), gap, 0.4]);
const crickets = (n) => osc('sine', 0.12, hz(n), (t) => 0.6 * swell(t, 0.12, 0.004, 0.03) * Math.max(0, Math.sin(2 * Math.PI * 32 * t)));
const sonar = (n, dur) => echo(osc('sine', dur, hz(n), (t) => decay(t, dur, dur * 1.2, 0.004)), 0.11, 0.35, 0.35, 0.25);
const hum = (n, dur, bright = 900) => filter(osc('saw', dur, hz(n), (t) => 0.7 * swell(t, dur, 0.008, dur * 0.5)), 'lp', bright);
const pipe = (n, dur = 0.2) => mix([osc('square', dur, hz(n), (t) => 0.25 * swell(t, dur, 0.008, 0.05))], [osc('sine', dur, hz(n) * 2, (t) => 0.4 * swell(t, dur, 0.008, 0.05))], [air(0.03, 2500, 3500), 0, 0.3]);
const wind = (dur, a, b) => air(dur, a, b, 41);
const anvil = (n, ring = 0.5) => mix([can(n, ring)], [glock(n, ring), 0, 0.5]);
const shutter = () => mix([card(51, 0.05)], [card(53, 0.05), 0.05, 0.8]);
const motor = (dur, up) => filter(osc('saw', dur, (t) => 110 * 2 ** (up * (t / dur)), (t) => 0.7 * swell(t, dur, 0.006, dur * 0.4)), 'lp', 1600);

export const GAMES = {
  // Warm-up
  'first-spark': { cue: () => spark('A5', 0.12), ok: () => hit(run(kalimba, ['A5', 'E6'], 0.045, 0.4)), miss: () => fall(kalimba, 'E5', 'C5') },
  'mole-mash': { cue: () => mix([pop('E5', 0.08)], [woodblock('G5', 0.05), 0.03, 0.4]), ok: () => hit(mix([boing('A4', 0.24)], [woodblock('D5', 0.1)]), 0.9), miss: () => fall(woodblock, 'A4', 'E4', 0.09, 0.16),
    bomb: () => blast(0.5, 61) },
  'green-light': { cue: () => mix([click('A6')], [glock('G5', 0.25), 0.01, 0.6]), ok: () => hit(run(glock, ['C6', 'G6'], 0.06, 0.4)), miss: () => mix([hum('A3', 0.14, 1500)], [hum('G3', 0.22, 1300), 0.15], [thud('A2'), 0.15, 0.4]) },
  'dot-trail': { cue: () => drip('D5', 0.16), ok: () => hit(run(drip, ['A5', 'D6'], 0.05, 0.12), 0.2), miss: () => fall(drip, 'A4', 'D4', 0.11, 0.24) },
  'light-chain': { cue: () => mix([click('G6')], [glass('C6', 0.2), 0.012, 0.5]), ok: () => hit(run(glass, ['E6', 'G6'], 0.05, 0.35)), miss: () => mix([glass('E5', 0.25)], [filter(noise(0.2, (t) => decay(t, 0.2, 0.2), 62), 'hp', 3500), 0.03, 0.35], [thud('A2'), 0.06, 0.4]) },
  'zero-stop': { cue: () => chip('A5', 0.09), ok: () => hit(mix([chip('A5', 0.05)], [chip('A6', 0.12), 0.05], [air(0.22, 500, 3500), 0, 0.5])), miss: () => mix([osc('tri', 0.38, (t) => 520 * 2 ** (-1.4 * t / 0.38), (t) => 0.7 * swell(t, 0.38, 0.004, 0.15))], [thud('A2'), 0.22, 0.4]) },
  'pulse-sync': { ok: () => hit(mix([tom('A3', 0.16)], [chord(['C5', 'E5', 'A5'], 0.2, 3600), 0, 0.8])), miss: () => mix([filter(noise(0.22, (t) => 0.8 * swell(t, 0.22, 0.004, 0.1), 63), 'bp', (t) => 900 + 2600 * Math.abs(Math.sin(t * 28)), 3)], [thud('A2'), 0.16, 0.4]),
    beat: () => mix([tom('A2', 0.16)], [hat(0.04), 0, 0.5], [woodblock('A4', 0.05), 0, 0.5]) },
  'orbit': { cue: () => slide('G5', 0.13, 0.5), ok: () => hit(mix([slide('A5', 0.12, 0.25)], [glock('E6', 0.35), 0.05, 0.7]), 0.2), miss: () => mix([slide('E5', 0.42, -1.4)], [thud('A2'), 0.3, 0.4]) },
  'twin-taps': { cue: () => mix([pop('G6', 0.05)], [pop('A6', 0.06), 0.045]), ok: () => hit(mix([kalimba('C6', 0.35)], [kalimba('E6', 0.35)])), miss: () => mix([filter(noise(0.3, (t) => 0.8 * decay(t, 0.3, 0.35), 64), 'bp', (t) => 3200 - 7000 * t, 2)], [kalimba('C5', 0.4), 0.05, 1.2]) },
  'word-clash': { cue: () => card(65, 0.07), ok: () => hit(mix([card(66, 0.05)], [run(string, ['A4', 'E5', 'A5'], 0.03, 0.3, 0.15)])), miss: () => fall(string, 'D4', 'A3', 0.09, 0.4, 0.5) },
  'lane-dodge': { cue: () => motor(0.13, 0.6), ok: () => hit(mix([air(0.16, 3200, 700)], [marimba('D5', 0.25), 0, 0.8])), miss: () => mix([filter(noise(0.28, (t) => 0.7 * swell(t, 0.28, 0.01, 0.08) * (0.6 + 0.4 * Math.sin(t * 480)), 67), 'bp', 2100, 3)], [blast(0.3, 68), 0.2, 0.8]) },
  'odd-one-out': { cue: () => run(woodblock, ['C6', 'E6'], 0.035, 0.06), ok: () => hit(mix([pop('G5', 0.06)], [marimba('E6', 0.35), 0.03])), miss: () => fall(marimba, 'G4', 'E4', 0.1, 0.35) },
  // Rising
  'sound-snap': { ok: () => hit(mix([chord(['C5', 'G5'], 0.18, 2600), 0, 0.8], [glock('C6', 0.35), 0.03, 0.7])), miss: () => fall(horn, 'E4', 'D4', 0.13, 0.22),
    snap: () => mix([filter(noise(0.07, (t) => decay(t, 0.07, 0.05, 0.0004), 69), 'bp', 2300, 2.2), 0, 1.4], [woodblock('E6', 0.05), 0, 0.7]) },
  'mirror-tap': { cue: () => echo(drip('G5', 0.12), 0.09, 0.2, 0.4, 0.12), ok: () => hit(echo(kalimba('A5', 0.3), 0.075, 0.3, 0.5, 0.2)), miss: () => mix([drip('A5', 0.12)], [drip('D5', 0.26), 0.08], [filter(noise(0.25, (t) => decay(t, 0.25, 0.25, 0.01), 70), 'bp', 1400, 0.8), 0.04, 0.5], [thud('A2'), 0.05, 0.4]) },
  'laser-gate': { cue: () => mix([hum('A4', 0.12, 2600)], [click('D6'), 0.02]), ok: () => hit(mix([can('D4', 0.2), 0, 0.6], [synth('D5', 0.12, 5200), 0.02], [synth('A5', 0.2, 5200), 0.07])), miss: () => mix([drive(fm(0.3, 240, 3.1, (t) => 5 * Math.exp(-t * 6), (t) => 0.7 * swell(t, 0.3, 0.002, 0.15)), 2)], [thud('A2'), 0.12, 0.4]),
    laser: () => mix([fm(0.3, (t) => 1500 * Math.exp(-t * 5) + 180, 0.5, (t) => 3 * Math.exp(-t * 12), (t) => 0.7 * swell(t, 0.3, 0.004, 0.18))], [air(0.26, 4500, 600), 0, 0.35]) },
  'peripheral-ping': { cue: () => sonar('E6', 0.14), ok: () => hit(sonar('A5', 0.2), 0.3), miss: () => mix([osc('sine', 0.4, (t) => hz('E5') * 2 ** (-0.7 * t / 0.4), (t) => 0.8 * swell(t, 0.4, 0.005, 0.2))], [drip('A3', 0.2), 0.18]) },
  'number-rush': { cue: () => run(pop, ['A4', 'C5', 'E5'], 0.03, 0.06), ok: () => hit(mix([string('G5', 0.3, 0.6)], [pop('D6', 0.05)])), miss: () => mix([osc('saw', 0.34, (t) => 330 + 36 * Math.sin(t * 190), (t) => 0.5 * swell(t, 0.34, 0.02, 0.12))], [string('C4', 0.35, 0.6)], [thud('A2'), 0.18, 0.4]) },
  'ghost-tracking': { cue: () => osc('sine', 0.24, (t) => hz('D5') * (1 + 0.12 * Math.sin(t * 24)), (t) => 0.8 * swell(t, 0.24, 0.03, 0.1)), ok: () => hit(mix([osc('sine', 0.24, (t) => hz('A5') * 2 ** (0.45 * t / 0.24), (t) => 0.6 * swell(t, 0.24, 0.006, 0.12))], [glock('A5', 0.4), 0, 0.6])), miss: () => mix([osc('sine', 0.46, (t) => hz('D5') * (1 + 0.1 * Math.sin(t * 30)) * 2 ** (-0.6 * t), (t) => 0.8 * swell(t, 0.46, 0.02, 0.22))], [thud('A2'), 0.1, 0.4]) },
  'lights-out': { cue: () => mix([osc('tri', 0.14, hz('E5'), (t) => 0.8 * swell(t, 0.14, 0.003, 0.05))], [click('C6'), 0, 0.6]), ok: () => hit(mix([motor(0.24, 1.5)], [chord(['A4', 'E5', 'A5'], 0.2, 4000), 0, 0.8]), 0.8), miss: () => mix([motor(0.4, -1.3)], [stone('E5', 0.12), 0.2, 1.2], [thud('A2'), 0.2, 0.4]),
    light: () => mix([click('E5', 0.012)], [osc('sine', 0.16, hz('A4'), (t) => 0.7 * swell(t, 0.16, 0.003, 0.06)), 0.01]) },
  'gravity-flip': { cue: () => mix([glass('D6', 0.18), 0, 0.7], [air(0.1, 900, 3000), 0, 0.5]), ok: () => hit(run(glass, ['G5', 'D6'], 0.04, 0.3), 0.7), miss: () => mix([run(glass, ['A5', 'E5', 'C5', 'G4'], 0.045, 0.25)], [thud('A2'), 0.12, 0.4]) },
  'echo-rhythm': { ok: () => hit(echo(mix([tom('E3', 0.14)], [marimba('A4', 0.25)]), 0.12, 0.35, 0.4, 0.22)), miss: () => mix([fall(tom, 'E4', 'A3', 0.13, 0.24)], [woodblock('E4', 0.12), 0, 0.5], [woodblock('A3', 0.14), 0.13, 0.5]),
    beat: () => echo(mix([tom('A3', 0.14)], [woodblock('E5', 0.07), 0, 0.7]), 0.13, 0.25, 0.25, 0.12) },
  'wire-defuse': { cue: () => mix([chip('E6', 0.045)], [chip('E6', 0.045), 0.08]), ok: () => hit(mix([card(71, 0.03), 0, 1.2], [can('A5', 0.12), 0.012, 0.6], [chip('C6', 0.09), 0.05, 0.8])), miss: () => mix([filter(noise(0.18, (t) => 0.6 * swell(t, 0.18, 0.004, 0.02), 72), 'hp', 4000)], [blast(0.42, 73), 0.12]) },
  'magnet-core': { cue: () => fm(0.14, (t) => hz('G4') * (1 + 0.8 * t / 0.14), 2, 1.6, (t) => 0.7 * swell(t, 0.14, 0.006, 0.06)), ok: () => hit(mix([anvil('D5', 0.22)], [slide('D5', 0.12, 0.8), 0, 0.5])), miss: () => mix([fm(0.4, (t) => 150 * 2 ** (-t), 1.02, 3, (t) => 0.7 * swell(t, 0.4, 0.004, 0.2))], [can('A3', 0.3), 0.04, 0.8], [thud('A2'), 0, 0.4]) },
  'shape-shift': { cue: () => glass('G6', 0.18), ok: () => hit(run(glass, ['A5', 'C6', 'E6', 'A6'], 0.028, 0.3)), miss: () => mix([glass('G4', 0.3)], [stone('D4', 0.12), 0.07], [stone('A3', 0.12), 0.14]) },
  'sand-tower': { cue: () => mix([filter(noise(0.22, (t) => 0.5 * swell(t, 0.22, 0.05, 0.12), 74), 'bp', (t) => 900 + 2600 * t, 0.9), 0, 0.6]), ok: () => hit(mix([kick(0.14)], [filter(noise(0.16, (t) => 0.7 * swell(t, 0.16, 0.005, 0.14), 75), 'lp', 1500, 0.8)], [bell('A5', 0.4), 0.03, 0.55]), 0.3), miss: () => mix([filter(noise(0.6, (t) => 0.9 * swell(t, 0.6, 0.02, 0.5), 76), 'lp', (t) => 2400 - 2600 * t, 0.8)], [kick(0.2), 0.12, 0.7]) },
  'orb-catcher': { cue: () => string('C6', 0.18, 0.2), ok: () => hit(mix([woodblock('G4', 0.08)], [string('G5', 0.35, 0.3), 0.015])), miss: () => fall(string, 'C4', 'G3', 0.1, 0.35, 0.7) },
  'arrow-clash': { cue: () => mix([string('E5', 0.14, 0.2)], [air(0.08, 2000, 5000), 0, 0.3]), ok: () => hit(mix([air(0.08, 1200, 5200), 0, 0.8], [woodblock('A4', 0.12), 0.045], [marimba('G5', 0.25), 0.045, 0.7])), miss: () => mix([woodblock('D4', 0.2)], [osc('tri', 0.3, (t) => hz('D4') * (1 + 0.05 * Math.sin(t * 160)), (t) => 0.6 * decay(t, 0.3, 0.4)), 0.01]) },
  'pattern-flash': { cue: () => mix([click('A5')], [marimba('C6', 0.2), 0.015, 0.6]), ok: () => hit(run(marimba, ['C5', 'E5', 'C6'], 0.035, 0.28)), miss: () => mix([shutter()], [marimba('G4', 0.35), 0.05, 1.3], [thud('A2'), 0.05, 0.3]) },
  'gap-hop': { cue: () => mix([osc('sine', 0.12, hz('E5'), (t) => 0.7 * swell(t, 0.12, 0.003, 0.05))], [air(0.12, 3000, 6000), 0, 0.3]), ok: () => hit(mix([boing('E5', 0.2)], [slide('E5', 0.14, 1), 0, 0.5])), miss: () => mix([boing('G3', 0.36)], [stone('G4', 0.1), 0.05], [thud('A2'), 0.05, 0.4]) },
  'zeniths-trial': { cue: () => mix([bell('A5', 0.3)], [bell('E6', 0.3), 0.03, 0.6]), ok: () => hit(mix([kick(0.2)], [chord(['A4', 'E5', 'A5'], 0.3, 6000)], [glock('A6', 0.4), 0.03, 0.6]), 1), miss: () => mix([gong('A2', 0.6)], [stone('C4', 0.16), 0.04]), act: () => mix([gong('A2', 0.8), 0, 0.7], [chord(['A3', 'E4', 'A4', 'C5'], 0.9, 3600), 0.02, 0.8], [bell('A5', 0.6), 0.12, 0.5]) },
  // Beast
  'dual-lanes': { cue: () => synth('D5', 0.08, 3000), ok: () => hit(mix([synth('D5', 0.13, 3500)], [synth('G5', 0.15, 3800), 0.045])), miss: () => mix([blast(0.32, 76)], [synth('G3', 0.3, 1500), 0.02]) },
  'clock-stop': { cue: () => mix([woodblock('A5', 0.05)], [can('E6', 0.06), 0.06]), ok: () => hit(mix([can('E6', 0.08)], [bell('G5', 0.5), 0.02])), miss: () => mix([run(can, ['E5', 'D5', 'C5', 'A4'], 0.045, 0.07)], [boing('C4', 0.3), 0.17], [thud('A2'), 0.17, 0.4]) },
  'quick-count': { cue: () => crickets('A6'), ok: () => hit(mix([drip('C5', 0.09)], [kalimba('G5', 0.35), 0.03])), miss: () => mix([fm(0.13, hz('D5'), 0.25, 4, (t) => 0.7 * swell(t, 0.13, 0.004, 0.04))], [fm(0.22, hz('A4'), 0.25, 4, (t) => 0.7 * swell(t, 0.22, 0.004, 0.1)), 0.15]) },
  'blackout-arrival': { cue: () => mix([slide('A6', 0.26, -1), 0, 0.6], [air(0.24, 6000, 1500), 0, 0.5]), ok: () => hit(room(run(bell, ['A5', 'D6'], 0.05, 0.5), { t60: 0.5, wet: 0.3 })), miss: () => mix([slide('D5', 0.3, -1.8)], [bell('A3', 0.5), 0.12, 0.7]) },
  'hold-rings': { cue: () => mix([filter(noise(0.18, (t) => 0.8 * swell(t, 0.18, 0.004, 0.1), 77), 'bp', 700, 0.7), 0, 0.5], [marimba('C5', 0.25)]), ok: () => hit(mix([slide('C5', 0.16, 0.6), 0, 0.7], [glock('G5', 0.4), 0.04])), miss: () => mix([filter(noise(0.4, (t) => 0.8 * swell(t, 0.4, 0.004, 0.3), 78), 'bp', (t) => 2800 - 4200 * t, 1.6)], [boing('A3', 0.25), 0.1, 0.6]) },
  'swipe-storm': { cue: () => mix([wind(0.16, 1200, 5200)], [slide('E6', 0.12, 0.4), 0, 0.4]), ok: () => hit(mix([wind(0.1, 900, 2600), 0, 0.6], [tom('A3', 0.2), 0.03], [spark('A4', 0.2), 0.05])), miss: () => mix([blast(0.6, 79)], [slide('D5', 0.4, -1.4), 0, 0.7]) },
  'liar-lights': { cue: () => mix([card(80, 0.05)], [pipe('G5', 0.1), 0.03, 0.7]), ok: () => hit(run(pipe, ['A5', 'C6', 'E6'], 0.05, 0.09)), miss: () => mix([pipe('E4', 0.13)], [pipe('Eb4', 0.13), 0.13], [pipe('D4', 0.28), 0.26]) },
  'bounce-keeper': { cue: () => pop('A5', 0.05), ok: () => hit(mix([boing('D4', 0.16)], [stone('A5', 0.05)], [marimba('D5', 0.2), 0, 0.6]), 1), miss: () => mix([boing('D3', 0.2), 0, 0.9], [boing('D3', 0.16), 0.2, 0.6], [boing('D3', 0.12), 0.34, 0.4]) },
  'tunnel-weave': { cue: () => run(drip, ['D5', 'G5', 'C6'], 0.035, 0.08), ok: () => hit(mix([kalimba('D6', 0.3)], [drip('D5', 0.12), 0.02]), 0.3), miss: () => mix([run(drip, ['E5', 'D5', 'A4'], 0.07, 0.18)], [stone('E4', 0.14)]) },
  'star-compass': { cue: () => glock('D6', 0.3), ok: () => hit(mix([air(0.12, 1500, 6000), 0, 0.6], [run(glock, ['D6', 'G6'], 0.05, 0.45), 0.02])), miss: () => fall(glock, 'G4', 'D4', 0.11, 0.4) },
  'code-burst': { cue: () => run(chip, ['A5', 'E6'], 0.05, 0.05), ok: () => hit(run(chip, ['C5', 'E5', 'G5', 'C6'], 0.035, 0.06)), miss: () => mix([chip('D5', 0.13)], [chip('A4', 0.24), 0.17], [thud('A2'), 0.17, 0.4]),
    digit: () => mix([chip('E5', 0.07)], [click('E6', 0.01), 0, 0.5]) },
  'change-spot': { cue: shutter, ok: () => hit(mix([card(81, 0.04)], [run(string, ['G5', 'C6'], 0.05, 0.4, 0.3), 0.02])), miss: () => mix([woodblock('G4', 0.12)], [string('D4', 0.4, 0.8), 0.05], [stone('C4', 0.12), 0.12]) },
  // Legendary
  'meteor-shield': { cue: () => mix([stone('G4', 0.14)], [air(0.16, 3500, 900), 0, 0.6]), ok: () => hit(mix([anvil('G4', 0.35)], [kick(0.14), 0, 0.6]), 1), miss: () => mix([blast(0.6, 82)], [gong('E3', 0.5), 0, 0.5]) },
  'beat-lanes': { ok: () => hit(mix([clap(0.1), 0, 0.7], [hat(0.09), 0.02, 0.8]), 0.8), miss: () => mix([snare(0.2)], [synth('D3', 0.32, 1300), 0.02], [filter(noise(0.2, (t) => decay(t, 0.2, 0.2), 83), 'bp', 900, 2), 0.05]),
    lane0: () => mix([synth('A4', 0.24, 4200)], [kick(0.12), 0, 0.5]), lane1: () => mix([synth('C5', 0.24, 4200)], [hat(0.05), 0, 0.5]), lane2: () => mix([synth('E5', 0.24, 4200)], [clap(0.1), 0, 0.4]), lane3: () => mix([synth('A5', 0.24, 4200)], [hat(0.1), 0, 0.5]) },
  'split-focus': { cue: () => mix([woodblock('G5', 0.06)], [string('D5', 0.18, 0.3), 0, 0.7]), ok: () => hit(mix([marimba('D5', 0.3)], [glock('A5', 0.35), 0.03, 0.7])), miss: () => mix([marimba('G4', 0.3)], [hum('C3', 0.3, 1600), 0.08], [thud('A2'), 0.08, 0.4]) },
  'hot-swarm': { cue: () => mix([filter(noise(0.14, (t) => 0.8 * decay(t, 0.14, 0.16, 0.004), 84), 'hp', 3000)], [anvil('E5', 0.14), 0, 0.6]), ok: () => hit(mix([anvil('A5', 0.4)], [filter(noise(0.2, (t) => decay(t, 0.2, 0.2, 0.01), 85), 'hp', 4000), 0.03, 0.35]), 0.9), miss: () => mix([anvil('D4', 0.35)], [filter(noise(0.5, (t) => 0.7 * swell(t, 0.5, 0.03, 0.4), 86), 'hp', 2500), 0.05, 0.6], [thud('A2'), 0, 0.4]) },
  'reflex-duel': { cue: () => mix([blast(0.24, 87)], [horn('A4', 0.24), 0, 0.7]), ok: () => hit(mix([blast(0.22, 88), 0, 0.7], [run(string, ['E5', 'A5'], 0.05, 0.4, 0.1), 0.03]), 1), miss: () => mix([blast(0.3, 89), 0, 0.7], [run(string, ['A3', 'G3', 'E3'], 0.11, 0.45, 0.3), 0.08]),
    feint: () => mix([stone('G4', 0.06)], [can('E5', 0.1), 0.03, 0.5]) },
  'pitch-sort': { ok: () => hit(chord(['A4', 'C5', 'E5', 'A5'], 0.24, 2600)), miss: () => mix([horn('D4', 0.36), 0, 0.8], [horn('Eb4', 0.36), 0, 0.6], [thud('A2'), 0, 0.4]),
    high: () => mix([fm(0.42, hz('A6'), 2, (t) => 1.2 * Math.exp(-t * 8), (t) => 0.7 * decay(t, 0.42, 0.6, 0.002))], [glock('A6', 0.3), 0, 0.4]), low: () => mix([fm(0.42, hz('A3'), 1, (t) => 2.4 * Math.exp(-t * 3), (t) => 0.8 * swell(t, 0.42, 0.004, 0.2))], [marimba('A3', 0.35), 0, 0.6]) },
  'task-switch': { cue: () => mix([card(90, 0.06)], [marimba('E5', 0.15), 0.02, 0.6]), ok: () => hit(mix([marimba('G5', 0.25)], [marimba('D6', 0.25), 0.04], [card(91, 0.04), 0, 0.5])), miss: () => mix([card(92, 0.08)], [marimba('A4', 0.3), 0.04], [marimba('E4', 0.35), 0.14]) },
  'final-pulse': { cue: () => mix([kick(0.2)], [synth('E5', 0.2, 5000)], [glass('E6', 0.25), 0, 0.5]), ok: () => hit(room(mix([chord(['A4', 'E5', 'C6'], 0.26, 5000)], [glock('E6', 0.4), 0.02, 0.7]), { t60: 0.4 }), 1), miss: () => mix([gong('E2', 0.8)], [choir('D4', 0.5), 0, 0.8], [thud('A2'), 0, 0.4]),
    phase: () => room(mix([gong('A2', 1), 0, 0.8], [choir('A4', 0.9)], [run(bell, ['A5', 'E6'], 0.12, 0.8), 0, 0.6]), { t60: 0.8, wet: 0.35 }) },
};
