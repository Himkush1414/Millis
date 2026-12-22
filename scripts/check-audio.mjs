#!/usr/bin/env node
/**
 * Quality gate for the generated sounds: none clip, click or start late; games are equally
 * loud and do not sound alike; every sound is used and every used sound exists.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loudness } from './audio/dsp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'assets', 'audio');
const MAX_MB = 9;
const problems = [];
const files = readdirSync(DIR).filter((f) => f.endsWith('.wav'));
const sounds = {};
let bytes = 0;

for (const f of files) {
  const b = readFileSync(join(DIR, f));
  bytes += b.length;
  const sr = b.readUInt32LE(24);
  const x = Float32Array.from({ length: (b.length - 44) / 2 }, (_, i) => b.readInt16LE(44 + i * 2) / 32768);
  const name = f.slice(0, -4);
  sounds[name] = { x, sr };
  const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  if (peak > 0.9) problems.push(`${name}: peak ${peak.toFixed(2)} is over -1 dBFS`);
  if (!name.startsWith('music_') && Math.abs(x[x.length - 1]) > 0.004) problems.push(`${name}: ends with a click`);
  if (name.startsWith('music_') && Math.abs(x[0] - x[x.length - 1]) > 0.05) problems.push(`${name}: the loop has a seam`);
  if (/^g_.*_(cue|ok)$/.test(name)) {
    const onset = (x.findIndex((v) => Math.abs(v) > peak * 0.2) / sr) * 1000;
    if (onset > 20) problems.push(`${name}: starts ${onset.toFixed(0)} ms late`);
  }
}
if (bytes > MAX_MB * 1048576) problems.push(`${(bytes / 1048576).toFixed(1)} MB of audio, over the ${MAX_MB} MB budget`);

for (const [kind, spread] of [['cue', 5], ['ok', 7], ['miss', 7]]) {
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
for (const name of Object.keys(sounds)) {
  const game = /^g_([a-z-]+)_(cue|ok|miss)$/.exec(name);
  const used = game
    ? game[2] !== 'cue' || code.some((c) => c.includes(`id: '${game[1]}'`) && /sfx\([^)]*'cue'/.test(c))
    : /^(voice|streak)_/.test(name) || new RegExp(`['"]${name}['"]`).test(all);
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
console.log(`audio ok: ${files.length} sounds, ${(bytes / 1048576).toFixed(1)} MB`);
