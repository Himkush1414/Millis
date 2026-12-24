/** Reads the finished files back and measures them, and plays sixteen seconds of each game on paper to measure the mix. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decode, FFMPEG } from './aac.mjs';
import { filter, lufs, loudness, OUT_SR, sharpness, truePeak, unwav } from './dsp.mjs';

/** What the app multiplies by with the default settings: src/audio/index.ts and src/engine/save.ts. */
export const APP = { sfx: 0.9 * 0.9, music: 0.9 * 0.6 * 0.85 };

export function readAll(dir) {
  const out = {};
  for (const f of readdirSync(dir).filter((n) => /\.(wav|m4a)$/.test(n)).sort()) {
    const b = readFileSync(join(dir, f));
    if (f.endsWith('.wav')) out[f.slice(0, -4)] = { ...unwav(b), bytes: b.length };
    // Without ffmpeg there is nothing to measure: x stays out, and the caller has to cope.
    else out[f.slice(0, -4)] = { sr: OUT_SR, x: FFMPEG ? decode(join(dir, f)) : undefined, bytes: b.length, file: b };
  }
  return out;
}

/** Seconds until a sound has fallen 40 dB below its loudest moment: how long it is really heard. */
export function heard(x, sr = OUT_SR) {
  const w = Math.round(0.01 * sr);
  const env = [];
  for (let i = 0; i < x.length; i += w) {
    let s = 0;
    for (let k = i; k < Math.min(x.length, i + w); k++) s += x[k] * x[k];
    env.push(s / w);
  }
  const top = Math.max(...env);
  let last = env.length - 1;
  while (last > 0 && env[last] < top * 1e-4) last--;
  return ((last + 1) * w) / sr;
}

export function measure({ x, sr }) {
  const music = x.length / sr > 10;
  return { sec: x.length / sr, lufs: lufs(x, sr), peak: truePeak(x), phone: music ? null : loudness(x, sr), sharp: sharpness(x, sr), heard: music ? null : heard(x, sr) };
}

/** Typical 50 ms level of a loop on a phone speaker, the same meter as `loudness` but not at its loudest. */
export function bed(x, sr = OUT_SR) {
  const w = Math.round(0.05 * sr);
  const y = filter(x, 'hp', 350, 0.707, 0, sr);
  const v = [];
  for (let i = 0; i + w <= y.length; i += w) {
    let s = 0;
    for (let k = i; k < i + w; k++) s += y[k] * y[k];
    v.push(10 * Math.log10(s / w + 1e-12));
  }
  return v.sort((a, b) => a - b)[Math.floor(v.length * 0.8)];
}

/** A round as it is heard: the chapter's music, a cue every 900 ms, then the hit with its rung of the scale. */
export function round(sounds, id, track, layer) {
  const n = 16 * OUT_SR;
  const out = new Float32Array(n);
  const add = (name, at, g) => {
    const s = sounds[name]?.x;
    if (!s) return;
    const o = Math.round(at * OUT_SR);
    for (let i = 0; i < s.length && o + i < n; i++) out[o + i] += s[i] * g;
  };
  add(track, 0, APP.music);
  if (layer) add(layer, 0, APP.music);
  for (let k = 0; k < 17; k++) {
    add(`g_${id}_cue`, k * 0.9 + 0.1, 0.7 * APP.sfx);
    add(`g_${id}_ok`, k * 0.9 + 0.45, 0.9 * APP.sfx);
    add(`streak_${Math.min(7, k >> 1)}`, k * 0.9 + 0.45, (0.35 + 0.35 * Math.min(1, k / 12)) * APP.sfx);
  }
    // How far the cue stands above the music on a phone, in dB. Under about 6 it starts to hide.
  const cue = sounds[`g_${id}_cue`];
  const clear = cue ? loudness(cue.x, OUT_SR) + 20 * Math.log10(0.7 * APP.sfx) - bed(sounds[track].x) - 20 * Math.log10(APP.music) : null;
  // With both sliders at the top everything is 0.9 dB louder, and the effects another 0.9.
  return { lufs: lufs(out), peak: truePeak(out), full: lufs(out) + 1.8, clear };
}
