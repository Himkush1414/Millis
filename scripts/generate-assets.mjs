#!/usr/bin/env node
/**
 * Draws every brand picture from two masters: the character art (scripts/characters) and the
 * wordmark (assets/brand/geometry.json).
 *   assets/images/icon.png                                  app icon, 1024
 *   assets/images/android-icon-{foreground,background,monochrome}.png
 *   assets/images/splash-icon.png, favicon.png
 *   assets/brand/banner.png                                 README banner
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
const { wordmark: W } = JSON.parse(readFileSync(join(ROOT, 'assets/brand/geometry.json'), 'utf8'));
/** The same as `brand` in src/theme/tokens.ts. */
const NIGHT = '#0D1138';
const LIGHT = '#3F8BFF';
const DOT = '#5EF2FF';

const milli = bust('milli', 'idle');
/** Milli, `size` units wide, with the middle of the frame at x, y. */
const hero = (x, y, size) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 400})">${milli.art}</g>`;

/** Night, a light behind the head and one fine ring of it. */
const backdrop = (w, h, cx, cy, r) => `
  <radialGradient id="light" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r * 1.75}"><stop offset="0" stop-color="${LIGHT}" stop-opacity=".95"/><stop offset=".45" stop-color="#2A4FC0" stop-opacity=".6"/><stop offset="1" stop-color="${NIGHT}" stop-opacity="0"/></radialGradient>
  <rect width="${w}" height="${h}" fill="${NIGHT}"/><rect width="${w}" height="${h}" fill="url(#light)"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#BFEFFF" stroke-opacity=".55" stroke-width="${r * 0.016}"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${DOT}" stroke-opacity=".28" stroke-width="${r * 0.07}" filter="url(#b6)"/>`;

/** The wordmark, the same as Wordmark in src/ui/Logo.tsx. */
function word(x, y, k) {
  const line = `fill="none" stroke-width="${W.stroke}" stroke-linejoin="round"`;
  return `<g transform="translate(${x} ${y}) scale(${k})"><path d="${W.paths.join(' ')}" ${line} stroke="url(#word)"/><path d="${W.dots.join(' ')}" ${line} stroke="${DOT}"/></g>`;
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>${milli.defs}<linearGradient id="word" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${W.height}">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#F2F7FF"/><stop offset="1" stop-color="#A9C4F5"/>
  </linearGradient><clipPath id="tile"><rect width="1024" height="1024" rx="240"/></clipPath></defs>${body}</svg>`;

function png(body, [w, h], width, file) {
  writeFileSync(join(ROOT, file), new Resvg(svg(w, h, body), { fitTo: { mode: 'width', value: width } }).render().asPng());
}

const SQUARE = [1024, 1024];
const icon = backdrop(1024, 1024, 512, 440, 372) + hero(512, 560, 1120);
if (process.argv.includes('--store')) {
  png(icon, SQUARE, 512, 'docs/store/graphics/icon-512.png');
  // Google cuts the edges in some places, so everything that matters is in the middle.
  png(backdrop(1024, 500, 290, 235, 180) + hero(290, 292, 480) + word(516, 196, 0.76), [1024, 500], 1024, 'docs/store/graphics/feature.png');
  // The feature graphic may not have an alpha channel.
  execFileSync('python3', ['-c', "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[1], optimize=True)", join(ROOT, 'docs/store/graphics/feature.png')]);
  process.exit(0);
}
png(icon, SQUARE, 1024, 'assets/images/icon.png');
// Launchers show the middle two thirds of an adaptive icon, cut to any shape.
png(hero(512, 546, 740), SQUARE, 1024, 'assets/images/android-icon-foreground.png');
png(backdrop(1024, 1024, 512, 470, 246), SQUARE, 1024, 'assets/images/android-icon-background.png');
// The app draws Milli 150 dp wide in the middle of the first frame; this picture is shown 180 dp wide.
png(hero(512, 512, (1024 * 150) / 180), SQUARE, 1024, 'assets/images/splash-icon.png');
png(`<g clip-path="url(#tile)">${icon}</g>`, SQUARE, 196, 'assets/images/favicon.png');
png(backdrop(1600, 560, 360, 250, 210) + hero(360, 320, 560) + word(700, 205, 1.3), [1600, 560], 1600, 'assets/brand/banner.png');

// Themed icon: Android keeps only the alpha, so the drawing's light becomes its alpha.
const mono = join(ROOT, 'assets/images/android-icon-monochrome.png');
png(hero(512, 546, 740), SQUARE, 1024, 'assets/images/android-icon-monochrome.png');
execFileSync('python3', ['-c', `import sys
from PIL import Image, ImageChops
i=Image.open(sys.argv[1]).convert('RGBA'); a=i.getchannel('A'); l=i.convert('L').point(lambda v: min(255, int(70+v*1.05)))
w=Image.new('L',i.size,255); Image.merge('RGBA',(w,w,w,ImageChops.multiply(a,l))).save(sys.argv[1])`, mono]);
console.log('generate-assets: icon, Android layers, splash, favicon and banner written');
