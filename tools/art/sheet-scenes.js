import { canvas } from './kit.js';
import { LAND, PORT, SCENES, scene } from './scenes.js';
const sheet = (names, size, cols, which) => () => { const k = size === LAND ? 0.25 : 0.3, W = size[0] * k, H = size[1] * k, c = canvas(W * cols, H * Math.ceil(names.length / cols)), x = c.getContext('2d'); names.forEach((n, i) => { const s = scene(n, size); x.drawImage(s[which(n)], (i % cols) * W, Math.floor(i / cols) * H, W, H); }); return { [names[0] + (size === PORT ? 'P' : '')]: { c, q: 0.86, t: 'image/jpeg' } }; };
const all = Object.keys(SCENES), w = (n) => (/desk|under|death/.test(n) ? 'ink' : 'color');
export const GROUP = { a: sheet(all.slice(0, 9), LAND, 3, w), b: sheet(all.slice(9, 18), LAND, 3, w), c: sheet(all.slice(18), LAND, 3, w), pa: sheet(['desk0', 'under0', 'boss-tide', 'boss-puppet', 'shop2', 'menu'], PORT, 6, w) };
