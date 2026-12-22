#!/usr/bin/env node
/**
 * Millis procedural audio generator.
 *
 * Every sound in the game is synthesised here from oscillators, FM, filtered noise and
 * envelopes, then written as a small mono 16-bit WAV. Nothing is sampled or copied, so the
 * audio is original, reproducible (seeded noise) and tiny.
 *
 *   node scripts/generate-audio.mjs        → assets/audio/*.wav + src/audio/manifest.ts
 *
 * Sections: 1 primitives · 2 instruments · 3 UI & fanfares · 4 per-game identities
 *           5 character voices · 6 music loops · 7 output
 */
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'assets', 'audio');
const MANIFEST = join(ROOT, 'src', 'audio', 'manifest.ts');
const SR = 22050;
const TAU = Math.PI * 2;

// ───────────────────────────────── 1. primitives ─────────────────────────────────

/** Deterministic noise (mulberry32) so every build is byte-identical. */
function makeNoise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1;
  };
}

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const buf = (sec) => new Float32Array(Math.max(1, Math.ceil(sec * SR)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function wave(type, phase) {
  const p = phase - Math.floor(phase);
  switch (type) {
    case 'sine': return Math.sin(TAU * p);
    case 'tri': return 1 - 4 * Math.abs(p - 0.5);
    case 'saw': return 2 * p - 1;
    case 'square': return p < 0.5 ? 1 : -1;
    case 'pulse': return p < 0.25 ? 1 : -1;
    default: return Math.sin(TAU * p);
  }
}

/** Envelope: attack, decay to sustain, release at the end. Times in seconds. */
function env(t, dur, { a = 0.005, d = 0.1, s = 0, r = 0.05, curve = 3 } = {}) {
  let v;
  if (t < a) v = t / a;
  else if (t < a + d) v = s + (1 - s) * Math.pow(1 - (t - a) / d, curve);
  else v = s;
  const relStart = dur - r;
  if (t > relStart) v *= Math.max(0, 1 - (t - relStart) / r);
  return v;
}

/**
 * A single voice. freq may be a number or a function of time (for sweeps).
 * fm: { ratio, index, decay } adds frequency modulation (bells, metallic tones).
 */
function tone({ dur, freq, type = 'sine', vol = 0.6, envelope = {}, fm = null, vibrato = null, detune = 0 }) {
  const out = buf(dur);
  let phase = 0;
  let mphase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    let f = typeof freq === 'function' ? freq(t) : freq;
    if (detune) f *= Math.pow(2, detune / 1200);
    if (vibrato) f *= 1 + vibrato.depth * Math.sin(TAU * vibrato.rate * t);
    let mod = 0;
    if (fm) {
      mphase += (f * fm.ratio) / SR;
      const idx = fm.index * (fm.decay ? Math.exp(-t / fm.decay) : 1);
      mod = idx * Math.sin(TAU * mphase);
    }
    phase += f / SR;
    out[i] = wave(type, phase + mod / TAU) * vol * env(t, dur, envelope);
  }
  return out;
}

/** Filtered noise with its own envelope. filter: { type: 'lp'|'hp'|'bp', f, q } */
function noise({ dur, vol = 0.5, envelope = {}, filter = null, seed = 1, sweep = null }) {
  const rnd = makeNoise(seed);
  const out = buf(dur);
  for (let i = 0; i < out.length; i++) out[i] = rnd() * vol * env(i / SR, dur, envelope);
  if (filter) return biquad(out, filter.type, filter.f, filter.q ?? 0.8, sweep);
  return out;
}

/** RBJ biquad. Optional sweep(t) → cutoff for filter sweeps. */
function biquad(input, type, f0, q = 0.707, sweep = null) {
  const out = new Float32Array(input.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let b0, b1, b2, a1, a2;
  const coeffs = (f) => {
    const w = (TAU * clamp(f, 20, SR * 0.45)) / SR;
    const cos = Math.cos(w);
    const alpha = Math.sin(w) / (2 * q);
    let nb0, nb1, nb2;
    if (type === 'lp') { nb0 = (1 - cos) / 2; nb1 = 1 - cos; nb2 = (1 - cos) / 2; }
    else if (type === 'hp') { nb0 = (1 + cos) / 2; nb1 = -(1 + cos); nb2 = (1 + cos) / 2; }
    else { nb0 = alpha; nb1 = 0; nb2 = -alpha; }
    const a0 = 1 + alpha;
    b0 = nb0 / a0; b1 = nb1 / a0; b2 = nb2 / a0; a1 = (-2 * cos) / a0; a2 = (1 - alpha) / a0;
  };
  coeffs(f0);
  for (let i = 0; i < input.length; i++) {
    if (sweep && i % 32 === 0) coeffs(sweep(i / SR));
    const x = input[i];
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}

/** Mixes src into dst at offset seconds (dst grows if needed). */
function mixInto(dst, src, offsetSec = 0, gain = 1) {
  const off = Math.round(offsetSec * SR);
  const need = off + src.length;
  let out = dst;
  if (need > dst.length) {
    out = new Float32Array(need);
    out.set(dst);
  }
  for (let i = 0; i < src.length; i++) out[off + i] += src[i] * gain;
  return out;
}

/** Mix several [buffer, offset, gain] layers. */
function layer(...parts) {
  let out = new Float32Array(1);
  for (const [b, off = 0, g = 1] of parts) out = mixInto(out, b, off, g);
  return out;
}

function softclip(input, drive = 1.5) {
  const out = new Float32Array(input.length);
  const k = Math.tanh(drive);
  for (let i = 0; i < input.length; i++) out[i] = Math.tanh(input[i] * drive) / k;
  return out;
}

/** Feedback echo (for space and character). */
function echo(input, delaySec = 0.12, feedback = 0.35, mix = 0.35, tailSec = 0.4) {
  const d = Math.round(delaySec * SR);
  const out = new Float32Array(input.length + Math.round(tailSec * SR));
  out.set(input);
  const wet = new Float32Array(out.length);
  for (let i = d; i < out.length; i++) wet[i] = (out[i - d] + wet[i - d] * feedback) * 1;
  for (let i = 0; i < out.length; i++) out[i] = out[i] + wet[i] * mix;
  return out;
}

function bitcrush(input, steps = 16, hold = 3) {
  const out = new Float32Array(input.length);
  let last = 0;
  for (let i = 0; i < input.length; i++) {
    if (i % hold === 0) last = Math.round(input[i] * steps) / steps;
    out[i] = last;
  }
  return out;
}

function normalize(input, peak = 0.89) {
  let max = 0;
  for (const v of input) max = Math.max(max, Math.abs(v));
  if (max < 1e-6) return input;
  const g = peak / max;
  const out = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) out[i] = input[i] * g;
  // 4 ms fades kill clicks at both ends.
  const f = Math.min(Math.round(0.004 * SR), Math.floor(out.length / 2));
  for (let i = 0; i < f; i++) { out[i] *= i / f; out[out.length - 1 - i] *= i / f; }
  return out;
}

/** Remove DC offset with a gentle high-pass. */
const dcBlock = (b) => biquad(b, 'hp', 25, 0.7);

/** Soft limiter: transparent below 0.8, rounds peaks off so nothing can exceed 0.99. */
function limit(input) {
  const out = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const v = input[i];
    const a = Math.abs(v);
    out[i] = a <= 0.8 ? v : Math.sign(v) * (0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19));
  }
  return out;
}

function rms(input) {
  let sum = 0;
  for (const v of input) sum += v * v;
  return Math.sqrt(sum / Math.max(1, input.length));
}

/**
 * Master a sound: peak-normalise, then lift thin sounds toward a loudness target (RMS) so
 * a glassy chime and a punchy thump feel equally loud, then limit so nothing clips.
 */
function master(input, peak = 0.89) {
  const n = normalize(dcBlock(input), peak);
  const target = peak * 0.26;
  const r = rms(n);
  if (r < 1e-6 || r >= target) return n;
  const g = Math.min(2.2, target / r);
  const lifted = new Float32Array(n.length);
  for (let i = 0; i < n.length; i++) lifted[i] = n[i] * g;
  return limit(lifted);
}

// ───────────────────────────────── 2. instruments ─────────────────────────────────

const inst = {
  bell: (note, dur = 0.9, vol = 0.5) =>
    tone({ dur, freq: midi(note), fm: { ratio: 3.5, index: 3.2, decay: 0.25 }, vol, envelope: { a: 0.002, d: dur * 0.9, s: 0, r: 0.05, curve: 2 } }),
  glass: (note, dur = 0.7, vol = 0.45) =>
    layer(
      [tone({ dur, freq: midi(note), vol, envelope: { a: 0.002, d: dur, curve: 3 } })],
      [tone({ dur, freq: midi(note) * 2.76, vol: vol * 0.35, envelope: { a: 0.002, d: dur * 0.6, curve: 3 } })],
      [tone({ dur, freq: midi(note) * 5.4, vol: vol * 0.15, envelope: { a: 0.002, d: dur * 0.3, curve: 3 } })],
    ),
  pluck: (note, dur = 0.35, vol = 0.55) =>
    biquad(tone({ dur, freq: midi(note), type: 'saw', vol, envelope: { a: 0.002, d: dur, curve: 4 } }), 'lp', midi(note) * 6, 0.9, (t) => midi(note) * (2 + 10 * Math.exp(-t * 18))),
  blip: (note, dur = 0.09, vol = 0.5) => tone({ dur, freq: midi(note), type: 'tri', vol, envelope: { a: 0.002, d: dur, curve: 2 } }),
  chirp: (note, dur = 0.12, vol = 0.5, up = 1) =>
    tone({ dur, freq: (t) => midi(note) * Math.pow(2, up * t / dur), vol, envelope: { a: 0.003, d: dur, curve: 2 } }),
  zap: (note, dur = 0.16, vol = 0.4) =>
    biquad(tone({ dur, freq: (t) => midi(note) * Math.pow(2, -3 * t / dur), type: 'square', vol, envelope: { a: 0.001, d: dur, curve: 2 } }), 'lp', 4200, 0.7),
  wood: (note, dur = 0.12, vol = 0.6) =>
    layer(
      [tone({ dur, freq: (t) => midi(note) * (1 + 0.6 * Math.exp(-t * 60)), vol, envelope: { a: 0.001, d: dur, curve: 5 } })],
      [noise({ dur: 0.02, vol: vol * 0.5, envelope: { a: 0.001, d: 0.02, curve: 3 }, filter: { type: 'bp', f: 2500, q: 1.2 }, seed: note })],
    ),
  bubble: (note, dur = 0.14, vol = 0.55) =>
    tone({ dur, freq: (t) => midi(note) * (0.6 + 0.9 * Math.pow(t / dur, 0.6)), vol, envelope: { a: 0.004, d: dur, curve: 2 } }),
  laser: (note, dur = 0.22, vol = 0.4) =>
    biquad(tone({ dur, freq: (t) => midi(note) * Math.pow(2, -1.5 * t / dur), type: 'saw', fm: { ratio: 0.5, index: 2, decay: 0.1 }, vol, envelope: { a: 0.002, d: dur, curve: 2 } }), 'lp', 3800, 1),
  tom: (note, dur = 0.3, vol = 0.7) =>
    layer(
      [tone({ dur, freq: (t) => midi(note) * (1 + Math.exp(-t * 25)), vol, envelope: { a: 0.001, d: dur, curve: 3 } })],
      [noise({ dur: 0.05, vol: vol * 0.3, envelope: { a: 0.001, d: 0.05 }, filter: { type: 'lp', f: 3000 }, seed: note + 7 })],
    ),
  stab: (notes, dur = 0.3, vol = 0.3) =>
    biquad(layer(...notes.flatMap((n) => [
      [tone({ dur, freq: midi(n), type: 'saw', vol, detune: -8, envelope: { a: 0.004, d: dur, curve: 2 } })],
      [tone({ dur, freq: midi(n), type: 'saw', vol, detune: 8, envelope: { a: 0.004, d: dur, curve: 2 } })],
    ])), 'lp', 2600, 0.8, (t) => 600 + 4000 * Math.exp(-t * 9)),
  coin: (note, dur = 0.18, vol = 0.4) =>
    layer(
      [tone({ dur: 0.06, freq: midi(note), type: 'square', vol, envelope: { a: 0.001, d: 0.06, s: 0.5, r: 0.01 } })],
      [tone({ dur: dur - 0.05, freq: midi(note + 5), type: 'square', vol, envelope: { a: 0.001, d: dur - 0.05, curve: 2 } }), 0.05],
    ),
  whoosh: (dur = 0.35, vol = 0.45, up = true, seed = 3) =>
    noise({ dur, vol, envelope: { a: dur * 0.5, d: dur * 0.5, curve: 1.5 }, filter: { type: 'bp', f: 800, q: 1.5 }, seed, sweep: (t) => (up ? 300 + 5000 * (t / dur) : 5000 - 4500 * (t / dur)) }),
  gong: (note, dur = 1.4, vol = 0.5) =>
    tone({ dur, freq: midi(note), fm: { ratio: 1.41, index: 4, decay: 0.6 }, vol, envelope: { a: 0.004, d: dur, curve: 2.2 } }),
  snap: (dur = 0.07, vol = 0.8, seed = 11) =>
    layer(
      [noise({ dur, vol, envelope: { a: 0.0008, d: dur, curve: 6 }, filter: { type: 'bp', f: 2300, q: 2.5 }, seed })],
      [noise({ dur: 0.012, vol: vol * 0.8, envelope: { a: 0.0005, d: 0.012, curve: 2 }, filter: { type: 'hp', f: 3500 }, seed: seed + 1 })],
    ),
  kick: (dur = 0.32, vol = 0.9) =>
    tone({ dur, freq: (t) => 45 + 110 * Math.exp(-t * 30), vol, envelope: { a: 0.001, d: dur, curve: 2.5 } }),
  snare: (dur = 0.2, vol = 0.5, seed = 5) =>
    layer(
      [noise({ dur, vol, envelope: { a: 0.001, d: dur, curve: 3 }, filter: { type: 'bp', f: 1900, q: 0.7 }, seed })],
      [tone({ dur: 0.08, freq: 190, vol: vol * 0.6, envelope: { a: 0.001, d: 0.08, curve: 3 } })],
    ),
  hat: (dur = 0.05, vol = 0.22, seed = 9) =>
    noise({ dur, vol, envelope: { a: 0.001, d: dur, curve: 4 }, filter: { type: 'hp', f: 7000, q: 0.7 }, seed }),
  thud: (note = 36, dur = 0.25, vol = 0.6) =>
    tone({ dur, freq: (t) => midi(note) * (1 + 0.8 * Math.exp(-t * 20)), vol, envelope: { a: 0.002, d: dur, curve: 3 } }),
};

/** Arpeggio helper: notes spaced by step seconds. */
function arp(fn, notes, step, ...args) {
  return layer(...notes.map((n, i) => [fn(n, ...args), i * step]));
}

// ───────────────────────────────── 3. UI & fanfares ─────────────────────────────────

const sounds = {};
const add = (name, b, peak = 0.89) => { sounds[name] = master(b, peak); };

add('ui_tap', layer([inst.blip(84, 0.05, 0.5)], [inst.wood(96, 0.04, 0.2)]), 0.6);
add('ui_back', layer([inst.blip(79, 0.05, 0.5)], [inst.blip(74, 0.06, 0.4), 0.04]), 0.55);
add('ui_toggle', inst.coin(88, 0.1, 0.3), 0.5);
add('ui_open', inst.whoosh(0.25, 0.4, true, 21), 0.5);
add('ui_close', inst.whoosh(0.22, 0.4, false, 22), 0.45);
add('ui_error', layer([inst.wood(60, 0.1)], [inst.wood(57, 0.12), 0.08]), 0.6);
add('countdown_tick', inst.wood(84, 0.1, 0.7), 0.75);
add('countdown_go', layer([inst.bell(84, 0.6)], [inst.chirp(72, 0.15, 0.4)]), 0.85);
add('breather_tick', inst.glass(96, 0.25, 0.3), 0.35);
add('level_start', layer([inst.whoosh(0.3, 0.5, true, 31)], [inst.bell(79, 0.5, 0.4), 0.22]), 0.8);
add('level_complete', echo(layer([arp(inst.bell, [72, 76, 79, 84], 0.07, 0.8, 0.5)], [inst.stab([60, 64, 67, 72], 0.6, 0.18), 0.28]), 0.14, 0.3, 0.3), 0.89);
add('level_fail', layer([inst.glass(67, 0.5, 0.4)], [inst.glass(63, 0.7, 0.35), 0.16], [inst.thud(40, 0.4, 0.4)]), 0.7);
add('revive', echo(layer([inst.whoosh(0.5, 0.5, true, 41)], [arp(inst.glass, [67, 71, 74, 79, 83, 86], 0.05, 0.6, 0.4), 0.3]), 0.1, 0.35, 0.35), 0.85);
add('key_earned', echo(layer([inst.coin(83, 0.16, 0.4)], [arp(inst.bell, [88, 91, 96], 0.06, 0.5, 0.4), 0.1]), 0.09, 0.3, 0.3), 0.85);
add('checkpoint', layer([arp(inst.pluck, [67, 71, 74, 79], 0.06, 0.4)], [inst.bell(91, 0.8, 0.3), 0.24]), 0.8);
add('new_best', echo(arp(inst.glass, [84, 88, 91, 96], 0.05, 0.4, 0.4), 0.08, 0.3, 0.3), 0.8);
add('unlock_character', echo(layer([inst.whoosh(0.4, 0.4, true, 51)], [arp(inst.bell, [72, 79, 84, 88, 91], 0.07, 0.8, 0.4), 0.25]), 0.12, 0.35, 0.3), 0.85);
add('purchase', layer([inst.coin(84, 0.15)], [inst.coin(91, 0.2), 0.1], [inst.bell(96, 0.6, 0.3), 0.2]), 0.8);
add('milestone_minor', echo(layer([inst.stab([60, 64, 67], 0.25, 0.25)], [inst.stab([65, 69, 72], 0.25, 0.25), 0.2], [inst.stab([67, 71, 74, 79], 0.7, 0.25), 0.4], [arp(inst.bell, [79, 83, 86, 91], 0.06, 0.8, 0.3), 0.4]), 0.15, 0.3, 0.3));
add('milestone_major', echo(layer(
  [inst.tom(43, 0.4)], [inst.tom(43, 0.4), 0.18], [inst.stab([55, 62, 67, 71], 0.35, 0.25), 0.36],
  [inst.stab([57, 64, 69, 72], 0.35, 0.25), 0.62], [inst.stab([60, 67, 72, 76, 79], 1.1, 0.25), 0.88],
  [arp(inst.bell, [76, 79, 84, 88, 91, 96], 0.07, 1.0, 0.3), 0.9], [inst.kick(0.5)], [inst.kick(0.5), 0.88],
), 0.17, 0.3, 0.3));
add('beyond_human', echo(layer(
  [inst.gong(36, 2.6, 0.6)], [inst.whoosh(1.4, 0.4, true, 61), 0.1],
  [inst.stab([48, 55, 60, 64, 67], 2.0, 0.18), 1.2], [arp(inst.glass, [72, 76, 79, 83, 86, 91, 95, 98], 0.09, 1.2, 0.35), 1.25],
  [inst.bell(84, 2.2, 0.4), 1.9],
), 0.21, 0.4, 0.35, 1.0));
add('ultimate', echo(layer(
  [inst.gong(31, 3.2, 0.6)], [inst.kick(0.6)], [inst.tom(38, 0.5), 0.3], [inst.tom(43, 0.5), 0.5], [inst.tom(47, 0.5), 0.7],
  [inst.stab([50, 57, 62, 66, 69], 0.5, 0.25), 0.9], [inst.stab([52, 59, 64, 67, 71], 0.5, 0.25), 1.3],
  [inst.stab([55, 62, 67, 71, 74, 79], 2.4, 0.25), 1.7], [inst.kick(0.6), 1.7],
  [arp(inst.bell, [79, 83, 86, 91, 95, 98, 103], 0.08, 1.4, 0.3), 1.75], [inst.whoosh(1.8, 0.35, true, 71), 0.0],
), 0.19, 0.42, 0.35, 1.2));
add('stinger_beast', softclip(layer(
  [inst.kick(0.5, 1)], [inst.whoosh(0.6, 0.6, true, 81)], [inst.stab([40, 47, 52], 0.7, 0.35), 0.05],
  [inst.zap(64, 0.5, 0.4), 0.05], [inst.snare(0.3, 0.6), 0.36], [inst.stab([41, 48, 53], 0.6, 0.35), 0.5],
), 2.2));
add('stinger_legendary', echo(layer(
  [inst.gong(40, 2, 0.5)], [arp(inst.bell, [76, 80, 83, 88, 92, 95], 0.06, 1.2, 0.35), 0.05],
  [inst.stab([52, 59, 64, 68, 71], 1.4, 0.2), 0.1], [inst.whoosh(0.9, 0.35, true, 91)],
), 0.16, 0.38, 0.35, 0.9));
add('stinger_beyond', echo(layer(
  [inst.gong(33, 2.4, 0.55)], [arp(inst.glass, [84, 91, 96, 103, 98, 91], 0.07, 1.2, 0.3), 0.1],
  [inst.stab([45, 52, 57, 61, 64, 69], 1.8, 0.18), 0.15], [inst.whoosh(1.2, 0.3, true, 95)],
), 0.2, 0.4, 0.35, 1.0));
add('beast_flash', softclip(layer([inst.kick(0.3, 1)], [inst.zap(70, 0.2, 0.5)], [inst.whoosh(0.25, 0.4, true, 99)]), 1.8), 0.8);
add('splash_logo', echo(layer(
  [inst.whoosh(0.7, 0.35, true, 101)], [inst.zap(96, 0.12, 0.25), 0.55], [inst.kick(0.4, 0.8), 0.62],
  [arp(inst.glass, [76, 83, 88, 95], 0.045, 0.9, 0.35), 0.62], [inst.bell(64, 1.6, 0.35), 0.62],
), 0.14, 0.35, 0.3, 0.8));
add('fail_soft', layer([inst.glass(72, 0.3, 0.3)], [inst.glass(67, 0.5, 0.25), 0.1]), 0.5);
add('cameo', layer([inst.chirp(79, 0.1, 0.35)], [inst.blip(91, 0.08, 0.3), 0.08]), 0.55);

// ───────────────────────────── 4. per-game sound identities ─────────────────────────────
//
// Each game gets a cue / ok / miss trio built from a timbre family, a root note and an
// interval. The table makes every identity distinct; some games get extra sounds.

const FAMILIES = {
  spark: {
    cue: (r) => layer([inst.chirp(r, 0.09, 0.4, 1)], [inst.glass(r + 12, 0.25, 0.2), 0.02]),
    ok: (r, iv) => layer([inst.glass(r, 0.25, 0.4)], [inst.glass(r + iv, 0.35, 0.4), 0.05]),
  },
  wood: { cue: (r) => inst.wood(r, 0.1), ok: (r, iv) => layer([inst.wood(r + iv, 0.1)], [inst.bell(r + 12 + iv, 0.4, 0.25), 0.02]) },
  bell: { cue: (r) => inst.bell(r, 0.5, 0.4), ok: (r, iv) => arp(inst.bell, [r, r + iv], 0.06, 0.5, 0.4) },
  pluck: { cue: (r) => inst.pluck(r, 0.25), ok: (r, iv) => arp(inst.pluck, [r, r + iv, r + 12], 0.045, 0.3) },
  bubble: { cue: (r) => inst.bubble(r, 0.12), ok: (r, iv) => arp(inst.bubble, [r, r + iv], 0.05, 0.12) },
  zap: { cue: (r) => inst.zap(r, 0.12), ok: (r, iv) => layer([inst.chirp(r, 0.08, 0.35, 1)], [inst.chirp(r + iv, 0.1, 0.35, 1), 0.05]) },
  laser: { cue: (r) => inst.laser(r, 0.2), ok: (r, iv) => layer([inst.coin(r + iv, 0.15, 0.3)], [inst.glass(r + 12, 0.2, 0.2)]) },
  tom: { cue: (r) => inst.tom(r - 12, 0.22), ok: (r, iv) => layer([inst.tom(r - 12 + iv, 0.2)], [inst.hat(0.06, 0.3), 0.0], [inst.blip(r + 12, 0.08, 0.3), 0.03]) },
  glass: { cue: (r) => inst.glass(r, 0.3, 0.4), ok: (r, iv) => arp(inst.glass, [r, r + iv, r + 12], 0.04, 0.4, 0.35) },
  coin: { cue: (r) => inst.blip(r, 0.07, 0.4), ok: (r, iv) => inst.coin(r + iv, 0.16, 0.35) },
  stab: { cue: (r) => inst.stab([r, r + 7], 0.16, 0.3), ok: (r, iv) => inst.stab([r, r + iv, r + 12], 0.22, 0.25) },
  gong: { cue: (r) => inst.gong(r - 12, 0.6, 0.4), ok: (r, iv) => layer([inst.bell(r + iv, 0.5, 0.35)], [inst.gong(r - 12, 0.5, 0.2)]) },
  whoosh: { cue: (r) => layer([inst.whoosh(0.18, 0.4, true, r)], [inst.blip(r, 0.06, 0.3), 0.12]), ok: (r, iv) => layer([inst.whoosh(0.15, 0.35, false, r + 1)], [inst.chirp(r + iv, 0.1, 0.35, 1), 0.04]) },
  chirp: { cue: (r) => inst.chirp(r, 0.1, 0.45, 1.5), ok: (r, iv) => arp(inst.chirp, [r, r + iv], 0.05, 0.08, 0.4, 1) },
};

/**
 * The impact under every success: a short bright click (the "tick" of contact) and a
 * quick pitched thump an octave or two below the root, so hits feel physical.
 */
function punch(r, seed) {
  const click = noise({ dur: 0.012, vol: 0.55, envelope: { a: 0.0005, d: 0.011, curve: 2 }, filter: { type: 'bp', f: 3800, q: 0.9 }, seed });
  const base = midi(r - 24);
  const thump = tone({ dur: 0.07, freq: (t) => base * (2 - Math.min(1, t / 0.05)), vol: 0.5, envelope: { a: 0.001, d: 0.065, curve: 2 } });
  return layer([click], [thump]);
}

/** Kind, short miss sound in the family's colour: a falling pair + soft thud. */
function missFor(fam, r) {
  const low = r - 12;
  const body = fam === 'wood' || fam === 'tom'
    ? layer([inst.wood(low, 0.15)], [inst.wood(low - 3, 0.2), 0.08])
    : layer([inst.glass(low + 7, 0.25, 0.35)], [inst.glass(low + 3, 0.4, 0.3), 0.09]);
  return layer([body], [inst.thud(36, 0.3, 0.4)]);
}

// [id, family, root, interval]
const GAMES = [
  ['first-spark', 'spark', 79, 7], ['mole-mash', 'wood', 72, 5], ['green-light', 'bell', 76, 4],
  ['dot-trail', 'bubble', 74, 7], ['light-chain', 'glass', 81, 5], ['zero-stop', 'coin', 84, 12],
  ['pulse-sync', 'tom', 67, 7], ['orbit', 'chirp', 76, 4], ['twin-taps', 'spark', 84, 4],
  ['word-clash', 'pluck', 69, 7], ['lane-dodge', 'whoosh', 72, 5], ['odd-one-out', 'glass', 86, 3],
  ['sound-snap', 'wood', 79, 7], ['mirror-tap', 'bell', 81, 7], ['laser-gate', 'laser', 74, 7],
  ['peripheral-ping', 'chirp', 88, 5], ['number-rush', 'coin', 79, 4], ['ghost-tracking', 'bubble', 69, 5],
  ['lights-out', 'stab', 57, 7], ['gravity-flip', 'zap', 76, 5], ['echo-rhythm', 'tom', 72, 5],
  ['wire-defuse', 'zap', 84, 7], ['magnet-core', 'laser', 67, 5], ['shape-shift', 'pluck', 76, 5],
  ['safe-zone', 'glass', 74, 7], ['orb-catcher', 'bubble', 81, 4], ['arrow-clash', 'wood', 76, 4],
  ['pattern-flash', 'bell', 72, 5], ['gap-hop', 'chirp', 72, 7], ['limit-break', 'gong', 60, 7],
  ['dual-lanes', 'whoosh', 77, 4], ['clock-stop', 'coin', 76, 7], ['quick-count', 'pluck', 81, 4],
  ['blackout-arrival', 'gong', 67, 5], ['hold-rings', 'glass', 79, 4], ['swipe-storm', 'whoosh', 69, 7],
  ['liar-lights', 'stab', 60, 5], ['bounce-keeper', 'bubble', 76, 7], ['tunnel-weave', 'laser', 79, 4],
  ['star-compass', 'spark', 74, 5], ['code-burst', 'coin', 72, 5], ['change-spot', 'glass', 69, 5],
  ['meteor-shield', 'tom', 62, 7], ['beat-lanes', 'pluck', 72, 7], ['split-focus', 'bell', 69, 7],
  ['hot-swarm', 'zap', 71, 4], ['reflex-duel', 'stab', 55, 7], ['pitch-sort', 'bell', 76, 12],
  ['task-switch', 'chirp', 81, 5], ['final-pulse', 'gong', 55, 7],
];

let gameSeed = 700;
for (const [id, fam, root, iv] of GAMES) {
  const F = FAMILIES[fam];
  add(`g_${id}_cue`, F.cue(root), 0.8);
  add(`g_${id}_ok`, layer([F.ok(root, iv)], [punch(root, gameSeed++), 0, 0.7]), 0.85);
  add(`g_${id}_miss`, missFor(fam, root), 0.7);
}

// Game-specific extras.
add('g_sound-snap_snap', inst.snap(0.08, 0.9, 13), 0.95);
add('g_pitch-sort_high', inst.bell(91, 0.4, 0.5), 0.85);
add('g_pitch-sort_low', inst.bell(64, 0.4, 0.5), 0.85);
[60, 64, 67, 72].forEach((n, i) => add(`g_beat-lanes_lane${i}`, layer([inst.pluck(n, 0.25)], [inst.hat(0.04, 0.2)]), 0.8));
add('g_echo-rhythm_beat', layer([inst.tom(60, 0.2)], [inst.hat(0.05, 0.25)]), 0.85);
add('g_lights-out_light', inst.stab([57], 0.12, 0.3), 0.6);
add('g_reflex-duel_feint', inst.wood(62, 0.08, 0.4), 0.5);
add('g_laser-gate_laser', softclip(inst.laser(86, 0.3, 0.5), 2), 0.75);
add('g_mole-mash_bomb', softclip(layer([inst.kick(0.3, 1)], [noise({ dur: 0.35, vol: 0.7, envelope: { a: 0.001, d: 0.35, curve: 2 }, filter: { type: 'lp', f: 1500 }, seed: 77 })]), 2), 0.75);
add('g_final-pulse_phase', echo(layer([inst.gong(43, 1.0, 0.4)], [inst.stab([55, 62, 67], 0.4, 0.2)]), 0.12, 0.3, 0.3), 0.8);
add('g_pulse-sync_beat', inst.tom(55, 0.18, 0.5), 0.6);
add('g_code-burst_digit', inst.blip(88, 0.08, 0.4), 0.6);

// ───────────────────────────── 5. character voices ─────────────────────────────
// 4 syllable blips per character, played under the typewriter text. Milli, then the voices
// reused by Ohm (tock), Surge (kaboom) and Zenith (aurum).

const VOICES = {
  milli: (i) => tone({ dur: 0.06, freq: (t) => midi(84 + [0, 3, 5, 7][i]) * (1 + 0.15 * t / 0.06), type: 'tri', vol: 0.5, envelope: { a: 0.003, d: 0.06, curve: 1.5 } }),
  tock: (i) => layer([inst.wood(60 + [0, 2, 4, -2][i], 0.08, 0.5)], [tone({ dur: 0.08, freq: midi(48 + [0, 2, 4, -2][i]), type: 'square', vol: 0.12, envelope: { a: 0.003, d: 0.08 } })]),
  kaboom: (i) => softclip(biquad(tone({ dur: 0.08, freq: midi(43 + [0, 3, 5, -2][i]), type: 'saw', vol: 0.6, envelope: { a: 0.003, d: 0.08, curve: 1.3 } }), 'lp', 900, 1.5), 2.5),
  aurum: (i) => inst.bell(76 + [0, 4, 7, 12][i], 0.12, 0.45),
};
for (const [id, fn] of Object.entries(VOICES)) for (let i = 0; i < 4; i++) add(`voice_${id}_${i}`, fn(i), 0.5);

// ───────────────────────────── 6. music loops ─────────────────────────────
//
// A 16-step sequencer renders exactly N bars, then folds the tail back onto the start so
// the loop is seamless.

function renderLoop({ bpm, bars = 4, chords, bass, drums, arpCfg, pad, lead, peak = 0.62 }) {
  const stepSec = 60 / bpm / 4;
  const barSec = stepSec * 16;
  const total = barSec * bars;
  let out = buf(total + 3);
  for (let bar = 0; bar < bars; bar++) {
    const chord = chords[bar % chords.length];
    const t0 = bar * barSec;
    if (pad) {
      const padDur = barSec + 0.4;
      for (const n of chord) {
        const v = pad.type === 'choir'
          ? biquad(layer(
              [tone({ dur: padDur, freq: midi(n), type: 'saw', vol: 0.09, detune: -6, vibrato: { rate: 5, depth: 0.004 }, envelope: { a: 0.5, d: 0.1, s: 1, r: 0.5 } })],
              [tone({ dur: padDur, freq: midi(n), type: 'saw', vol: 0.09, detune: 6, envelope: { a: 0.5, d: 0.1, s: 1, r: 0.5 } })],
            ), 'bp', 900, 0.9)
          : biquad(layer(
              [tone({ dur: padDur, freq: midi(n), type: pad.type ?? 'tri', vol: 0.12, detune: -7, envelope: { a: pad.attack ?? 0.4, d: 0.1, s: 1, r: 0.5 } })],
              [tone({ dur: padDur, freq: midi(n), type: pad.type ?? 'tri', vol: 0.12, detune: 7, envelope: { a: pad.attack ?? 0.4, d: 0.1, s: 1, r: 0.5 } })],
            ), 'lp', pad.cutoff ?? 1800, 0.7);
        out = mixInto(out, v, t0, pad.gain ?? 1);
      }
    }
    for (let s = 0; s < 16; s++) {
      const t = t0 + s * stepSec;
      const fill = bar === bars - 1;
      if (drums) {
        const k = (fill && drums.kickFill ? drums.kickFill : drums.kick)[s];
        if (k === 'x') out = mixInto(out, inst.kick(0.35, 0.9), t, drums.kickGain ?? 1);
        if ((fill && drums.snareFill ? drums.snareFill : drums.snare)[s] === 'x') out = mixInto(out, inst.snare(0.22, 0.55, 5 + s), t, drums.snareGain ?? 0.8);
        const h = drums.hat[s];
        if (h === 'x' || h === 'o') out = mixInto(out, inst.hat(h === 'o' ? 0.12 : 0.04, 0.2, 9 + s + bar), t, drums.hatGain ?? 0.6);
        if (drums.tom && drums.tom[s] === 'x') out = mixInto(out, inst.tom(chord[0] - 12, 0.3, 0.5), t, 0.6);
      }
      if (bass && bass.pattern[s] !== '.') {
        const offs = bass.pattern[s] === '5' ? 7 : bass.pattern[s] === '8' ? 12 : 0;
        const n = chord[0] - 24 + offs;
        const dur = stepSec * (bass.len ?? 1.8);
        const b = bass.type === 'sine'
          ? tone({ dur, freq: midi(n), vol: 0.55, envelope: { a: 0.005, d: dur, s: 0.6, r: 0.05 } })
          : biquad(tone({ dur, freq: midi(n), type: bass.type ?? 'saw', vol: 0.4, envelope: { a: 0.003, d: dur, s: 0.5, r: 0.04 } }), 'lp', bass.cutoff ?? 700, 1.1);
        out = mixInto(out, bass.drive ? softclip(b, bass.drive) : b, t, bass.gain ?? 1);
      }
      if (arpCfg && s % arpCfg.every === 0) {
        const notes = arpCfg.notes ? arpCfg.notes(chord) : chord;
        const n = notes[(s / arpCfg.every + bar) % notes.length] + (arpCfg.octave ?? 12);
        out = mixInto(out, inst[arpCfg.inst](n, arpCfg.dur ?? 0.25, 0.3), t, arpCfg.gain ?? 0.5);
      }
      if (lead) {
        const ln = lead[bar % lead.length][s];
        if (typeof ln === 'number') out = mixInto(out, inst[lead.inst ?? 'bell'](ln, 0.5, 0.3), t, lead.gain ?? 0.5);
      }
    }
  }
  // Fold the tail back to the start for a seamless loop.
  const n = Math.round(total * SR);
  const loop = new Float32Array(n);
  for (let i = 0; i < out.length; i++) loop[i % n] += out[i];
  return normalize(dcBlock(loop), peak);
}

const P = (s) => s.split('');

// Menu: airy, hopeful, slow.
add('music_menu', renderLoop({
  bpm: 76, bars: 4, chords: [[57, 64, 67, 72], [53, 60, 64, 69], [60, 64, 67, 71], [55, 62, 67, 71]],
  pad: { type: 'tri', attack: 0.8, cutoff: 1400, gain: 1 },
  arpCfg: { inst: 'glass', every: 4, octave: 12, dur: 0.6, gain: 0.35 },
  bass: { pattern: P('x.......x.......'), type: 'sine', len: 6, gain: 0.7 },
}), 0.55);

// Warm-up: calm teal — lo-fi pulse.
add('music_calm', renderLoop({
  bpm: 88, bars: 4, chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]],
  pad: { type: 'tri', attack: 0.3, cutoff: 1600, gain: 0.8 },
  drums: { kick: P('x.......x.x.....'), snare: P('....x.......x...'), hat: P('..x...x...x...x.'), kickGain: 0.7, snareGain: 0.45, hatGain: 0.45 },
  bass: { pattern: P('x.....x.x.......'), type: 'sine', len: 2.5, gain: 0.8 },
  arpCfg: { inst: 'bell', every: 2, octave: 12, dur: 0.3, gain: 0.3 },
}));

// Rising: amber — momentum.
add('music_rising', renderLoop({
  bpm: 112, bars: 4, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [53, 60, 65, 69], [48, 55, 60, 64]],
  pad: { type: 'saw', attack: 0.15, cutoff: 1200, gain: 0.6 },
  drums: { kick: P('x...x...x...x...'), snare: P('....x.......x...'), snareFill: P('....x.......x.xx'), hat: P('x.x.x.x.x.x.x.xo'), kickGain: 0.8, snareGain: 0.55, hatGain: 0.5 },
  bass: { pattern: P('x.x.x.x5x.x.x.x8'), type: 'pulse', len: 1.2, cutoff: 900, gain: 0.7 },
  arpCfg: { inst: 'pluck', every: 2, octave: 12, dur: 0.2, gain: 0.35 },
}));

// Beast: crimson — driving, aggressive.
add('music_beast', renderLoop({
  bpm: 140, bars: 4, chords: [[40, 47, 52, 55], [41, 48, 53, 57], [40, 47, 52, 55], [38, 45, 50, 54]],
  drums: {
    kick: P('x..x..x...x..x..'), kickFill: P('x..x..x...x.xxxx'), snare: P('....x.......x...'), snareFill: P('....x.......xxxx'),
    hat: P('xxxxxxxxxxxxxxxx'), kickGain: 1, snareGain: 0.75, hatGain: 0.35,
  },
  bass: { pattern: P('xxxxxxx5xxxxxx8x'), type: 'saw', len: 0.9, cutoff: 1100, drive: 2.2, gain: 0.55 },
  arpCfg: { inst: 'zap', every: 4, octave: 24, dur: 0.12, gain: 0.25 },
  pad: { type: 'saw', attack: 0.05, cutoff: 900, gain: 0.45 },
}), 0.64);

// Legendary: gold + violet — cinematic.
add('music_legendary', renderLoop({
  bpm: 124, bars: 4, chords: [[49, 56, 61, 64], [45, 52, 57, 61], [52, 59, 64, 68], [47, 54, 59, 63]],
  pad: { type: 'choir', gain: 1 },
  drums: {
    kick: P('x.....x...x.....'), snare: P('....x.......x...'), hat: P('..x...x...x...x.'),
    tom: P('..............xx'), kickGain: 0.9, snareGain: 0.6, hatGain: 0.4,
  },
  bass: { pattern: P('x..x..x.x..x..x.'), type: 'saw', len: 2, cutoff: 600, gain: 0.7 },
  arpCfg: { inst: 'bell', every: 2, octave: 12, dur: 0.35, gain: 0.3 },
}), 0.62);

// Legendary extra layer: shimmering 16th arps, same length as music_legendary for sync.
add('music_legendary_layer', renderLoop({
  bpm: 124, bars: 4, chords: [[49, 56, 61, 64], [45, 52, 57, 61], [52, 59, 64, 68], [47, 54, 59, 63]],
  arpCfg: { inst: 'glass', every: 1, octave: 24, dur: 0.18, gain: 0.3, notes: (c) => [c[0], c[1], c[2], c[3], c[2], c[1]] },
}), 0.4);

// ───────────────────────────── 7. output ─────────────────────────────

function toWav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.round(clamp(samples[i], -1, 1) * 32767), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const f of readdirSync(OUT_DIR)) if (f.endsWith('.wav')) unlinkSync(join(OUT_DIR, f));

let bytes = 0;
const names = Object.keys(sounds).sort();
for (const name of names) {
  const wav = toWav(sounds[name]);
  bytes += wav.length;
  writeFileSync(join(OUT_DIR, `${name}.wav`), wav);
}

const lines = [
  '/* eslint-disable */',
  '// AUTO-GENERATED by scripts/generate-audio.mjs — do not edit by hand.',
  '// Every sound is synthesised procedurally (see the script). No third-party audio.',
  '',
  'export const SOUNDS = {',
  ...names.map((n) => `  '${n}': require('../../assets/audio/${n}.wav'),`),
  '} as const;',
  '',
  'export type SoundName = keyof typeof SOUNDS;',
  '',
  `export const SOUND_DURATIONS_MS: Record<SoundName, number> = {`,
  ...names.map((n) => `  '${n}': ${Math.round((sounds[n].length / SR) * 1000)},`),
  '};',
  '',
];
mkdirSync(dirname(MANIFEST), { recursive: true });
writeFileSync(MANIFEST, lines.join('\n'));
console.log(`generate-audio: ${names.length} sounds, ${(bytes / 1024 / 1024).toFixed(2)} MB → assets/audio`);
