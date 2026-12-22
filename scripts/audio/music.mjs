/**
 * Six loops in one key. Each is written as bars of sixteen steps: melodies as "note/steps"
 * ("-" rests), drums as patterns. All drums, basses and chords fall inside the loop, and the
 * tail is folded over its start, so there is no seam. Highs stay soft, to leave room for cues.
 */
import { filter, loop, mix, room } from './dsp.mjs';
import { bass, bell, choir, clap, glass, glock, hat, horn, kalimba, kick, marimba, pad, shaker, snare, string, synth, tom, woodblock } from './instruments.mjs';

const C = { Am: ['A3', 'C4', 'E4', 'G4'], F: ['F3', 'A3', 'C4', 'E4'], C: ['C4', 'E4', 'G4', 'B4'], G: ['G3', 'B3', 'D4', 'E4'], Dm: ['D4', 'F4', 'A4', 'C5'], Em: ['E3', 'G3', 'B3', 'D4'], Bb: ['Bb3', 'D4', 'F4'], A5: ['A3', 'E4', 'A4'] };
const ROOT = { Am: 'A1', F: 'F1', C: 'C2', G: 'G1', Dm: 'D2', Em: 'E1', Bb: 'Bb1', A5: 'A1' };
const up = (n, o) => n.replace(/-?\d$/, (d) => String(Number(d) + o));

/** Reads "A4/2 C5/2 -/4" into [step, note, steps]. */
function read(line) {
  let at = 0;
  const out = [];
  for (const tok of line.trim().split(/\s+/)) {
    const [n, len = '1'] = tok.split('/');
    if (n !== '-') out.push([at, n, Number(len)]);
    at += Number(len);
  }
  if (at % 16) throw new Error(`bar does not add up (${at}): ${line}`);
  return out;
}

function song({ bpm, chords, level, parts, wet = 0.16 }) {
  const step = 60 / bpm / 4;
  const bar = step * 16;
  const out = [];
  chords.forEach((name, b) => {
    const on = (pattern, play) => [...pattern].forEach((ch, s) => { if (ch !== '.') out.push(play(b * bar + s * step, s, ch)); });
    const last = b === chords.length - 1;
    for (const p of parts) {
      if (p.from && b < p.from) continue;
      const pattern = last && p.fill ? p.fill : p.pattern;
      if (p.drum) on(pattern, (t, s, ch) => [p.drum(ch, s), t, p.gain * (ch === 'x' ? 1 : 0.55)]);
      if (p.bass) on(pattern, (t, s, ch) => { const root = ROOT[name]; const n = ch === '8' ? up(root, 1) : root; return [p.bass(n, step * p.len, ch), t, p.gain]; });
      if (p.arp) on(pattern, (t, s, ch) => [p.arp(up(C[name][Number(ch) % C[name].length], p.octave ?? 1), step * (p.len ?? 2)), t, p.gain]);
      if (p.held) for (const n of C[name]) out.push([p.held(n, bar * 1.12), b * bar, p.gain / C[name].length]);
    }
  });
  for (const p of parts) if (p.tune) p.tune.forEach((line, i) => { for (const [s, n, len] of read(line)) out.push([p.on(n, step * len), i * bar + s * step, p.gain]); });
  return loop(room(mix(...out), { wet, t60: 0.7, size: 1.2, tone: 2600 }), bar * chords.length, level);
}

const soft = (x, f) => filter(x, 'lp', f);

export const MUSIC = {
  // A toy box opening: kalimba over a slow sway.
  music_menu: () => song({ bpm: 92, level: -21, wet: 0.24, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'G'], parts: [
    { held: (n, d) => pad(n, d, 1100), gain: 1.1 },
    { bass: (n, d) => soft(string(up(n, 1), Math.max(0.5, d), 0.7), 900), pattern: 'x.......x.....x.', len: 6, gain: 1 },
    { arp: (n) => string(n, 0.5, 0.6), pattern: '0..2..1.3..2..1.', octave: 0, gain: 0.35 },
    { drum: (ch, s) => shaker(200 + s), pattern: '..o...x...o...x.', gain: 0.16 },
    { drum: () => woodblock('A4', 0.08), pattern: '......o.....o...', gain: 0.2, from: 4 },
    { on: (n) => kalimba(n, 0.9), gain: 0.6, tune: ['E5/3 A5/3 G5/2 E5/4 -/4', 'C5/3 E5/3 A5/2 G5/4 -/4', 'E5/3 G5/3 C6/2 G5/4 E5/4', 'D5/6 E5/2 D5/4 -/4', 'E5/3 A5/3 C6/2 A5/4 -/4', 'G5/3 A5/3 E5/2 C5/4 -/4', 'D5/3 E5/3 A5/2 G5/4 E5/4', 'D5/4 E5/4 G5/4 -/4'] },
  ] }),
  // Hills in the morning: strolling, light on its feet.
  music_calm: () => song({ bpm: 104, level: -21, chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G'], parts: [
    { bass: (n) => soft(string(up(n, 1), 0.5, 0.6), 1000), pattern: 'x.....x...8...x.', len: 3, gain: 1.1 },
    { arp: (n) => string(n, 0.35, 0.35), pattern: '..0.2...1.3...2.', octave: 0, gain: 0.45 },
    { arp: (n) => marimba(n, 0.3), pattern: '0...2...1...3...', octave: 0, gain: 0.3 },
    { drum: () => kick(0.2), pattern: 'x.......x.o.....', gain: 0.55 },
    { drum: () => clap(0.1), pattern: '....o.......x...', gain: 0.22 },
    { drum: (ch, s) => shaker(210 + s), pattern: 'o.x.o.x.o.x.o.x.', gain: 0.16 },
    { on: (n) => marimba(n, 0.5), gain: 0.5, tune: ['G5/2 E5/2 C5/4 -/2 E5/2 G5/4', 'A5/4 G5/2 E5/2 -/8', 'A5/2 C6/2 A5/4 -/2 G5/2 E5/4', 'D5/4 E5/2 G5/2 -/8', 'G5/2 E5/2 C5/4 -/2 E5/2 A5/4', 'C6/4 A5/2 G5/2 -/8', 'D5/2 E5/2 A5/4 -/2 G5/2 E5/4', 'D5/4 G5/4 -/8'] },
  ] }),
  // The city: a walking bass and a rhythm that leans forward.
  music_rising: () => song({ bpm: 118, level: -20, chords: ['Dm', 'Dm', 'Am', 'Am', 'F', 'F', 'G', 'G'], parts: [
    { bass: (n, d) => bass(up(n, 1), d, 700), pattern: 'x..x..8.x..x8.x.', len: 1.5, gain: 0.7 },
    { drum: () => kick(0.24), pattern: 'x...x...x...x...', gain: 0.65 },
    { drum: () => clap(0.13), pattern: '....x.......x...', fill: '....x.......x.oo', gain: 0.35 },
    { drum: (ch, s) => hat(ch === 'x' ? 0.05 : 0.03, 220 + s), pattern: '..x.o.x.o.x.o.xo', gain: 0.2 },
    { arp: (n) => synth(n, 0.14, 1800), pattern: '..0...1...2...3.', octave: 0, gain: 0.35 },
    { on: (n) => kalimba(n, 0.4), gain: 0.5, tune: ['A5/3 A5/3 C6/2 A5/2 G5/2 -/4', 'D5/3 E5/3 G5/2 A5/4 -/4', 'E5/3 E5/3 G5/2 E5/2 D5/2 -/4', 'C5/3 D5/3 E5/2 A4/4 -/4', 'C6/3 C6/3 A5/2 G5/2 A5/2 -/4', 'A5/3 G5/3 E5/2 C5/4 -/4', 'D5/3 G5/3 A5/2 G5/2 E5/2 -/4', 'D5/2 E5/2 G5/2 A5/2 -/8'] },
  ] }),
  // The volcano: low drums and a riff with one wrong, dangerous note.
  music_beast: () => song({ bpm: 142, level: -19, wet: 0.12, chords: ['A5', 'A5', 'A5', 'Bb', 'A5', 'A5', 'G', 'Bb'], parts: [
    { bass: (n, d) => bass(up(n, 1), d, 1500), pattern: 'x.xx.xx.x.xx.x8.', fill: 'x.xx.xx.8.8.8.8.', len: 0.9, gain: 0.75 },
    { drum: () => kick(0.24), pattern: 'x..x..x...x..x..', fill: 'x..x..x.x.x.x.x.', gain: 0.8 },
    { drum: () => snare(0.17), pattern: '....x.......x...', fill: '....x...x.x.xxxx', gain: 0.45 },
    { drum: (ch, s) => tom(s % 4 === 3 ? 'E2' : 'A2', 0.22), pattern: '......o.o......o', gain: 0.5 },
    { drum: (ch, s) => hat(0.035, 230 + s), pattern: 'x.o.x.o.x.o.x.o.', gain: 0.2 },
    { on: (n, d) => soft(synth(n, Math.max(0.18, d), 2600), 3200), gain: 0.42, tune: ['A4/3 -/3 A4/2 C5/3 A4/3 G4/2', 'A4/3 -/3 A4/2 D5/3 C5/3 A4/2', 'A4/3 -/3 A4/2 C5/3 A4/3 G4/2', 'Bb4/6 F4/2 Bb4/4 -/4', 'A4/3 -/3 A4/2 C5/3 A4/3 G4/2', 'E5/3 D5/3 C5/2 D5/3 C5/3 A4/2', 'G4/3 -/3 G4/2 B4/3 D5/3 B4/2', 'Bb4/4 D5/4 F5/4 -/4'] },
  ] }),
  // The summit: voices, horns and bells.
  music_legendary: () => song({ bpm: 126, level: -20, wet: 0.28, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em'], parts: LEGEND() }),
};
function LEGEND() {
  return [
    { held: (n, d) => choir(n, d), gain: 1.5 },
    { bass: (n, d) => bass(up(n, 1), d, 600), pattern: 'x..x..x.x..x..x.', len: 1.8, gain: 0.55 },
    { drum: () => kick(0.3), pattern: 'x.....x...x.....', gain: 0.7 },
    { drum: () => snare(0.2), pattern: '....x.......x...', gain: 0.3 },
    { drum: (ch, s) => tom(s > 13 ? 'E2' : 'A2', 0.3), pattern: 'o.............xx', gain: 0.5 },
    { on: (n, d) => horn(n, Math.max(0.3, d)), gain: 0.42, tune: ['A4/6 E5/6 D5/4', 'C5/8 A4/8', 'G4/6 E5/6 D5/4', 'B4/4 D5/12', 'A4/6 E5/6 G5/4', 'A5/8 E5/8', 'F5/6 E5/6 D5/4', 'E5/12 -/4'] },
    { on: (n) => bell(n, 0.9), gain: 0.18, tune: ['A5/8 E5/8', 'C6/8 A5/8', 'G5/8 E5/8', 'D6/8 B5/8', 'A5/8 E6/8', 'C6/8 A5/8', 'D6/8 A5/8', 'E6/8 B5/8'] },
  ];
}
/** Played on top of music_legendary for the last ten levels: same tempo, same bars. */
MUSIC.music_legendary_layer = () => song({ bpm: 126, level: -26, wet: 0.3, chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Em'], parts: [
  { arp: (n) => glass(n, 0.3), pattern: '0123210101232101', octave: 1, gain: 0.35 },
  { arp: (n) => glock(n, 0.4), pattern: '3.......2.......', octave: 2, gain: 0.25 },
  { drum: (ch, s) => shaker(240 + s), pattern: 'xoxoxoxoxoxoxoxo', gain: 0.12 },
] });
