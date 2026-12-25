#!/usr/bin/env node
/**
 * Paints the cast (scripts/characters/) and bakes it into pictures for the app:
 *   assets/cast/<id>/body.webp             shoulders, neck and the hair behind
 *   assets/cast/<id>/head.webp             head and hair, without a face
 *   assets/cast/<id>/<expression>.webp     eyes, brows, mouth (only the part of the frame in FACE)
 *   assets/cast/<id>/<expression>-shut.webp   the same with the lids closed, for the blink
 *   assets/cast/<id>/body-rim.webp, head-rim.webp   the light along the far edge, in white: the app
 *                                          tints it with the colour of the chapter behind them
 *   assets/cast/<id>/portrait.webp         the whole idle bust, for small sizes
 *   src/characters/pictures.ts             the list of them
 *
 * Layers, so the head can move a little on its own and the face can change without redrawing the rest.
 * WebP comes from Pillow (python3 with PIL): the pictures are a tenth of the PNG size.
 *
 *   node scripts/generate-characters.mjs            all of it
 *   node scripts/generate-characters.mjs sheet out.png   every expression on one page, for review
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';
import { DRAW, SKIN } from './characters/cast.mjs';
import { face } from './characters/face.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../assets/cast');
const CAST = ['milli', 'ohm', 'surge', 'zenith'];
const EXPRESSIONS = ['idle', 'cheer', 'wow', 'hype', 'sad', 'determined'];
/** The face's part of the 400-unit frame. src/characters/Character.tsx uses the same numbers. */
export const FACE = { x: 116, y: 118, w: 168, h: 150 };
const PX = 2.25; // 900 px for the whole frame: sharp at 300 dp on a 3x phone

const RIM = `
import sys
from PIL import Image, ImageChops, ImageFilter
W = 640
def edge(a, dx, dy, soft):
    moved = ImageChops.offset(a, -dx, dy)
    return ImageChops.multiply(ImageChops.subtract(a, moved).filter(ImageFilter.GaussianBlur(soft)), a)
for d in sys.argv[1:]:
    for part in ('body', 'head'):
        a = Image.open(d + '/' + part + '.webp').convert('RGBA').getchannel('A').resize((W, W), Image.LANCZOS)
        rim = ImageChops.lighter(edge(a, 5, 2, 1.6), edge(a, 16, 6, 6).point(lambda v: int(v * 0.5)))
        out = Image.new('RGBA', (W, W), (255, 255, 255, 0))
        out.putalpha(rim)
        out.save(d + '/' + part + '-rim.webp', 'WEBP', quality=80, alpha_quality=90, method=6)
`;

/** The bust melts away at the bottom, so it never looks cut off. */
const FADE = `<linearGradient id="fade" x1="0" y1="318" x2="0" y2="396" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="melt" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="400"><rect width="400" height="400" fill="url(#fade)"/></mask>`;
const svg = (defs, art, { x, y, w, h } = { x: 0, y: 0, w: 400, h: 400 }, bg = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}"><defs>${FADE}${defs}</defs>${bg}${art}</svg>`;
const melt = (art) => `<g mask="url(#melt)">${art}</g>`;
const png = (source, width) => new Resvg(source, { fitTo: { mode: 'width', value: Math.round(width) } }).render().asPng();

/** The whole bust. `back` and `head` are drawn separately so the app can move them separately. */
export function layers(id, expression = 'idle', shut = false) {
  const d = DRAW[id]();
  const f = face(id, expression, SKIN[id], shut);
  return { defs: d.defs + f.defs, body: melt(d.back + d.body), head: melt(d.head + d.front), face: f.svg };
}
export function bust(id, expression = 'idle') {
  const l = layers(id, expression);
  return { defs: FADE + l.defs, art: l.body + l.head + l.face };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tmp = mkdtempSync(join(tmpdir(), 'millis-cast-'));
  const jobs = [];
  const add = (name, picture) => {
    const from = join(tmp, `${jobs.length}.png`);
    writeFileSync(from, picture);
    jobs.push([from, name]);
  };
  if (process.argv[2] === 'sheet') {
    const cell = 330;
    CAST.forEach((id) => EXPRESSIONS.forEach((e) => { const l = layers(id, e); add(`${id}-${e}`, png(svg(l.defs, l.body + l.head + l.face, undefined, '<rect width="400" height="400" fill="#1B1D4A"/>'), cell)); }));
    execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\nf=sys.argv[2:]\nS=Image.new('RGB',(${cell}*6,${cell}*4))\nfor i,p in enumerate(f): S.paste(Image.open(p).convert('RGB'),((i%6)*${cell},(i//6)*${cell}))\nS.save(sys.argv[1])`, process.argv[3], ...jobs.map((j) => j[0])]);
  } else {
    for (const id of CAST) {
      mkdirSync(join(OUT, id), { recursive: true });
      const l = layers(id);
      add(join(OUT, id, 'body.webp'), png(svg(l.defs, l.body), 400 * PX));
      add(join(OUT, id, 'head.webp'), png(svg(l.defs, l.head), 400 * PX));
      add(join(OUT, id, 'portrait.webp'), png(svg(l.defs, l.body + l.head + l.face), 300));
      for (const e of EXPRESSIONS) for (const shut of [false, true]) {
        const x = layers(id, e, shut);
        add(join(OUT, id, `${e}${shut ? '-shut' : ''}.webp`), png(svg(x.defs, x.face, FACE), FACE.w * PX));
      }
    }
    execFileSync('python3', ['-c', "import sys\nfrom PIL import Image\na=sys.argv[1:]\nfor p,o in zip(a[::2],a[1::2]): Image.open(p).save(o,'WEBP',quality=93,alpha_quality=95,method=6)", ...jobs.flat()]);
    // The edge light: the part of the shape that its own copy, moved toward the key light, leaves bare.
    execFileSync('python3', ['-c', RIM, ...CAST.map((id) => join(OUT, id))]);
    const list = CAST.map((id) => `  ${id}: {\n    body: require('../../assets/cast/${id}/body.webp'), head: require('../../assets/cast/${id}/head.webp'),\n    bodyRim: require('../../assets/cast/${id}/body-rim.webp'), headRim: require('../../assets/cast/${id}/head-rim.webp'), portrait: require('../../assets/cast/${id}/portrait.webp'),\n    face: { ${EXPRESSIONS.map((e) => `${e}: require('../../assets/cast/${id}/${e}.webp')`).join(', ')} },\n    shut: { ${EXPRESSIONS.map((e) => `${e}: require('../../assets/cast/${id}/${e}-shut.webp')`).join(', ')} },\n  },`).join('\n');
    writeFileSync(join(OUT, '../../src/characters/pictures.ts'), `// Written by scripts/generate-characters.mjs. Do not edit.\n/** The face's part of the picture, as fractions of its size. */\nexport const FACE = { x: ${FACE.x / 400}, y: ${FACE.y / 400}, w: ${FACE.w / 400}, h: ${FACE.h / 400} } as const;\n\nexport const PICTURES = {\n${list}\n} as const;\n`);
    console.log(`${jobs.length} pictures`);
  }
  rmSync(tmp, { recursive: true, force: true });
}
