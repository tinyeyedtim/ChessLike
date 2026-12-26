/** Plain names for things the rules engine reports, plus what the merchant says. */
import { CARD } from '../data/cards';
import { BOSSES, BUFF, UNDERBOSSES } from '../data/foes';
import { PIECE_NAME, UP } from '../data/upgrades';
import type { Review, Told, Turn } from '../engine/review';
import type { Piece, PT } from '../engine/types';

const OTHER: Record<string, string> = {
  tide: 'High Tide', winter: 'Deep Freeze', sudden: 'Sudden death', stale: 'Stalemate', clockwork: 'Wound Up', beggar: 'Nothing to Lose', moth: 'Flutter', jump: 'Double jump', frozen: 'No piece can move',
  blind: 'Listening', butcher: 'Fresh Cuts', twins: 'Two Heads', puppet: 'Decoy', mirror: 'Mirror', full: 'Full Med Kit', patch: 'Patch Kit', gamble: 'Gamble Kit',
};
export const nameOf = (id: string): string => CARD[id]?.name ?? UP[id]?.name ?? BUFF[id]?.name ?? OTHER[id] ?? '';
export const foeName = (id: string): string => BOSSES.find((b) => b.id === id)?.name ?? UNDERBOSSES.find((b) => b.id === id)?.name ?? 'The enemy';

/** What is special about a piece right now, apart from its upgrades. */
export function pieceNotes(p: Piece): string[] {
  const out: string[] = [];
  if (p.fr > 0) out.push(`Can’t move for ${p.fr} more turn${p.fr > 1 ? 's' : ''}.`);
  if (p.burn) out.push('On fire: it burns up after its next move.');
  if (p.u.brave) out.push(`Brave Pawn: can’t be captured on ${p.side ? 'your' : 'the enemy’s'} first 5 turns.`);
  if (p.u.named && p.side === 0) out.push('Your named pawn: worth $8 if it is still here when you win.');
  if (p.u.arch) out.push('Can also move like a knight.');
  if (p.lent && p.side === 0) out.push('Lent by a card. It leaves after this battle.');
  return out;
}
/** The player's pieces for "Your upgrades": the special ones, those only lent by a card, and the rest. */
export function sortArmy(ps: readonly Piece[]): { special: Piece[]; lent: Piece[]; plain: Piece[] } {
  const special = ps.filter((p) => p.ups.length || pieceNotes({ ...p, lent: false }).length);
  const rest = ps.filter((p) => !special.includes(p));
  return { special, lent: rest.filter((p) => p.lent), plain: rest.filter((p) => !p.lent) };
}

export const squareName = (sq: number, N: number): string => String.fromCharCode(97 + (sq % N)) + (Math.floor(sq / N) + 1);
const low = (t: PT): string => PIECE_NAME[t].toLowerCase();
const list = (a: string[]): string => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]! : a[0] ?? '');
const told = (m: Told, N: number): string =>
  m.k === 'other' ? 'used an ability' : m.castle ? 'castled' : m.k === 'swap' ? `swapped your ${low(m.t)} with another piece`
    : `moved your ${low(m.t)} to ${squareName(m.to, N)}${m.takes ? ` and took his ${low(m.takes)}` : ''}${m.promo ? ` and made it a ${low(m.promo)}` : ''}`;
/** The turning point in plain words. */
export function turnWords(t: Turn, N: number): { did: string; better: string; then: string } {
  const b = t.better;
  const way = b.k === 'other' ? 'Using an ability' : b.castle ? 'Castling' : b.k === 'swap' ? `Swapping your ${low(b.t)}` : b.takes ? `Taking his ${low(b.takes)} on ${squareName(b.to, N)} with your ${low(b.t)}` : `Your ${low(b.t)} to ${squareName(b.to, N)}`;
  const cost = [t.lost.length ? `you lost your ${list(t.lost.map(low))}` : '', t.hurt ? `you took ${t.hurt} damage` : ''].filter(Boolean);
  return {
    did: `You ${told(t.did, N)}. ${t.sharp ? 'This is where it turned.' : 'This cost you the most.'}`,
    better: way + (t.wins ? ' would have won the battle.' : ' was stronger.'),
    then: cost.length ? `Right after, ${list(cost)}.` : 'Nothing was lost at once, but his position became much stronger.',
  };
}
/** How the player's health went, over the whole battle. */
export function endWords(v: Review): string {
  const h = v.hurt;
  const parts = [h.check ? `${h.check} health to checks` : '', h.sudden ? `${h.sudden} health to sudden death` : '', h.stale ? `${h.stale} health to stalemate` : '', h.other ? `${h.other} health to other damage` : ''].filter(Boolean);
  return parts.length ? `You lost ${list(parts)}.` : 'You lost no health in this battle.';
}

export const MERCHANT: readonly (readonly string[])[] = [
  ['It’s a blanket. Don’t judge the blanket.', 'One candle. Buy quickly.', 'You’re alive. Good. Dead people never pay.', 'Everything here fell off something.', 'I had a chair once.', 'Look with your eyes. Pay with your coins.'],
  ['Wheels! I’m a business now.', 'The cart cost me. So it will cost you.', 'You again. I’d nearly started to worry. About the money.', 'Fresh stock. Mostly.', 'Careful, that one bites. Five dollars extra if it does.', 'I kept something back for you. Don’t read into it.'],
  ['A tent. With lanterns. Yes, I know.', 'You fight, I sell. We both suffer.', 'I bet on you. A small bet.', 'No refunds. No returns. No crying on the rug.', 'That scar suits you. Buy something for the other side.', 'The silk is real. The prices are realer.'],
  ['Mind the floor. It’s worth more than you.', 'Glass windows. You paid for the left one.', 'They told me you’d lost. I closed early that day. No reason.', 'My finest customer. My only customer.', 'I could retire. But who would overcharge you?', 'Take your time. Time is billed separately.'],
  ['A treasury. Every coin has your face on it. Figuratively.', 'He’s close now. Buy the good one.', 'I’d tell you to be careful, but that isn’t for sale.', 'If you win, come back. If you lose, leave the crown.', 'I had a statue made of you. It was cheaper than the other pose.', 'One last sale. Make it a good one, old friend. Customer. I said customer.'],
];
export const MERCHANT_BUY = ['Pleasure.', 'A fine choice. Expensive, too.', 'Gone. No take-backs.', 'My mother wept when I bought that. Enjoy.', 'You have taste. And less money.'];
export const MERCHANT_POOR = ['With what money?', 'I admire the confidence.', 'Come back richer.', 'That’s lint.'];
export const MERCHANT_SELL = ['I’ll take it off your hands. Slowly.', 'Half price. I’m being kind.', 'Sentimental value isn’t a value.'];
