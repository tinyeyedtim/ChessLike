/** Two pages: everything the player knows about the enemy, and the same about the player's own army. */
import { CARD } from '../data/cards';
import { BOSSES, BUFF } from '../data/foes';
import { PIECE_NAME, UP } from '../data/upgrades';
import type { Piece, PT } from '../engine/types';
import type { Run } from '../run/run';
import { lasts, pimg, upSeal } from './bits';
import { btn, h, modal } from './dom';
import { icon } from './icons';
import { foeName, pieceNotes, sortArmy } from './words';

export const HIS = 'These are his, so “you” and “your” mean him, and “the enemy” means you.';
export interface FoeInfo {
  /** Who he is, or '' if he has no name or it is still a secret. */
  who: string;
  secret: boolean;
  cards: readonly string[];
  /** He may have cards the player hasn't been shown. */
  more: boolean;
  /** Only pieces the player can see. Null before the fight. */
  pieces: readonly Piece[] | null;
  fog: boolean;
  /** Closes the page and lights the piece up on the board. */
  show?: (p: Piece) => void;
}
export const foeBtn = (f: () => void): HTMLElement => h('button', { type: 'button', class: 'chip foebtn', id: 'foebtn', on: { click: f } }, icon('eye'), 'His upgrades');
export const myBtn = (f: () => void): HTMLElement => h('button', { type: 'button', class: 'chip foebtn', id: 'mybtn', on: { click: f } }, icon('eye'), 'Your upgrades');
/** The two buttons, one under the other. */
export const looks = (his: () => void, mine: () => void): HTMLElement => h('div', { class: 'looks' }, foeBtn(his), myBtn(mine));

const tally = (ps: readonly Piece[]): string => (['k', 'q', 'r', 'b', 'n', 'p'] as PT[]).map((t) => [t, ps.filter((p) => p.t === t).length] as const).filter(([, n]) => n)
  .map(([t, n]) => (n > 1 ? `${n} ${PIECE_NAME[t].toLowerCase()}s` : PIECE_NAME[t].toLowerCase())).join(', ');
const upLines = (p: Piece): HTMLElement[] => p.ups.map((u) => h('p', { class: 'upline' }, upSeal(u), h('span', null, h('b', null, UP[u]!.name), ': ' + UP[u]!.text)));

export function foePage(o: FoeInfo): void {
  const boss = BOSSES.find((b) => b.id === o.who);
  const set = o.who || 'dark';
  const special = (o.pieces ?? []).filter((p) => p.ups.length || p.u.arch || p.u.brave);
  const plain = (o.pieces ?? []).filter((p) => !special.includes(p));
  const row = (p: Piece): HTMLElement => h('div', { class: 'foerow' }, pimg(p.t, set),
    h('div', null, h('b', null, PIECE_NAME[p.t]),
      upLines(p),
      p.u.arch ? h('p', { class: 'note' }, 'Can also move like a knight.') : '', p.u.brave ? h('p', { class: 'note' }, 'Can’t be captured on your first 5 turns.') : ''),
    o.show && btn('Show me', () => { shut(); o.show!(p); }, { class: 'tiny' }));
  const shut = modal(o.who ? foeName(o.who) : o.secret ? 'Unknown' : 'The enemy', [
    boss && [h('h3', null, 'His power'), h('p', null, h('b', null, boss.trait + ': '), boss.text)],
    h('h3', null, 'His cards'),
    o.cards.map((c) => h('p', { class: 'foecard ' + CARD[c]!.tier }, h('b', null, CARD[c]!.name), ': ' + CARD[c]!.text)),
    o.more ? h('p', { class: 'dim' }, o.cards.length ? 'Other cards: Unknown.' : 'Unknown until the fight.') : !o.cards.length && h('p', { class: 'dim' }, 'None.'),
    h('h3', null, 'His upgraded pieces'),
    !o.pieces ? h('p', { class: 'dim' }, 'Unknown until the fight. Open this page again when it starts.')
      : [special.map(row), !special.length && h('p', { class: 'dim' }, o.fog ? 'None that you can see.' : 'None.'),
        plain.length > 0 && h('p', { class: 'dim' }, `No upgrades: ${tally(plain)}.`),
        o.fog && h('p', { class: 'dim' }, 'Anything in the fog: Unknown.')],
    (o.cards.length > 0 || special.some((p) => p.ups.length)) && h('p', { class: 'dim' }, HIS),
    h('div', { class: 'btns' }, btn('Back to the board', () => shut(), { class: 'gold', id: 'foeback' })),
  ], { class: 'foepage' });
}

/** The player's own page: upgraded pieces, cards in play and buffs. `pieces` are the player's own, as they stand now. */
export function myPage(run: Run, pieces: readonly Piece[], show?: (p: Piece) => void): void {
  const { special, lent, plain } = sortArmy(pieces);
  const shut = modal('Your army', [
    h('h3', null, 'Your upgraded or changed pieces'),
    special.map((p) => h('div', { class: 'foerow' }, pimg(p.t), h('div', null, h('b', null, PIECE_NAME[p.t]), upLines(p), pieceNotes(p).map((n) => h('p', { class: 'note' }, n))),
      show && btn('Show me', () => { shut(); show(p); }, { class: 'tiny' }))),
    !special.length && h('p', { class: 'dim' }, 'None yet. You can upgrade a piece after a win.'),
    plain.length > 0 && h('p', { class: 'dim' }, `No upgrades: ${tally(plain)}.`),
    lent.length > 0 && h('p', { class: 'dim' }, `Lent by a card for this battle: ${tally(lent)}.`),
    h('h3', null, 'Your cards in play'),
    run.active.map((a) => { const c = CARD[a.copy ?? a.id]!; return h('p', { class: 'foecard ' + c.tier }, h('b', null, c.name), ': ' + c.text, h('i', null, ` (${a.left ? `${a.left} battle${a.left > 1 ? 's' : ''} left` : lasts(c.last)})`)); }),
    !run.active.length && h('p', { class: 'dim' }, 'None.'),
    run.buffs.length > 0 && [h('h3', null, 'Your buffs'), run.buffs.map((b) => h('p', { class: 'foecard' }, h('b', null, BUFF[b]!.name), ': ' + BUFF[b]!.text))],
    h('div', { class: 'btns' }, btn('Back to the board', () => shut(), { class: 'gold', id: 'myback' })),
  ], { class: 'foepage' });
}
