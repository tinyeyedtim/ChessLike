import { canvas } from './kit.js';
import { piece, PH, PW } from './pieces.js';
export const GROUP = {};
for (const side of ['light', 'dark']) for (const t of 'pnbrqk') GROUP[`${side}-${t}`] = () => {
  const p = piece(t, side); return { [`pieces/${side}-${t}-ink`]: p.ink, [`pieces/${side}-${t}-color`]: p.color, [`pieces/${side}-${t}-spot`]: p.spot };
};
export const SHEET = () => {
  const c = canvas(PW * 6 * 0.75, PH * 4 * 0.75), x = c.getContext('2d'); x.scale(0.75, 0.75);
  ['light', 'dark'].forEach((s, j) => [...'pnbrqk'].forEach((t, i) => { const p = piece(t, s); for (const [k, q] of [[0, p.ink], [1, p.color]]) { x.fillStyle = (i + j + k) % 2 ? '#6f675c' : '#d5cbb5'; x.fillRect(i * PW, (j * 2 + k) * PH, PW, PH); x.drawImage(q, i * PW, (j * 2 + k) * PH); } }));
  return { sheet: { c, q: 0.9, t: 'image/jpeg' } };
};
