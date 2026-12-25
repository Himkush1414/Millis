/** The four portraits, on a 400-unit frame: hair behind, body, head and hair in front. Light comes from the upper left, each rim in the character's own colour. */
import { blur, lin } from './kit.mjs';
const P = (d, a) => `<path d="${d}" ${a}/>`;
const mirror = (s) => `<g transform="translate(400 0) scale(-1 1)">${s}</g>`;

export const HEAD = {
  milli: 'M200 74C248 74 276 106 277 152C278 186 266 214 245 236C230 252 214 264 200 264C186 264 170 252 155 236C134 214 122 186 123 152C124 106 152 74 200 74Z',
  ohm: 'M200 68C250 68 278 102 279 150C280 184 272 214 254 240C240 260 220 272 200 272C180 272 160 260 146 240C128 214 120 184 121 150C122 102 150 68 200 68Z',
  surge: 'M200 72C250 72 280 104 280 150C280 184 273 210 258 234C246 254 222 268 200 268C178 268 154 254 142 234C127 210 120 184 120 150C120 104 150 72 200 72Z',
  zenith: 'M200 72C246 72 272 104 273 150C274 188 260 218 240 242C226 259 212 270 200 270C188 270 174 259 160 242C140 218 126 188 127 150C128 104 154 72 200 72Z',
};
export const SKIN = {
  milli: { hi: '#F2B48C', mid: '#D98E66', lo: '#9A5240', deep: '#5E2A33', lip: '#A9544B', rim: '#8FF3FF' },
  ohm: { hi: '#A5694A', mid: '#7B4631', lo: '#4A2523', deep: '#28131C', lip: '#6B322D', rim: '#FFC27A' },
  surge: { hi: '#EDBFA0', mid: '#CD9276', lo: '#8A4B45', deep: '#4A1F2C', lip: '#9C4844', rim: '#FF6A4A' },
  zenith: { hi: '#F6D9BE', mid: '#DDB092', lo: '#97685F', deep: '#513449', lip: '#A8635E', rim: '#FFE08A' },
};
const common = (id) => {
  const s = SKIN[id];
  return lin('skin', [[0, s.hi], [0.55, s.mid], [1, s.lo]], 130, 90, 270, 270, true) + lin('neck', [[0, s.deep], [0.45, s.lo], [1, s.deep]], 0, 250, 0, 326, true)
    + blur('b15', 1.5) + blur('b3', 3) + blur('b6', 6) + blur('b10', 10) + blur('b18', 18) + `<clipPath id="head"><path d="${HEAD[id]}"/></clipPath>`;
};
/** Ears, neck and the lit head: form shadow on the far side, cheek and brow planes, rim light. */
const headForm = (id, ear = true) => {
  const s = SKIN[id];
  const e = P('M126 158C112 150 104 162 108 180C111 196 120 206 130 202Z', 'fill="url(#skin)"') + P('M122 166C114 164 112 174 115 184C117 192 122 196 127 195', `fill="none" stroke="${s.deep}" stroke-opacity=".45" stroke-width="3" stroke-linecap="round"`);
  return `${ear ? e + mirror(e) : ''}${P(HEAD[id], 'fill="url(#skin)"')}
  <g clip-path="url(#head)">
    <ellipse cx="292" cy="190" rx="52" ry="110" fill="${s.deep}" opacity=".55" filter="url(#b18)"/>
    <ellipse cx="200" cy="282" rx="80" ry="26" fill="${s.deep}" opacity=".5" filter="url(#b10)"/>
    <ellipse cx="164" cy="166" rx="30" ry="15" fill="${s.deep}" opacity=".32" filter="url(#b6)"/>
    <ellipse cx="236" cy="166" rx="30" ry="15" fill="${s.deep}" opacity=".36" filter="url(#b6)"/>
    <ellipse cx="156" cy="206" rx="22" ry="13" fill="${s.hi}" opacity=".5" filter="url(#b6)"/>
    <path d="M132 196C140 222 154 240 172 252C158 250 140 234 128 206Z" fill="${s.deep}" opacity=".30" filter="url(#b6)"/><path d="M268 192C262 220 248 242 226 256C246 250 264 230 274 200Z" fill="${s.deep}" opacity=".42" filter="url(#b6)"/><ellipse cx="246" cy="202" rx="15" ry="8" fill="${s.hi}" opacity=".34" filter="url(#b6)"/><ellipse cx="184" cy="122" rx="38" ry="22" fill="#FFFFFF" opacity=".16" filter="url(#b10)"/>
    ${P(HEAD[id], `fill="none" stroke="${s.rim}" stroke-width="9" opacity=".85" filter="url(#b3)" stroke-dasharray="0 60 210 1000"`)}
  </g>`;
};
/** Nose: a lit bridge, a soft far side, two small nostrils and a light on the tip. No outline. */
export const nose = (id, w = 1) => {
  const k = SKIN[id], n = 7.5 + 1.6 * w;
  return `<path d="M204 168C209 188 ${210 + 2 * w} 200 ${206 + n} 211C206 216 200 216 198 214Z" fill="${k.deep}" opacity=".34" filter="url(#b3)"/>
  <path d="M197 172L195.5 203" stroke="#FFFFFF" stroke-opacity=".30" stroke-width="5.5" stroke-linecap="round" filter="url(#b3)"/>
  <ellipse cx="197.5" cy="207" rx="5" ry="3.4" fill="#FFFFFF" opacity=".34" filter="url(#b15)"/>
  <path d="M${200 - n} 212.5C${200 - n + 2.5} 209.6 ${200 - 3.4} 211 ${200 - 2.4} 214C${200 - 5} 215.4 ${200 - n + 2} 215 ${200 - n} 212.5Z" fill="${k.deep}" opacity=".72"/>
  <path d="M${200 + n} 212.5C${200 + n - 2.5} 209.6 ${200 + 3.4} 211 ${200 + 2.4} 214C${200 + 5} 215.4 ${200 + n - 2} 215 ${200 + n} 212.5Z" fill="${k.deep}" opacity=".78"/>
  <path d="M${200 - n - 2.5} 207C${200 - n - 4} 211 ${200 - n - 2} 214.5 ${200 - n + 1} 215" fill="none" stroke="${k.deep}" stroke-opacity=".3" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M${200 + n + 2.5} 207C${200 + n + 4} 211 ${200 + n + 2} 214.5 ${200 + n - 1} 215" fill="none" stroke="${k.deep}" stroke-opacity=".42" stroke-width="1.8" stroke-linecap="round"/>`;
};
const softShadow = (d) => P(d, 'fill="#0A0820" opacity=".45" filter="url(#b6)"');


/** A tapered lock of hair along a cubic: widest a third of the way, then to a point. */
const lock = (x0, y0, x1, y1, x2, y2, x3, y3, w, fill, a = '') => {
  const L = [], R = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, u = 1 - t;
    const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
    const dx = 3 * (u * u * (x1 - x0) + 2 * u * t * (x2 - x1) + t * t * (x3 - x2)), dy = 3 * (u * u * (y1 - y0) + 2 * u * t * (y2 - y1) + t * t * (y3 - y2));
    const n = Math.hypot(dx, dy) || 1, k = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.95)), 0.8) * (1 - 0.35 * t);
    L.push([x - (dy / n) * k, y + (dx / n) * k]); R.push([x + (dy / n) * k, y - (dx / n) * k]);
  }
  const f = (p) => p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L');
  return `<path d="M${f(L)}L${f(R.reverse())}Z" fill="${fill}" ${a}/>`;
};
const strand = (d, c = '#FFFFFF', o = 0.4, w = 2) => P(d, `fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"`);
/** The body, with the light catching its far edge from inside the shape. */
const lit = (id, d, fill, rim, w = 9) => `<clipPath id="cb${id}"><path d="${d}"/></clipPath>${P(d, `fill="${fill}"`)}<g clip-path="url(#cb${id})">${P(d, `fill="none" stroke="${rim}" stroke-width="${w}" opacity=".9" filter="url(#b3)" stroke-dasharray="0 250 900 900"`)}<ellipse cx="120" cy="330" rx="70" ry="26" fill="#FFFFFF" opacity=".10" filter="url(#b10)"/></g>`;
const neckOf = (id, w, top = 236) => P(`M${200 - w} ${top}C${200 - w} 270 ${200 - w - 1} 288 ${200 - w - 7} 306C${200 - w} 330 ${200 + w} 330 ${200 + w + 7} 306C${200 + w + 1} 288 ${200 + w} 270 ${200 + w} ${top}Z`, 'fill="url(#neck)"')
  + P(`M${200 + w * 0.35} 270C${200 + w * 0.3} 290 ${200 + w * 0.15} 304 204 316`, `fill="none" stroke="${SKIN[id].deep}" stroke-opacity=".35" stroke-width="5" filter="url(#b3)"`);

export const DRAW = {
  milli: () => {
    const defs = common('milli') + lin('hair', [[0, '#F2FEFF'], [0.4, '#8FE3F5'], [1, '#2A7DB4']], 130, 30, 262, 180, true) + lin('hair2', [[0, '#C8F4FB'], [0.6, '#56B9DB'], [1, '#1D5C92']], 150, 20, 270, 170, true) + lin('hairD', [[0, '#2C7FAF'], [1, '#0F3158']], 0, 60, 0, 220, true)
      + lin('coat', [[0, '#31457F'], [1, '#111838']], 80, 290, 270, 400, true) + lin('coatIn', [[0, '#080D24'], [1, '#1B2858']], 0, 290, 0, 390, true) + lin('line', [[0, '#7DF6FF'], [1, '#1F7DFF']], 0, 290, 0, 400, true);
    const back = P('M120 182C104 128 126 64 198 56C264 52 298 100 284 176C282 198 276 208 270 216L262 150H138L132 216C126 208 122 194 120 182Z', 'fill="url(#hairD)"');
    const coat = 'M52 440C52 348 98 322 158 306C176 318 224 318 242 306C302 322 342 348 348 440Z';
    const body = P('M146 330C146 292 160 280 200 280C240 280 254 292 254 330V360H146Z', 'fill="#0A1030"') + neckOf('milli', 41) + P('M158 258C176 284 224 284 242 258L248 306H152Z', 'fill="#3A1626" opacity=".55" filter="url(#b6)"')
      // Shoulders as wide as the head needs, and the collar close under the chin.
      + '<g transform="translate(-28 -17) scale(1.14 1)">' + lit('m', coat, 'url(#coat)', '#5EF2FF')
      + P('M160 300C160 332 180 352 200 372C220 352 240 332 240 300C228 318 172 318 160 300Z', 'fill="url(#coatIn)"')
      + P('M162 286C144 296 140 316 150 334C160 352 184 372 196 400H142C130 372 124 340 134 312C140 298 150 290 162 286Z', 'fill="url(#coat)"') + P('M238 286C256 296 260 316 250 334C240 352 216 372 204 400H258C270 372 276 340 266 312C260 298 250 290 238 286Z', 'fill="#1A2550"')
      + P('M162 286C144 296 140 316 150 334C160 352 184 372 196 400', 'fill="none" stroke="url(#line)" stroke-width="3"') + P('M238 286C256 296 260 316 250 334C240 352 216 372 204 400', 'fill="none" stroke="#2E8BFF" stroke-width="2.2" opacity=".85"')
      + P('M84 340L112 352M80 350L108 362', 'stroke="#7DF6FF" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"') + '</g>';
    const front = softShadow('M126 160C134 132 160 118 200 120C240 118 264 130 274 160C268 122 240 100 198 100C154 100 132 124 126 160Z')
      + P('M118 172C106 118 130 72 170 60C210 44 262 58 280 100C290 124 288 150 282 172C280 150 272 134 262 124C244 112 226 108 210 108C184 124 156 128 140 130C128 140 122 154 118 172Z', 'fill="url(#hair2)"')
      + lock(252, 96, 214, 58, 170, 60, 128, 136, 24, 'url(#hair)') + lock(262, 100, 236, 60, 190, 70, 158, 134, 22, 'url(#hair)') + lock(268, 108, 250, 74, 214, 80, 196, 128, 18, 'url(#hair2)')
      + lock(146, 80, 170, 34, 214, 14, 262, 30, 17, 'url(#hair)') + lock(160, 84, 196, 46, 236, 40, 276, 62, 15, 'url(#hair2)') + lock(178, 84, 214, 60, 254, 66, 286, 96, 14, 'url(#hair2)')
      + lock(256, 104, 268, 122, 274, 140, 272, 172, 9, '#3C93BE') + lock(134, 108, 124, 130, 122, 150, 124, 182, 9, 'url(#hair)')
      + strand('M150 100C172 70 206 58 238 74M172 108C190 84 214 74 246 86M160 64C184 40 214 28 244 30', '#FFFFFF', 0.55, 2) + strand('M200 122C206 104 224 92 250 96', '#0F3158', 0.25, 2.5);
    return { defs, back, body, head: headForm('milli') + nose('milli', 0), front };
  },
  ohm: () => {
    const defs = common('ohm') + lin('hair', [[0, '#FBFCFD'], [0.5, '#AEB7C6'], [1, '#4B5468']], 130, 50, 280, 170, true) + lin('beard', [[0, '#A7B0C0'], [0.45, '#DDE2E9'], [1, '#667085']], 130, 200, 260, 286, true)
      + lin('coat', [[0, '#2A8078'], [1, '#08262F']], 70, 290, 280, 400, true) + lin('knit', [[0, '#141B28'], [0.45, '#465268'], [1, '#141B28']], 146, 0, 254, 0, true);
    const coat = 'M42 440C42 346 94 318 156 302C178 316 222 316 244 302C306 318 352 346 358 440Z';
    const body = neckOf('ohm', 37) + lit('o', coat, 'url(#coat)', '#FFC27A')
      + P('M152 282C166 304 234 304 248 282C254 300 256 322 252 344C230 362 170 362 148 344C144 322 146 300 152 282Z', 'fill="url(#knit)"') + P('M152 282C166 304 234 304 248 282', 'fill="none" stroke="#6B7890" stroke-width="2"') + P('M150 296C168 316 232 316 250 296M148 310C166 332 234 332 252 310M148 326C168 346 232 346 252 326', 'fill="none" stroke="#0A0E16" stroke-opacity=".45" stroke-width="2.2"')
      + P('M144 298C124 326 144 372 190 400H124C112 366 112 332 126 308Z', 'fill="url(#coat)"') + P('M256 298C276 326 256 372 210 400H276C288 366 288 332 274 308Z', 'fill="#0F3E44"')
      + P('M144 298C124 326 144 372 190 400', 'fill="none" stroke="#FFC27A" stroke-width="2.4" opacity=".9"') + P('M256 298C276 326 256 372 210 400', 'fill="none" stroke="#FFB86A" stroke-width="1.8" opacity=".6"');
    const front = P('M122 190C124 236 146 278 200 283C254 278 276 236 278 190C274 208 262 220 248 216C238 206 220 205 200 211C180 205 162 206 152 216C138 220 126 208 122 190Z', 'fill="url(#beard)"')
      + P('M200 207C186 200 166 206 156 220C172 224 188 226 200 221C212 226 228 224 244 220C234 206 214 200 200 207Z', 'fill="#E4E8EE"') + P('M200 207C186 200 166 206 156 220C172 224 188 226 200 221', 'fill="none" stroke="#6B7488" stroke-opacity=".35" stroke-width="2"')
      + strand('M136 222C142 252 170 272 198 275M148 232C156 254 178 266 200 268M264 222C258 252 230 272 204 275', '#FFFFFF', 0.4, 2)
      + P('M116 168C106 112 136 58 200 56C264 58 294 112 284 168C281 150 276 138 270 130C264 104 238 92 200 94C162 92 136 104 130 130C124 138 119 150 116 168Z', 'fill="url(#hair)"')
      + strand('M130 122C136 94 160 76 192 70M144 110C156 88 178 78 208 74M264 116C256 92 238 80 216 74M126 144C126 130 128 122 132 114', '#FFFFFF', 0.6, 2.2);
    return { defs, back: '', body, head: headForm('ohm') + nose('ohm', 1.6), front };
  },
  surge: () => {
    const defs = common('surge') + lin('hair', [[0, '#FFC08A'], [0.35, '#F4483A'], [1, '#6A1026']], 150, 10, 270, 140, true) + lin('hair2', [[0, '#F0563F'], [1, '#4E0A20']], 150, 30, 270, 150, true)
      + lin('steel', [[0, '#6A6478'], [0.4, '#2E2A3A'], [1, '#100D18']], 70, 280, 290, 400, true) + lin('gorget', [[0, '#3E3A4C'], [1, '#15121E']], 130, 280, 270, 380, true);
    const coat = 'M28 440C28 346 88 316 154 300C178 314 222 314 246 300C312 316 366 346 372 440Z';
    const body = P('M130 330C126 296 150 280 200 280C250 280 274 296 270 330V360H130Z', 'fill="#0E0B16"') + neckOf('surge', 42) + P('M152 262C172 288 228 288 248 262L254 306H146Z', 'fill="#2A0C1C" opacity=".5" filter="url(#b6)"') + lit('s', coat, 'url(#steel)', '#FF6A4A', 11)
      + P('M64 344C84 330 104 322 124 318L116 400H46C48 376 52 356 64 344Z', 'fill="#4A4559"') + P('M64 344C84 330 104 322 124 318', 'fill="none" stroke="#BDB7D0" stroke-width="2.4"') + P('M60 366C80 354 100 346 120 342', 'fill="none" stroke="#14111E" stroke-opacity=".7" stroke-width="3"')
      + P('M336 344C316 330 296 322 276 318L284 400H354C352 376 348 356 336 344Z', 'fill="#1C1826" opacity=".85"')
      + P('M136 284C150 314 174 328 200 332C226 328 250 314 264 284L282 306C272 346 240 372 200 378C160 372 128 346 118 306Z', 'fill="url(#gorget)"') + P('M136 284C150 314 174 328 200 332C226 328 250 314 264 284', 'fill="none" stroke="#A49DB8" stroke-width="2.6"')
      + P('M124 314C136 348 164 370 200 376C236 370 264 348 276 314', 'fill="none" stroke="#FF5A3C" stroke-width="9" opacity=".55" filter="url(#b3)"') + P('M124 314C136 348 164 370 200 376C236 370 264 348 276 314', 'fill="none" stroke="#FF8A5C" stroke-width="2.6"');
    const fade = `<g clip-path="url(#head)"><path d="M118 100C124 140 128 168 121 202M282 100C276 140 272 168 279 202" stroke="#241019" stroke-width="22" opacity=".8" filter="url(#b3)" fill="none"/>${P('M110 60H290V112C262 96 236 92 200 92C164 92 138 96 110 112Z', 'fill="#241019" opacity=".7" filter="url(#b6)"')}</g>`;
    const front = fade + softShadow('M138 140C156 124 178 122 202 122C228 122 246 126 264 140C256 104 234 92 200 92C166 92 146 106 138 140Z')
      + P('M136 134C126 92 148 52 194 46C240 42 272 66 270 104C270 116 268 126 264 134C250 118 226 112 202 113C176 113 152 118 136 134Z', 'fill="url(#hair2)"')
      + lock(264, 130, 262, 100, 274, 82, 296, 84, 12, '#8E1C2E') + lock(246, 122, 246, 88, 262, 62, 292, 56, 15, 'url(#hair2)') + lock(224, 118, 220, 80, 240, 46, 282, 34, 17, 'url(#hair)')
      + lock(200, 118, 190, 76, 212, 34, 262, 18, 19, 'url(#hair)') + lock(176, 121, 162, 80, 182, 36, 236, 14, 19, 'url(#hair)') + lock(154, 128, 138, 88, 154, 48, 204, 26, 17, 'url(#hair)') + lock(140, 134, 130, 112, 134, 86, 152, 66, 10, 'url(#hair)')
      + strand('M150 118C142 88 156 58 188 38M172 112C162 78 180 46 218 24M196 110C190 76 212 44 248 28M220 112C220 84 238 58 268 44', '#FFE6CC', 0.5, 1.8) + strand('M162 124C152 96 158 70 176 52M186 118C178 90 190 60 214 42M210 118C208 92 224 66 250 52', '#6A1026', 0.4, 2.2)
      + P('M239 147L246 158M243 145L250 156', 'stroke="#F0C4AC" stroke-width="2.6" stroke-linecap="round"');
    return { defs, back: '', body, head: headForm('surge') + nose('surge', 1.2), front };
  },
  zenith: () => {
    const defs = common('zenith') + lin('hair', [[0, '#FFFFFF'], [0.35, '#E3DEF6'], [1, '#7263B4']], 110, 50, 300, 330, true) + lin('hairB', [[0, '#9A8BD2'], [1, '#231850']], 0, 80, 0, 400, true)
      + lin('robe', [[0, '#5544AC'], [1, '#120B34']], 70, 290, 290, 400, true) + lin('gold', [[0, '#FFF6D2'], [0.5, '#F2BE4A'], [1, '#9A5E1C']], 120, 0, 280, 0, true);
    const back = P('M108 172C94 94 140 50 200 48C260 50 306 94 292 172C298 236 318 312 344 400H56C82 312 102 236 108 172Z', 'fill="url(#hairB)"')
      + strand('M96 250C88 300 76 350 62 396M112 262C106 310 96 356 86 398M304 250C312 300 324 350 338 396M288 262C294 310 304 356 314 398', '#C9BEF0', 0.28, 2.4);
    const robe = 'M66 440C66 352 112 324 164 308C182 320 218 320 236 308C288 324 328 352 334 440Z';
    const body = P('M152 330C150 300 164 286 200 286C236 286 250 300 248 330V360H152Z', 'fill="#120B34"') + neckOf('zenith', 29, 240) + P('M170 264C184 286 216 286 230 264V306H170Z', 'fill="#3A1F44" opacity=".5" filter="url(#b6)"') + lit('z', robe, 'url(#robe)', '#FFE08A')
      + P('M154 294C164 300 170 306 174 316C182 346 192 374 200 400C208 374 218 346 226 316C230 306 236 300 246 294C262 330 244 372 226 400H174C156 372 138 330 154 294Z', 'fill="#1A1148"')
      + P('M154 294C164 300 170 306 174 316C182 346 192 374 200 400C208 374 218 346 226 316C230 306 236 300 246 294', 'fill="none" stroke="url(#gold)" stroke-width="3.4"') + P('M154 294C138 330 156 372 174 400M246 294C262 330 244 372 226 400', 'fill="none" stroke="url(#gold)" stroke-width="2" opacity=".75"');
    const front = softShadow('M130 176C132 130 160 106 200 102C240 106 268 130 270 176C268 118 238 90 200 90C162 90 132 118 130 176Z')
      + P('M200 80C168 90 140 114 131 158C127 208 124 262 110 318C106 334 100 352 90 368C84 318 96 238 106 164C110 98 148 50 200 48C252 50 290 98 294 164C304 238 316 318 310 368C300 352 294 334 290 318C276 262 273 208 269 158C260 114 232 90 200 80Z', 'fill="url(#hair)"')
      + lock(136, 150, 126, 200, 130, 256, 106, 334, 9, 'url(#hair)') + lock(264, 150, 274, 200, 270, 256, 294, 334, 9, '#B9ADE4')
      + strand('M196 58C152 68 124 108 118 166C112 226 110 280 98 340M186 66C154 82 134 118 128 170C124 214 122 256 112 300M204 58C248 68 276 108 282 166C288 226 290 280 302 340M216 68C246 84 264 118 270 168', '#FFFFFF', 0.6, 1.9)
      + P('M142 132C162 118 182 112 200 124C218 112 238 118 258 132', 'fill="none" stroke="url(#gold)" stroke-width="3.6" stroke-linecap="round"') + P('M200 112L208 126L200 143L192 126Z', 'fill="#D8C8FF" stroke="url(#gold)" stroke-width="2"') + P('M200 112L204 126L200 143L198 126Z', 'fill="#FFFFFF" opacity=".7"');
    return { defs, back, body, head: headForm('zenith', false) + nose('zenith', 0.2), front };
  },
};
