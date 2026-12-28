// Portraits: a cut-out bust for everyone, and only the eyes.
import { bust, CAST, FACE, IDS, portrait } from './foes.js';
import { canvas } from './kit.js';
import { DAY, FIRE, inked, poly, raysky } from './lib/bold.js';
import { rng } from './lib/core.js';
export const GROUP = {};
const half = (c, k = 0.8) => { const s = canvas(FACE[0] * k, FACE[1] * k), x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s.width, s.height); return s; };
/** A strip with only the eyes, for big moments. */
export function eyes(id) {
  const W = 1000, H = 250, c = canvas(W, H), x = c.getContext('2d'), good = CAST[id]?.good;
  raysky(x, 0, 0, W, H, W / 2, H / 2, good ? DAY : FIRE); const g = rng(5); for (let i = 0; i < 26; i++) { const y = g() * H; poly(x, [[0, y], [W, y - 30], [W, y - 27 + g() * 6]], 'rgba(255,255,255,.4)'); }
  x.translate(W / 2, H / 2 + 14); const k = id === 'twins' ? 1.75 : 2.35; x.scale(k, k); if (id === 'twins') x.translate(0, 14); portrait(x, id, { w: 0.9, st: 7 }); return c;
}
for (const id of IDS) GROUP[id] = () => ({ [`faces/${id}`]: { c: half(bust(id)), q: 0.84 }, [`faces/${id}-eyes`]: { c: eyes(id), q: 0.8 } });
// The ordinary enemy lives in the black and gray battles, with only the blood in color.
GROUP.dark = () => ({ 'faces/dark': { c: half(bust('dark')), q: 0.84 }, 'faces/dark-eyes': { c: eyes('dark'), q: 0.8 }, 'faces/dark-ink': { c: half(inked(bust('dark'), { dim: 0.85 })), q: 0.84 }, 'faces/dark-eyes-ink': { c: inked(eyes('dark'), { dim: 0.8 }), q: 0.8 } });
GROUP.unknown = () => ({ 'faces/unknown': { c: half(bust('unknown', { shape: 1 })), q: 0.84 } });
export const sheet = () => { const ids = ['light', 'moth', 'puppet', 'mirror', 'twins', 'deacon'], c = canvas(1300, 900), x = c.getContext('2d'); x.fillStyle = '#5a8ad0'; x.fillRect(0, 0, 1300, 900); ids.forEach((id, i) => { x.drawImage(eyes(id), (i % 2) * 650, ((i / 2) | 0) * 165, 640, 160); x.drawImage(half(bust(id, {})), i * 215, 510, 210, 240); }); x.drawImage(bust('unknown', { shape: 1 }), 1100, 700, 175, 200); return c; };
