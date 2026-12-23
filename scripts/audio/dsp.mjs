/**
 * Signal building blocks. Everything is drawn at 48 kHz (room for FM and saturation to stay clean)
 * and stored at 24 kHz, because nothing in the game needs to sound brighter than 11 kHz.
 */
export const SR = 48000;
export const OUT_SR = 24000;
const TAU = Math.PI * 2;
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Frequency of a note name such as A4, Bb3 or C#5. */
export function hz(note) {
  if (typeof note === 'number') return note;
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

/** A rounded attack, exponential decay (time to fall 60 dB), and a short fade so the end is silent. */
export const decay = (t, dur, t60, attack = 0.0015) => {
  const a = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : 1;
  return a * Math.exp((-6.9 * t) / t60) * Math.min(1, Math.max(0, dur - t) / 0.012);
};
/** Attack, hold, release, all rounded: for pads, basses and anything sustained. */
export const swell = (t, dur, a, r) => {
  const up = t < a ? 0.5 - 0.5 * Math.cos((Math.PI * t) / a) : 1;
  const left = Math.max(0, dur - t);
  return up * (left < r ? 0.5 - 0.5 * Math.cos((Math.PI * left) / r) : 1);
};

const blep = (p, dt) => {
  if (p < dt) return 2 * (p / dt) - (p / dt) ** 2 - 1;
  if (p > 1 - dt) return ((p - 1) / dt) ** 2 + 2 * ((p - 1) / dt) + 1;
  return 0;
};

/** Oscillator. `freq` is a number or a function of time; saw and square are band-limited. */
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

/** Pink noise (Kellet): equal energy per octave, so air and brushes sound like air and not like hiss. */
export function pink(dur, amp, seed) {
  const r = rng(seed);
  let a = 0, b = 0, c = 0;
  return make(dur, (t) => {
    const w = r();
    a = 0.99765 * a + w * 0.099046;
    b = 0.963 * b + w * 0.2965164;
    c = 0.57 * c + w * 1.0526913;
    return (a + b + c + w * 0.1848) * 0.28 * amp(t);
  });
}

/** RBJ biquad: lp, hp, bp, or a shelf (`ls`, `hs`) with `db` of gain. `f` may be a function of time. */
export function filter(x, type, f, q = 0.707, db = 0, sr = SR) {
  const out = new Float32Array(x.length);
  const moving = typeof f === 'function';
  const A = 10 ** (db / 40);
  let b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    if (i === 0 || (moving && i % 16 === 0)) {
      const w = (TAU * Math.min(sr * 0.46, Math.max(20, moving ? f(i / sr) : f))) / sr;
      const cos = Math.cos(w);
      const al = Math.sin(w) / (2 * q);
      let a0;
      if (type === 'ls' || type === 'hs') {
        const s = type === 'ls' ? 1 : -1;
        const k = 2 * Math.sqrt(A) * al;
        a0 = A + 1 + s * (A - 1) * cos + k;
        b0 = (A * (A + 1 - s * (A - 1) * cos + k)) / a0;
        b1 = (2 * s * A * (A - 1 - s * (A + 1) * cos)) / a0;
        b2 = (A * (A + 1 - s * (A - 1) * cos - k)) / a0;
        a1 = (-2 * s * (A - 1 + s * (A + 1) * cos)) / a0;
        a2 = (A + 1 + s * (A - 1) * cos - k) / a0;
      } else {
        a0 = 1 + al;
        b0 = (type === 'lp' ? (1 - cos) / 2 : type === 'hp' ? (1 + cos) / 2 : al) / a0;
        b1 = (type === 'lp' ? 1 - cos : type === 'hp' ? -1 - cos : 0) / a0;
        b2 = type === 'bp' ? -b0 : b0;
        a1 = (-2 * cos) / a0;
        a2 = (1 - al) / a0;
      }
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

/** Soft saturation: warmth, and overtones that let a small speaker suggest a low note. */
export const drive = (x, k) => x.map((v) => Math.tanh(v * k) / Math.tanh(k));

const LINES = [0.0297, 0.0371, 0.0411, 0.0437, 0.0533, 0.0617, 0.0679, 0.0731];
/**
 * A real room: a few early reflections, then eight delay lines that feed each other (a Householder
 * matrix), each losing its highs as it goes round. Dense from the start, and it ends dark.
 */
export function space(x, { wet = 0.16, size = 1, t60 = 0.5, tone = 3000, pre = 0.008 } = {}) {
  const n = x.length + Math.round((t60 + pre) * SR);
  const out = new Float32Array(n);
  const lines = LINES.map((d) => new Float32Array(Math.round(d * size * SR)));
  const fb = lines.map((l) => 10 ** ((-3 * l.length) / SR / t60));
  const lp = new Float32Array(8);
  const at = new Int32Array(8);
  const k = Math.min(1, (TAU * tone) / SR);
  const p = Math.round(pre * SR);
  const early = [[0.0043, 0.5], [0.0091, -0.38], [0.0153, 0.3], [0.0217, -0.22]].map(([d, g]) => [p + Math.round(d * size * SR), g]);
  const y = new Float32Array(8);
  for (let i = 0; i < n; i++) {
    const dry = i < x.length ? x[i] : 0;
    const inn = i >= p && i - p < x.length ? x[i - p] : 0;
    let sum = 0;
    for (let j = 0; j < 8; j++) {
      y[j] = lines[j][at[j]];
      lp[j] += (y[j] - lp[j]) * k;
      sum += lp[j];
    }
    let w = 0;
    for (let j = 0; j < 8; j++) {
      lines[j][at[j]] = inn + (lp[j] - sum * 0.25) * fb[j];
      at[j] = (at[j] + 1) % lines[j].length;
      w += (j & 1 ? -1 : 1) * y[j];
    }
    for (const [d, g] of early) if (i >= d && i - d < x.length) w += x[i - d] * g;
    out[i] = dry + w * wet * 0.6;
  }
  const f = Math.round(0.05 * SR);
  for (let i = 0; i < f; i++) out[n - 1 - i] *= i / f;
  return out;
}

export function echo(x, time, feedback, wet, tail, tone = 2400) {
  const d = Math.round(time * SR);
  const out = new Float32Array(x.length + Math.round(tail * SR));
  const line = new Float32Array(out.length);
  const k = (TAU * tone) / SR;
  let lp = 0;
  for (let i = 0; i < out.length; i++) {
    const back = i >= d ? line[i - d] : 0;
    lp += (back - lp) * k;
    const dry = i < x.length ? x[i] : 0;
    line[i] = dry + lp * feedback;
    out[i] = dry + lp * wet;
  }
  const f = Math.round(0.03 * SR);
  for (let i = 0; i < f; i++) out[out.length - 1 - i] *= i / f;
  return out;
}

/** Glue: turns down what is louder than `over` (dB) by `ratio`, slowly enough not to be heard working. */
export function glue(x, over = -18, ratio = 2.2, attack = 0.008, release = 0.16) {
  const a = Math.exp(-1 / (attack * SR));
  const r = Math.exp(-1 / (release * SR));
  let env = 0;
  return x.map((v) => {
    const m = Math.abs(v);
    env = m > env ? a * env + (1 - a) * m : r * env + (1 - r) * m;
    const db = 20 * Math.log10(env + 1e-9) - over;
    return db > 0 ? v * 10 ** ((-db * (1 - 1 / ratio)) / 20) : v;
  });
}

// ───────────────────────────── measuring ─────────────────────────────

const power = (x, a, b) => {
  let s = 0;
  for (let i = a; i < b; i++) s += x[i] * x[i];
  return s;
};
const kWeight = (x, sr) => filter(filter(x, 'hs', 1500, 0.707, 4, sr), 'hp', 38, 0.5, 0, sr);
/** Integrated loudness in LUFS (ITU-R BS.1770: K-weighting, 400 ms blocks, absolute and relative gates). */
export function lufs(x, sr = OUT_SR) {
  const y = kWeight(x, sr);
  const w = Math.round(0.4 * sr);
  if (y.length <= w) return -0.691 + 10 * Math.log10(power(y, 0, y.length) / w + 1e-12);
  const blocks = [];
  for (let i = 0; i + w <= y.length; i += w >> 2) blocks.push(power(y, i, i + w) / w);
  const mean = (b) => b.reduce((s, v) => s + v, 0) / Math.max(1, b.length);
  const loud = blocks.filter((v) => -0.691 + 10 * Math.log10(v + 1e-12) > -70);
  const gate = mean(loud) * 0.1;
  return -0.691 + 10 * Math.log10(mean(loud.filter((v) => v > gate)) + 1e-12);
}
/** True peak in dBTP: the wave between the samples, by 4x windowed-sinc interpolation. */
export function truePeak(x) {
  let best = 0;
  const T = 12;
  const taps = [0, 0.25, 0.5, 0.75].map((f) => Array.from({ length: T * 2 }, (_, k) => {
    const d = k - T + 1 - f;
    return (Math.abs(d) < 1e-9 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d)) * (0.5 + 0.5 * Math.cos((Math.PI * d) / (T + 1)));
  }));
  for (let i = 0; i < x.length; i++) {
    best = Math.max(best, Math.abs(x[i]));
    if (Math.abs(x[i]) < best * 0.6) continue;
    for (let f = 1; f < 4; f++) {
      let s = 0;
      for (let k = 0; k < T * 2; k++) s += (x[i + k - T + 1] ?? 0) * taps[f][k];
      best = Math.max(best, Math.abs(s));
    }
  }
  return 20 * Math.log10(best + 1e-9);
}
/** Loudest 50 ms as a phone speaker plays it: such speakers give almost nothing under 350 Hz. */
export function loudness(x, sr = SR) {
  const y = filter(x, 'hp', 350, 0.707, 0, sr);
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
/** How sharp a sound is: its energy from 2.5 to 6 kHz, where the ear hurts first, against all of it over 350 Hz (dB). */
export function sharpness(x, sr = OUT_SR) {
  const all = filter(x, 'hp', 350, 0.707, 0, sr);
  const hot = filter(filter(x, 'hp', 2500, 0.9, 0, sr), 'lp', 6000, 0.9, 0, sr);
  return 10 * Math.log10((power(hot, 0, hot.length) + 1e-12) / (power(all, 0, all.length) + 1e-12));
}

// ───────────────────────────── mastering ─────────────────────────────

const CEILING = 0.84; // −1.5 dBFS here, so the stored file stays under −1 dBTP
/** Rounds off the top 3 dB, as tape does: a short sound can be louder without a taller peak. */
const round = (x, top) => x.map((v) => { const a = Math.abs(v) / top; return a < 0.7 ? v : Math.sign(v) * top * (0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3)); });
/** Look-ahead limiter: turns loud peaks down before they arrive, so nothing clips or crackles. */
function limit(x, top = CEILING) {
  const n = x.length;
  const look = Math.round(0.002 * SR);
  const gain = new Float32Array(n).fill(1);
  for (let i = 0; i < n; i++) {
    const g = top / Math.max(top, Math.abs(x[i]));
    if (g < 1) for (let j = Math.max(0, i - look); j <= i; j++) gain[j] = Math.min(gain[j], g);
  }
  let g = 1;
  return x.map((v, i) => {
    g = Math.min(gain[i], g + (gain[i] - g) * 0.0014 + 6e-6);
    return Math.max(-top, Math.min(top, v * g));
  });
}

/**
 * Small speakers cannot play under about 350 Hz, but the ear fills in a low note when it hears its
 * overtones. This bends the low band to make a few, quietly, so a knock is still a knock on a phone.
 */
function overtones(x, amount) {
  let peak = 1e-6;
  for (const v of x) peak = Math.max(peak, Math.abs(v));
  const low = filter(x, 'lp', 300).map((v) => { const s = Math.tanh((v / peak) * 4); return s - s * s * 0.4; });
  return mix([x], [filter(filter(low, 'hp', 380), 'lp', 1500), 0, peak * amount]);
}
/** The house tone: no rumble, a rounded top. */
const tone = (x) => filter(filter(filter(x, 'hp', 55), 'hs', 4500, 0.707, -3), 'lp', 9500);

/** Final pass for one sound: house tone, matched to `target` loudness, limited, trimmed, silent at both ends. `lean` takes weight off the bass, which costs headroom and is lost on a phone. */
export function master(x, target, { top = CEILING, lean = 0 } = {}) {
  const dry = tone(overtones(lean ? filter(x, 'ls', 230, 0.8, -lean) : x, 0.4));
  let peak = 0;
  for (const v of dry) peak = Math.max(peak, Math.abs(v));
  const shape = (g) => limit(round(dry.map((v) => v * g), top * 1.12), top);
  // The limiter gives some loudness back, so aim again, but never squash by more than 8 dB.
  const most = (top * 2.5) / peak;
  let gain = Math.min(most, 10 ** ((target - loudness(dry)) / 20));
  let y = shape(gain);
  for (let i = 0; i < 4; i++) {
    gain = Math.min(most, gain * 10 ** ((target - loudness(y)) / 20));
    y = shape(gain);
  }
  let end = y.length;
  while (end > 1 && Math.abs(y[end - 1]) < 0.0011) end--;
  y = y.slice(0, end);
  const f = Math.min(Math.round(0.012 * SR), y.length >> 1);
  for (let i = 0; i < f; i++) y[y.length - 1 - i] *= i / f;
  return y;
}

/** Folds the tail over the start, so the loop has no seam, then sets its loudness in LUFS. */
export function loop(x, sec, target) {
  const n = Math.round(sec * SR);
  const once = new Float32Array(n);
  for (let i = 0; i < x.length; i++) once[i % n] += x[i];
  // Run everything with memory twice round, and keep the second lap: its state matches at the seam.
  const lap = (y, fn) => {
    const twice = new Float32Array(n * 2);
    twice.set(y);
    twice.set(y, n);
    return fn(twice).slice(n);
  };
  const y = lap(once, tone);
  let g = 10 ** ((-14 - 20 * Math.log10(Math.max(...[0, 1, 2, 3].map((q) => Math.sqrt(power(y, (q * n) >> 2, ((q + 1) * n) >> 2) / (n / 4)))) + 1e-9)) / 20);
  const glued = lap(y.map((v) => v * g), (t) => glue(t));
  g = 10 ** ((target - lufs(glued, SR)) / 20);
  return lap(glued.map((v) => v * g), (t) => limit(t, 0.7));
}

/** 48 to 24 kHz through a steep windowed-sinc filter. `wrap` reads a loop past its ends. */
export function halve(x, wrap = false) {
  const T = 32;
  const h = Array.from({ length: T * 2 + 1 }, (_, k) => {
    const d = (k - T) * 0.47;
    return 0.47 * (k === T ? 1 : Math.sin(Math.PI * d) / (Math.PI * d)) * (0.42 + 0.5 * Math.cos((Math.PI * (k - T)) / T) + 0.08 * Math.cos((2 * Math.PI * (k - T)) / T));
  });
  const n = x.length;
  return Float32Array.from({ length: n >> 1 }, (_, i) => {
    let s = 0;
    for (let k = 0; k <= T * 2; k++) {
      const j = i * 2 + k - T;
      s += h[k] * (wrap ? x[(j + n) % n] : j >= 0 && j < n ? x[j] : 0);
    }
    return s;
  });
}

export function wav(x, sr = OUT_SR) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(x[i] * 32767), 44 + i * 2);
  return b;
}
export const unwav = (b) => ({ sr: b.readUInt32LE(24), x: Float32Array.from({ length: (b.length - 44) / 2 }, (_, i) => b.readInt16LE(44 + i * 2) / 32768) });
