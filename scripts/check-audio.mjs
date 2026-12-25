#!/usr/bin/env node
/**
 * Quality gate for the generated sounds: none clip, click, start late, tire the ear or hang on too
 * long; games are equally loud and do not sound alike; the loops match each other; the mix of every
 * game is on target; every sound is used and every used sound exists. Limits: docs/SOUND.md.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FFMPEG, readRecord, sha, skipped } from './audio/aac.mjs';
import { loudness, lufs } from './audio/dsp.mjs';
import { measure, readAll } from './audio/measure.mjs';
import { mixOf } from './audio/report.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_MB = 6.2;
/** Energy from 2.5 to 6 kHz against the rest, in dB. It was -5 until round 3. */
const MAX_SHARP = -7;
const problems = [];
const sounds = readAll(join(ROOT, 'assets', 'audio'));
const count = Object.keys(sounds).length;
const bytes = Object.values(sounds).reduce((s, x) => s + x.bytes, 0);

// The long sounds are AAC: nobody changed one by hand, the player will skip the encoder's silence, and they sound as loud as before.
const record = readRecord();
const missing = new Set();
for (const [name, { file, x, sr }] of Object.entries(sounds)) {
  if (!file) continue;
  const was = record[name];
  if (sha(file) !== was?.sha256) problems.push(`${name}: not the file the generator made. Run npm run gen:audio`);
  if (skipped(file) !== 1024) problems.push(`${name}: the file does not say how much silence to skip, so a loop would have a gap`);
  if (!x) missing.add(name);
  else if (was && Math.abs(lufs(x, sr) - was.from.lufs) > 0.2) problems.push(`${name}: compression changed its loudness`);
}
// Only a computer without ffmpeg gets here with sounds missing. The fingerprint says they are the ones that were measured.
for (const name of missing) delete sounds[name];

for (const [name, s] of Object.entries(sounds)) {
  const { x, sr } = s;
  const m = measure(s);
  const music = name.startsWith('music_');
  if (m.peak > -1) problems.push(`${name}: true peak ${m.peak.toFixed(1)} dBTP is over -1`);
  if (m.sharp > MAX_SHARP) problems.push(`${name}: too much energy from 2.5 to 6 kHz (${m.sharp.toFixed(1)} dB)`);
  if (!music && Math.abs(x[x.length - 1]) > 0.004) problems.push(`${name}: ends with a click`);
  if (music && Math.abs(x[0] - x[x.length - 1]) > 0.05) problems.push(`${name}: the loop has a seam`);
  if (music) {
    const want = name.endsWith('_layer') ? -23 : -16;
    if (Math.abs(m.lufs - want) > 0.7) problems.push(`${name}: ${m.lufs.toFixed(1)} LUFS, wanted ${want}`);
    if (Math.abs(m.sec - 32) > 0.001) problems.push(`${name}: ${m.sec} s long, every loop is 32`);
  }
  if (/^g_.*_(cue|ok)$|^ui_|^miss_/.test(name) && m.heard > 0.55) problems.push(`${name}: heard for ${m.heard.toFixed(2)} s, over 0.55`);
  if (/^g_.*_(cue|ok|snap|beat|high|low)$/.test(name)) {
    const peak = x.reduce((k, v) => Math.max(k, Math.abs(v)), 0);
    const onset = (x.findIndex((v) => Math.abs(v) > peak * 0.2) / sr) * 1000;
    if (onset > 20) problems.push(`${name}: starts ${onset.toFixed(0)} ms late`);
  }
}
if (bytes > MAX_MB * 1048576) problems.push(`${(bytes / 1048576).toFixed(1)} MB of audio, over the ${MAX_MB} MB budget`);
if (!missing.size) for (const { tier, rounds } of mixOf(sounds)) for (const r of rounds) {
  if (r.lufs < -20.5 || r.lufs > -15.5) problems.push(`${tier}, ${r.id}: the mix is at ${r.lufs.toFixed(1)} LUFS, outside -18 give or take 2.5`);
  if (r.peak > 0) problems.push(`${tier}, ${r.id}: the mix peaks at ${r.peak.toFixed(1)} dBTP`);
  if (r.clear !== null && r.clear < 5) problems.push(`${tier}, ${r.id}: the cue is only ${r.clear.toFixed(1)} dB above the music`);
}

for (const [kind, spread] of [['cue', 4], ['ok', 5]]) {
  const group = Object.entries(sounds).filter(([n]) => n.startsWith('g_') && n.endsWith(`_${kind}`));
  const levels = group.map(([n, s]) => [loudness(s.x, s.sr), n]).sort((a, b) => a[0] - b[0]);
  const gap = levels.at(-1)[0] - levels[0][0];
  if (gap > spread) problems.push(`${kind}: ${gap.toFixed(1)} dB between ${levels[0][1]} and ${levels.at(-1)[1]}`);

  // Fingerprint: energy per semitone in six slices, minus what the whole group has in common.
  const prints = group.map(([, s]) => fingerprint(s));
  const mean = prints[0].map((_, i) => prints.reduce((a, p) => a + p[i], 0) / prints.length);
  for (const p of prints) p.forEach((v, i) => { p[i] = v - mean[i]; });
  for (let a = 0; a < prints.length; a++) for (let b = 0; b < a; b++) {
    const c = dot(prints[a], prints[b]) / Math.sqrt(dot(prints[a], prints[a]) * dot(prints[b], prints[b]));
    if (c > 0.85) problems.push(`${group[a][0]} and ${group[b][0]} sound alike (${c.toFixed(2)})`);
  }
}
function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
function fingerprint({ x, sr }) {
  const len = Math.round(0.06 * sr);
  const power = x.reduce((s, v) => s + v * v, 0) / x.length;
  const out = [];
  for (let slice = 0; slice < 6; slice++) for (let k = 0; k < 66; k++) {
    // Goertzel: the energy at one frequency
    const c = 2 * Math.cos((2 * Math.PI * 220 * 2 ** (k / 12)) / sr);
    let s1 = 0;
    let s2 = 0;
    for (let i = 0; i < len; i++) {
      const v = (x[slice * len + i] ?? 0) * Math.sin((Math.PI * i) / len);
      const s0 = v + c * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    out.push(Math.log10((s1 * s1 + s2 * s2 - c * s1 * s2) / power + 10));
  }
  return out;
}

const code = readdirSync(join(ROOT, 'src'), { recursive: true })
  .filter((f) => /\.tsx?$/.test(f) && !/manifest\.ts$|__tests__|[\\/]dev[\\/]/.test(f))
  .map((f) => readFileSync(join(ROOT, 'src', f), 'utf8'));
const all = code.join('\n');
for (const name of [...Object.keys(sounds), ...missing]) {
  const game = /^g_([a-z-]+)_(cue|ok)$/.exec(name);
  const used = game
    ? game[2] !== 'cue' || code.some((c) => c.includes(`id: '${game[1]}'`) && /sfx\([^)]*'cue'/.test(c))
    : /^(voice|streak)_/.test(name) || (/^g_final-pulse_nogo$/.test(name) && all.includes("? 'nogo' : 'cue'")) || new RegExp(`['"]${name}['"]`).test(all);
  if (!used) problems.push(`${name}: never played`);
}
for (const c of code) {
  const id = /defineGame\(\{[\s\S]*?id: '([a-z-]+)'/.exec(c)?.[1];
  if (id && /sfx\([^)]*'cue'/.test(c) && !sounds[`g_${id}_cue`]) problems.push(`g_${id}_cue: played but missing`);
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
console.log(`audio ok: ${count} sounds, ${(bytes / 1048576).toFixed(1)} MB${FFMPEG ? '' : `. No ffmpeg here: ${missing.size} long sounds and the mix were checked by fingerprint only`}`);
