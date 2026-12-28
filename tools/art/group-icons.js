// The app icons: the player's king on a comic burst.
import { bust } from './foes.js';
import { canvas } from './kit.js';
import { BLACK, burst, dots, WH } from './lib/bold.js';
const draw = (S, pad) => { const c = canvas(S, S), x = c.getContext('2d'); x.scale(S / 512, S / 512); x.fillStyle = '#e8141c'; x.fillRect(0, 0, 512, 512); burst(x, 256, 256, 190, 330, 16, 3); x.fillStyle = BLACK; x.fill(); burst(x, 256, 256, 176, 312, 16, 3); x.fillStyle = '#ffd400'; x.fill(); dots(x, 0, 0, 512, 512, 14, (a, b) => (a + b) / 1024 - 0.45, '#ff8a00'); const h = 600 - pad * 5, w = h * 0.875; x.drawImage(bust('light'), 256 - w / 2, 20 + pad * 1.4, w, h); if (!pad) { x.strokeStyle = BLACK; x.lineWidth = 26; x.strokeRect(0, 0, 512, 512); x.strokeStyle = WH; x.lineWidth = 7; x.strokeRect(17, 17, 478, 478); } return c; };
export const GROUP = { icons: () => ({ '../icons/icon-180': { c: draw(180, 0), q: 1, t: 'image/png' }, '../icons/icon-192': { c: draw(192, 0), q: 1, t: 'image/png' }, '../icons/icon-512': { c: draw(512, 0), q: 1, t: 'image/png' }, '../icons/icon-mask-512': { c: draw(512, 40), q: 1, t: 'image/png' } }) };
