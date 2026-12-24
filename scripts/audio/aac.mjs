/**
 * AAC for the long sounds: the loops and every moment over two seconds. Short sounds stay WAV, because they must
 * start at once and an Android phone opens a decoder for every compressed sound that is kept ready.
 *
 * AAC adds 1024 samples of silence in front. The MP4 edit list says how much to skip, and Android's player
 * (Media3) and browsers obey it, so a loop is exactly as long as it was drawn. Needs ffmpeg: set FFMPEG, or have it on the PATH.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wav } from './dsp.mjs';

const FRAME = 1024;
const RATE = '80k';
export const LONG_SEC = 2;

function find() {
  const opt = join(homedir(), 'opt');
  const local = existsSync(opt) ? readdirSync(opt).filter((d) => d.startsWith('ffmpeg')).map((d) => join(opt, d, 'bin', 'ffmpeg')) : [];
  return [process.env.FFMPEG, 'ffmpeg', ...local].filter(Boolean).find((f) => {
    try {
      execFileSync(f, ['-version'], { stdio: 'ignore' });
      return true;
    } catch {
      return false;
    }
  });
}
/** Undefined on a computer without ffmpeg. */
export const FFMPEG = find();
const run = (args, input) => execFileSync(FFMPEG, ['-v', 'error', '-y', ...args], { input, maxBuffer: 1e8 });

/** Writes x as an .m4a. A loop is encoded with its own end in front of it, so the join is coded like any other moment. */
export function encode(x, sr, file, loop) {
  if (!FFMPEG) throw new Error('ffmpeg is needed for the long sounds. Install it or set FFMPEG.');
  const n = Math.ceil(x.length / FRAME) * FRAME;
  const pad = 4 * FRAME;
  const long = new Float32Array(n + 2 * pad);
  if (loop) {
    if (n !== x.length) throw new Error(`${file}: a loop must be a whole number of AAC frames`);
    long.set(x.subarray(n - pad), 0);
    long.set(x.subarray(0, pad), pad + n);
  }
  long.set(x, pad);
  const adts = run(['-i', 'pipe:0', '-c:a', 'aac', '-b:a', RATE, '-flags:a', '+bitexact', '-f', 'adts', 'pipe:1'], wav(long, sr));
  const frames = [];
  for (let p = 0; p < adts.length;) {
    const size = ((adts[p + 3] & 3) << 11) | (adts[p + 4] << 3) | (adts[p + 5] >> 5);
    frames.push(adts.subarray(p, p + size));
    p += size;
  }
  // One frame to get the decoder going, then exactly the sound.
  const keep = Buffer.concat(frames.slice(pad / FRAME, pad / FRAME + 1 + n / FRAME));
  run(['-itsoffset', String(-FRAME / sr), '-f', 'aac', '-i', 'pipe:0', '-c', 'copy', '-map_metadata', '-1', '-fflags', '+bitexact', '-movflags', '+faststart', file], keep);
}

export function decode(file) {
  const raw = run(['-i', file, '-f', 'f32le', '-c:a', 'pcm_f32le', 'pipe:1']);
  return new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
}

/** The one edit in an .m4a: how many samples are skipped in front. Null unless there is exactly one. */
export function skipped(bytes) {
  const at = bytes.indexOf('elst');
  return at > 0 && bytes.readUInt32BE(at + 8) === 1 ? bytes.readInt32BE(at + 16) : null;
}

/** What each file was before it was compressed, and its fingerprint. Without ffmpeg, the fingerprint is all that can be checked. */
export const RECORD = join(dirname(fileURLToPath(import.meta.url)), 'encoded.json');
export const readRecord = () => (existsSync(RECORD) ? JSON.parse(readFileSync(RECORD, 'utf8')) : {});
export const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
