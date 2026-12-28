/**
 * Your own colors on a chess set. Every player piece has a mask picture that says which part is
 * cloth, trim and body. The light and shadow of the painting stay, only the color changes.
 */
import { settings } from './store';

export const PARTS = ['cloth', 'trim', 'body'] as const;
export type Part = (typeof PARTS)[number];
export const SWATCHES: Record<Part, readonly string[]> = {
  cloth: ['#2f5fa8', '#7a2540', '#2f7a4f', '#6a3a8a', '#c25a2c', '#2f7a7a', '#3a3a46', '#d9b23c'],
  trim: ['#d9a531', '#c9ccd2', '#b8693a', '#7fb8d8', '#c0322b', '#5fa34f', '#8a5aa8', '#2b2733'],
  body: ['#efe2c4', '#fbfaf5', '#d8b98a', '#e3b7a8', '#b9cfe0', '#bcd3b0', '#a8a2b0', '#8a5f40'],
};
const TYPES = ['p', 'n', 'b', 'r', 'q', 'k'] as const;
type Look = typeof settings.look;
type RGB = [number, number, number];
export const rgb = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
const lum = (r: number, g: number, b: number): number => r * 0.3 + g * 0.59 + b * 0.11;

/** The new color at a spot that is `k` times as bright as the middle of its part. */
export const tint = (c: RGB, k: number): RGB => c.map((v) => (k <= 1 ? v * k : v + (255 - v) * Math.min(0.8, (k - 1) * 0.9))) as RGB;

/** How different two colors look, 0 to about 100. */
export function apart(a: RGB, b: RGB): number {
  const lab = (c: RGB): RGB => {
    const [r, g, u] = c.map((v) => ((v /= 255) > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92)) as RGB;
    const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const [x, y, z] = [f((0.4124 * r + 0.3576 * g + 0.1805 * u) / 0.9505), f(0.2126 * r + 0.7152 * g + 0.0722 * u), f((0.0193 * r + 0.1192 * g + 0.9505 * u) / 1.089)];
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const p = lab(a);
  const q = lab(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}
/** Closer than this and the two sides are easy to mix up. */
export const TOO_CLOSE = 24;

const pics = new Map<string, Promise<ImageData | null>>();
const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!];
};
function pixels(url: string, w = 320, h = 440): Promise<ImageData | null> {
  let p = pics.get(url);
  if (!p) {
    p = (async () => {
      const i = new Image();
      i.src = url;
      await i.decode();
      const [, x] = canvas(w, h);
      x.drawImage(i, 0, 0, w, h);
      return x.getImageData(0, 0, w, h);
    })().catch(() => {
      pics.delete(url);
      return null;
    });
    pics.set(url, p);
  }
  return p;
}
const file = (set: string, t: string, v: 'ink' | 'color' = 'color'): string => `./art/pieces/${set}-${t}-${v === 'ink' ? 'color' : v}.webp`;

/** Finished pictures by look. An empty name means the plain file. */
const done = new Map<string, string>();
const keyOf = (l: Look, edge: boolean): string => [l.set, l.cloth ?? '', l.trim ?? '', l.body ?? '', edge ? 'edge' : ''].join('~');
const custom = (l: Look): boolean => !!(l.cloth || l.trim || l.body);
/** The name of the set the player uses now. Names with ~ are painted here. */
export const myLook = (l: Look = settings.look, edge = false): string => (custom(l) || edge ? keyOf(l, edge) : l.set);
/** The picture for a piece. Falls back to the plain set until the painting is ready. */
export const paintedUrl = (name: string, t: string, v: 'ink' | 'color'): string => done.get(name + t + v) || file(name.split('~')[0]!, t, v);

async function paint(l: Look, t: string, v: 'ink' | 'color', edge: boolean): Promise<string> {
  const base = await pixels(file(l.set, t, v));
  const mask = custom(l) ? await pixels(`./art/masks/${l.set}-${t}.webp`) : null;
  if (!base || (custom(l) && !mask)) return '';
  const { width: w, height: h } = base;
  const [c, x] = canvas(w, h);
  const img = new ImageData(new Uint8ClampedArray(base.data), w, h);
  const d = img.data;
  if (mask) {
    const m = mask.data;
    PARTS.forEach((part, k) => {
      if (!l[part]) return;
      let want = rgb(l[part]);
      // On an unpainted page the same colors show as grays.
      if (v === 'ink') want = [1, 0.99, 0.95].map((q) => (22 + lum(...want) * 0.9) * q) as RGB;
      let sum = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (m[i + k]! > 128) {
        const y = lum(d[i]!, d[i + 1]!, d[i + 2]!);
        // Ink lines don't count toward the middle brightness.
        if (y > 34) { sum += y; n++; }
      }
      const mid = n ? sum / n : 128;
      for (let i = 0; i < d.length; i += 4) {
        const a = Math.min(1, m[i + k]! / 200);
        if (a < 0.05 || !d[i + 3]) continue;
        const out = tint(want, lum(d[i]!, d[i + 1]!, d[i + 2]!) / mid);
        for (let j = 0; j < 3; j++) d[i + j] = d[i + j]! + (out[j]! - d[i + j]!) * a;
      }
    });
  }
  if (edge) {
    const [s, y] = canvas(w, h);
    y.putImageData(img, 0, 0);
    const [o, z] = canvas(w, h);
    for (const [r, col] of [[11, '#1a1412'], [8.5, '#ffd84a']] as const) {
      const [q, u] = canvas(w, h);
      for (let i = 0; i < 28; i++) u.drawImage(s, Math.cos(i / 4.456) * r, Math.sin(i / 4.456) * r);
      u.globalCompositeOperation = 'source-in';
      u.fillStyle = col;
      u.fillRect(0, 0, w, h);
      z.drawImage(q, 0, 0);
    }
    x.drawImage(o, 0, 0);
    x.drawImage(s, 0, 0);
  } else x.putImageData(img, 0, 0);
  return c.toDataURL('image/webp', 0.9);
}
const busy = new Map<string, Promise<void>>();
/** Paints a look if it isn't ready. Safe to call often. */
export function prepare(l: Look = settings.look, edge = false): Promise<void> {
  const name = myLook(l, edge);
  if (!name.includes('~')) return Promise.resolve();
  let p = busy.get(name);
  if (!p) {
    // Colors tried in the picker would pile up. The newest few are enough.
    if (busy.size > 12) {
      const old = [...busy.keys()].find((k) => k !== myLook())!;
      busy.delete(old);
      for (const t of TYPES) for (const v of ['ink', 'color']) done.delete(old + t + v);
    }
    const look = { ...l };
    p = Promise.all(TYPES.flatMap((t) => (['ink', 'color'] as const).map(async (v) => {
      const u = await paint(look, t, v, edge);
      if (u) done.set(name + t + v, u);
    }))).then(() => undefined);
    busy.set(name, p);
  }
  return p;
}

/** The usual color of a picture, leaving out outlines and the pale paper edge. */
async function usual(url: string): Promise<RGB | null> {
  const p = await pixels(url);
  if (!p) return null;
  const s: RGB = [0, 0, 0];
  let n = 0;
  for (let y = 60; y < p.height; y += 3) for (let x = 0; x < p.width; x += 3) {
    const i = (y * p.width + x) * 4;
    if (p.data[i + 3]! < 200 || lum(p.data[i]!, p.data[i + 1]!, p.data[i + 2]!) < 26) continue;
    for (let j = 0; j < 3; j++) s[j] = s[j]! + p.data[i + j]!;
    n++;
  }
  return n ? (s.map((v) => v / n) as RGB) : null;
}
/** The player's set for this fight, with a bright outline if it looks too much like the enemy's. */
export async function lookAgainst(foe: string): Promise<string> {
  const l = settings.look;
  await prepare(l);
  const [a, b] = await Promise.all([usual(paintedUrl(myLook(l), 'q', 'color')), usual(file(foe, 'q'))]);
  const edge = !!a && !!b && apart(a, b) < TOO_CLOSE;
  if (edge) await prepare(l, true);
  return myLook(l, edge);
}
