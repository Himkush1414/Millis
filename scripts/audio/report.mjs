/** Writes docs/AUDIO-REPORT.md: loudness, true peak and sharpness of every group, and of the mix in every game. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readRecord } from './aac.mjs';
import { CHAPTERS } from './games.mjs';
import { measure, readAll, round } from './measure.mjs';

export const TRACK = { warmup: 'music_calm', rising: 'music_rising', beast: 'music_beast', legendary: 'music_legendary', beyond: 'music_legendary' };
export const mixOf = (sounds) => Object.entries(CHAPTERS).map(([tier, games]) => ({
  tier,
  rounds: Object.keys(games).map((id) => ({ id, ...round(sounds, id, TRACK[tier], tier === 'legendary' || tier === 'beyond' ? 'music_legendary_layer' : null) })),
}));

const f1 = (v) => (v === null ? '' : v.toFixed(1));
const span = (list, key) => { const v = list.map((m) => m[key]).filter((n) => n !== null); return v.length ? `${f1(Math.min(...v))} to ${f1(Math.max(...v))}` : ''; };

export function report(root) {
  const sounds = readAll(join(root, 'assets', 'audio'));
  const all = Object.entries(sounds).map(([name, s]) => ({ name, bytes: s.bytes, ...measure(s) }));
  const groups = [
    ['Music', (n) => n.startsWith('music_')], ['Cues', (n) => /^g_.*_cue$/.test(n)], ['Hits', (n) => /^g_.*_ok$/.test(n)], ['Sounds of one rule', (n) => /^g_.*_(?!cue$|ok$)[a-z0-9]+$/.test(n)],
    ['Misses', (n) => n.startsWith('miss_')], ['Streak scale', (n) => n.startsWith('streak_')], ['Interface', (n) => /^(ui_|countdown_|breather_|near_miss)/.test(n)], ['Voices', (n) => n.startsWith('voice_')],
  ];
  const seen = new Set();
  const rows = groups.map(([title, is]) => { const g = all.filter((m) => is(m.name)); g.forEach((m) => seen.add(m.name)); return [title, g]; });
  rows.push(['Moments', all.filter((m) => !seen.has(m.name))]);
  const mix = mixOf(sounds);
  const text = [
    '# Audio report',
    '',
    'Written by `scripts/generate-audio.mjs` from the finished files. `node scripts/check-audio.mjs` fails the build when a limit is broken.',
    'Loudness is ITU-R BS.1770 (LUFS), peaks are true peaks between the samples (dBTP). Nobody has judged these numbers by ear.',
    '',
    '## Files',
    '',
    '| Group | Files | MB | Loudness, LUFS | On a phone speaker, dB | True peak, dBTP | Heard for, s | Sharpness, dB |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.map(([t, g]) => `| ${t} | ${g.length} | ${(g.reduce((s, m) => s + m.bytes, 0) / 1048576).toFixed(1)} | ${span(g, 'lufs')} | ${span(g, 'phone')} | ${span(g, 'peak')} | ${span(g, 'heard')} | ${span(g, 'sharp')} |`),
    '',
    'Sharpness is the energy from 2.5 to 6 kHz, where ears tire first, against everything above 350 Hz. Lower is softer.',
    '',
    '## Music',
    '',
    '| Loop | Seconds | LUFS | dBTP |',
    '|---|---|---|---|',
    ...all.filter((m) => m.name.startsWith('music_')).map((m) => `| ${m.name} | ${m.sec.toFixed(1)} | ${f1(m.lufs)} | ${f1(m.peak)} |`),
    '',
    '## Compressed files, before and after',
    '',
    'Sounds over two seconds are AAC at 80 kbit/s, measured here after decoding. Before is the same sound uncompressed.',
    '',
    '| File | KB before | KB after | LUFS before | LUFS after | dBTP before | dBTP after |',
    '|---|---|---|---|---|---|---|',
    ...Object.entries(readRecord()).map(([name, { from }]) => { const m = all.find((s) => s.name === name); return `| ${name} | ${(from.bytes / 1024).toFixed(0)} | ${(m.bytes / 1024).toFixed(0)} | ${from.lufs.toFixed(2)} | ${m.lufs.toFixed(2)} | ${from.peak.toFixed(2)} | ${m.peak.toFixed(2)} |`; }),
    '',
    '## The mix',
    '',
    'Sixteen seconds of each game at the default volumes: its music, a cue every 900 ms, and a hit with the streak scale. Target: −18 LUFS, give or take 2.5, which is −16 with every slider at the top. Music alone is made at −16.',
    '',
    '| Chapter | Mix, LUFS | Loudest game | Quietest game | Highest peak, dBTP | Cue above music, dB |',
    '|---|---|---|---|---|---|',
    ...mix.map(({ tier, rounds }) => { const s = [...rounds].sort((a, b) => a.lufs - b.lufs); return `| ${tier} | ${f1(s.reduce((a, r) => a + r.lufs, 0) / s.length)} | ${s.at(-1).id} (${f1(s.at(-1).lufs)}) | ${s[0].id} (${f1(s[0].lufs)}) | ${f1(Math.max(...s.map((r) => r.peak)))} | ${span(s, 'clear')} |`; }),
    '',
  ].join('\n');
  writeFileSync(join(root, 'docs', 'AUDIO-REPORT.md'), text);
  console.log(text);
}
