/** The page with everything the player knows about the enemy: his cards, his trait and his upgraded pieces. */
import { CARD } from '../data/cards';
import { BOSSES } from '../data/foes';
import { PIECE_NAME, UP } from '../data/upgrades';
import type { Piece, PT } from '../engine/types';
import { pimg, upSeal } from './bits';
import { btn, h, modal } from './dom';
import { icon } from './icons';
import { foeName } from './words';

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

export function foePage(o: FoeInfo): void {
  const boss = BOSSES.find((b) => b.id === o.who);
  const set = o.who || 'dark';
  const special = (o.pieces ?? []).filter((p) => p.ups.length || p.u.arch || p.u.brave);
  const plain = (o.pieces ?? []).filter((p) => !special.includes(p));
  const count = (['k', 'q', 'r', 'b', 'n', 'p'] as PT[]).map((t) => [t, plain.filter((p) => p.t === t).length] as const).filter(([, n]) => n);
  const row = (p: Piece): HTMLElement => h('div', { class: 'foerow' }, pimg(p.t, set),
    h('div', null, h('b', null, PIECE_NAME[p.t]),
      p.ups.map((u) => h('p', { class: 'upline' }, upSeal(u), h('span', null, h('b', null, UP[u]!.name), ': ' + UP[u]!.text))),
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
        count.length > 0 && h('p', { class: 'dim' }, 'No upgrades: ' + count.map(([t, n]) => (n > 1 ? `${n} ${PIECE_NAME[t].toLowerCase()}s` : PIECE_NAME[t].toLowerCase())).join(', ') + '.'),
        o.fog && h('p', { class: 'dim' }, 'Anything in the fog: Unknown.')],
    (o.cards.length > 0 || special.some((p) => p.ups.length)) && h('p', { class: 'dim' }, HIS),
    h('div', { class: 'btns' }, btn('Back to the board', () => shut(), { class: 'gold', id: 'foeback' })),
  ], { class: 'foepage' });
}
