#!/usr/bin/env node
/**
 * Generates every brand asset from the master logo geometry (assets/brand/geometry.json):
 *   assets/brand/*.svg           master SVGs (mark, horizontal logo, banner)
 *   assets/images/icon.png       app icon 1024
 *   assets/images/android-icon-{foreground,background,monochrome}.png
 *   assets/images/splash-icon.png
 *   assets/images/favicon.png
 *   assets/brand/banner.png      README banner
 *
 *   node scripts/generate-assets.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const G = JSON.parse(readFileSync(join(ROOT, 'assets/brand/geometry.json'), 'utf8'));
const C = G.colors;
const { size, center: c, ringRadius: R } = G.mark;

const defs = `
  <linearGradient id="pulse" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${C.cyan}"/>
    <stop offset="0.55" stop-color="${C.violet}"/>
    <stop offset="1" stop-color="${C.gold}"/>
  </linearGradient>
  <linearGradient id="ring" gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="472" y2="472">
    <stop offset="0" stop-color="${C.cyan}" stop-opacity="0.95"/>
    <stop offset="1" stop-color="${C.violet}" stop-opacity="0.75"/>
  </linearGradient>
  <radialGradient id="bg" cx="0.5" cy="0.42" r="0.75">
    <stop offset="0" stop-color="${C.bg1}"/>
    <stop offset="1" stop-color="${C.bg0}"/>
  </radialGradient>
  <radialGradient id="spark" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#FFFFFF"/>
    <stop offset="0.35" stop-color="${C.cyan}"/>
    <stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/>
  </radialGradient>
  <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="10" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>`;

/** The millisecond tick ring. compact = fewer, bolder ticks for small sizes. */
function ticks({ compact = false, color = 'url(#ring)' } = {}) {
  const count = compact ? 12 : 60;
  const out = [];
  for (let i = 0; i < count; i++) {
    if (i === 0) continue; // the gap at 12 o'clock where the spark sits
    const major = compact || i % 5 === 0;
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const len = compact ? 34 : major ? 30 : 14;
    const w = compact ? 20 : major ? 9 : 5;
    const r1 = R - len;
    const x1 = c + Math.cos(a) * r1, y1 = c + Math.sin(a) * r1;
    const x2 = c + Math.cos(a) * R, y2 = c + Math.sin(a) * R;
    out.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${major ? 1 : 0.55}"/>`);
  }
  return out.join('');
}

function spark(color = 'url(#spark)') {
  const y = c - R + 6;
  return `<circle cx="${c}" cy="${y}" r="34" fill="${color}"/><circle cx="${c}" cy="${y}" r="11" fill="#FFFFFF"/>`;
}

function mark({ compact = false, mono = null, glow = true } = {}) {
  const pulseStroke = mono ?? 'url(#pulse)';
  const pw = compact ? G.mark.pulseWidth * 1.35 : G.mark.pulseWidth;
  return `<g ${glow && !mono ? 'filter="url(#glow)"' : ''}>
    ${ticks({ compact, color: mono ?? 'url(#ring)' })}
    ${mono ? `<circle cx="${c}" cy="${c - R + 6}" r="16" fill="${mono}"/>` : spark()}
    <path d="${G.mark.pulse}" fill="none" stroke="${pulseStroke}" stroke-width="${pw}" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function wordmark(color = C.white) {
  return G.wordmark.paths
    .map((d) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${G.wordmark.stroke}" stroke-linecap="round" stroke-linejoin="round"/>`)
    .join('');
}

const svg = (w, h, body, vb = `0 0 ${w} ${h}`) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}"><defs>${defs}</defs>${body}</svg>`;

const out = {
  mark: svg(size, size, mark()),
  markCompact: svg(size, size, mark({ compact: true })),
  logo: svg(1200, 512, `${mark()}<g transform="translate(560 196) scale(1.15)">${wordmark()}</g>`),
  icon: svg(1024, 1024, `<rect width="1024" height="1024" fill="url(#bg)"/><g transform="translate(112 112) scale(1.5625)">${mark({ compact: true })}</g>`),
  adaptiveFg: svg(1024, 1024, `<g transform="translate(272 272) scale(0.9375)">${mark({ compact: true })}</g>`),
  adaptiveBg: svg(1024, 1024, `<rect width="1024" height="1024" fill="url(#bg)"/>`),
  monochrome: svg(1024, 1024, `<g transform="translate(272 272) scale(0.9375)">${mark({ compact: true, mono: '#FFFFFF' })}</g>`),
  splash: svg(1024, 1024, `<g transform="translate(112 112) scale(1.5625)">${mark()}</g>`),
  favicon: svg(512, 512, `<rect width="512" height="512" rx="112" fill="url(#bg)"/><g transform="translate(36 36) scale(0.86)">${mark({ compact: true, glow: false })}</g>`),
  banner: svg(1600, 560, `<rect width="1600" height="560" fill="url(#bg)"/>
    <g transform="translate(120 40) scale(0.94)">${mark()}</g>
    <g transform="translate(700 190) scale(1.35)">${wordmark()}</g>
    <text x="704" y="420" font-family="Verdana, sans-serif" font-size="44" letter-spacing="6" fill="${C.cyan}">50 LEVELS. ONE HUMAN LIMIT.</text>`),
};

function png(svgText, width, file) {
  const r = new Resvg(svgText, { fitTo: { mode: 'width', value: width }, background: 'rgba(0,0,0,0)', font: { loadSystemFonts: true } });
  writeFileSync(join(ROOT, file), r.render().asPng());
}

mkdirSync(join(ROOT, 'assets/images'), { recursive: true });
writeFileSync(join(ROOT, 'assets/brand/millis-mark.svg'), out.mark);
writeFileSync(join(ROOT, 'assets/brand/millis-mark-compact.svg'), out.markCompact);
writeFileSync(join(ROOT, 'assets/brand/millis-logo.svg'), out.logo);
writeFileSync(join(ROOT, 'assets/brand/banner.svg'), out.banner);

png(out.icon, 1024, 'assets/images/icon.png');
png(out.adaptiveFg, 1024, 'assets/images/android-icon-foreground.png');
png(out.adaptiveBg, 1024, 'assets/images/android-icon-background.png');
png(out.monochrome, 1024, 'assets/images/android-icon-monochrome.png');
png(out.splash, 1024, 'assets/images/splash-icon.png');
png(out.favicon, 196, 'assets/images/favicon.png');
png(out.favicon, 48, 'assets/brand/favicon-48.png');
png(out.icon, 48, 'assets/brand/icon-48-preview.png');
png(out.banner, 1600, 'assets/brand/banner.png');
png(out.logo, 1200, 'assets/brand/millis-logo.png');
console.log('generate-assets: wrote SVG masters and PNG icons/splash/favicon/banner');
