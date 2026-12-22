/**
 * The orchestra. Most of it is struck, plucked or popped objects built from their real modes
 * (wood, glass, bells, drips), because the game looks like a box of toys.
 */
import { decay, drive, filter, fm, hz, make, mix, noise, osc, rng, SR, swell } from './dsp.mjs';

const TAU = Math.PI * 2;

/** A struck object: [ratio, level, ring] per mode, plus the click of the stick. */
function struck(note, modes, { ring, click = 0.3, tone = 3000, seed = 1, bend = 0 }) {
  const f = hz(note);
  const dur = ring * 1.05;
  const live = modes.filter(([r]) => f * r < SR * 0.45);
  const body = make(dur, (t) => {
    let v = 0;
    const b = bend ? (bend / 60) * (1 - Math.exp(-t * 60)) : 0;
    for (const [r, l, k] of live) v += l * Math.sin(TAU * f * r * (t + b)) * Math.exp((-6.9 * t) / (ring * k));
    return v * Math.min(1, t / 0.0008) * Math.min(1, (dur - t) / 0.01);
  });
  return mix([body, 0, 0.6], [filter(noise(0.02, (t) => decay(t, 0.02, 0.018, 0.0004), seed), 'bp', tone, 0.9), 0, click]);
}

export const marimba = (n, ring = 0.45) => struck(n, [[1, 1, 1], [3.93, 0.35, 0.35], [9.2, 0.12, 0.15]], { ring, click: 0.35, tone: 2200, seed: 11 });
export const woodblock = (n, ring = 0.12) => struck(n, [[1, 1, 1], [2.42, 0.5, 0.6], [4.6, 0.25, 0.4]], { ring, click: 0.6, tone: 2600, seed: 12, bend: 0.5 });
export const kalimba = (n, ring = 0.6) => struck(n, [[1, 1, 1], [2.01, 0.18, 0.6], [5.42, 0.22, 0.22], [8.9, 0.08, 0.1]], { ring, click: 0.25, tone: 3400, seed: 13 });
export const glock = (n, ring = 0.8) => struck(n, [[1, 1, 1], [2.76, 0.4, 0.5], [5.4, 0.2, 0.25], [8.93, 0.1, 0.12]], { ring, click: 0.2, tone: 6000, seed: 14 });
export const glass = (n, ring = 0.5) => struck(n, [[1, 1, 1], [2.32, 0.55, 0.7], [4.25, 0.35, 0.45], [6.63, 0.18, 0.3]], { ring, click: 0.3, tone: 7500, seed: 15 });
export const can = (n, ring = 0.3) => struck(n, [[1, 1, 0.8], [1.58, 0.7, 1], [2.24, 0.6, 0.7], [2.92, 0.45, 0.6], [4.15, 0.3, 0.4]], { ring, click: 0.7, tone: 4200, seed: 16 });
export const stone = (n, ring = 0.14) => struck(n, [[1, 1, 1], [1.83, 0.7, 0.7], [3.1, 0.5, 0.5]], { ring, click: 1, tone: 1700, seed: 17 });
export const bell = (n, ring = 1.4) => struck(n, [[0.5, 0.35, 1], [1, 1, 0.9], [1.19, 0.45, 0.7], [1.5, 0.3, 0.6], [2, 0.5, 0.6], [2.74, 0.3, 0.4], [4.1, 0.2, 0.25]], { ring, click: 0.25, tone: 5000, seed: 18 });

/** A plucked string (Karplus-Strong). `dull` 0 to 1. */
export function string(n, ring = 0.6, dull = 0.4) {
  const period = SR / hz(n);
  const N = Math.floor(period);
  const frac = period - N;
  const r = rng(Math.round(hz(n)));
  const line = Float32Array.from({ length: N + 1 }, () => r());
  for (let k = 0; k < 1 + dull * 5; k++) for (let i = 1; i <= N; i++) line[i] = (line[i] + line[i - 1]) / 2;
  const loss = 10 ** ((-3 * period) / SR / ring);
  let p = 0;
  let last = 0;
  return make(ring, (t) => {
    const a = line[p];
    const b = line[(p + 1) % (N + 1)];
    const v = a * frac + b * (1 - frac);
    line[p] = (v * 0.5 + last * 0.5) * loss;
    last = v;
    p = (p + 1) % (N + 1);
    return v * 1.6 * Math.min(1, (ring - t) / 0.01);
  });
}

/** A drop landing in water. */
export const drip = (n, dur = 0.14) => mix([osc('sine', dur, (t) => hz(n) * (0.62 + 0.75 * (t / dur) ** 0.7), (t) => decay(t, dur, dur * 1.3, 0.003))], [filter(noise(0.015, (t) => decay(t, 0.015, 0.012), 21), 'hp', 3000), 0, 0.12]);
/** A cork or bubble popping. */
export const pop = (n, dur = 0.07) => mix([osc('sine', dur, (t) => hz(n) * (0.5 + 1.1 * Math.min(1, t / 0.03)), (t) => decay(t, dur, dur * 1.1, 0.0006))], [filter(noise(0.008, (t) => decay(t, 0.008, 0.007, 0.0003), 22), 'bp', 2800, 0.8), 0, 0.5]);
/** Stretched rubber let go. */
export const boing = (n, dur = 0.26) => fm(dur, (t) => hz(n) * (1 + 0.16 * Math.sin(TAU * 17 * t) * Math.exp(-t * 9)), 1.5, (t) => 2.2 * Math.exp(-t * 16), (t) => 0.8 * decay(t, dur, dur * 1.3, 0.001));
/** An arcade beep with round corners. */
export const chip = (n, dur = 0.08) => filter(osc('square', dur, hz(n), (t) => 0.42 * swell(t, dur, 0.0015, dur * 0.7)), 'lp', 5200);
/** An electric crackle: a falling tone that breaks up. */
export const spark = (n, dur = 0.12) => mix([fm(dur, (t) => hz(n) * (1 + 1.4 * Math.exp(-t * 55)), 2.7, (t) => 3 * Math.exp(-t * 26), (t) => 0.7 * decay(t, dur, dur * 1.2, 0.0006))], [filter(noise(dur * 0.6, (t) => decay(t, dur * 0.6, 0.04) * (Math.sin(t * 900) > 0.2 ? 1 : 0.25), 23), 'hp', 4200), 0, 0.35]);
/** A slide whistle. `up` is how far it goes, in octaves. */
export const slide = (n, dur = 0.14, up = 1) => osc('tri', dur, (t) => hz(n) * 2 ** (up * (t / dur) ** 0.8), (t) => 0.7 * swell(t, dur, 0.004, dur * 0.5));
/** Air: a flick, a swipe, a door. */
export const air = (dur = 0.2, from = 700, to = 4200, seed = 24) => filter(noise(dur, (t) => Math.sin(Math.PI * Math.min(1, t / dur) ** 0.6) ** 1.5, seed), 'bp', (t) => from * (to / from) ** (t / dur), 1.4);
/** Paper or card snapping over. */
export const card = (seed = 25, dur = 0.06) => mix([filter(noise(dur, (t) => decay(t, dur, 0.05, 0.0004), seed), 'bp', 2400, 0.7)], [filter(noise(0.01, (t) => decay(t, 0.01, 0.008, 0.0003), seed + 1), 'hp', 5000), 0.012, 0.7]);
/** A latch or switch: two tiny clicks. */
export const click = (n = 'C6', gap = 0.018) => mix([stone(n, 0.04)], [woodblock(n, 0.05), gap, 0.7]);
/** Two detuned saws through a closing filter. */
export const synth = (n, dur = 0.25, bright = 3000) => filter(mix([osc('saw', dur, hz(n) * 0.996, (t) => 0.4 * decay(t, dur, dur * 2.2, 0.003))], [osc('saw', dur, hz(n) * 1.004, (t) => 0.4 * decay(t, dur, dur * 2.2, 0.003), 0.37)]), 'lp', (t) => 300 + bright * Math.exp((-4 * t) / dur), 1.1);
export const chord = (notes, dur, bright) => mix(...notes.map((n) => [synth(n, dur, bright), 0, 1.4 / notes.length]));
/** A soft brass-like swell. */
export const horn = (n, dur = 0.8) => filter(mix([osc('saw', dur, (t) => hz(n) * (1 + 0.004 * Math.sin(TAU * 5.2 * t)), (t) => 0.45 * swell(t, dur, 0.05, dur * 0.4))], [osc('saw', dur, hz(n) * 1.003, (t) => 0.3 * swell(t, dur, 0.07, dur * 0.4), 0.3)]), 'lp', (t) => 500 + 2600 * swell(t, dur, 0.09, dur * 0.7), 0.8);
/** Breathy voices: saws through two vowel peaks. */
export const choir = (n, dur) => {
  const src = mix([osc('saw', dur, (t) => hz(n) * (1 + 0.005 * Math.sin(TAU * 4.7 * t)), (t) => swell(t, dur, dur * 0.25, dur * 0.35))], [osc('saw', dur, hz(n) * 0.994, (t) => swell(t, dur, dur * 0.3, dur * 0.35), 0.4)]);
  return mix([filter(src, 'bp', 700, 2.2), 0, 0.5], [filter(src, 'bp', 1150, 3), 0, 0.35], [filter(src, 'lp', 400), 0, 0.12]);
};
export const pad = (n, dur, bright = 1400) => filter(mix([osc('tri', dur, hz(n) * 0.997, (t) => 0.4 * swell(t, dur, dur * 0.2, dur * 0.3))], [osc('saw', dur, hz(n) * 1.003, (t) => 0.15 * swell(t, dur, dur * 0.2, dur * 0.3), 0.2)]), 'lp', bright);

// Drums and low end. Each has a click or an overtone a phone speaker can play.
export const kick = (dur = 0.28) => mix([osc('sine', dur, (t) => 48 + 150 * Math.exp(-t * 34), (t) => decay(t, dur, dur * 1.2, 0.0008))], [filter(noise(0.012, (t) => decay(t, 0.012, 0.01, 0.0004), 31), 'bp', 2600, 0.7), 0, 0.4], [osc('tri', 0.06, (t) => 190 + 260 * Math.exp(-t * 60), (t) => decay(t, 0.06, 0.06)), 0, 0.35]);
export const snare = (dur = 0.17, seed = 32) => mix([filter(noise(dur, (t) => decay(t, dur, dur * 1.1, 0.0006), seed), 'bp', 2100, 0.6), 0, 0.9], [osc('tri', 0.09, (t) => 185 + 90 * Math.exp(-t * 40), (t) => decay(t, 0.09, 0.09)), 0, 0.5]);
export const clap = (dur = 0.16) => { const b = filter(noise(dur, (t) => decay(t, dur, 0.13, 0.0006), 33), 'bp', 1500, 1); return mix([b, 0, 0.5], [b, 0.011, 0.5], [b, 0.023, 0.9]); };
export const hat = (dur = 0.045, seed = 34) => filter(noise(dur, (t) => decay(t, dur, dur * 1.1, 0.0006), seed), 'hp', 7500);
export const shaker = (seed = 35) => filter(noise(0.08, (t) => Math.sin(Math.PI * (t / 0.08)) ** 2, seed), 'bp', 6200, 0.8);
export const tom = (n, dur = 0.3) => mix([osc('sine', dur, (t) => hz(n) * (1 + 0.7 * Math.exp(-t * 28)), (t) => decay(t, dur, dur * 1.2, 0.0008))], [osc('tri', dur * 0.5, (t) => hz(n) * 2 * (1 + 0.5 * Math.exp(-t * 28)), (t) => decay(t, dur * 0.5, dur * 0.5)), 0, 0.3], [filter(noise(0.03, (t) => decay(t, 0.03, 0.025), 36), 'lp', 3200), 0, 0.3]);
export const thud = (n = 'A2', dur = 0.22) => mix([osc('sine', dur, (t) => hz(n) * (1 + 0.9 * Math.exp(-t * 26)), (t) => decay(t, dur, dur * 1.2, 0.001))], [filter(noise(0.05, (t) => decay(t, 0.05, 0.05), 37), 'lp', 900), 0, 0.6]);
export const blast = (dur = 0.5, seed = 38) => drive(mix([filter(noise(dur, (t) => decay(t, dur, dur * 1.1, 0.001), seed), 'lp', (t) => 300 + 4200 * Math.exp(-t * 9))], [kick(0.35)]), 1.8);
export const gong = (n, dur = 1.8) => fm(dur, hz(n), 1.41, (t) => 3.6 * Math.exp(-t * 2.2), (t) => 0.8 * decay(t, dur, dur * 1.2, 0.003));
export const bass = (n, dur = 0.3, bright = 900) => drive(filter(mix([osc('saw', dur, hz(n), (t) => 0.6 * swell(t, dur, 0.004, 0.05))], [osc('sine', dur, hz(n), (t) => 0.5 * swell(t, dur, 0.004, 0.05))]), 'lp', (t) => 250 + bright * Math.exp(-t * 11), 1.2), 1.4);

/** One instrument, several notes, `step` seconds apart. */
export const run = (fn, notes, step, ...rest) => mix(...notes.map((n, i) => [fn(n, ...rest), i * step]));
