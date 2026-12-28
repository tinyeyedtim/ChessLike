// Which part of each player piece is cloth (red), trim (green) and body (blue), so the game can recolor it.
// Found by painting the piece twice with different colors and looking at what changed.
import { Art, canvas } from './kit.js';
import { PH, PIECES, PW, SETS } from './pieces.js';
import { SET_LIST } from './sets.js';
import { pale } from './group-sets.js';
export const GROUP = {};
const paint = (t, S, draw) => { const a = new Art(PW, PH, 11 + t.charCodeAt(0)); a.split = 0.42; a.bigAt = 9; draw(a, S); return a.paint.getImageData(0, 0, PW, PH).data; };
const PARTS = [['robe'], ['trim', 'trimLow'], ['hi', 'base', 'mid', 'low']];
function mask(t, S, draw) {
  const out = new ImageData(PW, PH), d = out.data;
  PARTS.forEach((keys, k) => {
    const at = (c) => paint(t, { ...S, all: true, ...Object.fromEntries(keys.map((x) => [x, c])) }, draw);
    const A = at('#101010'), B = at('#f0f0f0');
    for (let i = 0; i < d.length; i += 4) d[i + k] = Math.min(255, Math.max(0, Math.abs(B[i] - A[i]) + Math.abs(B[i + 1] - A[i + 1]) + Math.abs(B[i + 2] - A[i + 2]) - 30) * 0.9);
  });
  for (let i = 3; i < d.length; i += 4) d[i] = 255;
  const c = canvas(PW, PH); c.getContext('2d').putImageData(out, 0, 0);
  const s = canvas(PW / 2, PH / 2), x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, PW / 2, PH / 2); return s;
}
const add = (name, id) => { GROUP[name] = () => Object.fromEntries([...'pnbrqk'].map((t) => [`masks/${name}-${t}`, { c: id ? mask(t, pale(SET_LIST[id].S), SET_LIST[id].draw(id === 'twins' && t === 'k' ? 'k2' : t)) : mask(t, SETS.light, PIECES[t]), q: 0.8 }])); };
add('light');
for (const id of Object.keys(SET_LIST)) if (SET_LIST[id].boss) add('mine-' + id, id);
