// One small scene for every card. Easy cards are plain ink, medium cards have color, elite cards gold leaf, legendary cards violet light.
import { bolt, burst, castle, Bold, dots, embers, flames, hatch, outline, poly, raysky, smoke, town } from './lib/bold.js';
import { Art, alpha, canvas, dark, finish, light, rng } from './kit.js';
import { FLOOR, PIECES, PW, SETS } from './pieces.js';
import { blot, box, clouds, hills, oval, planks, prop, rays, stones, vignette } from './props.js';
export const W = 480, H = 236;
const GOLD = '#f1c75a', RED = '#c0322b', BLUE = '#4f8fd0', GREEN = '#5fa34f';

/** The stage for one card. Everything stands on y = 222 unless told otherwise. */
class Z {
  constructor(id, seed) { this.id = id; this.a = new Art(W, H, seed); this.r = rng(seed + 5); }
  // ---- places
  board(c = '#6b7f8c', floor = ['#d9c9a3', '#5d4a3c']) {
    const a = this.a, y0 = 128;
    a.shape(box(-5, -5, W + 10, y0 + 6), a.rad(W / 2, 90, 330, light(c, 0.45), c, dark(c, 0.55)), { ink: 0 });
    for (let j = 0; j < 4; j++) for (let i = -7; i < 7; i++) {
      const t = (k) => y0 + (H - y0 + 6) * Math.pow(k / 4, 1.5), q = (k) => 34 + 62 * Math.pow(k / 4, 1.5), A = q(j), B = q(j + 1);
      a.shape(`M${W / 2 + i * A},${t(j)}h${A}L${W / 2 + (i + 1) * B},${t(j + 1)}h${-B}Z`, floor[(i + j + 20) % 2], { ink: 1.4 });
    }
    return this;
  }
  field(s = '#a8c4cf', g = '#7f9457') { const a = this.a; a.shape(box(-5, -5, W + 10, H + 10), a.lin(0, 0, 0, 170, light(s, 0.1), light(s, 0.6)), { ink: 0 }); clouds(a, 46, 3, light(s, 0.5), 2.2); hills(a, 150, dark(g, 0.15), 26, 3); hills(a, 190, g, 14, 8); return this; }
  night(c = '#27305a') { const a = this.a; a.shape(box(-5, -5, W + 10, H + 10), a.lin(0, 0, 0, H, dark(c, 0.5), c, light(c, 0.25)), { ink: 0 }); for (let i = 0; i < 26; i++) a.shape(oval(this.r() * W, this.r() * 130, 1 + this.r() * 1.6), '#fff4cf', { ink: 0 }); a.at(400, 56, 0.55, () => prop.moon(a)); hills(a, 200, dark(c, 0.3), 16, 5); return this; }
  hall(c = '#77706a') { const a = this.a; stones(a, -5, -5, W + 5, 172, c, 62); a.shape(box(-5, 170, W + 10, 80), a.lin(0, 170, 0, H, dark(c, 0.2), dark(c, 0.55)), { ink: 2.5 }); return this; }
  chapel(c = '#6d6577') { this.hall(c); const a = this.a; for (const x of [90, 390]) { a.shape(`M${x - 34},150V60Q${x},4 ${x + 34},60V150Z`, a.lin(0, 20, 0, 150, '#ffe9a0', '#7fb3d9', '#8a5aa8'), { ink: 4 }); a.stroke(`M${x},26V150M${x - 34},92h68`, 3); a.glow(x, 90, 90, '#ffe9a0', 0.4); } return this; }
  desk(c = '#7a5234') { planks(this.a, -5, H + 5, c, 4); return this; }
  fire(c = '#8a2f22') { const a = this.a; a.shape(box(-5, -5, W + 10, H + 10), a.rad(W / 2, 220, 330, '#ffc25a', '#d9582a', c, dark(c, 0.6)), { ink: 0 }); for (let i = 0; i < 9; i++) { const x = 20 + i * 55, h = 60 + this.r() * 70; a.shape(`M${x - 26},${H}C${x - 30},${H - h * 0.5} ${x + 4},${H - h * 0.6} ${x - 4},${H - h}C${x + 34},${H - h * 0.6} ${x + 26},${H - 20} ${x + 26},${H}Z`, a.lin(0, H - h, 0, H, '#ffe58a', '#ef8a2a', '#b3321c'), { ink: 2 }); } return this; }
  glory(c = '#5b3a78', g = '#ffe08a') { const a = this.a; a.shape(box(-5, -5, W + 10, H + 10), a.rad(W / 2, 120, 300, light(c, 0.5), c, dark(c, 0.6)), { ink: 0 }); rays(a, W / 2, 125, 330, 18, g, 0.5, 0, 6.28); a.glow(W / 2, 120, 190, g, 0.7); return this; }
  // ---- things
  pc(t, x, s = 0.5, o = {}) {
    const draw = (a) => a.at(x, o.y ?? 222, [o.flip ? -s : s, s], o.rot ?? 0, () => a.at(-PW / 2, -FLOOR, 1, () => PIECES[t](a, { ...SETS[o.side ?? 'light'], ...o.set })));
    if (!o.lie && !o.fly) this.a.shadow(x + 6, (o.y ?? 222) - 2, 100 * s, 18 * s, 0.6);
    if (o.ghost) { const g = new Art(W, H, 9); g.ink = SETS[o.side ?? 'light'].ink; draw(g); for (const k of ['paint', 'line']) { this.a[k].save(); this.a[k].globalAlpha = o.ghost; this.a[k].drawImage(g[k].canvas, 0, 0); this.a[k].restore(); } return this; }
    const ink = this.a.ink; this.a.ink = SETS[o.side ?? 'light'].ink; draw(this.a); this.a.ink = ink; return this;
  }
  L(t, x, s, o) { return this.pc(t, x, s, o); }
  D(t, x, s, o) { return this.pc(t, x, s, { ...o, side: 'dark' }); }
  /** A captured piece lying on its side. */
  fallen(t, x, s = 0.4, side = 'dark', left) { return this.pc(t, x, s, { side, rot: left ? -1.45 : 1.45, y: 224 - 92 * s, lie: 1 }); }
  o(name, x, y = 222, s = 1, o = {}, rot = 0) { this.a.at(x, y, s, rot, () => prop[name](this.a, o)); return this; }
  arrow(x0, y0, x1, y1, c = GOLD, bend = 0, w = 11) {
    const a = this.a, mx = (x0 + x1) / 2 + bend * (y1 - y0) * -0.01, my = (y0 + y1) / 2 - Math.abs(bend), t = Math.atan2(y1 - my, x1 - mx), bx = x1 - Math.cos(t) * w * 1.6, by = y1 - Math.sin(t) * w * 1.6;
    const d = `M${x0},${y0}Q${mx},${my} ${bx},${by}`; a.stroke(d, w + 5); a.stroke(d, w, c);
    a.shape(`M${x1},${y1}L${bx - Math.sin(t) * w * 1.7},${by + Math.cos(t) * w * 1.7}L${bx + Math.sin(t) * w * 1.7},${by - Math.cos(t) * w * 1.7}Z`, c, { ink: 2.6 }); a.stroke(`M${bx},${by}L${bx + Math.cos(t) * 4},${by + Math.sin(t) * 4}`, w - 1, c); return this;
  }
  /** Flash where a blow lands. */
  hit(x, y, r = 34, c = '#ffd34d') { let d = ''; for (let i = 0; i < 18; i++) { const t = i * 0.349, q = i % 2 ? r * 0.48 : r * (0.85 + this.r() * 0.35); d += `${i ? 'L' : 'M'}${x + Math.cos(t) * q},${y + Math.sin(t) * q}`; } this.a.glow(x, y, r * 2.2, c, 0.6); this.a.shape(d + 'Z', this.a.rad(x, y, r, '#fffbe0', c, dark(c, 0.15)), { ink: 2.6 }); return this; }
  beam(x0, y0, x1, y1, c = '#ffd34d', w = 12) { const g = this.a.paint; g.save(); g.lineCap = 'round'; for (const [k, al] of [[3, 0.25], [1.8, 0.45], [0.8, 0.95]]) { g.strokeStyle = alpha(k < 1 ? light(c, 0.6) : c, al); g.lineWidth = w * k; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } g.restore(); return this; }
  heart(x, y, r = 28, c = RED) { const a = this.a; a.shape(`M${x},${y + r}C${x - r * 1.7},${y - r * 0.1} ${x - r * 0.9},${y - r * 1.2} ${x},${y - r * 0.35}C${x + r * 0.9},${y - r * 1.2} ${x + r * 1.7},${y - r * 0.1} ${x},${y + r}Z`, a.rad(x - r * 0.4, y - r * 0.4, r * 1.7, light(c, 0.55), c, dark(c, 0.4)), { ink: 3 }); return this; }
  plus(x, y, r = 16, c = '#f7f0dc') { this.a.shape(`M${x - r / 3},${y - r}h${r * 0.66}v${r * 0.67}h${r * 0.67}v${r * 0.66}h${-r * 0.67}v${r * 0.67}h${-r * 0.66}v${-r * 0.67}h${-r * 0.67}v${-r * 0.66}h${r * 0.67}Z`, c, { ink: 2.6 }); return this; }
  coin(x, y, r = 18) { const a = this.a; a.shape(oval(x, y, r), a.rad(x - r * 0.3, y - r * 0.4, r * 1.5, '#fff2b8', GOLD, '#8a5c14'), { ink: 2.8 }); a.stroke(oval(x, y, r * 0.68), 1.6); a.stroke(`M${x - r * 0.3},${y + r * 0.25}v${-r * 0.55}l${r * 0.3},${r * 0.25}l${r * 0.3},${-r * 0.25}v${r * 0.55}Z`, 1.8); return this; }
  pile(x, y, n = 10, s = 1) { for (let i = 0; i < n; i++) this.coin(x + (this.r() - 0.5) * 90 * s, y - i * 3.4 * s - this.r() * 8, 13 * s); return this; }
  cross(x, y, r = 24, c = RED) { const d = `M${x - r},${y - r}L${x + r},${y + r}M${x + r},${y - r}L${x - r},${y + r}`; this.a.stroke(d, 15); this.a.stroke(d, 9, c); return this; }
  bubble(x, y, rx, ry, c = '#9fd8f5') { const g = this.a.paint; g.save(); g.fillStyle = this.a.rad(x, y, Math.max(rx, ry), alpha(c, 0.04), alpha(c, 0.22), alpha(c, 0.75)); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.restore(); this.a.stroke(oval(x, y, rx, ry), 3, light(c, 0.3)); this.a.stroke(`M${x - rx * 0.7},${y - ry * 0.35}Q${x - rx * 0.55},${y - ry * 0.7} ${x - rx * 0.2},${y - ry * 0.84}`, 4, '#ffffff'); return this; }
  ice(x, y, w, h) { const a = this.a; a.shape(`M${x - w},${y}L${x - w * 0.9},${y - h * 0.7}L${x - w * 0.3},${y - h}L${x + w * 0.5},${y - h * 0.92}L${x + w},${y - h * 0.55}L${x + w * 0.92},${y}Z`, '#a9dcf4', { a: 0.55, cover: false, ink: 3 }); a.stroke(`M${x - w * 0.6},${y - h * 0.75}l${w * 0.3},${h * 0.3}M${x + w * 0.4},${y - h * 0.8}l${-w * 0.2},${h * 0.4}M${x - w * 0.7},${y - h * 0.2}l${w * 0.4},${-h * 0.12}`, 2.4, '#ffffff'); return this; }
  chainx(x0, y0, x1, y1) { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 15), t = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i <= n; i++) this.a.at(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1, t, () => this.a.stroke(oval(0, 0, 10, i % 2 ? 3 : 6), 4, i % 2 ? '#3d4048' : '#8d929c')); return this; }
  wall(x, y, w, h, c = '#a0522f') { const a = this.a; a.shape(box(x - w / 2, y - h, w, h), dark(c, 0.5), { ink: 3 }); const n = Math.max(2, Math.round(h / 22)); for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const bw = w / 3.5, X = Math.max(x - w / 2, x - w / 2 + i * bw - (j % 2 ? bw / 2 : 0)), R = Math.min(x + w / 2, x - w / 2 + (i + 1) * bw - (j % 2 ? bw / 2 : 0)); if (R - X > 5) a.shape(box(X + 1, y - h + (j * h) / n + 1, R - X - 2, h / n - 2), light(c, this.r() * 0.3), { ink: 1.8 }); } return this; }
  tile(x, y, w = 74, c = GOLD) { this.a.glow(x, y, w * 1.4, c, 0.6); this.a.shape(`M${x - w * 0.8},${y - w * 0.22}h${w * 1.6}L${x + w},${y + w * 0.22}h${-2 * w}Z`, c, { ink: 3 }); return this; }
  card(x, y, s = 1, rot = 0, c = '#4a7f8c') { const a = this.a; a.at(x, y, s, rot, () => { a.shape('M-40,-58q0,-6 6,-6h68q6,0 6,6v116q0,6 -6,6h-68q-6,0 -6,-6Z', a.lin(0, -60, 0, 60, '#fff6dc', '#e2cf9f'), { ink: 3.4 }); a.shape(box(-30, -40, 60, 40), a.lin(0, -40, 0, 0, light(c, 0.3), c), { ink: 2.4 }); a.stroke('M-28,16h56M-28,28h44M-28,40h50', 2.2); }); return this; }
  eye(x, y, r = 40, c = '#4f8fd0') { const a = this.a; a.glow(x, y, r * 2, '#fff2b8', 0.6); a.shape(`M${x - r * 1.5},${y}Q${x},${y - r * 1.5} ${x + r * 1.5},${y}Q${x},${y + r * 1.5} ${x - r * 1.5},${y}Z`, '#fbf5e4', { ink: 4 }); a.shape(oval(x, y, r * 0.62), a.rad(x, y, r * 0.7, light(c, 0.5), c, dark(c, 0.5)), { ink: 3 }); a.shape(oval(x, y, r * 0.27), '#120d10', { ink: 0 }); a.shape(oval(x - r * 0.2, y - r * 0.22, r * 0.12), '#ffffff', { ink: 0 }); return this; }
  glass(x, y, s = 1) { const a = this.a; a.at(x, y, s, () => { a.shape(box(-38, -8, 76, 10), '#8a5a34', { ink: 3 }); a.shape(box(-38, -124, 76, 10), '#8a5a34', { ink: 3 }); a.shape('M-28,-114h56C28,-80 6,-70 6,-61C6,-52 28,-42 28,-8h-56C-28,-42 -6,-52 -6,-61C-6,-70 -28,-80 -28,-114Z', '#d6ecf2', { ink: 3 }); a.shape('M-24,-8Q0,-44 24,-8Z', '#e0b04a', { ink: 1.6 }); a.shape('M-17,-88h34Q8,-72 0,-64Q-8,-72 -17,-88Z', '#e0b04a', { ink: 1.6 }); }); return this; }
  zzz(x, y) { for (const [dx, dy, k] of [[0, 0, 12], [24, -22, 16], [54, -48, 21]]) { const d = `M${x + dx},${y + dy}h${k}l${-k},${k}h${k}`; this.a.stroke(d, 9, '#fff6dc'); this.a.stroke(d, 4.5); } return this; }
  spin(x, y, r = 46, c = GOLD) { const a = this.a; for (const f of [0, Math.PI]) a.at(x, y, 1, f, () => { const d = `M${-r},0A${r},${r} 0 0 1 ${r * 0.8},${-r * 0.55}`; a.stroke(d, 15); a.stroke(d, 9, c); a.shape(`M${r * 1.02},${-r * 0.16}L${r * 0.44},${-r * 0.4}L${r * 1.06},${-r * 0.86}Z`, c, { ink: 2.6 }); }); return this; }
  crown(x, y, s = 1, c = GOLD) { const a = this.a; a.at(x, y, s, () => { a.shape('M-40,0L-48,-46L-22,-24L0,-58L22,-24L48,-46L40,0Z', a.lin(-40, 0, 40, 0, dark(c, 0.3), light(c, 0.5), c, dark(c, 0.4)), { ink: 3.4 }); a.shape(box(-41, -3, 82, 13), c, { ink: 3 }); for (const [X, Y] of [[-48, -48], [0, -61], [48, -48]]) a.shape(oval(X, Y, 6), light(c, 0.4), { ink: 2.4 }); for (const X of [-22, 0, 22]) a.shape(oval(X, 3.5, 4.4), RED, { ink: 1.6 }); }); return this; }
  mist(y = 170, n = 9, al = 0.6) { const g = this.a.paint; for (let i = 0; i < n; i++) { const x = this.r() * W, q = 60 + this.r() * 60; g.save(); g.translate(x, y + (this.r() - 0.5) * 80); g.scale(1, 0.4); g.fillStyle = this.a.rad(0, 0, q, `rgba(232,232,238,${al})`, 'rgba(232,232,238,0)'); g.fillRect(-q, -q, 2 * q, 2 * q); g.restore(); } for (let i = 0; i < 7; i++) this.a.stroke(`M${this.r() * W},${y + (this.r() - 0.5) * 70}q30,-10 60,0t60,0`, 2, '#6f6c78'); return this; }
  drops(x, y, n = 3, c = '#a3201c') { for (let i = 0; i < n; i++) { const X = x + (this.r() - 0.5) * 60, Y = y + this.r() * 30; this.a.shape(`M${X},${Y - 16}q12,17 0,24q-12,-7 0,-24Z`, c, { ink: 2 }); } return this; }
  wings(x, y, s = 1, c = '#fbf5e4') { const a = this.a; for (const f of [-1, 1]) a.at(x, y, [s * f, s], () => { a.shape('M8,0C30,-60 84,-78 118,-66C104,-54 112,-44 100,-36C106,-26 92,-18 82,-18C82,-6 62,2 48,0C40,14 20,16 8,14Z', a.lin(0, -70, 0, 14, c, dark(c, 0.2)), { ink: 3 }); a.stroke('M24,-4C40,-30 66,-46 98,-54M30,4C48,-14 66,-24 90,-30', 2); }); return this; }
}

// ------------------------------------------------ The comic look: loud skies behind, and pieces cut out with a bold line.
const hue = (c, sat = 1) => { const x = canvas(1, 1).getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); let [r, g, b] = x.getImageData(0, 0, 1, 1).data; const M = Math.max(r, g, b), m = Math.min(r, g, b), k = M - m < 8 ? 0 : sat, f = (v) => Math.round(Math.max(0, Math.min(255, (M - ((M - v) / Math.max(1, M - m)) * (M * 0.86 * k + (M - m) * (1 - k))) * (240 / Math.max(120, M))))); return k ? "#" + [r, g, b].map((v) => f(v).toString(16).padStart(2, "0")).join("") : '#4a6ae0'; };
const loud = (z, c, y = 90) => { const h = hue(c); raysky(z.a.paint, 0, 0, W, H, W / 2, y, [dark(h, 0.62), h, light(h, 0.25), light(h, 0.7)], 'rgba(255,255,255,.24)', 'rgba(8,4,26,.5)', 7); return z; };
const line = (x, w) => { x.strokeStyle = '#0b0b16'; x.lineWidth = w; x.lineJoin = 'round'; x.stroke(); };
const PLACE = {
  board(c = '#3a7ae0') { loud(this, c, 100); const x = this.a.paint, y0 = 132, cc = [['#ffe9b0', '#ffc85a'], ['#0a6ae8', '#06309a']]; for (let j = 0; j < 4; j++) for (let i = -7; i < 7; i++) { const t = (k) => y0 + (H - y0 + 6) * Math.pow(k / 4, 1.5), q = (k) => 34 + 62 * Math.pow(k / 4, 1.5), A = q(j), B = q(j + 1), k = cc[(i + j + 20) % 2]; poly(x, [[W / 2 + i * A, t(j)], [W / 2 + (i + 1) * A, t(j)], [W / 2 + (i + 1) * B, t(j + 1)], [W / 2 + i * B, t(j + 1)]], k[0]); x.save(); x.clip(); hatch(x, W / 2 + i * B, t(j), B, t(j + 1) - t(j), 6, 0.5); x.restore(); poly(x, [[W / 2 + i * A, t(j)], [W / 2 + (i + 1) * A, t(j)], [W / 2 + (i + 1) * B, t(j + 1)], [W / 2 + i * B, t(j + 1)]]); line(x, 2.6); } poly(x, [[0, y0 - 3], [W, y0 - 3], [W, y0 + 3], [0, y0 + 3]], '#0b0b16'); return this; },
  field(s = '#2a8af0', g = '#4ac02a') { loud(this, s, 120); const x = this.a.paint; for (const [k, y, a, q] of [[dark(hue(g), 0.35), 150, 16, 90], [hue(g), 186, 10, 60]]) { x.beginPath(); x.moveTo(-5, H + 5); for (let i = 0; i <= 24; i++) x.lineTo(i * 20, y + Math.sin((i * 20) / q) * a); x.lineTo(W + 5, H + 5); x.closePath(); x.fillStyle = k; x.fill(); line(x, 4); } return this; },
  night(c = '#27305a') { const x = this.a.paint, h = hue(c); raysky(x, 0, 0, W, H, 400, 56, ['#050420', dark(h, 0.5), h, light(h, 0.5)], 'rgba(255,255,255,.14)', 'rgba(4,2,20,.55)', 7); for (let i = 0; i < 26; i++) { const a = this.r() * W, b = this.r() * 120, s = 1.5 + this.r() * 4; poly(x, [[a, b - s], [a + s * 0.3, b - s * 0.3], [a + s, b], [a + s * 0.3, b + s * 0.3], [a, b + s], [a - s * 0.3, b + s * 0.3], [a - s, b], [a - s * 0.3, b - s * 0.3]], '#fff'); } this.a.at(400, 52, 0.5, () => prop.moon(this.a)); town(x, -10, W + 10, 196, 90, [dark(h, 0.35), dark(h, 0.7), '#07050c'], ['#ffd400', '#ffd400', '#ff8a00'], 11); x.fillStyle = dark(h, 0.55); x.fillRect(0, 194, W, 60); poly(x, [[0, 192], [W, 192], [W, 197], [0, 197]], '#0b0b16'); return this; },
  hall(c = '#5a6ac0') { const x = this.a.paint, h = hue(c, 0.8); x.fillStyle = '#0b0b16'; x.fillRect(0, 0, W, H); for (let j = 0; j < 7; j++) for (let i = -1; i < 8; i++) { const X = i * 74 + (j % 2) * 37, Y = j * 26; x.fillStyle = dark(h, 0.15 + this.r() * 0.4); x.fillRect(X + 2, Y + 2, 70, 22); hatch(x, X + 2, Y + 2, 70, 22, 5, 0.5); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(X + 6, Y + 5, 26, 2); } x.fillStyle = this.a.lin(0, 176, 0, H, h, dark(h, 0.7)); x.fillRect(0, 176, W, 70); poly(x, [[0, 172], [W, 172], [W, 178], [0, 178]], '#0b0b16'); return this; },
  chapel(c = '#7a5ac0') { this.hall(c); const x = this.a.paint; for (const X of [90, 390]) { const p = new Path2D(`M${X - 36},150V60Q${X},0 ${X + 36},60V150Z`); x.save(); x.clip(p); raysky(x, X - 36, 0, 72, 152, X, 80, ['#e8141c', '#ff8a00', '#ffd400', '#fff6c0'], 'rgba(255,255,255,.4)', 'rgba(60,0,20,.4)', 6); x.restore(); x.strokeStyle = '#0b0b16'; x.lineWidth = 7; x.stroke(p); x.lineWidth = 3.5; x.stroke(new Path2D(`M${X},20V150M${X - 34},92h68`)); } return this; },
  desk(c = '#c0702a') { loud(this, c === '#c0702a' ? '#ff8a1a' : c, 118); return this; },
  fire(c = '#c0201a') { const x = this.a.paint, h = hue(c); raysky(x, 0, 0, W, H, W / 2, 170, [dark(h, 0.6), h, '#ff6a00', '#ffe000'], 'rgba(255,214,0,.24)', 'rgba(40,0,10,.6)', 7); town(x, -10, W + 10, 200, 100, ['#8a0a18', '#2a0410'], ['#ffd400', '#ff8a00'], 5); flames(x, -10, W + 10, 206, 90, 4); embers(x, 0, 0, W, 200, 34, 5); return this; },
  glory(c = '#7a2ac0', g = '#ffe08a') { const x = this.a.paint, h = hue(c); raysky(x, 0, 0, W, H, W / 2, 118, [dark(h, 0.6), h, h, dark(h, 0.4)], alpha(g, 0.34), 'rgba(8,2,30,.55)', 7); for (const [k, a, b, s] of [['#0b0b16', 112, 220, 5], [g, 104, 208, 5], ['#ffffff', 74, 140, 8]]) { burst(x, W / 2, 122, a, b, 20, s); x.fillStyle = k; x.fill(); } dots(x, 0, 0, W, H, 7, (p, q) => Math.hypot(p - W / 2, q - 122) / 190 - 0.42, alpha(h, 0.8)); return this; },
  waves0(c = '#0a7ac0') { loud(this, c, 60); const x = this.a.paint, h = hue(c); for (let j = 0; j < 4; j++) { let d = `M-30,${150 + j * 24}`; for (let i = 0; i < 9; i++) d += 'c22,-2 26,-26 48,-22c-14,6 -10,20 12,22'; const p = new Path2D(d + `V${H + 5}H-30Z`); x.fillStyle = j % 2 ? h : dark(h, 0.35); x.fill(p); x.strokeStyle = '#0b0b16'; x.lineWidth = 4; x.stroke(p); } return this; },
};
Object.assign(Z.prototype, PLACE);
/** Pieces are drawn apart, then cut out: black line, then white for yours and red for his. */
Z.prototype.pc = function (t, x, s = 0.5, o = {}) {
  const k = 2, g = new Art(W, H, 9); g.paint.canvas.width = W * k; g.paint.canvas.height = H * k; g.paint.scale(k, k); g.bigAt = 9;
  g.at(x, o.y ?? 222, [o.flip ? -s : s, s], o.rot ?? 0, () => g.at(-PW / 2, -FLOOR, 1, () => PIECES[t](g, { ...SETS[o.side ?? 'light'], ...o.set })));
  const p = this.a.paint; p.save(); if (o.ghost) p.globalAlpha = Math.max(0.5, o.ghost); p.imageSmoothingQuality = 'high'; p.drawImage(outline(outline(g.paint.canvas, 5, '#0b0b16'), 5, o.side === 'dark' ? '#e8141c' : '#ffffff'), 0, 0, W, H); p.restore(); return this;
};
Z.prototype.hit = function (x, y, r = 34) { const p = this.a.paint; for (const [k, q, n] of [['#0b0b16', 1.62, 4], ['#e8141c', 1.48, 4], ['#ff8a00', 1.16, 7], ['#ffd400', 0.86, 9], ['#ffffff', 0.5, 3]]) { burst(p, x, y, r * q * 0.56, r * q * 1.25, 14, n); p.fillStyle = k; p.fill(); } return this; };

const S = (f) => f;
export const SCENE = {
  // ------------------------------------------------ Easy
  e1: S((z) => z.board().L('p', 270, 0.72).arrow(178, 70, 178, 200)),
  e2: S((z) => z.board().L('p', 170, 0.62).L('p', 310, 0.62, { ghost: 0.75 }).plus(400, 80, 26)),
  e3: S((z) => z.board().L('n', 96, 0.52).arrow(170, 130, 238, 130).L('p', 300, 0.58).L('p', 400, 0.58)),
  e4: S((z) => z.chapel().L('b', 96, 0.5).arrow(170, 130, 238, 130).L('p', 300, 0.58).L('p', 400, 0.58)),
  e5: S((z) => z.desk().L('p', 130, 0.68).arrow(205, 120, 280, 120).pile(370, 190, 16, 1.5)),
  e6: S((z) => z.desk().card(120, 118, 1.35, -0.12).arrow(205, 120, 280, 120).pile(375, 190, 14, 1.4)),
  e7: S((z) => z.chapel().L('b', 175, 0.62).heart(320, 105, 46).plus(320, 100, 22)),
  e8: S((z) => { z.desk().L('k', 180, 0.55); z.a.at(180, 150, 1, -0.35, () => z.a.shape(box(-48, -11, 96, 22), '#fbf2dc', { ink: 3 })); z.a.at(180, 150, 1, 0.5, () => z.a.shape(box(-48, -11, 96, 22), '#fff8e6', { ink: 3 })); z.heart(340, 120, 40); }),
  e9: S((z) => { z.board().L('k', 130, 0.56); z.a.shape('M215,60h190q16,0 16,16v66q0,16 -16,16H262l-38,30l8,-30h-17q-16,0 -16,-16V76q0,-16 16,-16Z', '#fbf5e4', { ink: 4 }); z.o('sword', 310, 170, 0.62); }),
  e10: S((z) => z.board().L('n', 170, 0.62).hit(300, 150, 44).D('k', 400, 0.5)),
  e11: S((z) => z.board().L('b', 120, 0.62).hit(262, 110, 44).D('k', 390, 0.5)),
  e12: S((z) => z.board().L('r', 120, 0.62).hit(262, 130, 44).D('k', 390, 0.5)),
  e13: S((z) => z.board().L('p', 140, 0.72).hit(268, 130, 44).D('k', 390, 0.5)),
  e14: S((z) => z.board().tile(330, 200, 66).L('p', 330, 0.62, { y: 205 }).L('p', 120, 0.55, { ghost: 0.45 }).arrow(170, 110, 268, 110, GOLD, 40)),
  e15: S((z) => z.board().L('k', 130, 0.54).D('k', 350, 0.54).arrow(210, 90, 288, 90, GOLD, 30).o('banner', 215, 226, 0.7, { color: '#2f5fa8' })),
  e16: S((z) => z.night().D('p', 140, 0.6, { rot: -0.16 }).D('p', 270, 0.6, { rot: 0.14 }).zzz(320, 104)),
  e17: S((z) => { z.board().tile(250, 192, 76, '#e2574c'); blot(z.a, 250, 190, 34, '#b8322b'); z.a.at(330, 60, 1, 0.7, () => { z.a.shape(box(-8, -60, 16, 76), '#8a5a34', { ink: 3 }); z.a.shape(box(-22, 14, 44, 16), '#9aa0ab', { ink: 3 }); z.a.shape('M-22,30h44l-6,40q-16,14 -32,0Z', RED, { ink: 3 }); }); z.D('p', 90, 0.5); }),
  e18: S((z) => { z.field(); z.o('sun', 110, 84, 0.8); z.o('crow', 300, 214, 2.0); z.coin(424, 92, 26); }),
  e19: S((z) => { z.desk(); z.a.shape('M170,216C150,170 160,110 180,96V76H300V96C320,110 330,170 310,216Z', '#cfe4ea', { a: 0.8, ink: 4 }); z.pile(240, 200, 22, 1.2); z.a.shape(box(172, 60, 136, 18), '#8a5a34', { ink: 3.4 }); z.coin(240, 30, 20); }),
  e20: S((z) => z.board().L('p', 90, 0.52).L('p', 210, 0.52).L('p', 330, 0.52).coin(90, 62, 22).coin(210, 62, 22).coin(330, 62, 22).coin(430, 190, 22)),
  e21: S((z) => { z.desk(); z.a.at(240, 118, 1.5, -0.1, () => { z.a.shape('M-110,-52h220v32a18,18 0 0 0 0,36v32h-220v-32a18,18 0 0 0 0,-36Z', '#f4e6bf', { ink: 3 }); z.a.stroke('M34,-50v98', 2.4); }); z.coin(170, 122, 34); z.arrow(330, 74, 330, 168, GREEN); }),
  e22: S((z) => { z.hall(); z.a.shape(box(70, 24, 340, 170), a0(z, '#ffe9b0', '#c98f27'), { ink: 5 }); z.L('n', 150, 0.4, { y: 190 }).L('q', 240, 0.4, { y: 190 }).L('b', 330, 0.4, { y: 190 }); z.a.stroke('M240,24v170M70,108h340', 4); z.a.shape('M50,8h380l18,34H32Z', '#a33a30', { ink: 4 }); }),
  e23: S((z) => { z.desk(); z.a.shape('M130,110C130,220 350,220 350,110Z', '#8a5a34', { ink: 4 }); z.card(200, 80, 0.8, -0.3).card(280, 80, 0.8, 0.25, '#8a5aa8').card(240, 62, 0.85, 0); z.a.shape('M120,104C124,216 356,216 360,104Q240,132 120,104Z', a0(z, '#b98352', '#6b4326'), { ink: 4 }); }),
  e24: S((z) => { z.board().L('p', 200, 0.74); z.a.at(330, 150, 1, 0.08, () => { z.a.shape(box(-66, -34, 132, 68), '#f4e6bf', { ink: 3.4 }); z.a.stroke('M-48,-8q10,-18 18,0t18,0t18,0t18,0t18,0M-40,14h80', 3); }); z.arrow(268, 108, 236, 92, RED); }),
  e25: S((z) => z.board().D('n', 420, 0.48, { flip: 0 }).L('p', 190, 0.72).o('shield', 285, 216, 1.1, { color: '#2f5fa8' }).o('sword', 110, 206, 0.9)),
  e26: S((z) => z.board().L('k', 110, 0.56).L('p', 240, 0.6).arrow(200, 70, 280, 70).beam(460, 130, 290, 130, '#e2574c').hit(300, 130, 26)),
  e27: S((z) => { z.board().L('k', 160, 0.56, { rot: 0.12 }).drops(110, 50, 4, BLUE).arrow(230, 130, 390, 130, GOLD, 40); }),
  e28: S((z) => { z.desk('#5d4a6b'); z.a.shape('M80,190Q60,130 130,134H350Q420,130 400,190Q240,222 80,190Z', a0(z, '#c25a72', '#7a2540'), { ink: 4 }); z.crown(240, 138, 1.7); }),
  e29: S((z) => { z.night(); z.o('moon', 60, 60, 0.01); z.L('r', 330, 0.6).L('k', 170, 0.55); z.a.shape('M60,232C80,150 260,140 290,232Z', a0(z, '#5f86bd', '#2f4f82'), { ink: 4 }); z.zzz(210, 60); }),
  e30: S((z) => z.board().L('n', 130, 0.54).L('r', 350, 0.54).spin(240, 110, 52)),
  e31: S((z) => { z.field(); z.a.shape('M-5,150L250,140L262,176L240,240H-5Z', '#8d8578', { ink: 4 }); z.L('n', 180, 0.55, { y: 160 }).D('p', 400, 0.55).cross(320, 90, 24); }),
  e32: S((z) => z.field().L('n', 190, 0.62, { rot: 0.06 }).arrow(300, 130, 420, 130)),
  e33: S((z) => z.chapel().L('b', 240, 0.6).arrow(140, 180, 140, 70).arrow(340, 70, 340, 180)),
  e34: S((z) => { z.hall('#8a6a56').L('r', 190, 0.6); z.arrow(280, 180, 370, 90); z.a.at(400, 190, 1, 0.4, () => z.a.shape(box(-32, -16, 64, 32), '#a0522f', { ink: 3.4 })); }),
  e35: S((z) => z.board().L('p', 90, 0.55).arrow(120, 90, 210, 90, GOLD, 36, 8).arrow(215, 90, 305, 90, GOLD, 36, 8).arrow(310, 90, 400, 90, GOLD, 36, 8).L('p', 400, 0.42, { ghost: 0.6 })),
  e36: S((z) => z.board().L('p', 130, 0.68).arrow(210, 180, 370, 56)),
  e37: S((z) => z.field().L('p', 170, 0.64).L('p', 270, 0.64).D('k', 420, 0.46).heart(220, 46, 22)),
  e38: S((z) => z.hall().L('r', 100, 0.5).L('q', 240, 0.5).L('r', 380, 0.5).o('shield', 172, 222, 0.8, { color: '#2f5fa8' }).o('shield', 308, 222, 0.8, { color: '#2f5fa8' })),
  e39: S((z) => { z.night(); z.D('q', 200, 0.56, { rot: -0.1 }).zzz(260, 80); z.glass(390, 222, 1.1); }),
  e40: S((z) => { z.field(); z.D('n', 300, 0.62, { rot: 0.12 }); z.a.stroke('M112,60C160,150 210,150 262,138', 6, '#8a5a34'); z.a.shape('M80,30h60v36h-60Z', '#8a5a34', { ink: 3 }); z.cross(96, 150, 26); }),
  e41: S((z) => { z.hall('#6d6577'); z.a.shape('M150,214V90Q240,-20 330,90V214Z', '#7a4d2a', { ink: 5 }); z.a.stroke('M240,34V214M165,120h150M165,170h150', 4); z.chainx(150, 90, 330, 190).chainx(330, 90, 150, 190); z.D('b', 420, 0.44); }),
  e42: S((z) => { z.hall(); z.a.shape('M150,214V80Q240,0 330,80V214Z', '#1c1718', { ink: 5 }); for (let i = 0; i < 6; i++) z.a.stroke(`M${170 + i * 28},40V200`, 7, '#565a63'); z.a.stroke('M150,90h180M150,150h180', 7, '#565a63'); z.D('r', 420, 0.46).D('k', 62, 0.46).cross(240, 120, 34); }),
  e43: S((z) => { z.desk('#4a4453'); z.D('n', 150, 0.45).D('q', 240, 0.45).D('b', 330, 0.45); for (const f of [0, 1]) z.a.shape(f ? 'M480,-5H300C330,90 330,150 372,240H480Z' : 'M0,-5H180C150,90 150,150 108,240H0Z', a0(z, '#a33a30', '#5a1a1c'), { ink: 4 }); }),
  e44: S((z) => { z.board('#4a5a68'); z.L('n', 130, 0.55); z.a.glow(330, 90, 150, '#ffe08a', 0.9); z.a.shape(oval(330, 88, 44), '#fff2b8', { ink: 4 }); z.a.shape(box(314, 128, 32, 30), '#9aa0ab', { ink: 3 }); z.a.stroke('M316,138h28M316,148h28M318,92l12,14l14,-22', 3); }),
  e45: S((z) => { z.desk(); z.fallen('p', 110, 0.55, 'light'); z.a.shape('M250,190l20,-60h130l20,60Z', '#f0cf6a', { ink: 4 }); z.a.shape('M250,190h170v20H250Z', '#e8e2d2', { ink: 3 }); z.spin(300, 70, 40); }),
  e46: S((z) => { z.desk(); z.a.shape('M180,40H300C300,110 280,140 252,150V178h34v24H194v-24h34V150C200,140 180,110 180,40Z', a0(z, '#fff2b8', '#a8741c'), { ink: 4.5 }); z.a.stroke('M180,56C130,50 140,116 196,118M300,56C350,50 340,116 284,118', 9); z.a.stroke('M180,56C130,50 140,116 196,118M300,56C350,50 340,116 284,118', 4, GOLD); z.fallen('p', 390, 0.4, 'light'); }),
  e47: S((z) => z.chapel().o('book', 340, 220, 1.4, { color: '#5d3a2a' }).L('n', 180, 0.6).coin(340, 120, 26)),
  e48: S((z) => z.chapel().L('b', 200, 0.62).coin(330, 110, 28).o('candle', 420, 222, 1).o('candle', 60, 222, 1)),
  e49: S((z) => z.desk('#5d4a6b').fallen('n', 130, 0.55, 'light').heart(330, 110, 50).plus(330, 104, 22)),
  e50: S((z) => { z.field(); z.o('sun', 240, 70, 1.05); z.L('p', 240, 0.62).crown(240, 88, 0.72).heart(380, 110, 30); }),
  // ------------------------------------------------ Medium
  m1: S((z) => z.field().L('p', 80, 0.55).L('p', 190, 0.55).L('p', 300, 0.55).L('p', 410, 0.55)),
  m2: S((z) => { z.hall(); z.L('p', 150, 0.8, { set: { base: '#9aa0ab', hi: '#eef1f5', mid: '#5d626d', low: '#2c2f36' } }); z.hit(300, 150, 46); z.D('k', 410, 0.5); }),
  m3: S((z) => z.fire().D('k', 180, 0.56).L('n', 330, 0.56, { flip: 1 }).hit(256, 110, 38)),
  m4: S((z) => z.night('#4a5468').L('r', 110, 0.5, { ghost: 0.7 }).L('q', 240, 0.5, { ghost: 0.55 }).L('n', 370, 0.5, { ghost: 0.7 }).mist(170, 16, 0.75)),
  m5: S((z) => z.field().L('n', 170, 0.6).L('n', 330, 0.6).plus(440, 60, 22, GOLD)),
  m6: S((z) => z.chapel().L('b', 180, 0.6).L('b', 300, 0.6).plus(240, 50, 20, GOLD)),
  m7: S((z) => { z.field().L('r', 240, 0.62); z.a.stroke('M240,60C330,40 380,90 420,60', 3); z.a.at(410, 90, 1, 0.1, () => { z.a.shape(box(-34, -20, 68, 40), '#f4e6bf', { ink: 3 }); z.a.stroke('M-22,-6h44M-22,6h30', 2.4); }); z.arrow(60, 140, 160, 140); }),
  m8: S((z) => z.desk('#50603f').L('p', 60, 0.42).L('p', 125, 0.42).L('p', 190, 0.42).arrow(225, 120, 290, 120).L('n', 370, 0.56)),
  m9: S((z) => z.desk('#50603f').L('n', 70, 0.46).L('b', 170, 0.46).arrow(222, 120, 292, 120).L('r', 375, 0.58)),
  m10: S((z) => z.field('#d9b98a', '#9a8a4a').L('b', 100, 0.54).spin(235, 110, 50).L('n', 370, 0.56)),
  m11: S((z) => { z.chapel(); z.beam(170, 60, 310, 130).beam(310, 60, 170, 130); z.L('b', 130, 0.58).L('b', 350, 0.58); }),
  m12: S((z) => { z.field(); z.a.shape('M150,240L175,172H305L330,240Z', '#8a5a34', { ink: 4 }); z.L('n', 240, 0.46, { y: 176 }).L('p', 80, 0.46).cross(400, 80, 18).D('b', 420, 0.48); }),
  m13: S((z) => { z.board(); z.beam(110, 130, 400, 130, '#ffd34d', 16); z.L('r', 100, 0.58).D('k', 400, 0.52).hit(330, 130, 32); }),
  m14: S((z) => { z.field('#8fb7e0', '#c9d6e6'); clouds(z.a, 200, 7, '#f4f8fb', 3); z.a.glow(240, 80, 190, '#ffe08a', 0.8); z.L('r', 240, 0.58, { y: 214 }); z.wings(240, 110, 0.9); }),
  m15: S((z) => { z.board('#4a3f63'); z.beam(20, 226, 460, 14, '#ffd34d', 18); z.L('b', 110, 0.58).hit(400, 44, 34); }),
  m16: S((z) => z.field().L('p', 110, 0.5, { y: 226 }).L('p', 230, 0.5, { y: 200 }).L('p', 350, 0.5, { y: 174 }).chainx(136, 158, 206, 134).chainx(256, 132, 326, 108)),
  m17: S((z) => z.board('#5b7a5a').L('p', 240, 0.68).arrow(170, 130, 60, 130).arrow(310, 130, 420, 130)),
  m18: S((z) => { z.field(); z.o('banner', 70, 226, 1.2, { color: '#2f5fa8' }); z.L('p', 190, 0.6).L('p', 340, 0.6).arrow(190, 60, 260, 26, GOLD, 0, 8).arrow(340, 60, 410, 26, GOLD, 0, 8); }),
  m19: S((z) => z.board().L('p', 120, 0.66).arrow(195, 130, 320, 130, RED).D('n', 390, 0.5, { rot: 0.2 })),
  m20: S((z) => z.board('#8a6a86').D('r', 210, 0.5).L('p', 110, 0.6).arrow(150, 60, 330, 70, GOLD, 50).L('p', 350, 0.5, { ghost: 0.6 })),
  m21: S((z) => { z.field('#9fd0c8'); z.L('p', 200, 0.62, { rot: 0.1 }); for (const [x, y] of [[40, 90], [20, 130], [50, 170]]) z.a.stroke(`M${x},${y}h80q20,-2 14,-16`, 6, '#f4f8fb'); z.arrow(280, 110, 360, 110, GOLD, 24, 9).arrow(365, 110, 445, 110, GOLD, 24, 9); }),
  m22: S((z) => z.hall('#8a8378').L('k', 330, 0.55).L('r', 150, 0.55).arrow(300, 60, 200, 34, GOLD, 26, 9).arrow(170, 200, 300, 200, GOLD, 0, 9)),
  m23: S((z) => z.fire().L('r', 340, 0.56).L('k', 150, 0.55).arrow(200, 90, 290, 90)),
  m24: S((z) => { z.hall('#6a7a6a'); z.a.shape('M130,214V70Q240,-10 350,70V214Z', '#2b2320', { ink: 5 }); z.a.glow(240, 130, 130, '#ffb54d', 0.7); z.L('k', 200, 0.46, { y: 212 }).heart(305, 120, 30).heart(400, 80, 18); }),
  m25: S((z) => { z.desk('#4a3a5a'); z.o('sword', 420, 70, 1, {}, -2.2); z.crown(240, 190, 2.5); z.hit(330, 84, 28); }),
  m26: S((z) => z.board('#8a6a4a').L('p', 240, 0.5).L('k', 90, 0.5).arrow(110, 60, 370, 90, GOLD, 60).L('k', 390, 0.5, { ghost: 0.6 })),
  m27: S((z) => { z.board('#6a4a5a').L('p', 130, 0.62).crown(130, 70, 0.75).L('k', 350, 0.55).spin(240, 110, 42); }),
  m28: S((z) => z.board('#8a4a3a').L('k', 80, 0.5).L('r', 200, 0.55).arrow(250, 130, 330, 130, RED).hit(350, 120, 30).D('k', 415, 0.52)),
  m29: S((z) => { z.night('#5a2430'); z.fallen('p', 100, 0.5, 'light'); z.L('q', 230, 0.56).o('sword', 330, 150, 1, {}, 1.2).drops(420, 130, 3); }),
  m30: S((z) => { z.glory('#8a2f22', '#ffb54d'); z.L('n', 240, 0.6, { rot: -0.3, y: 214 }); z.D('p', 70, 0.46).D('p', 410, 0.46); z.hit(330, 70, 26); }),
  m31: S((z) => { z.field('#c9d6d0'); z.a.shape(box(50, 110, 130, 100), '#f1ead6', { ink: 4 }); z.a.shape('M36,112L115,46L194,112Z', '#e4dac0', { ink: 4 }); z.plus(115, 156, 30, RED); z.L('p', 270, 0.55).L('n', 390, 0.55); }),
  m32: S((z) => { z.hall('#7a4d4a'); z.a.shape(box(20, 160, 440, 24), '#7a4d2a', { ink: 4 }); z.a.shape(oval(240, 142, 74, 26), '#c97b3a', { ink: 4 }); z.a.stroke('M200,128q40,-18 80,0', 3); z.a.shape('M302,134q40,-24 54,-2q-20,22 -54,14Z', '#e0a060', { ink: 3 }); z.o('candle', 90, 160, 0.9).o('candle', 420, 160, 0.9).heart(240, 60, 34); }),
  m33: S((z) => { z.desk('#5a6f70'); z.a.shape('M120,80h240v124H120Z', '#a8522f', { ink: 5 }); z.a.stroke('M200,80V56h80v24', 10); z.a.shape(oval(240, 142, 44), '#f7f0dc', { ink: 4 }); z.plus(240, 142, 30, RED); }),
  m34: S((z) => { z.glory('#8a2a2a', '#ffcf7a'); z.heart(240, 120, 88); z.crown(240, 66, 0.9); }),
  m35: S((z) => { z.waves0(); z.a.shape('M250,170C240,110 262,60 300,34C304,80 326,120 372,168Z', '#6f8290', { ink: 4.5 }); z.a.stroke('M282,90q10,20 6,50', 3); z.coin(130, 90, 30).coin(180, 50, 20).coin(80, 48, 18); }),
  m36: S((z) => { z.desk('#6b4f36'); z.a.at(150, 118, 1.25, -0.06, () => { z.a.shape(box(-60, -82, 120, 160), '#f0dfb2', { ink: 3.4 }); z.a.stroke('M-40,-60h80M-36,58h72', 4); }); z.D('q', 150, 0.34, { y: 188 }); z.coin(300, 170, 28).coin(350, 180, 28).coin(400, 168, 28).o('dagger', 330, 110, 0.9, {}, 0.5); }),
  m37: S((z) => { z.desk('#4f5a48'); z.o('chest', 250, 214, 1.7); z.coin(120, 200, 24).coin(400, 200, 24).pile(250, 116, 12, 1.2); }),
  m38: S((z) => { z.hall('#8a6a4a'); for (const y of [104, 206]) z.a.shape(box(20, y, 440, 14), '#7a4d2a', { ink: 3.4 }); for (let i = 0; i < 6; i++) z.L('pnbprn'[i], 65 + i * 70, 0.22, { y: 105 }); for (let i = 0; i < 6; i++) z.L('nprbpn'[i], 65 + i * 70, 0.22, { y: 207 }); }),
  m39: S((z) => { z.hall('#6a5a6a'); z.a.shape(box(20, 186, 440, 18), '#7a4d2a', { ink: 4 }); ['#4a7f8c', '#8a5aa8', '#a8522f', '#50803f'].forEach((c, i) => z.card(80 + i * 86, 120, 0.94, 0, c)); z.card(428, 116, 1, 0.12, GOLD); z.a.glow(428, 110, 80, '#ffe08a', 0.7); }),
  m40: S((z) => { z.field('#d9c08a', '#c9a45a'); z.a.shape(oval(240, 200, 150, 30), '#a8803f', { ink: 4 }); z.a.stroke(oval(240, 200, 110, 21) + oval(240, 200, 68, 12), 3); z.D('n', 240, 0.5, { y: 236, rot: 0.1 }); z.a.shape('M90,206Q240,256 390,206V240H90Z', '#a8803f', { ink: 0 }); z.a.stroke('M120,212Q240,240 360,212', 3); }),
  m41: S((z) => { z.board('#4a6a8a'); z.tile(240, 190, 90); z.L('q', 180, 0.5, { y: 200 }).L('n', 300, 0.5, { y: 200 }); z.a.glow(240, 110, 150, '#ffe08a', 0.5); }),
  m42: S((z) => z.board('#8a7a5a').wall(240, 222, 170, 150).D('r', 60, 0.44).arrow(105, 120, 150, 120, RED, 0, 8)),
  m43: S((z) => { z.field(); z.a.shape(oval(240, 206, 60, 18), '#5a4630', { ink: 3 }); z.a.shape(oval(240, 184, 42, 38), a0(z, '#6a6f7a', '#23252b'), { ink: 4 }); for (const [x, y] of [[196, 164], [240, 142], [284, 164]]) z.a.shape(box(x - 6, y - 12, 12, 16), '#8a5a34', { ink: 3 }); z.D('p', 90, 0.5).arrow(140, 110, 200, 134, RED, 20, 8); z.hit(340, 90, 28); }),
  m44: S((z) => { z.night('#3a4a5a'); z.a.shape('M250,214L340,84L430,214Z', '#c9b48c', { ink: 4 }); z.a.shape('M320,214L340,140L362,214Z', '#2b2320', { ink: 3 }); z.a.glow(170, 200, 110, '#ffb54d', 0.8); z.L('p', 70, 0.5).L('p', 180, 0.5); }),
  m45: S((z) => { z.night('#33506a'); z.a.at(130, 130, 1, -0.4, () => { z.a.shape(box(-90, -22, 70, 44), '#8a5a34', { ink: 4 }); z.a.shape(box(-22, -28, 80, 56), GOLD, { ink: 4 }); z.a.shape(box(56, -34, 22, 68), '#8a5a34', { ink: 4 }); }); z.beam(210, 96, 420, 60, '#fff2b8', 26); z.D('r', 340, 0.36).D('q', 420, 0.36); }),
  m46: S((z) => { z.board('#7a6a9a'); z.L('n', 240, 0.5, { y: 160, fly: 1 }); z.a.stroke('M240,-5v30M210,-5v36M270,-5v36', 3, '#8a5a34'); z.tile(100, 205, 44).tile(240, 210, 44).tile(380, 205, 44); }),
  m47: S((z) => { z.desk('#3f5a6b'); z.glass(130, 220, 1.4); z.spin(330, 118, 74, BLUE); z.L('p', 330, 0.3, { y: 168 }); }),
  m48: S((z) => { z.night('#4a2f63'); z.D('k', 130, 0.55); z.a.shape('M250,96C230,40 300,10 330,34C370,4 440,30 424,82C450,130 390,160 350,140C310,166 240,150 250,96Z', '#f1ead6', { ink: 4 }); z.a.shape(oval(228, 140, 11), '#f1ead6', { ink: 3 }); z.a.shape(oval(204, 156, 7), '#f1ead6', { ink: 3 }); z.D('n', 338, 0.26, { y: 138 }); }),
  m49: S((z) => { z.board('#8a3a3a'); z.a.at(20, 130, 1.65, Math.PI / 2, () => prop.sword(z.a)); z.D('k', 230, 0.5).D('q', 370, 0.5); z.hit(300, 120, 26); }),
  m50: S((z) => { z.field(); z.L('p', 220, 0.42).L('p', 290, 0.42); z.L('r', 130, 0.5, { y: 140, fly: 1 }); z.arrow(200, 60, 410, 130, GOLD, 40); z.wings(130, 84, 0.6); }),
  // ------------------------------------------------ Elite
  x1: S((z) => { z.glory('#3a5a7a'); z.L('k', 110, 0.55).L('r', 370, 0.55).spin(240, 116, 60); }),
  x2: S((z) => { z.fire('#6a3a22'); z.fallen('n', 240, 0.4).fallen('b', 400, 0.4); z.L('p', 90, 0.62).arrow(130, 70, 240, 100, GOLD, 40, 9).arrow(250, 90, 390, 100, GOLD, 46, 9); }),
  x3: S((z) => { z.chapel('#7a5a7a'); z.L('b', 110, 0.54).L('b', 370, 0.54).L('b', 240, 0.62); }),
  x4: S((z) => { z.field('#e0a86a', '#8a7a3f'); z.L('n', 110, 0.54, { rot: 0.14 }).L('n', 240, 0.54, { rot: 0.14 }).L('n', 370, 0.54, { rot: 0.14 }); z.mist(224, 6, 0.6); }),
  x5: S((z) => { z.night('#3a3f5a'); for (const [x, y] of [[60, 196], [150, 190], [240, 188], [330, 190], [420, 196]]) z.L('p', x, 0.36, { y }); for (const x of [30, 135, 240, 345, 450]) z.L('p', x, 0.5, { y: 232 }); const d = 'M250,-5L210,60h40L200,130'; z.a.stroke(d, 13); z.a.stroke(d, 7, '#ffe98a'); }),
  x6: S((z) => { z.fire('#5a1418'); z.L('n', 200, 0.62); z.o('cleaver', 350, 200, 1.4, {}, 0.3).drops(400, 100, 5).drops(90, 60, 3); }),
  x7: S((z) => { z.glory('#7a2a4a'); z.L('q', 240, 0.6); z.pile(110, 214, 12, 1.2).pile(370, 214, 12, 1.2); }),
  x8: S((z) => { z.glory('#2f5a8a'); z.L('p', 240, 0.72); z.crown(240, 66, 1.05); }),
  x9: S((z) => { z.night('#4a1a3a'); z.a.glow(250, 100, 180, '#c23a6a', 0.7); z.D('n', 130, 0.6, { set: { robe: '#8a1a2a', trim: '#e2574c' } }).D('n', 330, 0.6, { set: { robe: '#8a1a2a', trim: '#e2574c' } }); for (const x of [147, 347]) z.a.glow(x, 82, 34, '#ff5a3a', 1); }),
  x10: S((z) => { z.night('#2f4a6a'); z.wall(300, 224, 110, 140, '#6a7a8a'); z.L('r', 200, 0.6, { ghost: 0.75 }); z.a.glow(200, 130, 150, '#9fd8f5', 0.6); z.arrow(270, 110, 430, 110, '#9fd8f5'); }),
  x11: S((z) => { z.night('#3a2f6a'); z.L('p', 320, 0.56); z.L('b', 210, 0.62, { ghost: 0.7 }); z.a.glow(210, 110, 150, '#c9a2ee', 0.7); z.mist(210, 7, 0.6); }),
  x12: S((z) => { z.night('#3a3a5a'); z.a.shape('M330,222V130Q375,80 420,130V222Z', '#8a8378', { ink: 4 }); z.a.stroke('M352,146h46M375,124v52', 4); z.a.glow(180, 120, 170, '#ffe08a', 0.8); z.L('k', 180, 0.56, { y: 206, ghost: 0.9 }); z.wings(180, 100, 0.75); }),
  x13: S((z) => { z.fire('#6a1a3a'); z.beam(60, 50, 240, 120, '#ff7a4a', 14).beam(420, 50, 240, 120, '#ff7a4a', 14); z.D('k', 240, 0.54); z.L('b', 60, 0.42).L('r', 420, 0.42); z.hit(240, 100, 40); }),
  x14: S((z) => { z.hall('#4f5f7a'); z.L('k', 240, 0.58); z.L('n', 110, 0.5).L('n', 370, 0.5, { flip: 1 }); z.o('shield', 175, 226, 0.95, { color: '#b98332' }).o('shield', 305, 226, 0.95, { color: '#b98332' }); }),
  x15: S((z) => { z.chapel('#7a5a3a'); z.L('n', 330, 0.52, { ghost: 0.6 }); z.L('b', 200, 0.64); z.crown(200, 40, 0.5); }),
  x16: S((z) => { z.hall('#5a6a5a'); z.L('n', 340, 0.52, { ghost: 0.6 }); z.L('r', 190, 0.66); z.o('banner', 60, 226, 1.2, { color: '#a8741c' }); }),
  x17: S((z) => { z.fire('#7a2a1a'); z.L('k', 230, 0.6); z.o('sword', 340, 226, 1.35, {}, 0.25).o('shield', 128, 226, 1.25, { color: '#2f5fa8' }); }),
  x18: S((z) => { z.night('#2f3f5a'); z.glass(190, 226, 1.6); z.a.shape('M290,240C290,150 330,96 370,96C420,96 450,150 450,240Z', '#23252b', { ink: 4 }); z.a.shape(oval(370, 130, 26, 28), '#0f0d14', { ink: 3 }); z.a.shape(oval(361, 128, 4), '#ffd34d', { ink: 0 }); z.a.shape(oval(380, 128, 4), '#ffd34d', { ink: 0 }); z.arrow(330, 190, 250, 150, GOLD, 10, 8); }),
  x19: S((z) => { z.board('#7a4a7a'); z.D('p', 110, 0.62).arrow(180, 120, 300, 120, GOLD, 40).L('p', 370, 0.62); z.a.glow(370, 120, 110, '#ffe08a', 0.6); }),
  x20: S((z) => { z.night('#2a4a3a'); z.a.shape('M60,240Q240,170 420,240Z', '#4a3a2a', { ink: 4 }); z.a.glow(240, 130, 170, '#8affb0', 0.7); z.L('q', 240, 0.56, { y: 214, ghost: 0.9 }); z.o('skull', 90, 222, 0.7).o('skull', 400, 222, 0.7); }),
  x21: S((z) => { z.night('#5a1f2f'); z.D('p', 170, 0.46).D('r', 330, 0.46); z.D('k', 250, 0.5); z.L('n', 90, 0.6); z.hit(200, 70, 34); }),
  x22: S((z) => { z.field('#e0a86a', '#7a7a4a'); z.L('r', 60, 0.5); z.beam(90, 110, 390, 110, '#ffd34d', 16); z.D('k', 420, 0.4); z.hit(396, 104, 40); }),
  x23: S((z) => { z.fire('#5a1a4a'); z.L('n', 230, 0.44, { rot: -0.3, y: 130, fly: 1 }); z.beam(80, 170, 400, 170, '#ff7a4a', 18); z.L('r', 70, 0.52).D('k', 410, 0.5); z.hit(340, 168, 32); }),
  x24: S((z) => { z.field('#c96a4a', '#6a5a3a'); z.L('p', 90, 0.5); z.a.glow(90, 130, 80, '#ffe08a', 0.8); z.D('r', 230, 0.56).D('q', 330, 0.6).D('n', 430, 0.56); }),
  x25: S((z) => { z.glory('#8a1a3a', '#ff9a5a'); z.L('q', 150, 0.58, { rot: 0.4, y: 210 }); z.hit(290, 110, 46); z.D('k', 400, 0.54, { rot: 0.16 }); }),
  x26: S((z) => { z.glory('#6a3a8a'); z.L('q', 160, 0.6).L('q', 320, 0.6); }),
  x27: S((z) => { z.hall('#5a5f6a'); const set = { base: '#8d929c', hi: '#eef1f5', mid: '#555a64', low: '#23252b' }; for (const x of [80, 187, 294, 400]) z.L('p', x, 0.56, { set }); z.a.stroke('M20,176h440', 14); z.a.stroke('M20,176h440', 8, '#9aa0ab'); }),
  x28: S((z) => { z.waves0('#2f6a5a'); const n = (x0, x1, y1) => { const d = `M${x0},240C${x0 - 30},170 ${x1 + 30},150 ${x1},${y1 + 20}`; z.a.stroke(d, 36); z.a.stroke(d, 28, '#4f8a5a'); z.a.shape(`M${x1 - 26},${y1 + 26}Q${x1 - 30},${y1 - 22} ${x1 + 8},${y1 - 20}L${x1 + 52},${y1 + 4}L${x1 + 20},${y1 + 14}L${x1 + 46},${y1 + 24}Q${x1 + 6},${y1 + 38} ${x1 - 26},${y1 + 26}Z`, '#5fa34f', { ink: 4 }); z.a.shape(oval(x1 + 4, y1 - 2, 5), '#ffd34d', { ink: 2 }); }; n(160, 100, 70); n(330, 360, 80); n(240, 230, 36); }),
  x29: S((z) => { z.night('#4a3a3a'); z.a.shape('M180,-5h120v24h-120Z', '#8a5a34', { ink: 4 }); z.a.stroke('M195,20L215,92M285,20L265,92M240,20V60', 3, '#f4e6bf'); z.D('q', 240, 0.4, { y: 214 }); z.arrow(300, 180, 400, 180, RED).arrow(180, 180, 80, 180, RED); }),
  x30: S((z) => { z.board('#5a3a4a'); z.D('k', 410, 0.5).D('n', 290, 0.5); z.a.at(60, 120, 1.7, Math.PI / 2, () => prop.dagger(z.a)); z.beam(210, 118, 260, 118, '#e2574c', 6); z.chainx(320, 120, 390, 120); }),
  x31: S((z) => { z.night('#2f4a2a'); z.a.glow(210, 130, 160, '#a8e05a', 0.8); z.L('p', 210, 0.7, { set: { robe: '#5a8a2a', trim: '#a8e05a', base: '#c9dba0' } }); z.o('skull', 360, 222, 0.95); for (const [x, y, r] of [[120, 70, 10], [290, 50, 13], [310, 100, 7], [150, 120, 6]]) z.a.shape(oval(x, y, r), '#a8e05a', { ink: 2.4 }); }),
  x32: S((z) => { z.board('#4a5a7a'); z.L('n', 240, 0.54); z.arrow(180, 90, 110, 70, GOLD, 0, 9).arrow(320, 90, 370, 70, GOLD, 0, 9); z.D('p', 60, 0.48).D('r', 420, 0.5).ice(420, 224, 48, 140); }),
  x33: S((z) => { z.glory('#7a1a3a', '#ffb54d'); z.L('n', 240, 0.58); z.D('k', 80, 0.5).D('q', 400, 0.5); z.hit(150, 80, 24).hit(330, 80, 24); }),
  x34: S((z) => { z.fire('#4a3a3a'); z.a.at(210, 150, 1, -0.12, () => { z.a.shape('M-110,-34H100V34H-110Q-140,0 -110,-34Z', a0(z, '#8d929c', '#2c2f36'), { ink: 5 }); z.a.shape(box(92, -42, 22, 84), '#555a64', { ink: 4 }); }); z.a.shape(oval(150, 200, 34), '#7a4d2a', { ink: 5 }); z.a.stroke('M150,166v68M116,200h68', 4); z.hit(370, 116, 50); }),
  x35: S((z) => { z.glory('#2f3f7a'); z.beam(40, 220, 440, 20, '#ffd34d', 20); z.L('q', 110, 0.5).L('b', 230, 0.5); z.hit(410, 46, 38); }),
  x36: S((z) => { z.night('#4a0f1f'); z.o('moon', 80, 60, 0.7); z.L('q', 240, 0.6, { set: { robe: '#8a1020', base: '#e6dcd6', trim: '#c0322b' } }); for (const f of [-1, 1]) z.a.at(240, 120, [f, 1], () => z.a.shape('M26,10C60,-60 120,-60 170,-30C150,-20 150,0 156,14C136,4 118,12 112,30C98,16 76,20 66,40C56,24 40,24 26,34Z', '#2a0c14', { ink: 3.4 })); z.drops(400, 170, 3); }),
  x37: S((z) => { z.field('#f0b86a', '#a87a3f'); z.L('p', 180, 0.68, { rot: 0.16 }); for (const y of [80, 120, 160]) z.a.stroke(`M20,${y}h${60 + y * 0.3}`, 6, '#fff4d8'); z.arrow(260, 130, 440, 130); z.D('r', 60, 0.01); }),
  x38: S((z) => { z.waves0('#2f5a8a'); z.a.shape('M60,170H420Q400,232 330,236H150Q80,232 60,170Z', '#7a4d2a', { ink: 5 }); z.L('p', 130, 0.4, { y: 178 }).L('q', 240, 0.42, { y: 178 }).L('p', 350, 0.4, { y: 178 }); }),
  x39: S((z) => { z.glory('#2f5a7a'); z.o('banner', 240, 226, 1.45, { color: '#2f5fa8' }); z.L('n', 110, 0.5).L('b', 360, 0.5).L('p', 430, 0.42).L('p', 40, 0.42); }),
  x40: S((z) => { z.desk('#4a2f1f'); z.pile(120, 214, 16, 1.5).pile(370, 214, 16, 1.5); z.fallen('k', 160, 0.52); z.crown(350, 120, 1); }),
  x41: S((z) => { z.night('#3a2f5a'); z.a.shape(box(236, 10, 8, 216), a0(z, '#ffe9a0', GOLD), { ink: 3 }); z.L('n', 120, 0.56).L('n', 360, 0.56, { flip: 1, ghost: 0.75 }); z.a.glow(360, 110, 120, '#9fd8f5', 0.5); }),
  x42: S((z) => { z.hall('#5a3f2f'); z.a.shape('M150,30h180v90q0,70 -90,100q-90,-30 -90,-100Z', '#7a4d2a', { ink: 5 }); z.D('k', 240, 0.36, { y: 186 }); z.crown(240, 34, 0.7); z.o('sword', 60, 210, 1.1, {}, 0.3).o('sword', 420, 210, 1.1, {}, -0.3); }),
  x43: S((z) => { z.board('#7a7a7a', ['#f4f0e4', '#1f1c1f']); z.L('b', 170, 0.6).arrow(235, 130, 320, 130).D('b', 380, 0.6, { ghost: 0.85 }); }),
  x44: S((z) => { z.night('#1f3a4a'); z.a.at(240, 124, 1.5, () => { z.a.shape('M-6,-100h12V60h-12Z', '#3d2a1f', { ink: 0, a: 0 }); }); z.a.shape('M120,-5L160,240H330L350,-5Z', '#ffe9b0', { a: 0.35, ink: 0 }); z.L('n', 240, 0.54, { rot: 0.1, y: 190, fly: 1 }); z.a.shape('M150,46Q240,-46 330,46L300,40L270,50L240,40L210,50L180,40Z', '#c25a4a', { ink: 4 }); z.a.stroke('M152,46L206,96M328,46L276,96', 2.6); z.D('p', 50, 0.4).D('p', 430, 0.4); }),
  x45: S((z) => { z.hall('#6a5a3f'); z.L('q', 330, 0.56); z.L('p', 180, 0.6); z.o('shield', 100, 226, 1.7, { color: '#b98332' }); z.hit(40, 90, 30); }),
  x46: S((z) => { z.fire('#6a2a1a'); z.D('k', 410, 0.52); z.hit(90, 170, 24).hit(180, 130, 34).hit(300, 90, 50); }),
  x47: S((z) => { z.night('#2f4f7a'); z.glass(150, 226, 1.6).ice(150, 228, 90, 214); z.D('k', 360, 0.54, { rot: 0.05 }).ice(360, 228, 62, 190); }),
  x48: S((z) => { z.chapel('#8a5a6a'); z.L('k', 180, 0.56).L('q', 300, 0.56); z.heart(240, 40, 26); z.bubble(240, 130, 150, 116, '#ffc9d6'); }),
  x49: S((z) => { z.fire('#4a2a5a'); z.o('banner', 240, 226, 1.4, { color: '#8a5aa8' }); z.L('n', 120, 0.58).L('b', 360, 0.58); z.hit(240, 190, 22); }),
  x50: S((z) => { z.glory('#7a5a1a'); 'pnbrqk'.split('').forEach((t, i) => z.L(t, 48 + i * 77, 0.42)); }),
  // ------------------------------------------------ Legendary
  l1: S((z) => { z.glory('#5a2a9a', '#ffe8a8'); z.a.glow(240, 110, 210, '#e0b8ff', 0.6); const set = { trim: '#ffd968' }; z.L('q', 165, 0.6, { set: { ...set, robe: '#7a3ab0' } }).L('q', 315, 0.6, { set: { ...set, robe: '#c03a7a' } }); z.a.shape(oval(240, 150, 1), GOLD, { ink: 0 }); }),
  l2: S((z) => { z.glory('#4a2a8a', '#ffe8a8'); for (const x of [150, 240, 330]) z.L('p', x, 0.38, { y: 178 }); z.L('k', 240, 0.52, { y: 206 }); for (const x of [70, 155, 325, 410]) z.L('p', x, 0.52, { y: 230 }); }),
  l3: S((z) => { z.glory('#6a2a7a', '#ffd38a'); z.o('sun', 240, 150, 2.1); hills(z.a, 212, '#3a2050', 10, 4); z.L('k', 240, 0.54, { y: 216 }); z.wings(240, 116, 1.05); }),
};
/** A two-color wash for flat things. */
function a0(z, c0, c1) { return z.a.lin(0, 0, 0, H, c0, c1); }
Z.prototype.waves1 = function (c = '#2f5f7a') { const a = this.a; a.shape(box(-5, -5, W + 10, H + 10), a.lin(0, 0, 0, H, light(c, 0.6), c), { ink: 0 }); for (let j = 0; j < 4; j++) { let d = `M-20,${150 + j * 24}`; for (let i = 0; i < 10; i++) d += `q27,${-20 + j * 2} 54,0`; a.shape(d + `V${H + 5}H-20Z`, light(c, 0.3 - j * 0.08), { ink: 2.6 }); } return this; };

function gild(c, tier) {
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, W, H), leg = tier === 'l';
  (leg ? ['#ffe9a0', '#c9a2ee', '#fff6d0', '#a86ae0', '#ffe08a'] : ['#8a5c14', '#ffe9a0', '#c98f27', '#fff2b8', '#8a5c14']).forEach((k, i, l) => g.addColorStop(i / (l.length - 1), k));
  x.strokeStyle = '#1a1412'; x.lineWidth = 15; x.strokeRect(0, 0, W, H); x.strokeStyle = g; x.lineWidth = 11; x.strokeRect(0, 0, W, H);
  x.fillStyle = g; x.strokeStyle = '#1a1412'; x.lineWidth = 2;
  for (const [X, Y] of [[0, 0], [W, 0], [0, H], [W, H]]) { x.beginPath(); x.moveTo(X, Y - 30); x.lineTo(X + 30, Y); x.lineTo(X, Y + 30); x.lineTo(X - 30, Y); x.closePath(); x.fill(); x.stroke(); }
  return c;
}
export function cardArt(id) {
  const tier = id[0], z = new Z(id, tier.charCodeAt(0) * 100 + +id.slice(1));
  SCENE[id](z);
  const f = finish(z.a); return tier === 'e' || tier === 'm' ? f.color : gild(f.color, tier);
}
export const GROUP = Object.fromEntries(Object.keys(SCENE).map((id) => [id, () => ({ [`cards/${id}`]: { c: cardArt(id), q: 0.82 } })]));
export const sheet = (from = 0, n = 40, ids) => { ids ??= Object.keys(SCENE).slice(from, from + n); const w = 340, h = 167, k = 5, c = canvas(w * k, h * Math.ceil(ids.length / k)), x = c.getContext('2d'); x.font = '900 20px Impact'; ids.forEach((id, i) => { const X = (i % k) * w, Y = ((i / k) | 0) * h; x.drawImage(cardArt(id), X, Y, w - 4, h - 4); x.fillStyle = '#fff'; x.fillRect(X, Y, 42, 24); x.fillStyle = '#000'; x.fillText(id, X + 4, Y + 19); }); return c; };
