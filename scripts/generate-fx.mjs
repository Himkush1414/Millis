#!/usr/bin/env node
/**
 * Draws the three soft-light pictures the app tints and fades (src/fx/Light.tsx):
 *   assets/fx/glow.png      a round bloom
 *   assets/fx/halo.png      a thin ring of light
 *   assets/fx/vignette.png  light at the edges, nothing in the middle
 * White with alpha, so `tintColor` gives any colour. Why pictures and not Skia: docs/DECISIONS.md §26.
 *
 *   node scripts/generate-fx.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../assets/fx');
/** Many stops, so the falloff is smooth and shows no bands. `fall` maps 0 (inside) to 1 (edge) to opacity. */
const stops = (fall, n = 24) => Array.from({ length: n + 1 }, (_, i) => `<stop offset="${(i / n).toFixed(4)}" stop-color="#fff" stop-opacity="${Math.max(0, fall(i / n)).toFixed(4)}"/>`).join('');
const radial = (size, fall, r = 0.5) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><defs><radialGradient id="g" cx=".5" cy=".5" r="${r}">${stops(fall)}</radialGradient></defs><rect width="${size}" height="${size}" fill="url(#g)"/></svg>`;

const near = (x, at, width) => Math.exp(-(((x - at) / width) ** 2));
const PICTURES = {
  glow: radial(192, (x) => (1 - x) ** 2.4),
  halo: radial(256, (x) => 0.95 * near(x, 0.86, 0.02) + 0.3 * near(x, 0.86, 0.08), 0.5),
  vignette: radial(320, (x) => Math.max(0, (x - 0.42) / 0.58) ** 2.1, 0.74),
};

mkdirSync(OUT, { recursive: true });
for (const [name, svg] of Object.entries(PICTURES)) {
  const png = new Resvg(svg).render().asPng();
  writeFileSync(join(OUT, `${name}.png`), png);
  console.log(`${name}.png ${(png.length / 1024).toFixed(1)} KB`);
}
