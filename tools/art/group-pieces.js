// The two standard armies.
import { piece } from './pieces.js';
export const GROUP = {};
for (const side of ['light', 'dark']) for (const t of 'pnbrqk') GROUP[`${side}-${t}`] = () => ({ [`pieces/${side}-${t}-color`]: piece(t, side).color });
