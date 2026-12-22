import { mineSheet, sheet } from './group-sets.js';
import { SET_LIST } from './sets.js';
const ids = Object.keys(SET_LIST);
export const GROUP = { mine: () => ({ mine: mineSheet() }), a1: () => ({ sets1: sheet(ids.slice(0, 5)) }), a2: () => ({ sets2: sheet(ids.slice(5, 10)) }), a3: () => ({ sets3: sheet(ids.slice(10, 16)) }), a4: () => ({ sets4: sheet(ids.slice(16)) }) };
