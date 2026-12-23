/**
 * Sounds that belong to the whole app. Buttons are contacts, not tunes: under a tenth of a second
 * and quiet. Moments grow in weight with what they mean, from two felt notes to a full hall.
 */
import { echo, mix, space } from './dsp.mjs';
import {
  air, bowl, choir, chord, drum, felt, glass, gong, horn, impact, keys, kick, knock, latch, mallet, pluck, run, sine, steel, synth, tick, wood,
} from './instruments.mjs';

const near = (x) => space(x, { t60: 0.3, wet: 0.1, size: 0.6 });
const hall = (x, t60 = 1, wet = 0.2) => space(x, { t60, wet, size: 1.4, tone: 2600, pre: 0.016 });
const horns = (notes, dur) => mix(...notes.map((n) => [horn(n, dur), 0, 1.6 / notes.length]));

/** Eight steps up the scale, laid under the hits of a streak. */
const LADDER = ['A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'];

export const UI = {
  ui_tap: () => mix([tick(1500, 0.006, 71)], [knock('A4', 0.045), 0, 0.5]),
  ui_back: () => mix([tick(1000, 0.008, 72)], [knock('E4', 0.05), 0, 0.5]),
  ui_toggle: () => mix([latch(1500, 0.026)], [knock('A4', 0.05), 0.026, 0.5]),
  ui_open: () => mix([air(0.16, 400, 1300), 0, 0.5], [felt('E4', 0.24), 0.02, 0.6], [felt('A4', 0.26), 0.07, 0.6]),
  ui_close: () => mix([air(0.14, 1300, 400), 0, 0.5], [felt('A4', 0.2), 0.01, 0.6], [felt('E4', 0.24), 0.055, 0.6]),
  ui_error: () => mix([knock('D4', 0.09)], [knock('C4', 0.13), 0.1], [tick(800, 0.01, 73), 0, 0.4]),
  countdown_tick: () => near(mix([mallet('A3', 0.18)], [knock('A2', 0.1), 0, 0.5])),
  countdown_go: () => near(mix([keys('A4', 0.45)], [keys('E5', 0.45), 0, 0.7], [kick(0.2), 0, 0.7])),
  breather_tick: () => mix([tick(1100, 0.007, 74)], [knock('E4', 0.05), 0, 0.5]),
  level_start: () => near(mix([air(0.24, 300, 1800), 0, 0.6], [run(felt, ['A3', 'E4', 'A4'], 0.06, 0.5), 0.02])),
  level_complete: () => hall(mix([run(felt, ['C4', 'E4', 'G4', 'C5'], 0.08, 0.8)], [chord(['C3', 'G3', 'C4', 'E4'], 0.8, 1200), 0.32, 0.6], [bowl('C5', 0.9), 0.32, 0.4], [kick(0.22), 0.32, 0.6]), 0.8, 0.16),
  level_fail: () => hall(mix([run(felt, ['E4', 'D4', 'C4'], 0.15, 0.6), 0, 0.9], [felt('A3', 1.1), 0.45], [pluck('A2', 0.9, 0.8), 0.45, 0.6]), 0.7, 0.14),
  revive: () => hall(mix([air(0.6, 200, 2400), 0, 0.8], [run(glass, ['A4', 'C5', 'E5', 'A5'], 0.09, 0.6), 0.16, 0.6], [chord(['A2', 'E3', 'C4', 'E4'], 0.8, 1700), 0.54], [kick(0.26), 0.54]), 0.8),
  key_earned: () => near(mix([latch(1700, 0.03), 0, 0.8], [run(bowl, ['E5', 'A5'], 0.09, 0.7), 0.07, 0.8], [pluck('A3', 0.6, 0.5), 0.07, 0.6])),
  checkpoint: () => hall(mix([horns(['A3', 'E4'], 0.36), 0, 0.9], [horns(['C4', 'G4'], 0.7), 0.24], [drum('A2', 0.3), 0, 0.6], [drum('C3', 0.3), 0.24, 0.6]), 0.7),
  new_best: () => hall(echo(run(glass, ['A4', 'E5', 'A5'], 0.07, 0.6), 0.125, 0.3, 0.3, 0.35), 0.6),
  unlock_character: () => hall(mix([run(keys, ['C4', 'E4', 'G4'], 0.09, 0.6, 1)], [horns(['C4', 'G4', 'E4'], 0.8), 0.27, 0.8], [bowl('C5', 0.9), 0.27, 0.5]), 0.9),
  purchase: () => near(mix([latch(1500, 0.03)], [run(keys, ['A4', 'E5'], 0.07, 0.5, 0.8), 0.05])),
  beast_flash: () => near(mix([impact(0.4, 75)], [synth('A2', 0.36, 1600), 0, 0.8], [steel('A3', 0.25), 0, 0.4])),
  splash_logo: () => hall(mix([air(0.66, 200, 2200), 0, 0.8], [kick(0.3), 0.62, 0.8], [chord(['A2', 'E3', 'A3', 'C4'], 1.1, 1500), 0.62, 0.8], [run(glass, ['A4', 'E5', 'A5'], 0.08, 1), 0.64, 0.6]), 1),
  milestone_minor: () => hall(mix([horns(['A3', 'C4', 'E4'], 0.4)], [horns(['C4', 'E4', 'G4'], 1), 0.36], [bowl('G4', 1.1), 0.36, 0.5], [drum('A2', 0.34)], [drum('C3', 0.36), 0.36]), 1),
  milestone_major: () => hall(mix(
    [run(drum, ['A2', 'A2', 'C3'], 0.13, 0.34)], [horns(['F3', 'A3', 'C4'], 0.42), 0.4], [horns(['G3', 'B3', 'D4'], 0.42), 0.8], [horns(['C3', 'G3', 'C4', 'E4', 'G4'], 1.6), 1.2],
    [run(bowl, ['G4', 'C5', 'E5'], 0.12, 1.2), 1.24, 0.5], [kick(0.4), 1.2], [impact(0.6, 76), 1.2, 0.4]), 1.2),
  beyond_human: () => hall(mix(
    [gong('A1', 2.6), 0, 0.7], [air(1.3, 150, 2200), 0, 0.7], [choir('A3', 2.6), 0.3], [choir('E4', 2.4), 0.5], [choir('C4', 2.2), 0.9, 0.9],
    [run(glass, ['A4', 'C5', 'E5', 'A5'], 0.16, 1.2), 1.25, 0.6], [bowl('A4', 1.9), 1.9, 0.8], [kick(0.4), 1.25]), 1.7, 0.26),
  ultimate: () => hall(mix(
    [gong('A1', 3), 0, 0.7], [kick(0.4)], [run(drum, ['A2', 'C3', 'E3', 'A3'], 0.2, 0.4), 0.2], [air(1.7, 150, 2600), 0, 0.6],
    [horns(['F3', 'A3', 'C4', 'F4'], 0.46), 0.9], [horns(['G3', 'B3', 'D4', 'G4'], 0.46), 1.32], [horns(['C3', 'G3', 'C4', 'E4', 'G4', 'C5'], 2.4), 1.74], [choir('C4', 2.6), 1.6], [choir('G4', 2.6), 1.6, 0.8],
    [run(bowl, ['G4', 'C5', 'E5', 'G5'], 0.14, 1.6), 1.8, 0.5], [kick(0.5), 1.74], [impact(0.8, 77), 1.74, 0.5]), 1.8, 0.24),
  stinger_rising: () => hall(mix([run(keys, ['D4', 'E4', 'G4'], 0.12, 0.5, 1.4)], [horns(['D3', 'A3', 'D4'], 1.1), 0.36, 0.9], [kick(0.3), 0.36], [air(0.36, 300, 1800), 0, 0.5]), 0.9),
  stinger_beast: () => space(mix([impact(0.8, 78)], [run(drum, ['A2', 'A2', 'E2'], 0.14, 0.4), 0.2], [chord(['A2', 'E3', 'A3'], 0.5, 1900), 0.02], [chord(['Bb2', 'F3', 'Bb3'], 1, 2000), 0.62], [impact(0.6, 79), 0.62, 0.8], [steel('Bb2', 0.6), 0.62, 0.4]), { t60: 0.5, wet: 0.12, size: 0.9 }),
  stinger_legendary: () => hall(mix([gong('A2', 1.8), 0, 0.6], [choir('A3', 1.8), 0.05], [choir('E4', 1.7), 0.15, 0.8], [horns(['A3', 'E4', 'C4'], 1.4), 0.3], [run(bowl, ['A4', 'E5'], 0.2, 1.1), 0.34, 0.5]), 1.4, 0.24),
  stinger_beyond: () => hall(mix([gong('E1', 2.2), 0, 0.7], [choir('E4', 2)], [choir('B3', 1.9), 0.2], [sine('E3', 1.4, 0, 0.3), 0, 0.5], [run(glass, ['E5', 'G5', 'A5'], 0.18, 1.1), 0.4, 0.5]), 1.7, 0.26),
  near_miss: () => mix([air(0.13, 1900, 600), 0, 0.9], [wood('C4', 0.06), 0.045, 0.5]),
};
LADDER.forEach((n, i) => { UI[`streak_${i}`] = () => near(mix([glass(n, 0.4)], [felt(n, 0.34), 0, 0.6])); });

/** Two soft notes stand in for a voice. Milli is quick, Ohm is wood, Surge is low, Zenith rings. */
const VOICES = {
  milli: [(n) => keys(n, 0.12, 0.7), 'A4', 'C5'],
  ohm: [(n) => pluck(n, 0.2, 0.9), 'D3', 'G3'],
  surge: [(n) => synth(n, 0.13, 900), 'A2', 'C3'],
  zenith: [(n) => mix([bowl(n, 0.3)], [choir(n, 0.2), 0, 0.5]), 'E4', 'A4'],
};
for (const [who, [fn, ...notes]] of Object.entries(VOICES)) notes.forEach((n, i) => { UI[`voice_${who}_${i}`] = () => fn(n); });
