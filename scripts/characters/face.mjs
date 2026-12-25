/** Live face: brows, eyes, mouth. All numbers, so the app can draw it too. */
export const EYES = {
  milli: { x: 35, y: 176, w: 40, h: 23, tilt: 2, iris: ['#0E4E86', '#39D0F2'], brow: '#2F6F95', bw: 7, by: -26, lash: '#1A1430' },
  ohm: { x: 34, y: 172, w: 36, h: 17, tilt: -1, iris: ['#4A2A12', '#C98A3E'], brow: '#C9CFDA', bw: 9, by: -22, lash: '#150A12' },
  surge: { x: 36, y: 172, w: 40, h: 17, tilt: 5, iris: ['#7A1420', '#FF8A4A'], brow: '#3A101E', bw: 9, by: -20, lash: '#1A0814' },
  zenith: { x: 34, y: 176, w: 40, h: 18, tilt: 4, iris: ['#8A5410', '#FFD45E'], brow: '#8C80B8', bw: 5.5, by: -25, lash: '#231A3C' },
};
/** open: lid opening. low: lower lid pushed up by a smile. by: brow height. bt: brow angle (+ is stern). */
export const LOOK = {
  idle: { open: 0.86, low: 0, by: 0, bt: 0 },
  cheer: { open: 0.74, low: 0.42, by: -4, bt: -3 },
  wow: { open: 1.16, low: 0, by: -9, bt: -3 },
  hype: { open: 0.72, low: 0.26, by: -1, bt: 6 },
  sad: { open: 0.66, low: 0, by: -2, bt: -10 },
  determined: { open: 0.68, low: 0.14, by: 4, bt: 9 },
};
/** Lips: `up` and `low` are the outer edges, `d` is the line where they meet, `open` is the gap between them. */
export const MOUTH = {
  idle: { d: 'M180 234.6C189 239.6 196 238 200 239C204 238 212 239.4 220.5 233.6', up: 231, low: 247.5 },
  cheer: { d: 'M175 232.5C188 238 212 238 225 232.5', open: 'M178 233.5C188 238 212 238 222 233.5C216 250 184 250 178 233.5Z', teeth: 'M181 234.8C190 238.4 210 238.4 219 234.8L216.5 240.5C206 243 194 243 183.5 240.5Z', up: 229.5, low: 254 },
  wow: { d: 'M191 233C196 230.5 204 230.5 209 233', open: 'M190.5 236.5C191 229.5 209 229.5 209.5 236.5C210 247.5 190 247.5 190.5 236.5Z', up: 227, low: 251 },
  hype: { d: 'M177 234.5C188 238.5 212 237 226 229.5', open: 'M180 235.6C190 239 212 237.6 223 231C220 254 188 255 180 235.6Z', teeth: 'M183 236.9C192 239.4 211 238.2 220 233L218 239.6C208 243.6 194 244.2 185.6 242Z', up: 229, low: 257 },
  sad: { d: 'M184 240C192 236 197 237 200 237.6C203 237 208 236 216 240', up: 231.5, low: 246 },
  determined: { d: 'M181 237C190 236 196 236.4 200 237C204 236.4 210 236 219 237', up: 231, low: 245 },
};
export function face(id, expr, skin, shut = false) {
  const e = EYES[id], l = LOOK[expr], m = MOUTH[expr];
  const brow = (s, cx, w, by) => {
    const bi = l.bt * 0.9, bo = -l.bt * 0.35 - e.tilt * 0.5;
    return `<path d="M${cx - s * (w - 1)} ${by + bi + e.bw * 0.5}C${cx - s * w * 0.3} ${by + bi * 0.4 - e.bw * 0.7} ${cx + s * w * 0.5} ${by + bo - e.bw * 0.6} ${cx + s * (w + 6)} ${by + bo + 6}C${cx + s * w * 0.5} ${by + bo + e.bw * 0.25} ${cx - s * w * 0.2} ${by + bi * 0.4 + e.bw * 0.55} ${cx - s * (w - 1)} ${by + bi + e.bw * 0.5 + 2}Z" fill="${e.brow}" stroke="${e.brow}" stroke-width="${e.bw * 0.28}" stroke-linejoin="round"/>`;
  };
  const lid = (s) => {
    const cx = 200 + s * e.x, w = e.w / 2, y = e.y + 3, by = e.y + e.by + l.by + 1;
    return `<path d="M${cx - s * w} ${y - 1}C${cx - s * w * 0.4} ${y + 5} ${cx + s * w * 0.5} ${y + 4.5} ${cx + s * (w + 2)} ${y - 2 - e.tilt * 0.5}" fill="none" stroke="${e.lash}" stroke-width="3.4" stroke-linecap="round"/>${brow(s, cx, w, by)}`;
  };
  const eye = (side) => {
    if (shut) return lid(side);
    const s = side, cx = 200 + s * e.x, w = e.w / 2, h = e.h * l.open, up = h * 0.62, dn = h * 0.42 * (1 - l.low * 1.5);
    const inx = cx - s * w, outx = cx + s * w, iy = e.y + 1.5, oy = e.y - e.tilt;
    const top = `C${cx - s * w * 0.5} ${e.y - up * 1.35} ${cx + s * w * 0.45} ${e.y - up * 1.4 - e.tilt * 0.4} ${outx} ${oy}`;
    const bot = `C${cx + s * w * 0.5} ${e.y + dn * 1.35} ${cx - s * w * 0.4} ${e.y + dn * 1.4} ${inx} ${iy}`;
    const id2 = `ec${s > 0 ? 1 : 0}`, r = e.h * 0.56, iyc = e.y - 1.5;
    const by = e.y + e.by + l.by;
    return `<clipPath id="${id2}"><path d="M${inx} ${iy}${top}${bot}Z"/></clipPath>
    <path d="M${inx} ${iy}${top}${bot}Z" fill="#EDE6EA"/>
    <g clip-path="url(#${id2})">
      <circle cx="${cx}" cy="${iyc}" r="${r}" fill="url(#iris)"/><circle cx="${cx}" cy="${iyc}" r="${r}" fill="none" stroke="${e.lash}" stroke-opacity=".7" stroke-width="2"/>
      <circle cx="${cx}" cy="${iyc}" r="${r * 0.44}" fill="#0B0714"/>
      <path d="M${inx} ${iy}${top}L${outx} ${oy + 9}L${inx} ${iy + 4}Z" fill="#1A1030" opacity=".35" transform="translate(0 1)"/>
      <circle cx="${cx - r * 0.36}" cy="${iyc - r * 0.36}" r="${r * 0.24}" fill="#FFFFFF"/><circle cx="${cx + r * 0.4}" cy="${iyc + r * 0.42}" r="${r * 0.12}" fill="#FFFFFF" opacity=".6"/>
    </g>
    <path d="M${inx} ${iy}${top}L${outx + s * 3} ${oy - 3}C${cx + s * w * 0.45} ${e.y - up * 1.4 - e.tilt * 0.4 - 5} ${cx - s * w * 0.5} ${e.y - up * 1.35 - 3} ${inx} ${iy}Z" fill="${e.lash}" stroke="${e.lash}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M${outx} ${oy}${bot}" fill="none" stroke="${skin.deep}" stroke-opacity=".5" stroke-width="1.6"/>
    <path d="M${cx - s * w * 0.8} ${e.y - up * 1.25 - 5}C${cx - s * w * 0.3} ${e.y - up * 1.4 - 10} ${cx + s * w * 0.5} ${e.y - up * 1.4 - 10} ${outx} ${oy - 9}" fill="none" stroke="${skin.deep}" stroke-opacity=".4" stroke-width="2"/>
    ${brow(s, cx, w, by)}`;
  };
  const my = id === 'ohm' ? -4 : 0;
  const [mx0, my0] = m.d.slice(1).split('C')[0].split(' ').map(Number), end = m.d.match(/(-?[\d.]+) (-?[\d.]+)$/).slice(1).map(Number);
  const lips = id === 'ohm' ? `<path d="M180 230C190 225 210 225 220 230C214 ${m.low - 2} 186 ${m.low - 2} 180 230Z" fill="${skin.lip}"/>`
    : `<path d="M${mx0} ${my0}C188 ${m.up + 2.4} 194 ${m.up - 0.6} 200 ${m.up + 1.6}C206 ${m.up - 0.6} 212 ${m.up + 2.4} ${end[0]} ${end[1]}C212 ${my0 + 5} 188 ${my0 + 5} ${mx0} ${my0}Z" fill="${skin.lip}" opacity=".78"/>
    <path d="M${mx0 + 4} ${my0 + 0.5}C190 ${m.low - 3 + (m.open ? 4 : 3)} 210 ${m.low - 3 + (m.open ? 4 : 3)} ${end[0] - 4} ${end[1] + 0.5}C210 ${my0 + 4} 190 ${my0 + 4} ${mx0 + 4} ${my0 + 0.5}Z" fill="${skin.lip}" opacity=".62"/>
    <path d="M193 ${m.low - 4.2}C197 ${m.low - 3} 203 ${m.low - 3} 206 ${m.low - 4.4}" stroke="#FFFFFF" stroke-opacity=".32" stroke-width="2" stroke-linecap="round" fill="none"/>`;
  const mouth = `<g transform="translate(0 ${my})">${lips}${m.open ? `<path d="${m.open}" fill="#2E0B18"/>${m.teeth ? `<path d="${m.teeth}" fill="#F1E8E6"/>` : ''}` : ''}
    <path d="${m.d}" fill="none" stroke="${skin.deep}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M190 ${m.low + 3}C196 ${m.low + 5.4} 204 ${m.low + 5.4} 210 ${m.low + 3}" fill="none" stroke="${skin.deep}" stroke-opacity="${id === 'ohm' ? 0 : 0.26}" stroke-width="3.4" stroke-linecap="round" filter="url(#b15)"/></g>`;
  const spec = id === 'ohm' ? `<g fill="none" stroke="#F2C879" stroke-width="2.6"><rect x="140" y="152" width="50" height="42" rx="19"/><rect x="210" y="152" width="50" height="42" rx="19"/><path d="M190 168C196 163 204 163 210 168M140 168L122 162M260 168L278 162"/></g><path d="M146 170L160 156M218 170L232 156" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>` : '';
  const mark = id === 'surge' ? `<path d="M150 200L168 204L152 208ZM250 200L232 204L248 208Z" fill="#E8382E" opacity=".85"/>` : '';
  return { defs: `<radialGradient id="iris" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="${e.iris[1]}"/><stop offset="1" stop-color="${e.iris[0]}"/></radialGradient>`, svg: mark + eye(-1) + eye(1) + mouth + spec };
}
