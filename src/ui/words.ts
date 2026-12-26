/** Plain names for things the rules engine reports, plus what the merchant says. */
import { CARD } from '../data/cards';
import { BOSSES, BUFF, UNDERBOSSES } from '../data/foes';
import { UP } from '../data/upgrades';
import type { Piece } from '../engine/types';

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
