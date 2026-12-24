/**
 * Checks that Google Play signed a purchase: RSA with SHA-1 (PKCS #1 v1.5), the way Play signs them, against the
 * app's public licence key. Plain code, so no native crypto library is needed. It runs on the player's own phone, so
 * it stops forged purchase data, not someone who changes the app itself. See docs/BILLING.md.
 */
const DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// Not atob or TextEncoder: a phone's JavaScript engine may lack them, and then every honest purchase would be refused.
function bytesOf(base64: string): Uint8Array {
  const text = base64.replace(/\s+/g, '').replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((text.length * 3) / 4));
  let bits = 0;
  let held = 0;
  let n = 0;
  for (const c of text) {
    const v = DIGITS.indexOf(c);
    if (v < 0) throw new Error('not base64');
    held = ((held << 6) | v) & 0xffff;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[n++] = (held >> bits) & 0xff;
    }
  }
  return out;
}
const utf8 = (text: string) => Uint8Array.from(encodeURIComponent(text).match(/%..|./g) ?? [], (c) => (c.length > 1 ? parseInt(c.slice(1), 16) : c.charCodeAt(0)));

export function sha1(message: Uint8Array): Uint8Array {
  const size = ((message.length + 8) >> 6) + 1;
  const block = new Uint8Array(size * 64);
  block.set(message);
  block[message.length] = 0x80;
  const view = new DataView(block.buffer);
  view.setUint32(block.length - 8, Math.floor(message.length / 0x20000000));
  view.setUint32(block.length - 4, (message.length << 3) >>> 0);
  const h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0] as [number, number, number, number, number];
  const w = new Uint32Array(80);
  const turn = (x: number, n: number) => (x << n) | (x >>> (32 - n));
  for (let at = 0; at < block.length; at += 64) {
    for (let i = 0; i < 80; i++) w[i] = i < 16 ? view.getUint32(at + i * 4) : turn(w[i - 3]! ^ w[i - 8]! ^ w[i - 14]! ^ w[i - 16]!, 1);
    let [a, b, c, d, e] = h;
    for (let i = 0; i < 80; i++) {
      const [f, k] = i < 20 ? [(b & c) | (~b & d), 0x5a827999] : i < 40 ? [b ^ c ^ d, 0x6ed9eba1] : i < 60 ? [(b & c) | (b & d) | (c & d), 0x8f1bbcdc] : [b ^ c ^ d, 0xca62c1d6];
      const next = (turn(a, 5) + f + e + k + w[i]!) | 0;
      e = d;
      d = c;
      c = turn(b, 30);
      b = a;
      a = next;
    }
    h[0] = (h[0] + a) | 0;
    h[1] = (h[1] + b) | 0;
    h[2] = (h[2] + c) | 0;
    h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0;
  }
  const out = new DataView(new ArrayBuffer(20));
  h.forEach((v, i) => out.setUint32(i * 4, v >>> 0));
  return new Uint8Array(out.buffer);
}

/** Reads one tag-length-value of a DER file: where its content starts and ends. */
function der(b: Uint8Array, at: number, tag: number): [start: number, end: number] {
  if (b[at] !== tag) throw new Error('not a public key');
  let len = b[at + 1]!;
  let start = at + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[start + i]!;
    start += n;
  }
  if (start + len > b.length) throw new Error('not a public key');
  return [start, start + len];
}

const hex = (b: Uint8Array) => Array.from(b, (v) => v.toString(16).padStart(2, '0')).join('');
const big = (b: Uint8Array) => BigInt(`0x${hex(b)}`);

/** SubjectPublicKeyInfo: a sequence of the algorithm and a bit string, which holds a sequence of modulus and exponent. */
function publicKey(base64: string): { n: bigint; e: bigint; size: number } {
  const b = bytesOf(base64);
  const [outer] = der(b, 0, 0x30);
  const [, algorithmEnd] = der(b, outer, 0x30);
  const [bits] = der(b, algorithmEnd, 0x03);
  const [pair] = der(b, bits + 1, 0x30);
  const [n0, n1] = der(b, pair, 0x02);
  const [e0, e1] = der(b, n1, 0x02);
  const n = b.slice(b[n0] === 0 ? n0 + 1 : n0, n1);
  return { n: big(n), e: big(b.slice(e0, e1)), size: n.length };
}

const SHA1_PREFIX = '3021300906052b0e03021a05000414';

export function signedByPlay(json: string, signature: string, licenseKey: string): boolean {
  try {
    const key = publicKey(licenseKey);
    const sig = bytesOf(signature);
    if (sig.length !== key.size) return false;
    let base = big(sig);
    if (base >= key.n) return false;
    let result = BigInt(1);
    for (let e = key.e; e > BigInt(0); e >>= BigInt(1)) {
      if (e & BigInt(1)) result = (result * base) % key.n;
      base = (base * base) % key.n;
    }
    const tail = `00${SHA1_PREFIX}${hex(sha1(utf8(json)))}`;
    // The whole block has to match, padding included: checking only the end would let forged signatures pass.
    const expected = `0001${tail.padStart(key.size * 2 - 4, 'f')}`;
    return result.toString(16).padStart(key.size * 2, '0') === expected;
  } catch {
    return false;
  }
}
