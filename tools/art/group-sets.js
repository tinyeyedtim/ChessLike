import { canvas, mix } from './kit.js';
import { piece, PH, PW } from './pieces.js';
import { SET_LIST } from './sets.js';
export const GROUP = {};
const make = (id, t) => piece(t[0], 'dark', SET_LIST[id].draw(t), SET_LIST[id].S);
for (const id of Object.keys(SET_LIST)) GROUP[id] = () => { const out = {}; for (const t of SET_LIST[id].types) { const p = make(id, t); if (SET_LIST[id].boss) out[`pieces/${id}-${t}-ink`] = p.ink; out[`pieces/${id}-${t}-color`] = p.color; } return out; };
export const sheet = (ids) => { const k = 0.55, w = PW * k, h = PH * k, c = canvas(w * 7, h * ids.length), x = c.getContext('2d'); ids.forEach((id, j) => { x.fillStyle = '#cfc5af'; x.fillRect(0, j * h, w * 7, h); SET_LIST[id].types.forEach((t, i) => { if (i % 2) { x.fillStyle = '#7d766a'; x.fillRect(i * w, j * h, w, h); } x.drawImage(make(id, t).color, i * w, j * h, w, h); }); }); return { c, q: 0.88, t: 'image/jpeg' }; };

// The same sets in pale versions, for the player to use after beating that boss.
export const pale = (S) => ({ ...S, hi: '#fffdf5', base: mix(S.base, '#fff3d8', 0.72), mid: mix(S.base, '#e9d9b4', 0.5), low: mix(S.base, '#5a4632', 0.45), robe: mix(S.robe, S.base, 0.3), ink: '#1d1512', foe: false, spot: false });
const mine = (id, t) => piece(t, 'light', SET_LIST[id].draw(id === 'twins' && t === 'k' ? 'k2' : t), pale(SET_LIST[id].S));
const bosses = Object.keys(SET_LIST).filter((id) => SET_LIST[id].boss);
for (const id of bosses) GROUP['mine-' + id] = () => { const out = {}; for (const t of 'pnbrqk') { const p = mine(id, t); out[`pieces/mine-${id}-${t}-ink`] = p.ink; out[`pieces/mine-${id}-${t}-color`] = p.color; } return out; };
export const mineSheet = () => { const k = 0.4, w = PW * k, h = PH * k, c = canvas(w * 12 + 20, h * 5), x = c.getContext('2d'); x.fillStyle = '#8a8172'; x.fillRect(0, 0, c.width, c.height); bosses.forEach((id, j) => [...'pnbrqk'].forEach((t, i) => x.drawImage(mine(id, t).color, (i + (j > 4 ? 6 : 0)) * w + (j > 4 ? 20 : 0), (j % 5) * h, w, h))); return { c, q: 0.88, t: 'image/jpeg' }; };
