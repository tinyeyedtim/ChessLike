/** How many of each piece an army may have. The same for both sides. */
import { T } from '../data/tuning';
import { PIECE_NAME } from '../data/upgrades';
import type { PT } from '../engine/types';

const count = (list: readonly PT[], t: PT): number => list.reduce((n, x) => n + (x === t ? 1 : 0), 0);
export const most = (t: PT): number => (T.most as Partial<Record<PT, number>>)[t] ?? 99;
/** The fewest pawns an army of this size (king included) may have. */
export const fewestPawns = (size: number): number => T.fewestPawns.find(([from]) => size >= from)![1];

/** Why an army may not change like this, or '' if it may. Armies that already break a rule may not get worse. */
export function whyNotArmy(was: readonly PT[], now: readonly PT[]): string {
  for (const t of ['q', 'r', 'b', 'n'] as PT[])
    if (count(now, t) > most(t) && count(now, t) > count(was, t)) return `You can have ${most(t)} ${PIECE_NAME[t].toLowerCase()}s at most.`;
  const pawns = count(now, 'p');
  const had = count(was, 'p');
  const need = fewestPawns(now.length);
  if (pawns >= need) return '';
  // Small armies, and ones that start with a single pawn, only have to keep what they have.
  if (pawns >= had && (now.length <= was.length || now.length < T.pawnsMatterFrom)) return '';
  return `An army of ${now.length} needs at least ${need} pawns.`;
}
/** Could a pawn be lost for good? */
export const pawnToSpare = (list: readonly PT[], n = 1): boolean => count(list, 'p') - n >= fewestPawns(list.length);
