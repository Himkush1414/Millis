/** Sounds that belong to the whole app: buttons, moments, fanfares and the characters' voices. */
import { decay, drive, echo, filter, fm, hz, mix, osc, room, swell } from './dsp.mjs';
import {
  air, bell, blast, card, chip, choir, chord, click, glass, glock, gong, horn, kalimba, kick, marimba, pop, run, slide, snare,
  spark, string, synth, thud, tom, woodblock,
} from './instruments.mjs';

const hall = (x, t60 = 0.9, wet = 0.3) => room(x, { t60, wet, size: 1.3 });
const horns = (notes, dur) => mix(...notes.map((n) => [horn(n, dur), 0, 1.6 / notes.length]));

/** Eight chimes up the scale, laid over the hits of a streak. Baked, so no device has to bend pitch. */
const LADDER = ['A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7'];

export const UI = {
  ui_tap: () => mix([pop('A5', 0.05)], [woodblock('E6', 0.04), 0, 0.5]),
  ui_back: () => mix([pop('E5', 0.06)], [woodblock('A5', 0.04), 0, 0.4]),
  ui_toggle: () => mix([click('D6', 0.022)], [marimba('A5', 0.12), 0.02, 0.5]),
  ui_open: () => mix([air(0.16, 600, 2600), 0, 0.6], [marimba('E5', 0.2), 0.05, 0.8], [marimba('A5', 0.22), 0.1, 0.8]),
  ui_close: () => mix([air(0.14, 2400, 600), 0, 0.6], [marimba('A5', 0.16), 0.02, 0.8], [marimba('E5', 0.2), 0.07, 0.8]),
  ui_error: () => mix([woodblock('D4', 0.12)], [woodblock('C4', 0.16), 0.1]),
  countdown_tick: () => mix([woodblock('A4', 0.12)], [marimba('A4', 0.2), 0, 0.7]),
  countdown_go: () => room(mix([run(marimba, ['A5', 'E6'], 0, 0.4)], [glock('A6', 0.5), 0, 0.5], [kick(0.18), 0, 0.7])),
  breather_tick: () => woodblock('E5', 0.07),
  level_start: () => room(mix([air(0.2, 500, 4200), 0, 0.5], [run(marimba, ['A4', 'E5', 'A5'], 0.05, 0.35), 0.02])),
  level_complete: () => hall(mix([run(marimba, ['C5', 'E5', 'G5', 'C6'], 0.075, 0.45)], [run(glock, ['C6', 'E6', 'G6', 'C7'], 0.075, 0.6), 0.02, 0.6], [chord(['C4', 'G4', 'C5', 'E5'], 0.7, 2400), 0.3, 0.7], [kick(0.2), 0.3, 0.7]), 0.6),
  level_fail: () => room(mix([run(marimba, ['E5', 'D5', 'C5'], 0.13, 0.4)], [marimba('A4', 0.8), 0.39], [string('A3', 0.8, 0.6), 0.39, 0.7])),
  revive: () => hall(mix([air(0.5, 300, 5200), 0, 0.6], [run(kalimba, ['A4', 'C5', 'E5', 'G5', 'A5', 'C6', 'E6'], 0.055, 0.5), 0.1], [chord(['A3', 'E4', 'C5', 'E5'], 0.6, 3600), 0.5, 0.8], [kick(0.25), 0.5]), 0.6),
  key_earned: () => room(mix([click('A6', 0.03)], [run(glock, ['E6', 'A6', 'C7'], 0.07, 0.6), 0.06], [run(string, ['A4', 'E5'], 0.07, 0.5, 0.2), 0.06, 0.6])),
  checkpoint: () => room(mix([card(101, 0.08)], [horns(['A4', 'E5'], 0.3), 0.04, 0.8], [horns(['C5', 'G5'], 0.5), 0.22, 0.9], [snare(0.12), 0.04, 0.4], [snare(0.12), 0.22, 0.4])),
  new_best: () => echo(run(glass, ['A5', 'E6', 'A6', 'C7'], 0.05, 0.45), 0.1, 0.3, 0.3, 0.3),
  unlock_character: () => hall(mix([woodblock('A4', 0.1)], [woodblock('A4', 0.1), 0.12], [run(kalimba, ['C5', 'E5', 'G5', 'C6', 'E6'], 0.06, 0.6), 0.26], [horns(['C4', 'G4', 'E5'], 0.6), 0.5, 0.8]), 0.7),
  purchase: () => room(mix([run(glock, ['A6', 'E7'], 0.05, 0.4)], [run(marimba, ['A4', 'C5', 'E5'], 0.05, 0.3), 0.05])),
  beast_flash: () => drive(mix([kick(0.25)], [blast(0.3, 102), 0, 0.7], [synth('A2', 0.3, 3500), 0, 0.8]), 1.6),
  splash_logo: () => hall(mix([air(0.62, 250, 5000), 0, 0.6], [spark('A5', 0.14), 0.56], [kick(0.3), 0.62], [chord(['A3', 'E4', 'A4', 'C5'], 0.9, 3000), 0.62, 0.8], [run(glock, ['A5', 'C6', 'E6', 'A6'], 0.05, 0.9), 0.64, 0.8]), 0.8),
  milestone_minor: () => hall(mix([run(horns, [['A4', 'C5'], ['C5', 'E5']], 0.16, 0.2)], [horns(['E5', 'G5', 'C6'], 0.8), 0.34], [run(glock, ['C6', 'E6', 'G6', 'C7'], 0.07, 0.7), 0.42, 0.7], [snare(0.12), 0, 0.4], [snare(0.12), 0.16, 0.4], [kick(0.3), 0.34])),
  milestone_major: () => hall(mix(
    [run(tom, ['A2', 'A2', 'C3', 'E3'], 0.09, 0.3)], [horns(['F4', 'A4', 'C5'], 0.34), 0.38], [horns(['G4', 'B4', 'D5'], 0.34), 0.72], [horns(['C4', 'G4', 'C5', 'E5', 'G5'], 1.3), 1.06],
    [run(glock, ['G5', 'C6', 'E6', 'G6', 'C7', 'E7'], 0.07, 0.8), 1.1, 0.6], [kick(0.3), 0.38], [kick(0.3), 0.72], [kick(0.4), 1.06], [snare(0.3), 1.06, 0.6]), 1.1),
  beyond_human: () => hall(mix(
    [gong('A1', 2.6), 0, 0.7], [air(1.3, 200, 5000), 0.05, 0.5], [choir('A3', 2.6), 0.3], [choir('E4', 2.4), 0.5], [choir('C5', 2.2), 0.9, 0.9],
    [run(glass, ['A4', 'C5', 'E5', 'G5', 'A5', 'C6', 'E6', 'A6'], 0.09, 1), 1.25, 0.8], [bell('A5', 1.8), 1.98, 0.8], [kick(0.4), 1.25]), 1.5, 0.38),
  ultimate: () => hall(mix(
    [gong('A1', 3), 0, 0.7], [kick(0.4)], [run(tom, ['A2', 'C3', 'E3', 'A3'], 0.2, 0.4), 0.2], [air(1.7, 200, 6000), 0, 0.4],
    [horns(['F4', 'A4', 'C5', 'F5'], 0.42), 0.9], [horns(['G4', 'B4', 'D5', 'G5'], 0.42), 1.3], [horns(['C4', 'G4', 'C5', 'E5', 'G5', 'C6'], 2.2), 1.7], [choir('C5', 2.4), 1.6], [choir('G4', 2.4), 1.6],
    [run(glock, ['G5', 'C6', 'E6', 'G6', 'C7', 'E7', 'G7'], 0.08, 1.2), 1.75, 0.6], [kick(0.5), 1.7], [snare(0.4), 1.7, 0.6]), 1.6, 0.36),
  stinger_rising: () => hall(mix([run(marimba, ['D5', 'E5', 'G5', 'A5'], 0.09, 0.4)], [horns(['D4', 'A4', 'D5'], 0.4), 0.36, 0.8], [horns(['E4', 'B4', 'E5'], 0.9), 0.62, 0.9], [snare(0.14), 0.36, 0.5], [kick(0.3), 0.62])),
  stinger_beast: () => drive(room(mix([blast(0.7, 103)], [run(tom, ['A2', 'A2', 'E2'], 0.12, 0.35), 0.18], [chord(['A2', 'E3', 'A3'], 0.4, 4000), 0.05], [chord(['Bb2', 'F3', 'Bb3'], 0.8, 4400), 0.54], [snare(0.3), 0.54, 0.7], [kick(0.4), 0.54])), 1.5),
  stinger_legendary: () => hall(mix([gong('A2', 1.8), 0, 0.6], [choir('A4', 1.6), 0.05], [choir('E5', 1.5), 0.15, 0.8], [horns(['A3', 'E4', 'A4', 'C5'], 1.2), 0.3], [run(bell, ['A5', 'C6', 'E6', 'A6'], 0.1, 0.9), 0.3, 0.6]), 1.2, 0.35),
  stinger_beyond: () => hall(mix([gong('E1', 2.2), 0, 0.7], [choir('E4', 1.9)], [choir('B4', 1.8), 0.2], [choir('G5', 1.6), 0.5, 0.7], [slide('E4', 0.9, 2), 0, 0.25], [run(glass, ['E6', 'G6', 'A6', 'D7', 'A6', 'E6'], 0.09, 0.9), 0.4, 0.6]), 1.5, 0.4),
  blazing: () => room(mix([run(glass, ['E6', 'A6', 'C7'], 0.028, 0.25)], [air(0.14, 2500, 8000), 0, 0.3]), { t60: 0.25 }),
  near_miss: () => mix([air(0.12, 3800, 1100), 0, 0.8], [woodblock('C6', 0.05), 0.04, 0.5]),
};
LADDER.forEach((n, i) => { UI[`streak_${i}`] = () => mix([glock(n, 0.35 + i * 0.03)], [kalimba(n, 0.3), 0, 0.6]); });

/** Four syllables each. Milli chirps, Ohm taps his mug, Surge growls, Zenith rings. */
const VOICES = {
  milli: (n) => osc('tri', 0.075, (t) => hz(n) * (1 + 1.6 * t), (t) => 0.7 * swell(t, 0.075, 0.004, 0.04)),
  ohm: (n) => mix([marimba(n, 0.12)], [fm(0.09, hz(n) / 2, 1, 1.4, (t) => 0.5 * swell(t, 0.09, 0.006, 0.05))]),
  surge: (n) => drive(filter(osc('saw', 0.1, (t) => hz(n) * (1 + 0.12 * Math.sin(t * 230)), (t) => 0.7 * swell(t, 0.1, 0.006, 0.05)), 'bp', (t) => 500 + 5000 * t, 1.4), 2.2),
  zenith: (n) => mix([glock(n, 0.16), 0, 0.7], [osc('sine', 0.12, hz(n) / 2, (t) => 0.5 * decay(t, 0.12, 0.16, 0.004))]),
};
const SYLLABLES = { milli: ['A5', 'C6', 'D6', 'E6'], ohm: ['D4', 'E4', 'G4', 'C4'], surge: ['A2', 'C3', 'D3', 'G2'], zenith: ['A5', 'E6', 'G5', 'C6'] };
for (const [who, notes] of Object.entries(SYLLABLES)) notes.forEach((n, i) => { UI[`voice_${who}_${i}`] = () => VOICES[who](n); });
