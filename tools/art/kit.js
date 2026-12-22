// A small painting studio. Pictures are drawn as shapes on three layers:
//   paint: the colored underpainting      line: ink outlines      spot: areas tinted later in the game
// `finish` turns them into brush strokes, hatching and wobbling ink.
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

export class Art {
  constructor(w, h, seed = 1) {
    this.w = w; this.h = h; this.seed = seed; this.r = rng(seed);
    for (const k of ['paint', 'line', 'spot']) this[k] = canvas(w, h).getContext('2d', { willReadFrequently: true });
    this.line.lineCap = this.line.lineJoin = 'round';
    this.ink = '#1a1412';
  }
  each(f) { for (const k of ['paint', 'line', 'spot']) f(this[k]); return this; }
  /** Draw inside a moved, turned or scaled frame. */
  at(x, y, s, rot, f) {
    if (typeof rot === 'function') { f = rot; rot = 0; }
    const sx = Array.isArray(s) ? s[0] : s, sy = Array.isArray(s) ? s[1] : s;
    const old = this.k ?? 1; this.k = old * Math.abs(sx);
    this.each((c) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); });
    f(this);
    this.each((c) => c.restore());
    this.k = old;
    return this;
  }
  /** Fill a shape and outline it. */
  shape(d, color, o = {}) {
    const p = typeof d === 'string' ? new Path2D(d) : d;
    const c = this.paint;
    if (color) {
      c.globalAlpha = o.a ?? 1; c.fillStyle = color; c.fill(p); c.globalAlpha = 1;
      // Hide ink that belongs to things behind this shape.
      if (o.cover !== false) { this.line.save(); this.line.globalCompositeOperation = 'destination-out'; this.line.fill(p); this.line.restore();
        this.spot.save(); this.spot.globalCompositeOperation = 'destination-out'; this.spot.fill(p); this.spot.restore(); }
    }
    if (o.spot) { this.spot.fillStyle = `rgba(255,255,255,${o.spot === true ? 1 : o.spot})`; this.spot.fill(p); }
    if (o.ink !== 0) this.stroke(p, o.ink ?? 3, o.inkColor);
    return p;
  }
  stroke(d, w = 3, color) {
    const p = typeof d === 'string' ? new Path2D(d) : d, l = this.line;
    l.strokeStyle = color ?? this.ink; l.lineWidth = w; l.stroke(p);
    return p;
  }
  /** Soft shading clipped to a shape. */
  shade(p, f, mode = 'source-over') {
    const c = this.paint;
    c.save(); c.clip(typeof p === 'string' ? new Path2D(p) : p); c.globalCompositeOperation = mode; f(c); c.restore();
  }
  lin(x0, y0, x1, y1, ...stops) {
    const g = this.paint.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)));
    return g;
  }
  rad(x, y, r, ...stops) {
    const g = this.paint.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)));
    return g;
  }
  glow(x, y, r, color, a = 0.8) {
    const c = this.paint; c.save(); c.globalCompositeOperation = 'screen';
    c.fillStyle = this.rad(x, y, r, alpha(color, a), alpha(color, a * 0.35), alpha(color, 0)); c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
  }
  shadow(x, y, rx, ry, a = 0.5) {
    const c = this.paint; c.save(); c.translate(x, y); c.scale(1, ry / rx);
    c.fillStyle = this.rad(0, 0, rx, `rgba(8,5,10,${a})`, `rgba(8,5,10,${a * 0.7})`, 'rgba(8,5,10,0)'); c.fillRect(-rx, -rx, 2 * rx, 2 * rx); c.restore();
  }
}

/** Repaints a picture with brush strokes that follow its shapes. */
export function brush(src, o = {}) {
  const w = src.width, h = src.height, r = rng(o.seed ?? 7);
  const out = canvas(w, h), c = out.getContext('2d', { willReadFrequently: true });
  c.drawImage(src, 0, 0);
  const sizes = o.sizes ?? [w / 40, w / 90, w / 200];
  sizes.forEach((R, level) => {
    R = Math.max(1.6, R);
    const b = canvas(w, h), bc = b.getContext('2d', { willReadFrequently: true });
    bc.filter = `blur(${R * 0.45}px)`; bc.drawImage(src, 0, 0);
    const D = bc.getImageData(0, 0, w, h).data;
    const lum = (x, y) => { x = Math.max(0, Math.min(w - 1, x | 0)); y = Math.max(0, Math.min(h - 1, y | 0)); const i = (y * w + x) * 4; return D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11; };
    const step = R * (o.gap ?? 0.95), pts = [];
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) pts.push([x + (r() - 0.5) * step, y + (r() - 0.5) * step]);
    for (let i = pts.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [x0, y0] of pts) {
      const i = (Math.max(0, Math.min(h - 1, y0 | 0)) * w + Math.max(0, Math.min(w - 1, x0 | 0))) * 4;
      if (D[i + 3] < 40) continue;
      const gx = lum(x0 + 2, y0) - lum(x0 - 2, y0), gy = lum(x0, y0 + 2) - lum(x0, y0 - 2), g = Math.hypot(gx, gy);
      if (level === sizes.length - 1 && g < 2.5 && r() < 0.6) continue;
      let ang = g > 1.2 ? Math.atan2(gy, gx) + Math.PI / 2 : (o.lean ?? 0.5) + (r() - 0.5) * 0.9;
      const j = (r() - 0.5) * (o.jitter ?? 20), warm = (r() - 0.5) * 7;
      const col = [D[i] + j + warm, D[i + 1] + j, D[i + 2] + j - warm].map((v) => Math.max(0, Math.min(255, v | 0)));
      const len = R * (1.4 + r() * 2.2), n = 3;
      // Several bristles side by side make one stroke.
      for (let k = 0; k < n; k++) {
        const off = ((k - 1) * R) / 3.2, bx = -Math.sin(ang) * off, by = Math.cos(ang) * off, d = (r() - 0.5) * 16;
        c.strokeStyle = `rgba(${col[0] + d | 0},${col[1] + d | 0},${col[2] + d | 0},${0.5 + r() * 0.35})`;
        c.lineWidth = R / 2.1 * (0.7 + r() * 0.6); c.beginPath();
        const bend = (r() - 0.5) * 0.35, x1 = x0 + bx, y1 = y0 + by;
        c.moveTo(x1 - Math.cos(ang) * len / 2, y1 - Math.sin(ang) * len / 2);
        c.quadraticCurveTo(x1 - Math.sin(ang) * len * bend, y1 + Math.cos(ang) * len * bend, x1 + Math.cos(ang) * len / 2, y1 + Math.sin(ang) * len / 2);
        c.stroke();
      }
    }
  });
  // Keep the picture's own outline.
  const m = canvas(w, h), mc = m.getContext('2d');
  mc.drawImage(out, 0, 0); mc.globalCompositeOperation = 'destination-in'; mc.drawImage(src, 0, 0);
  return m;
}

/** Moves pixels a little, so straight edges look hand-drawn. */
export function wobble(src, amt, scale, seed = 3) {
  const w = src.width, h = src.height, n = noise(seed), n2 = noise(seed + 9);
  const S = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), O = new ImageData(w, h), a = S.data, b = O.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sx = x + (n(x / scale, y / scale) - 0.5) * amt * 2, sy = y + (n2(x / scale, y / scale) - 0.5) * amt * 2;
    const x0 = Math.max(0, Math.min(w - 2, Math.floor(sx))), y0 = Math.max(0, Math.min(h - 2, Math.floor(sy)));
    const u = Math.max(0, Math.min(1, sx - x0)), v = Math.max(0, Math.min(1, sy - y0)), i = (y0 * w + x0) * 4, o = (y * w + x) * 4;
    const W = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], I = [i, i + 4, i + w * 4, i + w * 4 + 4];
    let A = 0, R = 0, G = 0, B = 0;
    for (let k = 0; k < 4; k++) { const q = W[k] * a[I[k] + 3]; A += q; R += q * a[I[k]]; G += q * a[I[k] + 1]; B += q * a[I[k] + 2]; }
    if (A > 0) { b[o] = R / A; b[o + 1] = G / A; b[o + 2] = B / A; } b[o + 3] = A;
  }
  const c = canvas(w, h); c.getContext('2d').putImageData(O, 0, 0); return c;
}

/** Pen hatching that thickens where the picture is dark. */
export function hatch(src, o = {}) {
  const w = src.width, h = src.height, D = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const gap = o.gap ?? 5, n = noise(31), out = new ImageData(w, h), d = out.data, k = o.k ?? 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (D[i + 3] < 30) continue;
    const L = (D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11) / 255, q = (n(x / 37, y / 37) - 0.5) * gap * 1.4;
    let v = 0;
    const line = (t, th) => { if (L >= th) return; const f = Math.abs((((t + q) % gap) + gap) % gap - gap / 2) / (gap / 2); const wd = Math.min(0.75, (th - L) * 1.5); v = Math.max(v, Math.max(0, Math.min(1, (wd - f) * gap * 0.5 + 0.3))); };
    line(x * 0.72 + y * 0.72, 0.62); line(x * 0.72 - y * 0.72, 0.36); line(y * 1.02, 0.2);
    v *= 0.55 + 0.45 * n(x / 6 + 90, y / 6);
    d[i] = 22; d[i + 1] = 17; d[i + 2] = 16; d[i + 3] = v * 255 * k * (D[i + 3] / 255);
  }
  const c = canvas(w, h); c.getContext('2d').putImageData(out, 0, 0); return c;
}

/** Black, white and gray washes. `lift` brightens, `warm` leaves a trace of parchment. */
export function gray(src, o = {}) {
  const w = src.width, h = src.height, c = canvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0);
  const I = x.getImageData(0, 0, w, h), d = I.data, lift = o.lift ?? 0.16, n = noise(77), warm = o.warm ?? 1;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const px = (i / 4) % w, py = (i / 4 / w) | 0;
    let L = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    L = lift + L * (1 - lift); L += (n(px / 60, py / 60) - 0.5) * 0.09;
    const v = Math.max(0, Math.min(1, L)) * 255; d[i] = v * (1 + 0.012 * warm); d[i + 1] = v * (1 - 0.006 * warm); d[i + 2] = v * (1 - 0.045 * warm);
  }
  x.putImageData(I, 0, 0); return c;
}

/** Makes the finished ink, color and spot pictures. */
export function finish(a, o = {}) {
  const base = a.paint.canvas, seed = a.seed;
  const line = wobble(a.line.canvas, o.wobble ?? a.w / 420, o.wobbleScale ?? a.w / 34, seed + 5);
  const P = brush(base, { seed, ...o.brush });
  const put = (img, extra, k) => { const c = canvas(a.w, a.h), x = c.getContext('2d'); x.drawImage(img, 0, 0); if (extra) x.drawImage(extra, 0, 0); x.globalAlpha = k; x.drawImage(line, 0, 0); return c; };
  const color = put(P, o.colorHatch ? hatch(base, { ...o.hatch, k: o.colorHatch }) : null, o.lineAlpha ?? 0.9);
  const g = gray(P, o.gray), ink = put(g, hatch(g, o.hatch), 1);
  return { ink, color, spot: wobble(a.spot.canvas, o.wobble ?? a.w / 420, o.wobbleScale ?? a.w / 34, seed + 5) };
}
