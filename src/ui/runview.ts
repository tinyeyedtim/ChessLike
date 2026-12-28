/** Everything between battles: map, rewards, shop, and the end of a run. */
import { CARD } from '../data/cards';
import { BOSSES, BUFF, UNDERBOSSES } from '../data/foes';
import { giftAt, kindOf, shopStage, T, upLimit, type Gift } from '../data/tuning';
import { copies, MAX_COPIES, PIECE_NAME, RARITY, stacks, UP, upName, upText } from '../data/upgrades';
import type { PT } from '../engine/types';
import {
  advance, armyFull, armyLimit, armySize, buyCard, buyKit, buyPiece, buyUp, canMakeRoom, cardCount, cardPrice, cardsFull, handLimit, hasBuff, isTrained, kitPrice, maxHp, offerOk, openSetup, otherOffersPrice, piecePrice, playCard, refreshPrice, refreshShop, saveCost, sellCard, sellValue,
  settleCaptured, slotLimit, swapOffers, takeBossPiece, takeFreeCard, takeFreePawn, takeRecruit, takeShopCard, takeUpgrade, tradeCard, upPrice, whyNot, whyNotJoin, type Kit, type Offer, type Reward, type Run, type Unit,
} from '../run/run';
import { music, sfx } from './audio';
import { buffEl, cardEl, face, hasMate, hearts, pimg, readCard, unitEl, upSeal } from './bits';
import { $, btn, h, modal, toast } from './dom';
import { icon } from './icons';
import { askChoices } from './setup';
import { setScene } from './stage';
import { game, save } from './store';
import { MERCHANT, MERCHANT_BUY, MERCHANT_POOR, MERCHANT_SELL, foeName, nameOf } from './words';

type Go = () => void;
const page = (cls: string, ...kids: Parameters<typeof h>[2][]): HTMLElement => {
  const m = h('main', { class: 'page ' + cls }, kids);
  $('ui').replaceChildren(m);
  m.scrollTop = 0;
  return m;
};
export const money = (n: number): HTMLElement => h('span', { class: 'money' }, icon('coin'), '$' + n);
export const purse = (run: Run, menu: Go): HTMLElement => h('header', { class: 'purse' }, hearts(run.hp, maxHp(run)), money(run.money),
  h('span', { class: 'dim cardsleft' }, `Cards ${cardCount(run)}/${handLimit(run)}`), btn('☰', menu, { class: 'round', title: 'Menu' }));

/** What makes a normal battle different: name, symbol, explanation. */
const TWIST: Record<string, [string, string, string]> = {
  walls: ['Walls', 'wall', 'Walls stand on the board. Nothing can enter them.'], riders: ['Riders', 'horse', 'He brings more knights in place of bishops.'],
  fog: ['Fog', 'fog', 'His side starts in fog.'], rich: ['Rich', 'coin', 'A wealthy enemy. Beating him pays double.'], cards: ['Tricks', 'card', 'He relies on his cards.'],
};
/** What a win brings: symbol and explanation. */
const GIFT: Record<Gift, [string, string]> = {
  card: ['card', 'a free card'], up: ['plus', 'an upgrade'], shop: ['coin', 'a shop, with a free card'], piece: ['pawn', 'a new piece with an upgrade'], boss: ['star', 'his chess set and a big choice of upgrades'],
};
// ---------------------------------------------------------------- Map
export function mapView(run: Run, go: Go, menu: Go): void {
  void setScene('map', { color: 1 });
  music('menu');
  const boss = BOSSES.find((b) => b.id === run.boss)!;
  const nodes = Array.from({ length: T.lastBattle }, (_, i) => {
    const n = i + 1;
    const kind = kindOf(n);
    const near = n >= run.battle && n <= run.battle + 4;
    const u = kind === 'underboss' ? UNDERBOSSES.find((x) => x.id === run.unders[T.underbosses.indexOf(n)]) : null;
    const tw = near ? run.twist[n] : undefined;
    const label = kind === 'boss' ? (run.bossKnown ? boss.name : 'Unknown') : u ? (near ? u.name : 'Underboss') : `Battle ${n}`;
    const body = n < run.battle ? icon('sword') : kind === 'boss' ? (run.bossKnown ? face(boss.id) : h('b', null, '?')) : u ? (near ? face(u.id) : icon('crown')) : tw ? [icon(TWIST[tw]![1]), h('small', null, n)] : String(n);
    return h('button', {
      type: 'button', class: `node ${kind}${n < run.battle ? ' done' : n === run.battle ? ' now' : ''}`, 'aria-label': `${label}${tw ? ', ' + TWIST[tw]![0] : ''}${n < run.battle ? ', won' : `${n === run.battle ? ', next' : ''}. Winning brings ${GIFT[giftAt(n)][1]}`}`,
      on: { click: () => {
        if (n === run.battle) return go();
        const lines: string[] = [];
        if (n < run.battle) lines.push('Won.');
        else if (kind === 'boss') lines.push(run.bossKnown ? `${boss.trait}: ${boss.text}` : 'A card keeps him hidden. You’ll find out when you find him.');
        else if (u && near) lines.push(u.note, `Card: ${CARD[u.card]!.name}. ${CARD[u.card]!.text}`, u.fog ? 'His side starts in fog.' : 'No fog.');
        else if (u) lines.push('Someone stronger waits here. Come closer to see who.');
        else if (!near) lines.push('Too far ahead to see.');
        else lines.push(tw ? TWIST[tw]![2] : 'An ordinary fight.', ...(n > 1 ? ['You’ll see his cards when you set up.'] : []));
        if (n > run.battle) lines.push(`Winning brings ${GIFT[giftAt(n)][1]}.`);
        modal(label + (tw ? ': ' + TWIST[tw]![0] : ''), lines.map((x) => h('p', null, x)));
      } },
    }, body, n >= run.battle && h('span', { class: 'gift' }, icon(GIFT[giftAt(n)][0])));
  });
  page('map', purse(run, menu), h('h1', null, `Run ${run.leg} of ${T.runs}`), h('p', { class: 'dim center' }, `Battle ${run.battle} of ${T.lastBattle}. ${run.bossKnown ? `${boss.name} waits at the end.` : 'No one knows who waits at the end.'}`),
    h('div', { class: 'route' }, nodes), h('p', { class: 'legend dim center' }, (['card', 'up', 'shop', 'piece'] as Gift[]).map((g) => h('span', null, h('i', { class: 'gift' }, icon(GIFT[g][0])), { card: 'Card', up: 'Upgrade', shop: 'Shop', piece: 'New piece', boss: '' }[g]))), h('div', { class: 'btns stick' }, btn('Your army and cards', () => ownView(run, () => mapView(run, go, menu))), btn(`Go to battle ${run.battle}`, go, { class: 'gold big', id: 'go' })));
}
export function ownView(run: Run, redraw: Go): void {
  const body = h('div', null);
  const draw = (): void => body.replaceChildren(
    h('h3', null, `Army ${armySize(run)}/${armyLimit(run)}`), h('div', { class: 'units' }, run.army.map((u) => unitEl(u))),
    h('h3', null, `In play ${run.active.length}/${slotLimit(run)}`), h('div', { class: 'strip wrap' }, run.active.length ? run.active.map((a) => cardEl(a.copy ?? a.id, { small: true, left: a.left })) : h('p', { class: 'dim' }, 'Nothing in play.')),
    h('h3', null, `Cards ${cardCount(run)}/${handLimit(run)} in all`), h('div', { class: 'strip wrap' }, run.hand.length ? run.hand.map((id) => cardEl(id, { small: true })) : h('p', { class: 'dim' }, 'No cards waiting.')),
    ...(run.buffs.length ? [h('h3', null, 'Buffs'), ...run.buffs.map(buffEl)] : []));
  draw();
  modal('What you carry', [body], { class: 'wide', onClose: redraw });
}

// ---------------------------------------------------------------- Rewards
function rewardTop(run: Run, title: string, menu: Go): HTMLElement[] {
  const rw = run.reward!;
  return [purse(run, menu), h('h1', null, title), gains(rw),
    ...(run.phase === 'upgrade' || run.phase === 'card' ? rw.unlocked : []).map(unlockLine)];
}
const unlockLine = (x: string): HTMLElement => h('p', { class: 'unlock' }, '✦ ' + (x.startsWith('set:') ? `You won the chess set of ${foeName(x.slice(4))}.` : 'You unlocked a new starting army.'));
const gains = (rw: Reward): HTMLElement => h('div', { class: 'gains' }, rw.money.map(([w, n]) => h('span', { class: 'gain' + (n < 0 ? ' minus' : '') }, `${n < 0 ? '−' : '+'}$${Math.abs(n)} `, h('i', null, w))), rw.heals.map(([w, n]) => h('span', { class: 'gain heal' }, `+${n} ♥ `, h('i', null, nameOf(w) || w))));
let sceneNow = '';
const rewardScene = (run: Run): void => {
  const n = 'desk' + ((run.battle + run.leg) % 3);
  if (sceneNow !== n) sceneNow = n;
  void setScene(n, { color: 1 });
};
export function capturedView(run: Run, go: Go, menu: Go): void {
  rewardScene(run);
  const rw = run.reward!;
  const list = rw.captured.map((id) => run.army.find((u) => u.id === id)!).filter(Boolean);
  let on = list.length === 1 ? list[0]!.id : 0;
  const draw = (): void => {
    const cost = on ? saveCost(run, on) : 0;
    const settle = (pay: boolean) => (): void => {
      const u = run.army.find((x) => x.id === on)!;
      if (!settleCaptured(run, game.meta, on, pay)) return sfx('no');
      sfx(pay ? 'coin' : 'capture');
      if (pay) toast(`Your ${PIECE_NAME[u.t].toLowerCase()} is safe.`);
      save();
      go();
    };
    page('reward', rewardTop(run, 'The wounded', menu), h('p', { class: 'center' }, list.length === 1 ? 'He captured one piece. Pay to keep it, or let it go.' : 'He captured these. One must be paid for or left behind. The rest come back.'),
      h('div', { class: 'units center' }, list.map((u) => unitEl(u, { on: on === u.id, click: () => { on = u.id; draw(); } }))),
      h('div', { class: 'btns stick' }, btn(on ? `Pay $${cost} and keep it` : 'Choose a piece', settle(true), { class: 'gold', off: !on || run.money < cost, id: 'pay' }), btn('Let it go', settle(false), { off: !on, id: 'letgo' })));
  };
  draw();
}
export function bossPieceView(run: Run, go: Go, menu: Go): void {
  rewardScene(run);
  const rw = run.reward!;
  const full = armyFull(run);
  let t: number | null = rw.pieceChoices.length === 1 ? 0 : null;
  let out = 0;
  const draw = (): void => {
    const who = full && t !== null ? canMakeRoom(run, rw.pieceChoices[t]!) : [];
    if (!who.some((u) => u.id === out)) out = 0;
    page('reward', rewardTop(run, 'Spoils', menu), h('p', { class: 'center' }, rw.pieceChoices.length > 1 ? 'One of his pieces will join you for free. It keeps its upgrades and gets one more.' : `His ${PIECE_NAME[rw.pieceChoices[0]!].toLowerCase()} will join you. It gets an upgrade straight away.`),
      h('div', { class: 'units center' }, rw.pieceChoices.map((x, i) => unitEl({ id: i, t: x, ups: rw.pieceUps[i] ?? [] }, { on: t === i, click: () => { t = i; draw(); } }))),
      full && t !== null && [h('p', { class: 'center' }, 'Your army is full. Who makes room?'), h('div', { class: 'units center' }, who.map((u) => unitEl(u, { on: out === u.id, click: () => { out = u.id; draw(); } })))],
      h('div', { class: 'btns stick' }, btn('Take it', () => { if (takeBossPiece(run, t, out)) { sfx('promo'); save(); go(); } }, { class: 'gold', off: t === null || (full && !out), id: 'take' }), btn('No thanks', () => { takeBossPiece(run, null); save(); go(); })));
  };
  draw();
}
/** One upgrade offer: who learns it, what it does, how rare it is. */
function offerEl(run: Run, o: Offer, click: () => void, price?: number, sold = false): HTMLElement {
  const u = run.army.find((x) => x.id === o.unit);
  const x = UP[o.up]!;
  if (!u) return h('div', { class: 'offer sold' }, 'That piece has left your army.');
  const n = Math.min(MAX_COPIES, copies(u.ups, o.up) + (sold ? 0 : 1));
  const poor = price !== undefined && run.money < price;
  return h('button', { type: 'button', class: `offer ${x.tier}${sold ? ' sold' : ''}`, 'data-up': o.up, disabled: sold, on: { click } },
    h('span', { class: 'who' }, pimg(u.t), h('small', null, PIECE_NAME[u.t]), h('span', { class: 'ups' }, stacks(u.ups).map(([y, k]) => upSeal(y, k)))),
    h('span', { class: 'what' }, h('span', { class: 'offname' }, upSeal(o.up), h('b', null, upName(o.up, n)), h('i', { class: 'rar ' + x.tier }, RARITY[x.tier])),
      h('span', null, upText(o.up, n)),
      !sold && n > 1 && h('small', { class: 'dim' }, `Copy ${n} of ${MAX_COPIES}: makes the one it has stronger.`),
      !sold && n === 1 && x.more && h('small', { class: 'dim' }, 'Gets stronger with 2 and 3 copies.'),
      !sold && isTrained(run, u.id) && h('small', { class: 'warn' }, `Holds ${u.ups.length} already. This would replace one.`),
      price !== undefined && h('span', { class: 'tagp' + (poor ? ' poor' : '') }, sold ? 'Sold' : '$' + price)));
}
/** Asks which upgrade to forget if the piece is full, then goes on. */
function withRoom(run: Run, o: Offer, then: (drop?: number) => void): void {
  if (!isTrained(run, o.unit)) return then();
  const u = run.army.find((x) => x.id === o.unit)!;
  const shut = modal('What should it forget?', [h('p', null, `This ${PIECE_NAME[u.t].toLowerCase()} can hold ${upLimit(run.leg)} upgrades right now. ${UP[o.up]!.name} takes the place of:`),
    h('div', { class: 'offers' }, stacks(u.ups).map(([id, n]) => h('button', { type: 'button', class: `offer ${UP[id]!.tier}`, 'data-drop': id, on: { click: () => { shut(); then(u.ups.lastIndexOf(id)); } } }, upSeal(id, n), h('span', { class: 'what' }, h('b', null, upName(id, n)), h('span', null, upText(id, n)), n > 1 && h('small', { class: 'dim' }, 'Only one copy goes.'))))),
    h('div', { class: 'btns' }, btn('Keep them all', () => shut()))]);
}
export function upgradeView(run: Run, go: Go, menu: Go): void {
  rewardScene(run);
  const rw = run.reward!;
  const next = (): void => { save(); go(); };
  const recruit = (i: number): void => {
    const x = rw.recruits[i]!;
    const done = (out?: number): void => {
      if (!takeRecruit(run, game.meta, i, out)) return sfx('no');
      sfx('promo');
      toast(`The ${PIECE_NAME[x.t].toLowerCase()} joins you.`);
      next();
    };
    if (!armyFull(run)) return done();
    makeRoom(run, x.t, done);
  };
  const draw = (): void => {
    const recruits = rw.recruits.length > 0 && !rw.mustUpgrade;
    const price = otherOffersPrice(run);
    page('reward', rewardTop(run, recruits ? 'Upgrade or recruit' : rw.mustUpgrade ? 'It learns something' : 'Choose an upgrade', menu),
      rw.picks > 1 && h('p', { class: 'center', id: 'picks' }, `You may choose ${rw.picks} times.`),
      rw.offers.length ? h('div', { class: 'offers' }, rw.offers.map((o, i) => offerEl(run, o, () => withRoom(run, o, (drop) => {
        if (!takeUpgrade(run, game.meta, i, drop)) return sfx('no');
        sfx('promo');
        next();
      })))) : h('p', { class: 'center dim' }, 'There is nothing more to learn.'),
      recruits ? [h('h3', null, 'Or recruit a piece you captured. It keeps its upgrades.'), h('div', { class: 'units center' }, rw.recruits.map((x, i) => h('div', { class: 'live' }, unitEl({ id: -1 - i, t: x.t, ups: x.ups }), btn(`Recruit $${x.cost}`, () => recruit(i), { class: 'tiny gold', off: run.money < x.cost }))))] : '',
      h('div', { class: 'btns stick' }, btn('Your army', () => ownView(run, () => undefined)), rw.offers.length ? btn(`Other offers $${price}`, () => { if (swapOffers(run)) { sfx('coin'); save(); draw(); } else sfx('no'); }, { off: run.money < price, id: 'other' }) : '',
        btn(rw.offers.length ? 'Skip' : 'Continue', () => { takeUpgrade(run, game.meta, null); next(); }, { id: 'skip' })));
  };
  draw();
}
/** Asks who gives up a place. Only those the limits allow. */
function makeRoom(run: Run, t: PT, then: (out: number) => void): void {
  const who = canMakeRoom(run, t);
  const shut = modal('Your army is full', [h('p', null, `Who gives up a place to the ${PIECE_NAME[t].toLowerCase()}?`),
    who.length < run.army.filter((u) => u.t !== 'k' && !u.guest).length && h('p', { class: 'dim' }, 'Pieces you can’t swap now are left out: an army needs enough pawns, and has a limit for each kind of piece.'),
    h('div', { class: 'units' }, who.map((u) => unitEl(u, { click: () => { shut(); then(u.id); } })))]);
}
export function freeCardView(run: Run, go: Go, menu: Go): void {
  rewardScene(run);
  const rw = run.reward!;
  const draw = (): void => {
    page('reward', rewardTop(run, 'Take one card', menu), cardsFull(run) ? h('p', { class: 'center warn' }, `You already carry ${handLimit(run)} cards. Sell or throw one away to make room.`) : '',
      h('div', { class: 'strip wrap center' }, rw.freeCards.map((id) => cardEl(id, { combo: hasMate(run, id), click: () => {
        const shut = readCard(id, [h('div', { class: 'btns' }, btn('Take this card', () => {
          if (!takeFreeCard(run, game.meta, id)) return;
          shut();
          sfx('card');
          save();
          go();
        }, { class: 'gold', off: cardsFull(run), id: 'takecard' }), btn('Back', () => shut()))]);
      } }))),
      h('div', { class: 'btns stick' }, run.hand.length + run.active.length ? btn('Your cards', () => sellView(run, draw)) : '', btn('Take nothing', () => { takeFreeCard(run, game.meta, null); save(); go(); }, { id: 'nocard' })));
  };
  draw();
}
/** Sell or throw away cards. With `want`, trade one in toward a card in the shop. */
function sellView(run: Run, done: Go, want?: number): void {
  const body = h('div', null);
  const row = (from: 'hand' | 'active', id: string, i: number, left?: number | null): HTMLElement => {
    const v = sellValue(run, from, i);
    const w = want === undefined ? null : run.shop!.cards[want]!;
    return h('div', { class: 'live' }, cardEl(id, { small: true, left, tag: from === 'active' ? 'In play' : undefined }),
      w ? btn(`Swap, pay $${Math.max(0, cardPrice(run, w.id) - v)}`, () => { if (tradeCard(run, want!, from, i)) { sfx('coin'); save(); shut(); } }, { class: 'tiny gold', off: run.money + v < cardPrice(run, w.id) })
        : [btn(`Sell for $${v}`, () => { sellCard(run, from, i); sfx('coin'); save(); draw(); }, { class: 'tiny gold' }), btn('Throw away', () => { sellCard(run, from, i, true); save(); draw(); }, { class: 'tiny' })]);
  };
  const draw = (): void => body.replaceChildren(h('div', { class: 'strip wrap' }, run.hand.map((id, i) => row('hand', id, i)), run.active.map((a, i) => row('active', a.copy ?? a.id, i, a.left))));
  draw();
  const shut = modal(want === undefined ? 'Your cards' : `Trade one in for ${CARD[run.shop!.cards[want]!.id]!.name}`, [h('p', { class: 'dim' }, 'Cards sell for half their price. One that has begun to run out is worth $1.'), body], { class: 'wide', onClose: done });
}

// ---------------------------------------------------------------- Shop
let line = '';
export function shopView(run: Run, go: Go, menu: Go, fresh = true): void {
  const shop = run.shop!;
  const st = shopStage(run.battle, run.leg);
  if (fresh) {
    void setScene('shop' + st, { color: 1 });
    music('shop');
    const list = MERCHANT[st]!;
    line = list[(run.seed + run.battle) % list.length]!;
  }
  const again = (l = ''): void => {
    if (l) line = l;
    save();
    const top = document.querySelector('.page')?.scrollTop ?? 0;
    shopView(run, go, menu, false);
    document.querySelector('.page')!.scrollTop = top;
  };
  const any = (l: readonly string[]): string => l[Math.floor(Math.random() * l.length)]!;
  const bought = (ok: boolean): void => {
    sfx(ok ? 'coin' : 'no');
    again(any(ok ? MERCHANT_BUY : MERCHANT_POOR));
  };
  const cards = shop.cards.map((c, i) => {
    const price = cardPrice(run, c.id);
    return h('div', { class: 'ware' + (c.sold ? ' sold' : '') }, cardEl(c.id, { combo: !c.sold && hasMate(run, c.id), click: () => {
      if (c.sold) return;
      const full = cardsFull(run);
      const shut = readCard(c.id, [full && h('p', { class: 'warn' }, `You carry ${handLimit(run)} cards already. Trade one in, or sell one first.`), h('div', { class: 'btns' },
        full ? btn('Trade one in', () => { shut(); sellView(run, () => again(any(MERCHANT_SELL)), i); }, { class: 'gold' }) : btn(`Buy for $${price}`, () => { shut(); bought(buyCard(run, i)); }, { class: 'gold', off: run.money < price, id: 'buy' }), btn('Back', () => shut()))]);
    } }), h('span', { class: 'tagp' + (run.money < price ? ' poor' : '') }, c.sold ? 'Sold' : '$' + price));
  });
  const full = armyFull(run);
  const units = shop.units.map((u, i) => {
    const price = piecePrice(run, u.t);
    return h('button', { type: 'button', class: 'ware unit' + (u.sold ? ' sold' : ''), disabled: u.sold, on: { click: () => {
      if (run.money < price) return bought(false);
      if (full) return swapFor(i, u.t);
      const no = whyNotJoin(run, u.t);
      if (no) return toast(no);
      bought(buyPiece(run, i));
    } } }, pimg(u.t), h('span', { class: 'uname' }, PIECE_NAME[u.t]), h('span', { class: 'tagp' + (run.money < price ? ' poor' : '') }, u.sold ? 'Sold' : '$' + price));
  });
  const swapFor = (i: number, t: PT): void => {
    makeRoom(run, t, (out) => bought(buyPiece(run, i, out)));
  };
  const ups = shop.ups.map((o, i) => {
    const price = upPrice(run, o.up);
    return offerEl(run, o, () => {
      if (run.money < price) return bought(false);
      if (!offerOk(run, o)) return toast('It already knows all of that.');
      withRoom(run, o, (drop) => bought(buyUp(run, i, drop)));
    }, price, o.sold);
  });
  const gift = shop.free.map((id) => cardEl(id, { combo: hasMate(run, id), click: () => {
    const shut = readCard(id, [cardsFull(run) && h('p', { class: 'warn' }, `You carry ${handLimit(run)} cards already. Sell one first.`), h('div', { class: 'btns' }, btn('Take this card', () => {
      if (!takeShopCard(run, id)) return;
      shut();
      sfx('card');
      again('That one’s on me. Don’t tell anyone.');
    }, { class: 'gold', off: cardsFull(run), id: 'takecard' }), btn('Back', () => shut()))]);
  } }));
  const rw = run.reward;
  const hurt = run.hp < maxHp(run);
  const KIT: [Kit, string, string][] = [['full', 'Full Med Kit', 'Heals you completely'], ['patch', 'Patch Kit', 'Heals 2 or 3'], ['gamble', 'Gamble Kit', 'Heals 1 to 10. Usually 1']];
  const kits = KIT.map(([k, n, tx]) => {
    const p = kitPrice(run, k);
    const sold = k === 'gamble' && shop.gambleSold;
    return h('button', { type: 'button', class: 'ware kit' + (sold ? ' sold' : ''), disabled: sold || !hurt, title: hurt ? '' : 'You’re at full health', on: { click: () => {
      const got = buyKit(run, k);
      if (got > 0) { toast(`Healed ${got}`); sfx('heal'); }
      if (got < 0) sfx('no');
      again(any(got > 0 ? MERCHANT_BUY : MERCHANT_POOR));
    } } }, icon('heart', 'big'), h('b', null, n), h('small', null, tx), h('span', { class: 'tagp' + (run.money < p ? ' poor' : '') }, sold ? 'Sold' : '$' + p));
  });
  const now = run.hand.map((id, i) => ({ id, i })).filter(({ id, i }) => (CARD[id]!.kind === 'now' || CARD[id]!.type === 'Money') && !whyNot(run, i, 'shop'));
  const rp = refreshPrice(run);
  page('shop s' + st, purse(run, menu), h('div', { class: 'merchant' }, h('img', { src: `./art/merchant/${st}.webp`, alt: 'The merchant', class: 'keeper', on: { error: (e: Event) => (e.target as HTMLElement).remove() } }), h('blockquote', null, line)),
    rw && [gains(rw), rw.unlocked.map(unlockLine)],
    gift.length > 0 && [h('h3', null, 'One card is free. Take your pick.'), h('div', { class: 'strip wrap center', id: 'freecards' }, gift)],
    ups.length > 0 && [h('h3', null, 'Upgrades'), h('div', { class: 'offers' }, ups)],
    h('h3', null, 'Cards'), h('div', { class: 'strip wrap center' }, cards),
    h('h3', null, `Pieces (you have ${armySize(run)}/${armyLimit(run)})`), h('div', { class: 'strip wrap center' }, units, shop.freePawn && h('button', { type: 'button', class: 'ware unit', on: { click: () => { bought(takeFreePawn(run)); } } }, pimg('p'), h('span', { class: 'uname' }, 'Free pawn'), h('span', { class: 'tagp' }, 'Free'))),
    h('h3', null, 'Healing'), h('div', { class: 'strip wrap center' }, kits),
    now.length ? [h('h3', null, 'Use a card here'), h('div', { class: 'strip wrap center' }, now.map(({ id, i }) => cardEl(id, { small: true, click: () => {
      const shut = readCard(id, [h('div', { class: 'btns' }, btn('Play', () => { shut(); askChoices(run, i, (ch) => { const m = playCard(run, game.meta, i, ch); sfx('card'); toast(m || CARD[id]!.name + ' is in play'); again(); }); }, { class: 'gold' }), btn('Back', () => shut()))]);
    } })))] : '',
    h('div', { class: 'btns stick' }, btn(rp ? `New stock $${rp}` : 'New stock, free', () => { const ok = refreshShop(run, game.meta); sfx(ok ? 'page' : 'no'); again(ok ? 'Fine. Look at other things I own.' : any(MERCHANT_POOR)); }, { off: run.money < rp, id: 'refresh' }),
      cardCount(run) ? btn('Your cards', () => sellView(run, () => again())) : '', btn('Leave', () => { advance(run, game.meta); save(); go(); }, { class: 'gold', id: 'leave' })));
}

// ---------------------------------------------------------------- The end of a run
export function wonView(run: Run, go: Go): void {
  void setScene('win', { color: 1 });
  music('victory');
  const last = run.leg >= T.runs;
  page('end', h('h1', null, last ? 'The Last King has fallen' : `Run ${run.leg} is won`),
    h('p', { class: 'center lead' }, last ? (run.diff === 1 ? 'Ten kings, ten crowns. You set his down on the empty throne, and nobody picks it up. The last page turns by itself.' : 'Ten kings, ten crowns. Yet somewhere a bell rings, and a harder road is waiting. Try it as a King.') : `${foeName(run.boss)} is beaten, and his chess set is yours. ${T.runs - run.leg} ${T.runs - run.leg === 1 ? 'king is' : 'kings are'} left.`),
    last && run.diff === 1 ? h('div', { class: 'crown' }, icon('crown')) : h('div', { class: 'units center' }, (['k', 'q', 'r', 'b', 'n', 'p'] as PT[]).map((t) => pimg(t, run.boss, 'bigp'))),
    stats(run), h('p', { class: 'center dim' }, last ? '' : `Your whole army comes along, with up to $${T.carryMoney}, your unplayed cards and all your buffs. You also pick a new buff.`),
    h('div', { class: 'btns stick' }, btn(last ? 'The end' : 'Continue', () => { game.run = null; save(); go(); }, { class: 'gold big', id: 'on' })));
}
export function overView(run: Run, go: Go): void {
  void setScene('death', { color: 1 });
  music(run.practice ? 'menu' : 'death');
  const again = run.diff === 0 && run.leg > 1;
  page('end lost', h('h1', null, run.practice ? 'Practice over' : 'The run is over'),
    run.practice ? '' : face(run.foe?.who && (run.foe.kind !== 'boss' || run.bossKnown) ? run.foe.who : 'dark', 'killer'),
    run.practice ? '' : h('p', { class: 'center lead' }, `Battle ${run.battle} of run ${run.leg}. ${run.foe?.who ? foeName(run.foe.who) + ' stands over your king.' : 'It was an ordinary enemy, which is somehow worse.'}`),
    run.practice ? '' : h('p', { class: 'center' }, again ? `As a Squire you start run ${run.leg} again, with what you brought into it.` : run.leg > 1 ? 'You go back to the first run. The chess sets you won stay yours.' : 'The page turns back to the beginning.'),
    run.practice ? '' : stats(run), h('div', { class: 'btns stick' }, btn('Continue', () => { game.run = null; save(); go(); }, { class: 'gold big', id: 'on' })));
}
const stats = (run: Run): HTMLElement => {
  const s = run.stats;
  const row = (a: string, b: string | number): HTMLElement => h('div', null, h('dt', null, a), h('dd', null, b));
  return h('dl', { class: 'stats' }, row('Moves', s.moves), row('Checks given', s.checks), row('Damage dealt', s.damage), row('Damage taken', s.taken), row('Pieces captured', s.captures), row('Money earned', '$' + s.earned), s.best ? h('div', { class: 'full' }, h('dt', null, 'Best blow'), h('dd', null, s.best)) : '');
};
export function start(run: Run): void {
  openSetup(run);
  save();
}
export { BUFF, hasBuff, page, type Unit };
