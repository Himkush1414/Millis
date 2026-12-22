#!/usr/bin/env node
/**
 * Draws every brand picture from two masters: assets/brand/milli.svg (the hero) and
 * assets/brand/geometry.json (the wordmark).
 *   assets/images/icon.png                                  app icon, 1024
 *   assets/images/android-icon-{foreground,background,monochrome}.png
 *   assets/images/splash-icon.png, favicon.png
 *   assets/brand/banner.png                                 README banner
 *
 *   node scripts/generate-assets.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const { wordmark: W } = JSON.parse(read('assets/brand/geometry.json'));
const milli = read('assets/brand/milli.svg').replace(/^<svg[^>]*>|<\/svg>\s*$/g, '');

/** The app's own idle smile, so the system splash and the first frame of the app are one picture. */
const calm = milli.replace(/<g id="grin"[\s\S]*?<\/g>\s*<\/g>/, '<path transform="translate(100 148)" d="M-13 -1Q1 11 14 -4M11 -7L16 -3" stroke="#14102E" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>');

const INK = '#14102E';
const CORAL = { base: '#FF6B57', ray: '#FF8268', ground: '#E0415C' };

/** The backdrop: rays from behind the hero, and a hill to stand on. */
function backdrop(w, h, cx, cy, horizon) {
  const count = 12;
  const far = w * 1.1;
  const rays = Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + 0.13;
    const at = (angle) => `${(cx + Math.cos(angle) * far).toFixed(1)} ${(cy + Math.sin(angle) * far).toFixed(1)}`;
    return `M${cx} ${cy}L${at(a)}L${at(a + Math.PI / count)}Z`;
  }).join('');
  return `<rect width="${w}" height="${h}" fill="${CORAL.base}"/><path d="${rays}" fill="${CORAL.ray}"/>
    <path d="M0 ${horizon}Q${w / 2} ${horizon - h * 0.14} ${w} ${horizon}V${h}H0Z" fill="${CORAL.ground}"/>`;
}

/** Milli, with (100, 100) of the drawing's own units placed at x, y. */
const hero = (x, y, k, art = milli) => `<g transform="translate(${x - 100 * k} ${y - 100 * k}) scale(${k})">${art}</g>`;

/** Themed icon: one flat colour, with the face cut out. */
const flatHero = (x, y, k) => `
  <mask id="face" maskUnits="userSpaceOnUse" x="-60" y="-60" width="320" height="320"><rect x="-60" y="-60" width="320" height="320" fill="#fff"/>
    <g fill="#000"><ellipse cx="80" cy="112" rx="17" ry="22"/><ellipse cx="120" cy="112" rx="17" ry="22"/>
    <path d="M76 138Q100 144 124 138Q124 168 100 168T76 138Z"/><rect x="50" y="62" width="100" height="10"/></g>
    <circle cx="82" cy="114" r="10" fill="#fff"/><circle cx="122" cy="114" r="10" fill="#fff"/>
  </mask>
  <g transform="translate(${x - 100 * k} ${y - 100 * k}) scale(${k})"><g mask="url(#face)" fill="#fff">
    <path d="M100 60C140 60 164 88 164 124C164 160 138 182 100 182S36 160 36 124C36 88 60 60 100 60Z"/>
    <path d="M78 72L62 34L90 42L86 6L132 -18L116 20L144 18L124 72Z"/>
  </g></g>`;

/** The wordmark as a moulded sign, the same as Wordmark in src/ui/Logo.tsx. */
function sign(x, y, k) {
  const line = `d="${W.paths.join(' ')}" fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <path ${line} stroke="${INK}" stroke-width="${W.stroke + 20}" transform="translate(0 8)"/>
    <path ${line} stroke="${INK}" stroke-width="${W.stroke + 16}"/>
    <path ${line} stroke="url(#word)" stroke-width="${W.stroke + 3}"/></g>`;
}

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs><linearGradient id="word" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${W.height}">
    <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.55" stop-color="#FFF3C9"/><stop offset="1" stop-color="#FFC93C"/>
  </linearGradient><clipPath id="tile"><rect width="1024" height="1024" rx="240"/></clipPath></defs>${body}</svg>`;

const icon = backdrop(1024, 1024, 512, 540, 850) + hero(512, 668, 5);
// Launchers show the middle two thirds of an adaptive icon, cut to any shape.
const FIT = 0.64;

function png(body, [w, h], width, file) {
  const picture = new Resvg(svg(w, h, body), { fitTo: { mode: 'width', value: width } });
  writeFileSync(join(ROOT, file), picture.render().asPng());
}

const SQUARE = [1024, 1024];
png(icon, SQUARE, 1024, 'assets/images/icon.png');
png(hero(512, 512 + 128 * FIT, 5 * FIT), SQUARE, 1024, 'assets/images/android-icon-foreground.png');
png(backdrop(1024, 1024, 512, 530, 740), SQUARE, 1024, 'assets/images/android-icon-background.png');
png(flatHero(512, 562, 2.75), SQUARE, 1024, 'assets/images/android-icon-monochrome.png');
// 561 = the middle of the Character component's box, so Milli does not jump.
png(hero(512, 561, 3.5, calm), SQUARE, 1024, 'assets/images/splash-icon.png');
png(`<g clip-path="url(#tile)">${icon}</g>`, SQUARE, 196, 'assets/images/favicon.png');
png(backdrop(1600, 560, 330, 320, 520) + hero(330, 340, 2.5) + sign(650, 190, 1.55), [1600, 560], 1600, 'assets/brand/banner.png');
console.log('generate-assets: icon, Android layers, splash, favicon and banner written');
