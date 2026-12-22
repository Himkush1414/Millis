/** Signal building blocks: oscillators, filters, room, mastering. Everything is mono Float32 at SR. */
export const SR = 32000;
const TAU = Math.PI * 2;
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Frequency of a note name such as A4, Bb3 or C#5. */
export function hz(note) {
  const m = /^([A-G])([b#]?)(-?\d)$/.exec(note);
  if (!m) throw new Error(`bad note ${note}`);
  const midi = STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Seeded noise (mulberry32), so every build is byte-identical. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (((t ^ (t >>> 14)) >>> 0) / 2147483648) - 1;
  };
}

export const make = (sec, fn) => {
  const out = new Float32Array(Math.max(1, Math.ceil(sec * SR)));
  for (let i = 0; i < out.length; i++) out[i] = fn(i / SR, i);
  return out;
};

/** Fast attack, exponential decay (time to fall 60 dB), and a short fade so the end is silent. */
export const decay = (t, dur, t60, attack = 0.001) => Math.min(1, t / attack) * Math.exp((-6.9 * t) / t60) * Math.min(1, (dur - t) / 0.008);
/** Attack, hold, release: for pads, basses and anything sustained. */
export const swell = (t, dur, a, r) => Math.min(1, t / a) * Math.min(1, Math.max(0, dur - t) / r);

const blep = (p, dt) => {
  if (p < dt) return 2 * (p / dt) - (p / dt) ** 2 - 1;
  if (p > 1 - dt) return ((p - 1) / dt) ** 2 + 2 * ((p - 1) / dt) + 1;
  return 0;
};

/** Oscillator. `freq` is a number or a function of time; saw and square are band-limited, so high notes stay clean. */
export function osc(shape, dur, freq, amp, phase0 = 0) {
  let p = phase0;
  return make(dur, (t) => {
    const f = typeof freq === 'function' ? freq(t) : freq;
    const dt = f / SR;
    p += dt;
    p -= Math.floor(p);
    let v;
    if (shape === 'sine') v = Math.sin(TAU * p);
    else if (shape === 'tri') v = 1 - 4 * Math.abs(p - 0.5);
    else if (shape === 'saw') v = 2 * p - 1 - blep(p, dt);
    else v = (p < 0.5 ? 1 : -1) + blep(p, dt) - blep((p + 0.5) % 1, dt);
    return v * amp(t);
  });
}

/** Two-operator FM. `index` is the brightness: a number, or a function of time. */
export function fm(dur, freq, ratio, index, amp) {
  let c = 0;
  let m = 0;
  return make(dur, (t) => {
    const f = typeof freq === 'function' ? freq(t) : freq;
    c += f / SR;
    m += (f * ratio) / SR;
    return Math.sin(TAU * c + (typeof index === 'function' ? index(t) : index) * Math.sin(TAU * m)) * amp(t);
  });
}

export function noise(dur, amp, seed) {
  const r = rng(seed);
  return make(dur, (t) => r() * amp(t));
}

/** RBJ biquad: lp, hp or bp. `f` may be a function of time for sweeps. */
export function filter(x, type, f, q = 0.707) {
  const out = new Float32Array(x.length);
  const moving = typeof f === 'function';
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i === 0 || (moving && i % 16 === 0)) {
      const w = (TAU * Math.min(SR * 0.46, Math.max(20, moving ? f(i / SR) : f))) / SR;
      const cos = Math.cos(w);
      const al = Math.sin(w) / (2 * q);
      const a0 = 1 + al;
      b0 = (type === 'lp' ? (1 - cos) / 2 : type === 'hp' ? (1 + cos) / 2 : al) / a0;
      b1 = (type === 'lp' ? 1 - cos : type === 'hp' ? -1 - cos : 0) / a0;
      b2 = type === 'bp' ? -b0 : b0;
      a1 = (-2 * cos) / a0;
      a2 = (1 - al) / a0;
    }
    const y = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y;
    out[i] = y;
  }
  return out;
}

/** Mixes [buffer, seconds, gain] parts. */
export function mix(...parts) {
  let n = 1;
  for (const [b, at = 0] of parts) n = Math.max(n, Math.round(at * SR) + b.length);
  const out = new Float32Array(n);
  for (const [b, at = 0, g = 1] of parts) {
    const o = Math.round(at * SR);
    for (let i = 0; i < b.length; i++) out[o + i] += b[i] * g;
  }
  return out;
}

export const drive = (x, k) => x.map((v) => Math.tanh(v * k) / Math.tanh(k));

/** A small room (4 combs, 2 all-passes): glues layers together and gives every sound a tail. */
export function room(x, { wet = 0.18, size = 1, t60 = 0.35, tone = 3500 } = {}) {
  const out = new Float32Array(x.length + Math.round(t60 * SR));
  for (const d0 of [0.0297, 0.0371, 0.0411, 0.0437]) {
    const d = Math.round(d0 * size * SR);
    const fb = 10 ** ((-3 * d) / SR / t60);
    const line = new Float32Array(out.length);
    let lp = 0;
    for (let i = 0; i < out.length; i++) {
      const y = i >= d ? line[i - d] : 0;
      lp += (y - lp) * Math.min(1, (TAU * tone) / SR);
      line[i] = (i < x.length ? x[i] : 0) + lp * fb;
      out[i] += y * 0.25;
    }
  }
  for (const d0 of [0.005, 0.0017]) {
    const d = Math.round(d0 * SR);
    const line = new Float32Array(out.length);
    for (let i = 0; i < out.length; i++) {
      const z = i >= d ? line[i - d] : 0;
      line[i] = out[i] + z * 0.6;
      out[i] = z - line[i] * 0.6;
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = out[i] * wet + (i < x.length ? x[i] : 0);
  return out;
}

export function echo(x, time, feedback, wet, tail) {
  const d = Math.round(time * SR);
  const out = new Float32Array(x.length + Math.round(tail * SR));
  const line = new Float32Array(out.length);
  for (let i = 0; i < out.length; i++) {
    const back = i >= d ? line[i - d] : 0;
    const dry = i < x.length ? x[i] : 0;
    line[i] = dry + back * feedback;
    out[i] = dry + back * wet;
  }
  return out;
}

/** Loudest 50 ms as a phone speaker plays it: such speakers give almost nothing under 350 Hz. */
export function loudness(x, sr = SR) {
  const y = filter(x, 'hp', (350 * SR) / sr);
  const w = Math.min(y.length, Math.round(0.05 * sr));
  let sum = 0;
  let best = 0;
  for (let i = 0; i < y.length; i++) {
    sum += y[i] * y[i];
    if (i >= w) sum -= y[i - w] * y[i - w];
    best = Math.max(best, sum);
  }
  return 10 * Math.log10(best / w + 1e-12);
}

const CEILING = 0.89; // -1 dBFS
/** Look-ahead limiter: turns loud peaks down before they arrive, so nothing clips or crackles. */
function limit(x) {
  const n = x.length;
  const look = Math.round(0.002 * SR);
  const gain = new Float32Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    const g = CEILING / Math.max(CEILING, Math.abs(x[i]));
    if (g < 1) for (let j = Math.max(0, i - look); j <= i; j++) gain[j] = Math.min(gain[j], g);
  }
  let g = 1;
  return x.map((v, i) => {
    g = Math.min(gain[i], g + (gain[i] - g) * 0.002 + 1e-5);
    return Math.max(-CEILING, Math.min(CEILING, v * g));
  });
}

/**
 * Small speakers cannot play under about 350 Hz, but the ear fills in a low note when it hears
 * its overtones. This bends the low band to make some, so a thud is still a thud on a phone.
 */
function overtones(x) {
  let peak = 1e-6;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const low = filter(x, 'lp', 420).map((v) => Math.tanh((v / peak) * 5) - Math.tanh((v / peak) * 5) ** 2 * 0.4);
  return mix([x], [filter(filter(low, 'hp', 480), 'lp', 2400), 0, peak * 0.55]);
}

/** Final pass: overtones for small speakers, no rumble, matched to `target` loudness, limited, silent at both ends, trimmed. */
export function master(x, target) {
  const dry = filter(overtones(x), 'hp', 90);
  let gain = 10 ** ((target - loudness(dry)) / 20);
  let y = limit(dry.map((v) => v * gain));
  // The limiter gives some loudness back, so aim again, but never squash by more than 9 dB.
  let peak = 0;
  for (const v of dry) peak = Math.max(peak, Math.abs(v));
  const most = (CEILING * 10 ** (9 / 20)) / peak;
  for (let i = 0; i < 3; i++) {
    gain = Math.min(most, gain * 10 ** ((target - loudness(y)) / 20));
    y = limit(dry.map((v) => v * gain));
  }
  let end = y.length;
  while (end > 1 && Math.abs(y[end - 1]) < 0.0012) end--;
  y = y.slice(0, end);
  const f = Math.min(Math.round(0.006 * SR), y.length >> 1);
  for (let i = 0; i < f; i++) y[y.length - 1 - i] *= i / f;
  return y;
}

/** Folds the tail over the start, so the loop has no seam. */
export function loop(x, sec, target) {
  const n = Math.round(sec * SR);
  let y = new Float32Array(n);
  for (let i = 0; i < x.length; i++) y[i % n] += x[i];
  // run the filter twice round, and keep the second lap: its state matches at the seam
  const twice = new Float32Array(n * 2);
  twice.set(y);
  twice.set(y, n);
  y = filter(twice, 'hp', 45).slice(n);
  const g = 10 ** ((target - loudness(y)) / 20);
  return limit(y.map((v) => v * g));
}

export function wav(x, sr = SR) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(x[i] * 32767), 44 + i * 2);
  return b;
}
