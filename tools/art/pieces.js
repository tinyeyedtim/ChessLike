import { Art, canvas, dark, finish, light, mix, wobble } from './kit.js';

export const PW = 320, PH = 440, FLOOR = 414;
const SETS = {
  light: { hi: '#fffaf0', base: '#efe2c4', mid: '#c9b48c', low: '#7f6a4c', robe: '#2f5fa8', trim: '#d9a531', trimLow: '#8a5c14', ink: '#1d1512', spot: false },
  dark: { hi: '#9d97a8', base: '#4a4453', mid: '#2b2733', low: '#0f0d14', robe: '#4b2f63', trim: '#c08a3a', trimLow: '#5e3a12', ink: '#08060a', spot: true },
};
/** A turned shape from a list of [radius, height, smooth?]. */
function turned(pts, cx = PW / 2) {
  const y = (h) => FLOOR - h;
  let d = `M${cx - pts[0][0]},${y(pts[0][1])}`;
  const side = (s, list) => list.forEach((p, i) => {
    if (!i) return;
    const q = list[i - 1], smooth = s < 0 ? q[2] : p[2];
    if (smooth) { const m = (q[1] + p[1]) / 2; d += `C${cx + s * (s < 0 ? p[0] * 1.15 + 6 : q[0] * 1.15 + 6)},${y(s < 0 ? q[1] + (p[1] - q[1]) * 0.28 : q[1] + (p[1] - q[1]) * 0.6)} ${cx + s * (s < 0 ? p[0] : q[0] * 1.15 + 6)},${y(s < 0 ? q[1] + (p[1] - q[1]) * 0.6 : q[1] + (p[1] - q[1]) * 0.72)} ${cx + s * p[0]},${y(p[1])}`; } else d += `L${cx + s * p[0]},${y(p[1])}`;
  });
  side(-1, pts);
  const back = pts.slice().reverse();
  d += `L${cx + back[0][0]},${y(back[0][1])}`;
  side(1, back);
  return d + 'Z';
}
const ell = (cx, h, rx, ry) => `M${cx - rx},${FLOOR - h}a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0Z`;
const BASE = [[88, 0], [94, 8], [92, 20], [80, 28], [80, 36], [70, 48]];
const vol = (a, S, r = 90) => a.lin(PW / 2 - r, 0, PW / 2 + r, 0, [0, S.mid], [0.2, S.base], [0.36, S.hi], [0.55, S.base], [0.8, S.mid], [1, S.low]);

function band(a, S, r, h, t = 9, o = {}) {
  const d = `M${PW / 2 - r},${FLOOR - h}q${r},${r * 0.17} ${2 * r},0v${-t}q${-r},${r * 0.17} ${-2 * r},0Z`;
  a.shape(d, a.lin(PW / 2 - r, 0, PW / 2 + r, 0, S.trimLow, S.trim, light(S.trim, 0.55), S.trim, S.trimLow), { ink: 2.4, spot: S.spot && (o.spot ?? true), cover: true });
}
function robe(a, S, r1, h1, r2, h2, color = S.robe) {
  // A painted cloth panel that hangs around the body.
  const cx = PW / 2, y = (h) => FLOOR - h, m = (h1 + h2) / 2;
  const d = `M${cx - r1},${y(h1)}C${cx - r1},${y(m)} ${cx - r2},${y(m)} ${cx - r2},${y(h2)}q${r2},${r2 * 0.2} ${2 * r2},0C${cx + r2},${y(m)} ${cx + r1},${y(m)} ${cx + r1},${y(h1)}q${-r1},${r1 * 0.24} ${-2 * r1},0Z`;
  a.shape(d, a.lin(cx - r1, 0, cx + r1, 0, dark(color, 0.45), color, light(color, 0.35), color, dark(color, 0.6)), { ink: 2 });
  for (const k of [-0.62, -0.25, 0.2, 0.58]) a.stroke(`M${cx + k * r1},${y(h1) + 6}C${cx + k * r1},${y(m)} ${cx + k * r2},${y(m)} ${cx + k * r2 * 0.8},${y(h2) + 7}`, 1.8);
}
function stand(a, S, pts, o = {}) {
  a.shape(turned([...BASE, ...pts]), vol(a, S), { ink: 4.5 });
  a.stroke(`M${PW / 2 - 92},${FLOOR - 20}q92,16 184,0`, 2.4);
  a.stroke(`M${PW / 2 - 80},${FLOOR - 32}q80,13 160,0`, 2);
  if (o.robe !== false) robe(a, S, o.r1 ?? 66, 52, o.r2 ?? 32, o.h2 ?? 108, o.color);
  band(a, S, 72, 48, 9);
}
export const PIECES = {
  p(a, S) {
    stand(a, S, [[70, 50, 1], [26, 142], [26, 150]], { h2: 104, r2: 33 });
    a.shape(turned([[30, 146], [48, 152], [48, 162], [28, 168]]), vol(a, S, 48), { ink: 3.6 });
    a.shape(ell(PW / 2, 206, 44, 44), a.rad(PW / 2 - 15, FLOOR - 222, 66, S.hi, S.base, S.mid, S.low), { ink: 4.5 });
    a.shape(`M${PW / 2 - 42},${FLOOR - 196}q42,20 84,0v-10q-42,20 -84,0Z`, S.trim, { ink: 2, spot: S.spot });
  },
  b(a, S) {
    stand(a, S, [[68, 52, 1], [25, 184], [25, 192]], { h2: 132, r2: 32 });
    band(a, S, 27, 176, 8);
    a.shape(turned([[30, 188], [50, 194], [50, 205], [30, 212]]), vol(a, S, 50), { ink: 3.6 });
    const cx = PW / 2, t = FLOOR - 318;
    const head = a.shape(`M${cx - 26},${FLOOR - 210}C${cx - 66},${FLOOR - 250} ${cx - 34},${FLOOR - 290} ${cx},${t}C${cx + 34},${FLOOR - 290} ${cx + 66},${FLOOR - 250} ${cx + 26},${FLOOR - 210}Z`, a.rad(cx - 16, FLOOR - 262, 78, S.hi, S.base, S.mid, S.low), { ink: 4.5 });
    a.shade(head, (c) => { c.fillStyle = S.robe; c.globalAlpha = 0.85; c.fillRect(cx - 7, t, 14, 110); c.fillRect(cx - 60, FLOOR - 240, 120, 14); });
    a.stroke(`M${cx - 45},${FLOOR - 240}q45,12 90,0M${cx - 46},${FLOOR - 227}q46,12 92,0`, 2);
    a.stroke(`M${cx + 6},${FLOOR - 296}L${cx + 36},${FLOOR - 254}`, 8);
    a.shape(ell(cx, 325, 11, 11), S.trim, { ink: 3.4, spot: S.spot });
  },
  r(a, S) {
    stand(a, S, [[72, 50, 1], [46, 150], [46, 160]], { h2: 112, r2: 50 });
    band(a, S, 48, 146, 9);
    a.shape(turned([[48, 158], [66, 170], [66, 232], [66, 246]]), vol(a, S, 68), { ink: 4.5 });
    const y = FLOOR - 246, x = PW / 2;
    for (const [i, w] of [[-66, 30], [-19, 38], [36, 30]]) a.shape(`M${x + i},${y + 4}v-34h${w}v34Z`, a.lin(x - 66, 0, x + 66, 0, S.base, S.hi, S.mid, S.low), { ink: 4 });
    a.stroke(`M${x - 66},${y + 10}q66,12 132,0M${x - 60},${y + 34}h40M${x - 8},${y + 40}h38M${x - 34},${y + 56}h36M${x + 24},${y + 60}h34`, 2.2);
    a.shape(`M${x - 11},${y + 66}v-20a11,13 0 0 1 22,0v20Z`, S.low, { ink: 2.6 });
    a.stroke(`M${x - 40},${FLOOR - 128}h26M${x + 6},${FLOOR - 122}h30`, 2);
  },
  n(a, S) {
    stand(a, S, [[70, 50, 1], [50, 96], [50, 104]], { h2: 88, r2: 50, r1: 66 });
    band(a, S, 54, 92, 10);
    const y = FLOOR;
    const h = a.shape(`M104,${y - 98}C92,${y - 168} 98,${y - 236} 142,${y - 278}L136,${y - 312}L164,${y - 292}L184,${y - 316}L190,${y - 280}C222,${y - 262} 240,${y - 226} 254,${y - 194}C262,${y - 176} 254,${y - 160} 238,${y - 158}C226,${y - 156} 218,${y - 164} 208,${y - 168}C196,${y - 172} 186,${y - 170} 176,${y - 164}C190,${y - 146} 206,${y - 128} 212,${y - 98}Q158,${y - 86} 104,${y - 98}Z`,
      a.lin(92, 0, 256, 0, [0, S.mid], [0.28, S.hi], [0.6, S.base], [1, S.mid]), { ink: 5 });
    a.shade(h, (c) => { c.fillStyle = a.rad(210, y - 110, 90, S.low, S.mid + '00'); c.globalAlpha = 0.7; c.fillRect(80, y - 330, 200, 240); });
    // Mane
    a.shape(`M136,${y - 300}C96,${y - 270} 76,${y - 210} 84,${y - 100}L106,${y - 98}C98,${y - 160} 108,${y - 226} 150,${y - 276}Z`, S.robe, { ink: 3.6 });
    for (let i = 0; i < 7; i++) a.stroke(`M${84 + i * i * 0.9},${y - 118 - i * 25}q12,-4 22,-14`, 2.4);
    a.shape(ell(196, 234, 7.5, 9), S.low, { ink: 2.6 });
    a.shape(ell(198.5, 237, 2.4, 2.8), S.hi, { ink: 0 });
    a.stroke(`M182,${y - 254}q14,-10 26,0`, 3);
    a.stroke(`M238,${y - 184}q8,4 6,10M212,${y - 168}q18,-2 30,-6`, 3);
    // Bridle
    a.shape(`M166,${y - 262}L178,${y - 168}L188,${y - 170}L176,${y - 266}Z`, S.trim, { ink: 2.2, spot: S.spot });
    a.shape(`M214,${y - 226}L202,${y - 170}L212,${y - 167}L224,${y - 218}Z`, S.trim, { ink: 2.2, spot: S.spot });
    a.stroke(`M124,${y - 120}q34,12 74,2M118,${y - 150}q22,12 56,2`, 2.2);
  },
  q(a, S) {
    stand(a, S, [[68, 52, 1], [27, 216], [27, 224]], { h2: 156, r2: 32 });
    band(a, S, 30, 206, 9);
    a.shape(turned([[32, 220], [52, 227], [52, 238], [34, 245]]), vol(a, S, 52), { ink: 3.6 });
    const x = PW / 2, y = FLOOR;
    const c = a.shape(`M${x - 32},${y - 243}C${x - 36},${y - 270} ${x - 52},${y - 296} ${x - 66},${y - 326}L${x - 36},${y - 304}L${x - 30},${y - 338}L${x},${y - 308}L${x + 30},${y - 338}L${x + 36},${y - 304}L${x + 66},${y - 326}C${x + 52},${y - 296} ${x + 36},${y - 270} ${x + 32},${y - 243}Z`, a.lin(x - 60, 0, x + 60, 0, S.mid, S.hi, S.base, S.mid, S.low), { ink: 4.5 });
    a.shade(c, (g) => { g.fillStyle = S.robe; g.globalAlpha = 0.8; g.fillRect(x - 60, y - 272, 120, 17); });
    a.stroke(`M${x - 43},${y - 272}q43,12 86,0M${x - 37},${y - 255}q37,11 74,0`, 2.2);
    for (const [dx, h] of [[-66, 330], [-30, 343], [30, 343], [66, 330]]) a.shape(ell(x + dx, h, 8.5, 8.5), S.trim, { ink: 3, spot: S.spot });
    a.shape(ell(x, 322, 13, 13), a.rad(x - 4, y - 326, 16, light(S.trim, 0.6), S.trim, S.trimLow), { ink: 3.4, spot: S.spot });
  },
  k(a, S) {
    stand(a, S, [[72, 52, 1], [31, 220], [31, 228]], { h2: 156, r2: 37 });
    band(a, S, 34, 210, 10);
    a.shape(turned([[36, 224], [57, 231], [57, 243], [38, 250]]), vol(a, S, 57), { ink: 3.6 });
    const x = PW / 2, y = FLOOR;
    const c = a.shape(`M${x - 36},${y - 248}L${x - 56},${y - 318}Q${x},${y - 296} ${x + 56},${y - 318}L${x + 36},${y - 248}Q${x},${y - 238} ${x - 36},${y - 248}Z`, a.lin(x - 56, 0, x + 56, 0, S.mid, S.hi, S.base, S.mid, S.low), { ink: 4.5 });
    a.shade(c, (g) => { g.fillStyle = S.robe; g.globalAlpha = 0.8; for (const i of [-36, 0, 36]) { g.beginPath(); g.moveTo(x + i * 0.75, y - 246); g.lineTo(x + i * 1.2 - 8, y - 310); g.lineTo(x + i * 1.2 + 8, y - 310); g.fill(); } });
    a.shape(`M${x - 56},${y - 318}Q${x},${y - 350} ${x + 56},${y - 318}Q${x},${y - 297} ${x - 56},${y - 318}Z`, S.trim, { ink: 3.6, spot: S.spot });
    a.shape(`M${x - 7},${y - 332}V${y - 354}H${x - 21}V${y - 369}H${x - 7}V${y - 386}H${x + 7}V${y - 369}H${x + 21}V${y - 354}H${x + 7}V${y - 332}Z`, a.lin(x - 20, 0, x + 20, 0, light(S.trim, 0.5), S.trim, S.trimLow), { ink: 3.8, spot: S.spot });
  },
};

/** Adds the paper edge of a cut-out. */
export function cutout(img, edge = 6, color = '#efe6d0') {
  const c = canvas(img.width, img.height), x = c.getContext('2d'), m = canvas(img.width, img.height), y = m.getContext('2d');
  for (let i = 0; i < 28; i++) y.drawImage(img, Math.cos((i / 28) * 6.283) * edge, Math.sin((i / 28) * 6.283) * edge);
  y.globalCompositeOperation = 'source-in'; y.fillStyle = color; y.fillRect(0, 0, m.width, m.height);
  x.drawImage(wobble(m, 1.6, 9, 4), 0, 0); x.drawImage(img, 0, 0);
  return c;
}
export const PIECE_FINISH = { brush: { sizes: [13, 7, 3.6], gap: 0.8, jitter: 15 }, hatch: { gap: 5.5, k: 0.75 }, gray: { lift: 0.05 }, wobble: 1.5, wobbleScale: 22 };
export function piece(t, side, draw, own) {
  const S = own ?? SETS[side], a = new Art(PW, PH, 11 + t.charCodeAt(0) + (side === 'dark' ? 50 : 0));
  a.ink = S.ink;
  (draw ?? PIECES[t])(a, S);
  const f = finish(a, { ...PIECE_FINISH, gray: { lift: side === 'dark' ? 0.02 : 0.1 } });
  const edge = side === 'dark' ? '#d8cfba' : '#fdf8ea';
  return { ink: cutout(f.ink, 5, edge), color: cutout(f.color, 5, edge), spot: S.spot ? f.spot : null };
}
export { SETS, turned, ell, band, robe, stand, vol, mix };
