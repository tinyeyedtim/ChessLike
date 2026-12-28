import { Art, canvas, dark, finish, light, mix, punch, BLACK } from './kit.js';
import { Bold, FOE, HERO, outline, RED } from './lib/bold.js';
import { Sketch } from './lib/sketch.js';
import { shapeOf } from './lib/more.js';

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
/** Turns the short color list of a set into the materials the piece shapes ask for. */
function materials(S) {
  const foe = S.low === SETS.dark.low || S.foe, P = { ...(foe ? FOE : HERO), hole: [BLACK, BLACK] }, D = foe ? SETS.dark : SETS.light, two = (c, d) => [punch(c, 0.8), punch(d, 0.8)];
  if (S.base !== D.base) { P.body = two(mix(S.base, S.hi, S.foe ? 0.12 : 0.55), S.mid); P.fur = two(S.hi, S.base); P.wood = two(mix(S.robe, '#5a3418', 0.5), '#2a140a'); }
  if (S.robe !== D.robe) P.cloth = two(S.robe, dark(S.robe, 0.5));
  if (S.trim !== D.trim) { P.gold = two(S.trim, dark(S.trim, 0.5)); P.pearl = two(light(S.trim, 0.6), S.trim); P.gem = two(S.gem ?? S.robe, dark(S.gem ?? S.robe, 0.5)); P.trim = P.gem; }
  return [P, foe ? 'dark' : 'light'];
}
export const PIECES = Object.fromEntries([...'pnbrqk'].map((t) => [t, (a, S) => { const [P, side] = materials(S); if (a.sketch) { const R = new Sketch(a.paint, side, { over: 0, seed: t.charCodeAt(0), tints: Object.fromEntries(Object.entries(P).filter(([k]) => !['hole', 'eye'].includes(k) && !(k === 'body' && S.base === (side === 'dark' ? SETS.dark : SETS.light).base)).map(([k, [c]]) => [k, c])) }); return shapeOf(S.army, t)(R); } const R = new Bold(a.paint, side, { w: 1.15, split: 0.12, seed: t.charCodeAt(0) }); R.P = P; if (S.rim) R.rim = S.rim; shapeOf(S.army, t)(R); }]));

/** A cut-out with a black line and then a bright one: white for the player, red for the enemy. */
export const cutout = (img, side, k = 1) => outline(outline(img, 2 * k, BLACK), 3.6 * k, side === 'dark' ? RED : '#ffffff');
export function piece(t, side, draw, own) {
  const S = own ?? SETS[side], make = (pen) => { const a = new Art(PW, PH, 11 + t.charCodeAt(0) + (side === 'dark' ? 50 : 0)); a.split = 0.42; a.bigAt = 9; if (pen) a.inPencil(); (draw ?? PIECES[t])(a, S); return a.paint.canvas; };
  return { get ink() { return outline(outline(make(1), 1.2, '#2c2a32'), 3, side === 'dark' ? '#3a3036' : '#fffdf6'); }, get color() { return cutout(make(), side); } };
}
export { materials, SETS, turned, ell, band, robe, stand, vol, mix };
