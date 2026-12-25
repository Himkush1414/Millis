#!/usr/bin/env node
/**
 * Draws the QR code in the README, on this computer, with the small QR library Expo brings along.
 *   node scripts/generate-qr.mjs        writes docs/assets/qr-release.png
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import * as toqr from 'toqr';

const URL = 'https://github.com/Himkush1414/Millis/releases/latest';
const cells = toqr.toQR(URL);
const n = Math.sqrt(cells.length);
/** The code needs four empty cells on every side to be found by a camera. */
const QUIET = 4;
const size = n + QUIET * 2;
let path = '';
cells.forEach((on, i) => { if (on) path += `M${(i % n) + QUIET} ${Math.floor(i / n) + QUIET}h1v1h-1z`; });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#0D1138"/></svg>`;
const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs/assets/qr-release.png');
writeFileSync(file, new Resvg(svg, { fitTo: { mode: 'width', value: size * 12 } }).render().asPng());
console.log(`generate-qr: ${n} x ${n} cells for ${URL}`);
