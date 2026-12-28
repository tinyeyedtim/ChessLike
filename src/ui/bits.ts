/** Shared pieces of the interface: cards, health, pieces, pop-ups. */
import { CARD, COMBOS, PRICE } from '../data/cards';
import { BUFF } from '../data/foes';
import { PIECE_NAME, PIECE_NOTE, stacks, UP, upName, upText } from '../data/upgrades';
import type { PT } from '../engine/types';
import { activeIds, type Run, type Unit } from '../run/run';
import { h, hold, modal } from './dom';
import { icon, UP_ICON } from './icons';
import { pieceUrl } from './board';
import { myLook } from './paint';
import { settings } from './store';

export const mySet = (): string => myLook();
export const pimg = (t: string, set = mySet(), cls = ''): HTMLImageElement => h('img', { class: 'pimg ' + cls, src: pieceUrl(set, t, 'color'), alt: PIECE_NAME[t[0] as PT], draggable: 'false' });
/** A portrait. 'unknown' is a black shape. */
export const face = (id: string, cls = ''): HTMLImageElement => h('img', { class: 'face ' + cls, src: `./art/faces/${id === 'dark' && /gray|raw/.test(cls) ? 'dark-ink' : id}.webp`, alt: '', draggable: 'false' });
/** The player's portrait goes with the chess set. */
export const myFace = (): string => (settings.look.set.startsWith('mine-') ? settings.look.set.slice(5) : 'light');
const TYPE_ICON: Record<string, string> = { Pawn: 'pawn', Pieces: 'flag', Money: 'coin', Health: 'heart', Damage: 'sword', Trick: 'star', Board: 'target', Defense: 'shield', King: 'crown', Movement: 'arrows', Capture: 'bolt' };
export const TIER = { easy: 'Easy', medium: 'Medium', elite: 'Elite', legendary: 'Legendary' } as const;
export const lasts = (l: number | 'run' | 'use'): string => (l === 'run' ? 'Whole run' : l === 'use' ? 'One use' : l === 1 ? '1 battle' : `${l} battles`);

export interface CardOpt { click?: () => void; small?: boolean; left?: number | null; tag?: string; off?: boolean; combo?: boolean; why?: string }
export function cardEl(id: string, o: CardOpt = {}): HTMLElement {
  const c = CARD[id]!;
  const art = h('div', { class: 'art' }, icon(TYPE_ICON[c.type]!));
  const img = h('img', { src: `./art/cards/${id}.webp`, alt: '', loading: 'lazy', on: { error: () => img.remove() } });
  art.append(img);
  const el = h('button', { type: 'button', class: `card ${c.tier}${o.small ? ' small' : ''}${o.off ? ' off' : ''}${o.combo ? ' combo' : ''}`, 'data-card': id, 'aria-label': `${c.name}. ${TIER[c.tier]} ${c.type} card. ${c.text} Lasts: ${lasts(c.last)}.` },
    h('span', { class: 'cname' }, c.name), art, h('span', { class: 'ctext' }, c.text),
    h('span', { class: 'cfoot' }, h('i', null, `${TIER[c.tier]} · ${c.type}`), h('i', null, o.left !== undefined && o.left !== null ? `${o.left} left` : lasts(c.last))),
    o.tag && h('span', { class: 'ctag' }, o.tag), o.combo && h('span', { class: 'cglow', title: 'Works well with another of your cards' }, '✦'));
  hold(el, () => readCard(id));
  el.addEventListener('click', () => (o.click ? o.click() : readCard(id)));
  return el;
}
export function readCard(id: string, extra: (Node | false | null)[] = []): () => void {
  const c = CARD[id]!;
  const mates = COMBOS.filter((x) => x.includes(id)).map(([a, b]) => CARD[a === id ? b : a]!.name);
  return modal('', [cardEl(id, { click: () => undefined }), h('p', { class: 'dim' }, c.tier === 'legendary' ? 'Legendary. No shop sells it.' : `Costs $${PRICE[c.tier]} in the shop.`), mates.length > 0 && h('p', { class: 'dim' }, '✦ Works well with: ' + mates.slice(0, 6).join(', ')), ...extra], { class: 'readcard' });
}
/** Does this card pair up with one the player already has? */
export function hasMate(run: Run, id: string): boolean {
  const own = [...run.hand, ...activeIds(run)];
  return COMBOS.some(([a, b]) => (a === id && b !== id && own.includes(b)) || (b === id && a !== id && own.includes(a)));
}

export function unitEl(u: Unit, o: { click?: () => void; tag?: string; on?: boolean; off?: boolean } = {}): HTMLElement {
  const el = h('button', { type: 'button', class: `unit${o.on ? ' on' : ''}${o.off ? ' off' : ''}`, 'data-unit': u.id, 'aria-pressed': o.on === undefined ? undefined : String(o.on), 'aria-label': `${PIECE_NAME[u.t]}${u.ups.length ? ' with ' + stacks(u.ups).map(([x, n]) => upName(x, n)).join(', ') : ''}` },
    pimg(u.t), h('span', { class: 'uname' }, PIECE_NAME[u.t]), h('span', { class: 'ups' }, stacks(u.ups).map(([x, n]) => upSeal(x, n))), (o.tag || u.guest) && h('span', { class: 'ctag' }, o.tag ?? 'This run'));
  hold(el, () => readPiece(u.t, u.ups));
  el.addEventListener('click', () => (o.click ? o.click() : readPiece(u.t, u.ups)));
  return el;
}
export const upSeal = (id: string, n = 1): HTMLElement => h('span', { class: `seal ${UP[id]!.tier}`, title: `${upName(id, n)}: ${upText(id, n)}` }, icon(UP_ICON[id] ?? 'star'), n > 1 && h('i', { class: 'times' }, n));
/** One line for each upgrade of a piece, copies counted together. */
export const upLines = (ups: readonly string[]): HTMLElement[] => stacks(ups).map(([x, n]) => h('p', { class: 'upline' }, upSeal(x, n), h('span', null, h('b', null, upName(x, n)), ': ' + upText(x, n))));
export function readPiece(t: PT, ups: readonly string[], o: { set?: string; notes?: string[]; title?: string; tip?: string } = {}): () => void {
  return modal(o.title ?? PIECE_NAME[t], [h('div', { class: 'rowtop' }, pimg(t, o.set), h('div', null, h('p', null, PIECE_NOTE[t]), o.notes?.map((n) => h('p', { class: 'note' }, n)))),
    upLines(ups), ups.length > 0 && !!o.tip && h('p', { class: 'dim' }, o.tip)]);
}
export const buffEl = (id: string): HTMLElement => h('div', { class: 'buff' }, h('b', null, BUFF[id]!.name), h('span', null, BUFF[id]!.text));

export function hearts(n: number, max: number): HTMLElement {
  const low = n <= 3;
  return h('div', { class: 'hp' + (low ? ' low' : ''), role: 'img', 'aria-label': `Health ${n} of ${max}` }, icon('heart', 'big'), h('b', null, `${n}/${max}`),
    h('div', { class: 'pips' }, Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' }))));
}
