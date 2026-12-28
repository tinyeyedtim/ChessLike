// The two standard armies.
import { piece } from './pieces.js';
export const GROUP = {};
for (const side of ['light', 'dark']) for (const t of 'pnbrqk') GROUP[`${side}-${t}`] = () => { const p = piece(t, side); return { [`pieces/${side}-${t}-color`]: p.color, [`pieces/${side}-${t}-ink`]: p.ink }; };

export const sheet = () => { const k = 0.6, w = 320 * k, h = 440 * k, c = document.createElement('canvas'); c.width = w * 6; c.height = h * 4; const x = c.getContext('2d'); ['light', 'dark'].forEach((s, j) => [...'pnbrqk'].forEach((t, i) => ['ink', 'color'].forEach((v, m) => { x.fillStyle = m ? ((i + j) % 2 ? '#0a6ae8' : '#ffe9b0') : (i + j) % 2 ? '#3a3a42' : '#b8b8be'; x.fillRect(i * w, (j + m * 2) * h, w, h); x.drawImage(piece(t, s)[v], i * w, (j + m * 2) * h, w, h); }))); return c; };
