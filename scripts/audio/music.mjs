/**
 * Six loops in one key (A minor) and one tempo (120), so any track can fade into any other and every
 * sound effect is in tune with all of them. Written as sixteen bars of sixteen steps: 32 seconds.
 *
 * The music stays out of the way: long chords, a low pulse, one short phrase that comes and goes.
 * Its middle is left open from 1 to 4 kHz, because that is where the cues are. Half way through every
 * loop the drums and bass step out for two bars: silence makes the next note welcome.
 */
import { filter, loop, mix, rng, space } from './dsp.mjs';
import { air, bass, bowl, brush, choir, clap, drum, felt, glass, hat, horn, impact, keys, kick, mallet, pad, pluck, snare, steel, synth } from './instruments.mjs';

const BPM = 120;
const C = {
  Am: ['A3', 'C4', 'E4', 'G4'], F: ['F3', 'A3', 'C4', 'E4'], C: ['G3', 'C4', 'E4', 'B4'], G: ['G3', 'B3', 'D4', 'A4'], Dm: ['F3', 'A3', 'D4', 'E4'], Em: ['G3', 'B3', 'E4', 'D4'],
  Bb: ['F3', 'Bb3', 'D4', 'A4'], A5: ['A3', 'E4', 'A4', 'B4'],
};
const ROOT = { Am: 'A1', F: 'F1', C: 'C2', G: 'G1', Dm: 'D2', Em: 'E1', Bb: 'Bb1', A5: 'A1' };
const up = (n, o) => n.replace(/-?\d$/, (d) => String(Number(d) + o));
const soft = (x, f) => filter(x, 'lp', f);

/** Reads "A4/2 C5/2 -/12" into [step, note, steps]. */
function read(line) {
  let at = 0;
  const out = [];
  for (const tok of line.trim().split(/\s+/)) {
    const [n, len = '1'] = tok.split('/');
    if (n !== '-') out.push([at, n, Number(len)]);
    at += Number(len);
  }
  if (at !== 16) throw new Error(`bar does not add up (${at}): ${line}`);
  return out;
}

/** Everything but the two bars in the middle where the rhythm rests. */
const BUT_THE_MIDDLE = [[0, 7], [10, 15]];

/** `in`: the bars a part plays in, as [from, to] pairs. Without it, all of them. */
function song({ chords, level, parts, wet = 0.14, t60 = 1.1 }) {
  const step = 60 / BPM / 4;
  const bar = step * 16;
  const out = [];
  const human = rng(chords.length * 7 + parts.length);
  // Nobody plays exactly on the grid, or every note as loud: up to 5 ms late, and 1 dB either way.
  const add = (x, t, g, loose = 1) => out.push([x, t + 0.0025 * (human() + 1) * loose, g * (1 + 0.12 * human() * loose)]);
  const plays = (p, b) => !p.in || p.in.some(([a, z]) => b >= a && b <= z);
  chords.forEach((name, b) => {
    for (const p of parts) {
      if (!plays(p, b)) continue;
      const pattern = p.fill && (b + 1) % 8 === 0 ? p.fill : p.pattern;
      const on = (play) => [...(pattern ?? '')].forEach((ch, s) => { if (ch !== '.') play(b * bar + s * step, s, ch); });
      if (p.drum) on((t, s, ch) => add(p.drum(ch, s, b), t, p.gain * (ch === 'x' ? 1 : 0.5), 0.6));
      if (p.bass) on((t, s, ch) => add(p.bass(ch === '8' ? up(ROOT[name], 2) : up(ROOT[name], 1), step * p.len, b), t, p.gain, 0.4));
      if (p.arp) on((t, s, ch) => add(p.arp(up(C[name][Number(ch)], p.octave ?? 0), step * (p.len ?? 2), b), t, p.gain));
      // A chord that lasts two bars is one long breath, not two.
      if (p.held && !(p.long && b % 2)) for (const n of C[name]) add(p.held(n, bar * (p.long ? 2.3 : 1.25), b), b * bar, p.gain / 4, 0);
      if (p.tune) for (const [s, n, len] of read(p.tune[b % p.tune.length])) add(p.on(n, step * len), b * bar + s * step, p.gain);
    }
  });
  return loop(space(mix(...out), { wet, t60, size: 1.4, tone: 2400, pre: 0.02 }), bar * chords.length, level);
}

const two = (...names) => names.flatMap((n) => [n, n]);
const REST = '-/16';
/** The theme: four notes that climb and hang. Every track has it, in its own voice. */
const THEME = ['E4/6 A4/6 G4/4', '-/8 E4/8', 'C5/6 A4/6 E4/4', REST, 'E4/6 G4/6 B4/4', '-/8 A4/8', 'D5/6 B4/6 G4/4', REST];

export const MUSIC = {
  // Night, seen from above: held chords and the theme on a felt piano.
  music_menu: () => song({ level: -16, wet: 0.22, t60: 1.8, chords: two('Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em'), parts: [
    { held: (n, d) => pad(n, d, 1500), long: true, gain: 0.95 },
    { bass: (n, d) => soft(pluck(n, d, 0.9), 700), pattern: 'x...............', len: 14, gain: 0.8 },
    { arp: (n) => keys(n, 0.7, 0.6), pattern: '0.....2.....1...', octave: 1, gain: 0.3, in: [[4, 15]] },
    { drum: (ch, s, b) => air(1.6, 300, 1100, 300 + b), pattern: 'x...............', gain: 0.4, in: [[3, 3], [7, 7], [11, 11], [15, 15]] },
    { on: (n) => mix([felt(n, 1.8)], [glass(up(n, 1), 1.2), 0.004, 0.14]), gain: 0.85, tune: THEME },
  ] }),
  // First light: the same chords start to walk.
  music_calm: () => song({ level: -16, chords: two('Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'G'), parts: [
    { held: (n, d) => pad(n, d, 900), long: true, gain: 1 },
    { bass: (n, d) => soft(pluck(n, d, 0.8), 800), pattern: 'x.....x...x.....', len: 5, gain: 0.8, in: BUT_THE_MIDDLE },
    { arp: (n) => pluck(n, 0.4, 0.8), pattern: '0...2...1...3...', gain: 0.34 },
    { arp: (n) => mallet(n, 0.3), pattern: '..2...3...1...2.', gain: 0.24, in: [[4, 7], [10, 15]] },
    { drum: () => kick(0.22), pattern: 'x.......x.......', gain: 0.5, in: BUT_THE_MIDDLE },
    { drum: (ch, s, b) => brush(310 + s + b), pattern: '....x.......x...', gain: 0.3, in: BUT_THE_MIDDLE },
    { drum: (ch, s) => brush(330 + s, 0.05), pattern: 'o.o.o.o.o.o.o.o.', gain: 0.14, in: [[4, 15]] },
    { on: (n) => felt(n, 1), gain: 0.44, tune: THEME, in: [[0, 3], [8, 13]] },
  ] }),
  // The city at speed: a steady pulse whose filter opens and closes over the loop.
  music_rising: () => song({ level: -16, wet: 0.12, chords: two('Dm', 'Am', 'F', 'G', 'Dm', 'Am', 'F', 'Em'), parts: [
    { held: (n, d) => pad(n, d, 1800), long: true, gain: 0.7 },
    { bass: (n, d) => bass(n, d, 420), pattern: 'x.xx..x.x.xx..x.', len: 1.5, gain: 0.36, in: BUT_THE_MIDDLE },
    { drum: () => kick(0.24), pattern: 'x...x...x...x...', gain: 0.5, in: BUT_THE_MIDDLE },
    { drum: () => clap(0.12), pattern: '....x.......x...', gain: 0.42, in: [[2, 7], [10, 15]] },
    { drum: (ch, s) => hat(ch === 'x' ? 0.05 : 0.025, 340 + s), pattern: '..x.o.x.o.x.o.x.', gain: 0.5, in: [[4, 15]] },
    { arp: (n, d, b) => synth(n, 0.2, 1100 + 2400 * Math.sin((Math.PI * (b + 1)) / 17)), pattern: '0.2.1.3.0.2.1.3.', gain: 0.5 },
    { on: (n) => keys(n, 0.7, 1.6), gain: 0.55, tune: THEME, in: [[4, 7], [12, 15]] },
  ] }),
  // The furnace: half-time weight, a low figure with one wrong note, and very little on top.
  music_beast: () => song({ level: -16, wet: 0.1, t60: 0.7, chords: ['A5', 'A5', 'A5', 'Bb', 'A5', 'A5', 'G', 'Bb', 'A5', 'A5', 'A5', 'Bb', 'A5', 'A5', 'Dm', 'Bb'], parts: [
    { held: (n, d) => pad(n, d, 1100), gain: 0.6 },
    { bass: (n, d) => bass(n, d, 1700), pattern: 'x.xx.xx.x.xx.x8.', len: 0.9, gain: 0.46, in: BUT_THE_MIDDLE },
    { drum: () => kick(0.26), pattern: 'x..x..x...x.....', fill: 'x..x..x.x.x.x.x.', gain: 0.74, in: BUT_THE_MIDDLE },
    { drum: () => mix([snare(0.17)], [clap(0.13), 0, 0.5]), pattern: '........x.......', gain: 0.8, in: BUT_THE_MIDDLE },
    { drum: (ch, s) => drum(s % 4 === 3 ? 'E2' : 'A2', 0.28), pattern: '......o.o......o', fill: '....o.o.o.oxoxxx', gain: 0.5 },
    { drum: (ch, s) => hat(0.025, 350 + s), pattern: 'x.o.xoo.x.o.xoo.', gain: 0.5 },
    { drum: () => steel('A2', 0.5), pattern: 'x...............', gain: 0.4, in: [[0, 0], [4, 4], [8, 8], [12, 12]] },
    { drum: () => impact(0.7, 360), pattern: 'x...............', gain: 0.4, in: [[0, 0], [8, 8]] },
    { on: (n, d) => soft(synth(n, Math.max(0.3, d), 2600), 4200), gain: 0.46, tune: ['A3/6 C4/6 A3/4', REST, 'A3/6 D4/6 C4/4', 'Bb3/12 -/4'], in: [[4, 15]] },
  ] }),
  // The summit: voices, slow drums, and the theme on horns.
  music_legendary: () => song({ level: -16, wet: 0.22, t60: 1.6, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em', 'Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em'], parts: [
    { held: (n, d) => choir(n, d), gain: 1.7 },
    { bass: (n, d) => bass(n, d, 360), pattern: 'x.....x...x.....', len: 4, gain: 0.46, in: BUT_THE_MIDDLE },
    { drum: () => kick(0.3), pattern: 'x.....x...x.....', gain: 0.66, in: BUT_THE_MIDDLE },
    { drum: (ch, s) => drum(s > 13 ? 'E2' : 'A2', 0.34), pattern: 'o.......x.......', fill: 'o.......x...ooxx', gain: 0.56, in: BUT_THE_MIDDLE },
    { drum: (ch, s, b) => brush(370 + s + b), pattern: '....x.......x...', gain: 0.26, in: [[4, 15]] },
    { on: (n, d) => horn(n, Math.max(0.6, d * 1.2)), gain: 0.42, tune: ['A3/6 E4/6 D4/4', 'C4/12 -/4', 'G3/6 E4/6 D4/4', 'B3/12 -/4', 'A3/6 E4/6 G4/4', 'A4/12 -/4', 'F4/6 E4/6 D4/4', 'E4/12 -/4'], in: [[0, 7], [12, 15]] },
    { on: (n) => bowl(n, 1.4), gain: 0.16, tune: ['A4/8 E4/8', 'C5/16', 'G4/8 E4/8', 'D5/16'], in: [[8, 15]] },
  ] }),
  // Laid over the summit for the last twenty levels: starlight, and a finer clock.
  music_legendary_layer: () => song({ level: -23, wet: 0.24, t60: 1.4, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em', 'Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em'], parts: [
    { arp: (n) => glass(n, 0.4), pattern: '0.2.1.3.2.1.3.2.', octave: 1, gain: 0.34 },
    { drum: (ch, s) => brush(390 + s, 0.05), pattern: 'xoooxoooxoooxooo', gain: 0.16, in: BUT_THE_MIDDLE },
    { drum: (ch, s) => hat(0.02, 410 + s), pattern: '..x...x...x...x.', gain: 0.1, in: [[4, 15]] },
  ] }),
};
