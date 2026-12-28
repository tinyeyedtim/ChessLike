// The drawing studio. Shapes are inked and colored like a bold comic: strong color, a feathered black
// shadow away from the light, halftone dots on big areas and brush outlines.
import { points, bbox } from './lib/core.js';
import { dots } from './lib/comic.js';
import { Sketch } from './lib/sketch.js';
export function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const dark = (c, t = 0.3) => mix(c, '#0d0a10', t);
export const light = (c, t = 0.3) => mix(c, '#fff4d8', t);
export const alpha = (c, a) => c + Math.round(a * 255).toString(16).padStart(2, '0');

/** Smooth noise, 0 to 1. */
export function noise(seed) {
  const r = rng(seed), P = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) P[i] = r();
  const at = (x, y) => P[((x & 255) << 8) | (y & 255)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let u = x - xi, v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
  };
}

/** Pushes a color toward a bright printed one. Grays stay gray, a little cool. */
export function punch(c, k = 1) {
  const [r, g, b] = hex(c).map((v) => v / 255), hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, d = hi - lo;
  let s = d ? d / (1 - Math.abs(2 * l - 1) || 1) : 0, h = 0;
  if (d) h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  s = s < 0.12 ? s : Math.min(1, s + (1 - s) * 0.62 * k);
  const L = l > 0.88 ? l : Math.min(0.94, Math.max(0.03, 0.5 + (l - 0.45) * (1 + 0.22 * k))), C = (1 - Math.abs(2 * L - 1)) * s, X = C * (1 - Math.abs((h % 2) - 1)), m = L - C / 2;
  const p = [[C, X, 0], [X, C, 0], [0, C, X], [0, X, C], [X, 0, C], [C, 0, X]][Math.floor(h) % 6];
  return '#' + p.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
}
const lum = (c) => { const [r, g, b] = hex(c); return r * 0.3 + g * 0.59 + b * 0.11; };
const solid = (c) => typeof c === 'string' && /^#[0-9a-f]{6}/i.test(c);
export const BLACK = '#07070c';

export class Art {
  inPencil() { this.sketch = new Sketch(this.paint, 'light', { over: 0, seed: this.seed }); return this; }
  constructor(w, h, seed = 1) {
    this.w = w; this.h = h; this.seed = seed; this.r = rng(seed); this.g = rng(seed + 9); this.k = 1;
    this.paint = canvas(w, h).getContext('2d', { willReadFrequently: true });
    // Everything is drawn on one layer. This one stays empty.
    this.line = canvas(w, h).getContext('2d');
    this.ink = BLACK; this.split = 0.5; this.bigAt = 0.5;
    /** Set this to draw in pencil instead of ink. */
    this.sketch = null;
  }
  /** Draw inside a moved, turned or scaled frame. */
  at(x, y, s, rot, f) {
    if (typeof rot === 'function') { f = rot; rot = 0; }
    const sx = Array.isArray(s) ? s[0] : s, sy = Array.isArray(s) ? s[1] : s, old = this.k, c = this.paint;
    this.k = old * Math.abs(sx); c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy);
    f(this); c.restore(); this.k = old; return this;
  }
  /** Fill a shape and outline it. */
  shape(d, color, o = {}) {
    const p = typeof d === 'string' ? new Path2D(d) : d, c = this.paint, ink = o.ink ?? 3;
    if (this.sketch && typeof d === 'string') {
      if (o.a < 1 || !color) { if (ink) this.sketch.line(d, ink * 0.6); return p; }
      const st = (color.stops ?? [color]).filter(solid), b = st.sort((q, e) => lum(e) - lum(q))[Math.floor(st.length * 0.34)] ?? '#ffffff', [ax, , bx] = bbox(points(d, 5 / this.k)), l = lum(b) / 255;
      this.sketch.part(d, { k: 'body', cx: (ax + bx) / 2, r: (bx - ax) / 2, tone: l < 0.12 ? 0.92 : (1 - l) * 0.5, tint: l < 0.12 ? undefined : punch(b), thin: ink < 3 }); return p;
    }
    if (color) {
      c.save(); c.globalAlpha = o.a ?? 1;
      const st = color.stops?.filter(solid) ?? (solid(color) ? [color] : []);
      if (typeof d !== 'string' || !st.length || o.a < 1 || o.flat) { c.fillStyle = st.length === 1 ? punch(st[0]) : color; c.fill(p); }
      else this.body(d, p, color, st, ink);
      c.restore();
    }
    if (ink !== 0) this.stroke(d, ink, o.inkColor);
    return p;
  }
  body(d, p, color, st, ink) {
    const c = this.paint, k = this.k, pts = points(d, 5 / k), [ax, ay, bx, by] = bbox(pts), w = bx - ax, h = by - ay, big = w * k > this.w * this.bigAt;
    const by2 = [...st].sort((a, b) => lum(b) - lum(a)), base = punch(by2[Math.floor(by2.length * 0.34)]), low = punch(mix(by2.at(-1) === by2[0] ? by2[0] : by2.at(-1), dark(by2[0], 0.55), 0.6));
    c.clip(p);
    if (ink === 0 || big) {
      // Sky, floor and other big areas: clean color, dots toward one end.
      c.fillStyle = color.stops ? color : base; c.fill(p);
      if (h * k > 30 && w * k > 60) dots(c, Math.max(ax, -20 / k), ay, bx, by, 9 / k, (X, Y) => 0.8 - ((Y - ay) / h) * 1.5, alpha(BLACK, 0.34));
      return;
    }
    c.fillStyle = base; c.fill(p);
    if (w * k < 9 || h * k < 7) return;
    // Light from the left: color, a darker tone, then solid shadow with a feathered edge.
    const r = w / 2, cx = (ax + bx) / 2, g = this.g, step = 4.2 / k;
    const edge = (at, len, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(bx + 2, ay - 2); let y = ay - 2; const e = cx + r * at; while (y < by + step) { const q = e + Math.sin(y * 0.05 * k) * r * 0.06; c.lineTo(q, y); c.lineTo(q - len * (0.3 + g() * 0.9), y + step / 2); y += step; } c.lineTo(bx + 2, by + 2); c.fill(); };
    edge(this.split - 0.34, Math.min(16 / k, r * 0.24), low);
    if (w * k > 16) edge(this.split + 0.12, Math.min(20 / k, r * 0.28), BLACK);
  }
  stroke(d, w = 3, color) {
    const c = this.paint, col = color ?? this.ink;
    if (this.sketch && typeof d === 'string' && (!color || w < 6)) { this.sketch.line(d, w * 0.6); return new Path2D(d); }
    c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = color && solid(color) && !/^#[01]/.test(color) ? punch(color) : col;
    if (typeof d !== 'string' || w > 6 || color) { c.lineWidth = w; c.stroke(typeof d === 'string' ? new Path2D(d) : d); }
    else for (const l of points(d, 4 / this.k)) {
      // A brush line: heavier away from the light, thin at its ends.
      const n = l.length, shut = Math.hypot(l[0][0] - l[n - 1][0], l[0][1] - l[n - 1][1]) < 2;
      for (let i = 1; i < n; i++) { const [a, b] = l[i - 1], [e, f] = l[i], t = i / n; c.lineWidth = Math.max(0.6, w * (shut ? 0.95 + 0.4 * Math.cos(Math.atan2(f - b, e - a) + 0.8) : 0.45 + 0.95 * Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.1)))); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); }
    }
    c.restore();
    return typeof d === 'string' ? new Path2D(d) : d;
  }
  shade(p, f, mode = 'source-over') { const c = this.paint; c.save(); c.clip(typeof p === 'string' ? new Path2D(p) : p); c.globalCompositeOperation = mode; f(c); c.restore(); }
  grade(g, stops) {
    const cols = stops.map((s, i) => (Array.isArray(s) ? s : [i / (stops.length - 1), s])).map(([t, c]) => [t, /^#[0-9a-f]{6}$/i.test(c) ? punch(c, 0.8) : c]);
    cols.forEach(([t, c]) => g.addColorStop(t, c)); g.stops = stops.map((s) => (Array.isArray(s) ? s[1] : s)); return g;
  }
  lin(x0, y0, x1, y1, ...stops) { return this.grade(this.paint.createLinearGradient(x0, y0, x1, y1), stops); }
  rad(x, y, r, ...stops) { return this.grade(this.paint.createRadialGradient(x, y, 0, x, y, r), stops); }
  /** Light, as rings of dots. */
  glow(x, y, r, color, a = 0.8) {
    const c = this.paint, q = punch(color); c.save(); const G = c.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, alpha(q, a * 0.75)); G.addColorStop(0.45, alpha(q, a * 0.3)); G.addColorStop(1, alpha(q, 0));
    c.globalCompositeOperation = 'screen'; c.fillStyle = G; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
  }
  shadow(x, y, rx, ry, a = 0.5) { const c = this.paint; c.save(); c.fillStyle = `rgba(7,7,12,${Math.min(0.85, a + 0.25)})`; c.beginPath(); c.ellipse(x + rx * 0.16, y, rx * 0.92, ry * 0.8, 0, 0, 7); c.fill(); c.restore(); }
}

/** An uninked page: the same picture as a pencil drawing on paper. */
export function pencil(src, o = {}) {
  const w = src.width, h = src.height, D = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, out = new ImageData(w, h), d = out.data, n = noise(31), g = o.gap ?? 6, u = o.unit ?? 1;
  const L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = (D[i * 4] * 0.3 + D[i * 4 + 1] * 0.59 + D[i * 4 + 2] * 0.11) / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!D[i * 4 + 3]) continue;
    const l = L[i], gr = n(x / 1.7, y / 1.7), q = (n(x / 40, y / 40) - 0.5) * g * 2.2;
    // Outlines where the brightness jumps, hatching where it is dark.
    const gx = L[i + (x < w - u ? u : 0)] - L[i - (x >= u ? u : 0)], gy = L[i + (y < h - u ? u * w : 0)] - L[i - (y >= u ? u * w : 0)];
    let v = Math.min(0.85, Math.max(0, Math.hypot(gx, gy) - 0.1) * 1.5);
    const line = (t, th, s) => { if (l >= th) return; const f = Math.abs((((t + q) % g) + g) % g - g / 2) / (g / 2), wd = Math.min(0.9, (th - l) * s); v = Math.max(v, Math.max(0, Math.min(0.8, (wd - f) * g * 0.35 + 0.3))); };
    line(x * 0.8 + y * 0.6, 0.62, 1.5); line(x * 0.7 - y * 0.7, 0.3, 2.4);
    v = Math.max(v, (1 - l) * 0.3) * (0.55 + 0.75 * gr);
    const P = [246, 238, 220], K = [44, 42, 50]; for (let j = 0; j < 3; j++) d[i * 4 + j] = P[j] + (K[j] - P[j]) * Math.min(1, v); d[i * 4 + 3] = D[i * 4 + 3];
  }
  const c = canvas(w, h); c.getContext('2d').putImageData(out, 0, 0); return c;
}
/** The finished picture, and its pencil version if it is asked for. */
export const finish = (a) => ({ color: a.paint.canvas, get ink() { return pencil(a.paint.canvas); } });
