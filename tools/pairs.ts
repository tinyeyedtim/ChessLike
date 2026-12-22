/** Every pair of battle cards, once in the player's hands and once in the enemy's. */
import { CARDS } from '../src/data/cards';
import { mix } from './mix';
const ids = CARDS.filter((c) => c.kind !== 'now' && c.id !== 'x41').map((c) => c.id);
const pairs: string[][] = [];
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i]!, ids[j]!]);
export const pairMix = (k: number): void => mix(k, (i) => pairs[Math.floor(i / 2) * 8 + (k - 1)] ?? null);
