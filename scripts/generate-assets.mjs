#!/usr/bin/env node
/**
 * Draws every brand picture from one master, assets/brand/geometry.json.
 *   assets/images/icon.png                                  app icon, 1024
 *   assets/images/android-icon-{foreground,background,monochrome}.png
 *   assets/images/splash-icon.png, favicon.png
 *   docs/assets/logo.svg and logo.png                       mark and name, for documents
 *   docs/assets/logo-tile.svg and logo-tile.png             the mark on its tile, clear outside the corners, for the README
 *
 *   node scripts/generate-assets.mjs --store (only the two Play Store pictures, for generate-store.mjs)
 *   node scripts/generate-assets.mjs        (the monochrome icon needs python3 with Pillow)
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { bust } from './generate-characters.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { mark: M, wordmark: W } = JSON.parse(readFileSync(join(ROOT, 'assets/brand/geometry.json'), 'utf8'));
/** The same as `brand` in src/theme/tokens.ts. */
const NIGHT = '#0D1138';
const SPARK = '#FFD84A';
const COOL = '#BDD3FF';

const milli = bust('milli', 'idle');
/** Milli, `size` units wide, with the middle of the frame at x, y. Only on the store banner. */
const hero = (x, y, size) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 400})">${milli.art}</g>`;

const line = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const sparks = (at) => at.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${SPARK}"/>`).join('');
/** The mark, its box `size` units wide, with the middle of the box at x, y. */
const mark = (x, y, size) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / M.box})"><path d="${M.path}" ${line} stroke-width="${M.stroke}" stroke="url(#mark)"/>${sparks([M.spark])}</g>`;
/** The name, the same as Wordmark in src/ui/Logo.tsx. */
const word = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="${W.path}" ${line} stroke-width="${W.stroke}" stroke="url(#word)"/><path d="${W.thin.path}" ${line} stroke-width="${W.thin.stroke}" stroke="url(#word)"/>${sparks(W.sparks)}</g>`;

/** Electric blue, lightest behind the spark, with one fine ring of the game around it. */
const backdrop = (w, h, cx, cy, r) => `<rect width="${w}" height="${h}" fill="url(#blue)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="${r * 0.03}"/>`;
/** Night with a light in it, for wide pictures. */
const night = (w, h, cx, cy, r) => `<radialGradient id="light" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="#3F8BFF" stop-opacity=".9"/><stop offset=".45" stop-color="#2A4FC0" stop-opacity=".55"/><stop offset="1" stop-color="${NIGHT}" stop-opacity="0"/></radialGradient><rect width="${w}" height="${h}" fill="${NIGHT}"/><rect width="${w}" height="${h}" fill="url(#light)"/>`;

const lit = (id, h) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${h}"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="${COOL}"/></linearGradient>`;
const DEFS = `${lit('mark', M.box)}${lit('word', W.height)}<radialGradient id="blue" cx=".5" cy=".42" r=".78"><stop offset="0" stop-color="#3C86FF"/><stop offset=".5" stop-color="#2440D6"/><stop offset="1" stop-color="#15155F"/></radialGradient>`;
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>${DEFS}${defs}</defs>
${body}
</svg>
`;

function png(body, [w, h], width, file, defs) {
  writeFileSync(join(ROOT, file), new Resvg(svg(w, h, body, defs), { fitTo: { mode: 'width', value: width } }).render().asPng());
}

const SQUARE = [1024, 1024];
const icon = backdrop(1024, 1024, 512, 448, 344) + mark(512, 512, 656);
if (process.argv.includes('--store')) {
  png(icon, SQUARE, 512, 'docs/store/graphics/icon-512.png');
  // Google cuts the edges in some places, so everything that matters is in the middle.
  png(night(1024, 500, 290, 235, 320) + hero(290, 292, 480) + word(500, 180, 0.98), [1024, 500], 1024, 'docs/store/graphics/feature.png', milli.defs);
  // The feature graphic may not have an alpha channel.
  execFileSync('python3', ['-c', "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[1], optimize=True)", join(ROOT, 'docs/store/graphics/feature.png')]);
  process.exit(0);
}
png(icon, SQUARE, 1024, 'assets/images/icon.png');
// Launchers show the middle two thirds of an adaptive icon, cut to any shape.
png(mark(512, 512, 404), SQUARE, 1024, 'assets/images/android-icon-foreground.png');
png(backdrop(1024, 1024, 512, 473, 212), SQUARE, 1024, 'assets/images/android-icon-background.png');
// The app draws the mark 112 dp wide in the middle of the first frame; this picture is shown 180 dp wide.
png(mark(512, 512, (1024 * 112) / 180), SQUARE, 1024, 'assets/images/splash-icon.png');
const tile = (x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 1024 1024"><clipPath id="tile"><rect width="1024" height="1024" rx="236"/></clipPath><g clip-path="url(#tile)">${icon}</g></svg>`;
png(tile(0, 0, 1024), SQUARE, 196, 'assets/images/favicon.png');

// The master: mark and name on their own night, so they read on a white page and on a dark one.
const logo = `<rect width="1000" height="320" rx="56" fill="${NIGHT}"/>${tile(56, 56, 208)}${word(324, 66, 1.36)}`;
writeFileSync(join(ROOT, 'docs/assets/logo.svg'), svg(1000, 320, logo));
png(logo, [1000, 320], 1600, 'docs/assets/logo.png');

// The README stands on white or on near-black, so this tile carries its own fine edge and is empty around the corners.
const EDGE = 12;
const card = `<linearGradient id="card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B72F2"/><stop offset="1" stop-color="#2338B8"/></linearGradient>
<linearGradient id="edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FB4FF"/><stop offset="1" stop-color="#3E57D6"/></linearGradient>
<rect x="${EDGE / 2}" y="${EDGE / 2}" width="${1024 - EDGE}" height="${1024 - EDGE}" rx="${1024 * 0.22}" fill="url(#card)" stroke="url(#edge)" stroke-width="${EDGE}"/>${mark(512, 512, 640)}`;
writeFileSync(join(ROOT, 'docs/assets/logo-tile.svg'), svg(1024, 1024, card));
png(card, SQUARE, 640, 'docs/assets/logo-tile.png');

// Themed icon: Android keeps only the alpha, so so it is the mark in one colour.
const mono = join(ROOT, 'assets/images/android-icon-monochrome.png');
png(mark(512, 512, 404), SQUARE, 1024, 'assets/images/android-icon-monochrome.png');
execFileSync('python3', ['-c', `import sys
from PIL import Image
i=Image.open(sys.argv[1]).convert('RGBA'); w=Image.new('L',i.size,255)
Image.merge('RGBA',(w,w,w,i.getchannel('A'))).save(sys.argv[1])`, mono]);
console.log('generate-assets: icon, Android layers, splash, favicon and docs/assets/logo written');
