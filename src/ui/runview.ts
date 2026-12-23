/** Everything between battles: map, rewards, shop, and the end of a run. */
import { CARD } from '../data/cards';
import { BOSSES, BUFF, UNDERBOSSES } from '../data/foes';
import { kindOf, shopStage, T } from '../data/tuning';
import { PIECE_NAME, UP } from '../data/upgrades';
import type { PT } from '../engine/types';
import {
  advance, armyFull, armyLimit, armySize, buyCard, buyKit, buyPiece, cardCount, cardPrice, cardsFull, handLimit, hasBuff, keepLimit, kitPrice, maxHp, openSetup, piecePrice, playCard, refreshPrice, refreshShop, saveCost, sellCard, sellValue,
  settleCaptured, slotLimit, takeBossPiece, takeFreeCard, takeFreePawn, takeRecruit, takeUpgrade, tradeCard, whyNot, type Kit, type Run, type Unit,
} from '../run/run';
import { music, sfx } from './audio';
import { buffEl, cardEl, hasMate, hearts, pimg, readCard, unitEl, upSeal } from './bits';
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
  walls: ['Walls', 'wall', 'Walls stand on the board. Nothing can enter them.'], riders: ['Riders', 'horse', 'He brings up to four knights in place of bishops.'],
  fog: ['Fog', 'fog', 'His side starts in fog.'], rich: ['Rich', 'coin', 'A wealthy enemy. Beating him pays double.'], cards: ['Tricks', 'card', 'He relies on his cards.'],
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
    const body = n < run.battle ? icon('sword') : kind === 'boss' ? (run.bossKnown ? pimg('k', boss.id) : h('b', null, '?')) : u ? (near ? pimg('k', u.id) : icon('crown')) : tw ? [icon(TWIST[tw]![1]), h('small', null, n)] : String(n);
    return h('button', {
      type: 'button', class: `node ${kind}${n < run.battle ? ' done' : n === run.battle ? ' now' : ''}`, 'aria-label': `${label}${tw ? ', ' + TWIST[tw]![0] : ''}${n < run.battle ? ', won' : n === run.battle ? ', next' : ''}`,
      on: { click: () => {
        if (n === run.battle) return go();
        const lines: string[] = [];
        if (n < run.battle) lines.push('Won.');
        else if (kind === 'boss') lines.push(run.bossKnown ? `${boss.trait}: ${boss.text}` : 'A card keeps him hidden. You’ll find out when you find him.');
        else if (u && near) lines.push(u.note, `Card: ${CARD[u.card]!.name}. ${CARD[u.card]!.text}`, u.fog ? 'His side starts in fog.' : 'No fog.');
        else if (u) lines.push('Someone stronger waits here. Come closer to see who.');
        else if (!near) lines.push('Too far ahead to see.');
        else lines.push(tw ? TWIST[tw]![2] : 'An ordinary fight.', ...(n > 1 ? ['You’ll see his cards when you set up.'] : []));
        modal(label + (tw ? ': ' + TWIST[tw]![0] : ''), lines.map((x) => h('p', null, x)));
      } },
    }, body);
  });
  page('map', purse(run, menu), h('h1', null, `Run ${run.leg} of ${T.runs}`), h('p', { class: 'dim center' }, `Battle ${run.battle} of ${T.lastBattle}. ${run.bossKnown ? `${boss.name} waits at the end.` : 'No one knows who waits at the end.'}`),
    h('div', { class: 'route' }, nodes), h('div', { class: 'btns stick' }, btn('Your army and cards', () => ownView(run, () => mapView(run, go, menu))), btn(`Go to battle ${run.battle}`, go, { class: 'gold big', id: 'go' })));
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
  return [purse(run, menu), h('h1', null, title), h('div', { class: 'gains' }, rw.money.map(([w, n]) => h('span', { class: 'gain' + (n < 0 ? ' minus' : '') }, `${n < 0 ? '−' : '+'}$${Math.abs(n)} `, h('i', null, w))), rw.heals.map(([w, n]) => h('span', { class: 'gain heal' }, `+${n} ♥ `, h('i', null, nameOf(w) || w)))),
    ...(run.phase === 'upgrade' ? rw.unlocked : []).map((x) => h('p', { class: 'unlock' }, '✦ ' + (x.startsWith('set:') ? `You won the chess set of ${foeName(x.slice(4))}.` : 'You unlocked a new starting army.')))];
}
let sceneNow = '';
const rewardScene = (run: Run): void => {
  const n = 'desk' + ((run.battle + run.leg) % 3);
  if (sceneNow !== n) sceneNow = n;
  void setScene(n, { color: 0.6 });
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
      if (!settleCaptured(run, on, pay)) return sfx('no');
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
    page('reward', rewardTop(run, 'Spoils', menu), h('p', { class: 'center' }, rw.pieceChoices.length > 1 ? 'One of his pieces will join you for free. It keeps its upgrades and gets one more.' : `His ${PIECE_NAME[rw.pieceChoices[0]!].toLowerCase()} will join you. It gets an upgrade straight away.`),
      h('div', { class: 'units center' }, rw.pieceChoices.map((x, i) => unitEl({ id: i, t: x, ups: rw.pieceUps[i] ?? [] }, { on: t === i, click: () => { t = i; draw(); } }))),
      full && [h('p', { class: 'center' }, 'Your army is full. Who makes room?'), h('div', { class: 'units center' }, run.army.filter((u) => u.t !== 'k' && !u.guest).map((u) => unitEl(u, { on: out === u.id, click: () => { out = u.id; draw(); } })))],
      h('div', { class: 'btns stick' }, btn('Take it', () => { if (takeBossPiece(run, t, out)) { sfx('promo'); save(); go(); } }, { class: 'gold', off: t === null || (full && !out), id: 'take' }), btn('No thanks', () => { takeBossPiece(run, null); save(); go(); })));
  };
  draw();
}
export function upgradeView(run: Run, go: Go, menu: Go): void {
  rewardScene(run);
  const rw = run.reward!;
  const ids = Object.keys(rw.offers).map(Number);
  const recruit = (i: number): void => {
    const x = rw.recruits[i]!;
    const done = (out?: number): void => {
      if (!takeRecruit(run, game.meta, i, out)) return sfx('no');
      sfx('promo');
      toast(`The ${PIECE_NAME[x.t].toLowerCase()} joins you.`);
      save();
      go();
    };
    if (!armyFull(run)) return done();
    const shut = modal('Your army is full', [h('p', null, 'Only underbosses make it bigger. Who gives up a place?'), h('div', { class: 'units' }, run.army.filter((u) => u.t !== 'k' && !u.guest).map((u) => unitEl(u, { click: () => { shut(); done(u.id); } })))]);
  };
  let on = rw.mustUpgrade ?? (ids.length === 1 ? ids[0]! : 0);
  const draw = (): void => {
    const u = run.army.find((x) => x.id === on);
    page('reward', rewardTop(run, rw.recruits.length && !rw.mustUpgrade ? 'Upgrade or recruit' : 'Upgrade one piece', menu),
      rw.mustUpgrade ? '' : h('div', { class: 'units center' }, run.army.map((x) => unitEl(x, { on: on === x.id, off: !rw.offers[x.id], click: () => { if (rw.offers[x.id]) { on = x.id; draw(); } else toast('This one can’t learn more.'); } }))),
      u ? h('div', { class: 'offers' }, rw.mustUpgrade ? h('div', { class: 'center' }, pimg(u.t, undefined, 'bigp')) : '', rw.offers[on]!.map((id) => h('button', { type: 'button', class: 'offer', 'data-up': id, on: { click: () => { if (takeUpgrade(run, game.meta, on, id)) { sfx('promo'); save(); go(); } } } }, upSeal(id), h('span', null, h('b', null, UP[id]!.name), h('span', null, UP[id]!.text)))))
        : h('p', { class: 'center dim' }, ids.length ? 'Tap a piece to see what it could learn.' : 'Every piece is fully trained.'),
      rw.recruits.length && !rw.mustUpgrade ? [h('h3', null, 'Or recruit a piece you captured. It keeps its upgrades.'), h('div', { class: 'units center' }, rw.recruits.map((x, i) => h('div', { class: 'live' }, unitEl({ id: -1 - i, t: x.t, ups: x.ups }), btn(`Recruit $${x.cost}`, () => recruit(i), { class: 'tiny gold', off: run.money < x.cost }))))] : '',
      h('div', { class: 'btns stick' }, btn(ids.length ? 'Skip' : 'Continue', () => { takeUpgrade(run, game.meta, null, null); save(); go(); }, { id: 'skip' })));
  };
  draw();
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
  const st = shopStage(run.battle);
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
    return h('button', { type: 'button', class: 'ware unit' + (u.sold ? ' sold' : ''), disabled: u.sold, on: { click: () => (full && run.money >= price ? swapFor(i, u.t) : bought(buyPiece(run, i))) } }, pimg(u.t), h('span', { class: 'uname' }, PIECE_NAME[u.t]), h('span', { class: 'tagp' + (run.money < price ? ' poor' : '') }, u.sold ? 'Sold' : '$' + price));
  });
  const swapFor = (i: number, t: PT): void => {
    const shut = modal('Your army is full', [h('p', null, `Only underbosses make it bigger. Who gives up a place to the ${PIECE_NAME[t].toLowerCase()}?`), h('div', { class: 'units' }, run.army.filter((x) => x.t !== 'k' && !x.guest).map((x) => unitEl(x, { click: () => { shut(); bought(buyPiece(run, i, x.id)); } })))]);
  };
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
    h('h3', null, 'Cards'), h('div', { class: 'strip wrap center' }, cards),
    h('h3', null, `Pieces (you have ${armySize(run)}/${armyLimit(run)})`), h('div', { class: 'strip wrap center' }, units, shop.freePawn && h('button', { type: 'button', class: 'ware unit', on: { click: () => { bought(takeFreePawn(run)); } } }, pimg('p'), h('span', { class: 'uname' }, 'Free pawn'), h('span', { class: 'tagp' }, 'Free'))),
    h('h3', null, 'Healing'), h('div', { class: 'strip wrap center' }, kits),
    now.length ? [h('h3', null, 'Use a card here'), h('div', { class: 'strip wrap center' }, now.map(({ id, i }) => cardEl(id, { small: true, click: () => {
      const shut = readCard(id, [h('div', { class: 'btns' }, btn('Play', () => { shut(); askChoices(run, i, (ch) => { const m = playCard(run, game.meta, i, ch); sfx('card'); toast(m || CARD[id]!.name + ' is in play'); again(); }); }, { class: 'gold' }), btn('Back', () => shut()))]);
    } })))] : '',
    h('div', { class: 'btns stick' }, btn(rp ? `New cards and pieces $${rp}` : 'New cards and pieces, free', () => { const ok = refreshShop(run, game.meta); sfx(ok ? 'page' : 'no'); again(ok ? 'Fine. Look at other things I own.' : any(MERCHANT_POOR)); }, { off: run.money < rp, id: 'refresh' }),
      cardCount(run) ? btn('Your cards', () => sellView(run, () => again())) : '', btn('Leave', () => { advance(run, game.meta); save(); go(); }, { class: 'gold', id: 'leave' })));
}

// ---------------------------------------------------------------- The end of a run
export function wonView(run: Run, go: Go): void {
  void setScene('win', { color: 1 });
  music('victory');
  const last = run.leg >= T.runs;
  page('end', h('h1', null, last ? 'The Last King has fallen' : `Run ${run.leg} is won`),
    h('p', { class: 'center lead' }, last ? (run.diff === 1 ? 'Ten kings, ten crowns. You set his down on the empty throne, and nobody picks it up. The book closes by itself.' : 'Ten kings, ten crowns. Yet somewhere a bell rings, and a harder road is waiting. Try it as a King.') : `${foeName(run.boss)} is beaten, and his chess set is yours. ${T.runs - run.leg} ${T.runs - run.leg === 1 ? 'king is' : 'kings are'} left.`),
    last && run.diff === 1 ? h('div', { class: 'crown' }, icon('crown')) : h('div', { class: 'units center' }, (['k', 'q', 'r', 'b', 'n', 'p'] as PT[]).map((t) => pimg(t, run.boss, 'bigp'))),
    stats(run), h('p', { class: 'center dim' }, last ? '' : `You may keep ${keepLimit(game.meta)} pieces, your king included, up to $${T.carryMoney}, your unplayed cards and all your buffs. You also pick a new buff.`),
    h('div', { class: 'btns stick' }, btn(last ? 'Close the book' : 'Continue', () => { game.run = null; save(); go(); }, { class: 'gold big', id: 'on' })));
}
export function overView(run: Run, go: Go): void {
  void setScene('death', { color: 0 });
  music(run.practice ? 'menu' : 'death');
  const again = run.diff === 0 && run.leg > 1;
  page('end lost', h('h1', null, run.practice ? 'Practice over' : 'The run is over'),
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
