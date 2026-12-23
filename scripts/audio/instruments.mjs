/**
 * The orchestra: soft hammers, dark metal, glass, skin, low synths and air. Real materials with the
 * shine taken off. Nothing boings, whistles or beeps, and no pitch slides further than a third.
 */
import { decay, drive, filter, fm, hz, make, mix, noise, osc, pink, rng, SR, swell } from './dsp.mjs';

const TAU = Math.PI * 2;

/** The contact of a finger or a hammer: a few milliseconds of filtered noise. */
export const tick = (f = 1800, dur = 0.007, seed = 1) => filter(noise(dur + 0.004, (t) => decay(t, dur + 0.004, dur, 0.0004), seed), 'bp', f, 0.8);

/** A struck object: [ratio, level, ring] per mode. Each mode has a slightly detuned twin, so it moves as it fades. */
function struck(note, modes, { ring, attack = 0.0015, click = 0.12, tone = 1600, seed = 1 }) {
  const f = hz(note);
  const dur = ring * 0.95;
  const live = modes.filter(([r]) => f * r < 9000);
  const body = make(dur, (t) => {
    let v = 0;
    for (const [r, l, k] of live) v += l * (Math.sin(TAU * f * r * t) + 0.35 * Math.sin(TAU * f * r * 1.0016 * t + 1)) * Math.exp((-6.9 * t) / (ring * k));
    const a = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : 1;
    return v * a * Math.min(1, (dur - t) / 0.02);
  });
  return mix([body, 0, 0.5], [tick(tone, 0.008, seed), 0, click]);
}

/** Felt piano: a soft hammer on a string. */
export const felt = (n, ring = 0.7) => struck(n, [[1, 1, 1], [2.001, 0.34, 0.62], [3.004, 0.14, 0.42], [4.01, 0.06, 0.3], [5.02, 0.03, 0.2]], { ring, attack: 0.003, click: 0.1, tone: 700, seed: 11 });
/** A dark wooden bar under a wrapped mallet. */
export const mallet = (n, ring = 0.35) => struck(n, [[1, 1, 1], [3.93, 0.13, 0.25], [9.2, 0.02, 0.1]], { ring, attack: 0.0018, click: 0.14, tone: 950, seed: 12 });
/** Muted wood, dry and short. */
export const wood = (n, ring = 0.1) => struck(n, [[1, 1, 1], [2.42, 0.3, 0.5], [4.6, 0.08, 0.3]], { ring, attack: 0.001, click: 0.4, tone: 1300, seed: 13 });
/** Thin glass, touched. */
export const glass = (n, ring = 0.5) => struck(n, [[1, 1, 1], [2.32, 0.26, 0.55], [4.25, 0.09, 0.3], [6.63, 0.03, 0.18]], { ring, attack: 0.002, click: 0.08, tone: 2600, seed: 14 });
/** A tuned metal bowl. Slow, with a beat in it. */
export const bowl = (n, ring = 1.2) => struck(n, [[0.5, 0.3, 1], [1, 1, 0.9], [1.006, 0.5, 0.9], [2.01, 0.28, 0.6], [2.74, 0.14, 0.4], [4.1, 0.05, 0.2]], { ring, attack: 0.004, click: 0.06, tone: 1800, seed: 15 });
/** Heavy steel, damped. */
export const steel = (n, ring = 0.3) => filter(struck(n, [[1, 1, 0.9], [1.58, 0.5, 1], [2.24, 0.35, 0.6], [2.92, 0.22, 0.5], [4.15, 0.1, 0.3]], { ring, attack: 0.001, click: 0.35, tone: 2200, seed: 16 }), 'lp', 4200);
/** Stone on stone. */
export const stone = (n, ring = 0.1) => struck(n, [[1, 1, 1], [1.83, 0.5, 0.7], [3.1, 0.25, 0.5]], { ring, attack: 0.0008, click: 0.6, tone: 1000, seed: 17 });

/** Electric piano: two sines that bend each other, brighter at the hammer. */
export const keys = (n, dur = 0.5, bright = 1.3) => mix(
  [fm(dur, hz(n), 1, (t) => bright * Math.exp(-t * 9), (t) => 0.6 * decay(t, dur, dur * 1.25, 0.002))],
  [fm(dur, hz(n) * 1.0025, 1, (t) => bright * 0.7 * Math.exp(-t * 6), (t) => 0.3 * decay(t, dur, dur * 1.1, 0.003))],
  [tick(1500, 0.006, 18), 0, 0.12]);
/** A plucked nylon string (Karplus-Strong). `dull` 0 to 1. */
export function pluck(n, ring = 0.5, dull = 0.6) {
  const period = SR / hz(n);
  const N = Math.floor(period);
  const frac = period - N;
  const r = rng(Math.round(hz(n)));
  const line = Float32Array.from({ length: N + 1 }, () => r());
  for (let k = 0; k < 6 + dull * 22; k++) for (let i = 1; i <= N; i++) line[i] = (line[i] + line[i - 1]) / 2;
  const loss = 10 ** ((-3 * period) / SR / ring);
  let p = 0;
  let last = 0;
  const x = make(ring, (t) => {
    const a = line[p];
    const b = line[(p + 1) % (N + 1)];
    const v = a * frac + b * (1 - frac);
    line[p] = (v * 0.5 + last * 0.5) * loss;
    last = v;
    p = (p + 1) % (N + 1);
    return v * Math.min(1, t / 0.0012) * Math.min(1, (ring - t) / 0.02);
  });
  let peak = 1e-6;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  return x.map((v) => (v * 0.7) / peak);
}
/** Two detuned saws and a sub through a closing filter. */
export const synth = (n, dur = 0.25, bright = 1800) => filter(filter(mix(
  [osc('saw', dur, hz(n) * 0.997, (t) => 0.3 * decay(t, dur, dur * 1.8, 0.003))], [osc('saw', dur, hz(n) * 1.003, (t) => 0.3 * decay(t, dur, dur * 1.8, 0.003), 0.37)],
  [osc('sine', dur, hz(n) / 2, (t) => 0.3 * decay(t, dur, dur * 1.6, 0.003))]), 'lp', (t) => 260 + bright * Math.exp((-5 * t) / dur), 0.9), 'lp', 5200);
export const chord = (notes, dur, bright) => mix(...notes.map((n) => [synth(n, dur, bright), 0, 1.4 / notes.length]));
/** A clean digital tone with round corners. */
export const pulse = (n, dur = 0.09) => filter(fm(dur, hz(n), 0.5, 0.9, (t) => 0.6 * swell(t, dur, 0.003, dur * 0.7)), 'lp', 2600);
/** Pure tone. `bend` in semitones over its life, at most a third. */
export const sine = (n, dur = 0.2, bend = 0, attack = 0.004) => osc('sine', dur, (t) => hz(n) * 2 ** ((bend / 12) * Math.min(1, t / dur) ** 0.7), (t) => 0.7 * decay(t, dur, dur * 1.3, attack));
/** A drop in deep water. */
export const drop = (n, dur = 0.16) => mix([osc('sine', dur, (t) => hz(n) * (0.84 + 0.2 * Math.min(1, t / 0.05)), (t) => 0.7 * decay(t, dur, dur * 1.2, 0.004))], [filter(noise(0.02, (t) => decay(t, 0.02, 0.016, 0.001), 21), 'bp', 1500, 1), 0, 0.12]);
/** Current: a low hum broken by small discharges. */
export const current = (dur = 0.14, seed = 23, f = 1500) => { const r = rng(seed); let g = 0; return filter(make(dur, (t, i) => { if (i % 90 === 0) g = Math.max(0, r()) ** 2; return r() * g * decay(t, dur, dur, 0.001); }), 'bp', f, 1.1); };
/** Air moving past: a swipe, a door, a breath. */
export const air = (dur = 0.2, from = 500, to = 2200, seed = 24) => filter(pink(dur, (t) => 1.6 * Math.sin(Math.PI * Math.min(1, t / dur) ** 0.7) ** 1.6, seed), 'bp', (t) => from * (to / from) ** (t / dur), 1);
/** Heavy card turning over. */
export const card = (seed = 25, f = 1300) => mix([filter(noise(0.045, (t) => decay(t, 0.045, 0.035, 0.0006), seed), 'bp', f, 0.8)], [tick(f * 1.7, 0.006, seed + 1), 0.016, 0.5]);
/** A latch: two small contacts. */
export const latch = (f = 1700, gap = 0.024) => mix([tick(f, 0.006, 27)], [tick(f * 0.7, 0.009, 28), gap, 0.9]);
/** Low swelling brass. */
export const horn = (n, dur = 0.8) => filter(mix([osc('saw', dur, (t) => hz(n) * (1 + 0.003 * Math.sin(TAU * 4.8 * t)), (t) => 0.4 * swell(t, dur, 0.07, dur * 0.45))], [osc('saw', dur, hz(n) * 1.004, (t) => 0.3 * swell(t, dur, 0.09, dur * 0.45), 0.3)]), 'lp', (t) => 320 + 1500 * swell(t, dur, 0.13, dur * 0.7), 0.75);
/** Breathy voices: saws through two vowel peaks. */
export const choir = (n, dur) => {
  const src = mix([osc('saw', dur, (t) => hz(n) * (1 + 0.004 * Math.sin(TAU * 4.6 * t)), (t) => swell(t, dur, dur * 0.25, dur * 0.4))], [osc('saw', dur, hz(n) * 0.995, (t) => swell(t, dur, dur * 0.3, dur * 0.4), 0.4)], [pink(dur, (t) => 0.12 * swell(t, dur, dur * 0.3, dur * 0.4), 29)]);
  return mix([filter(src, 'bp', 620, 2), 0, 0.5], [filter(src, 'bp', 1050, 2.6), 0, 0.28], [filter(src, 'lp', 380), 0, 0.2]);
};
export const pad = (n, dur, bright = 900) => filter(mix([osc('tri', dur, hz(n) * 0.997, (t) => 0.4 * swell(t, dur, dur * 0.25, dur * 0.35))], [osc('saw', dur, hz(n) * 1.003, (t) => 0.14 * swell(t, dur, dur * 0.3, dur * 0.35), 0.2)], [osc('sine', dur, hz(n) / 2, (t) => 0.16 * swell(t, dur, dur * 0.25, dur * 0.35))]), 'lp', bright);
export const gong = (n, dur = 1.8) => filter(fm(dur, hz(n), 1.41, (t) => 2.4 * Math.exp(-t * 2.4), (t) => 0.8 * decay(t, dur, dur * 1.1, 0.006)), 'lp', 2600);

// Low end and drums. The body is felt on headphones; the overtones added in mastering carry it on a phone.
/** A knock on something solid. */
export const knock = (n = 'A2', dur = 0.12) => osc('sine', dur, (t) => hz(n) * (1 + 0.45 * Math.exp(-t * 70)), (t) => decay(t, dur, dur * 1.1, 0.0015));
export const kick = (dur = 0.26) => mix([osc('sine', dur, (t) => 46 + 105 * Math.exp(-t * 38), (t) => decay(t, dur, dur * 1.15, 0.0015))], [tick(1100, 0.006, 31), 0, 0.22]);
export const snare = (dur = 0.15, seed = 32) => mix([filter(noise(dur, (t) => decay(t, dur, dur, 0.0008), seed), 'bp', 1450, 0.6), 0, 0.7], [osc('sine', 0.09, (t) => 175 + 60 * Math.exp(-t * 50), (t) => decay(t, 0.09, 0.09)), 0, 0.6]);
export const clap = (dur = 0.14) => { const b = filter(noise(dur, (t) => decay(t, dur, 0.1, 0.0008), 33), 'bp', 1250, 1.1); return mix([b, 0, 0.4], [b, 0.012, 0.4], [b, 0.025, 0.8]); };
export const hat = (dur = 0.04, seed = 34) => filter(filter(noise(dur, (t) => decay(t, dur, dur, 0.0008), seed), 'hp', 5200), 'lp', 9000);
export const brush = (seed = 35, dur = 0.09) => filter(pink(dur, (t) => 1.5 * Math.sin(Math.PI * (t / dur)) ** 2, seed), 'bp', 3600, 0.7);
export const drum = (n, dur = 0.3) => mix([osc('sine', dur, (t) => hz(n) * (1 + 0.4 * Math.exp(-t * 32)), (t) => decay(t, dur, dur * 1.1, 0.0015))], [osc('sine', dur * 0.5, (t) => hz(n) * 1.59 * (1 + 0.3 * Math.exp(-t * 32)), (t) => decay(t, dur * 0.5, dur * 0.45)), 0, 0.35], [filter(noise(0.04, (t) => decay(t, 0.04, 0.03), 36), 'lp', 1500), 0, 0.3]);
/** Something large lands far away. */
export const impact = (dur = 0.5, seed = 38) => mix([filter(pink(dur, (t) => 1.5 * decay(t, dur, dur * 0.8, 0.002), seed), 'lp', (t) => 180 + 1700 * Math.exp(-t * 14)), 0, 0.9], [osc('sine', dur, (t) => 42 + 60 * Math.exp(-t * 16), (t) => 0.9 * decay(t, dur, dur, 0.002))]);
export const bass = (n, dur = 0.3, bright = 600) => drive(filter(mix([osc('saw', dur, hz(n), (t) => 0.5 * swell(t, dur, 0.004, 0.06))], [osc('sine', dur, hz(n), (t) => 0.6 * swell(t, dur, 0.004, 0.06))]), 'lp', (t) => 170 + bright * Math.exp(-t * 12), 0.9), 1.2);

/** One instrument, several notes, `step` seconds apart. */
export const run = (fn, notes, step, ...rest) => mix(...notes.map((n, i) => [fn(n, ...rest), i * step]));
