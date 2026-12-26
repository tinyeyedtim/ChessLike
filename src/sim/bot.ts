/** A computer player for whole runs. Used for testing and balance, never in the game itself. */
import { CARD, CARDS, PRICE } from '../data/cards';
import { aiLevel } from '../data/tuning';
import { choose, type Level } from '../engine/ai';
import { problems } from '../engine/check';
import { VAL } from '../engine/moves';
import { play } from '../engine/play';
import { Rng } from '../engine/rng';
import { UP } from '../data/upgrades';
import type { PT, State } from '../engine/types';
import {
  advance, armyFull, armyLimit, armySize, beginBattle, buffOffer, buyCard, buyKit, buyPiece, cardPrice, endBattle, cardCount, cardsFull, handLimit, keepLimit, kitPrice, maxHp,
  newRun, openSetup, piecePrice, playCard, saveCost, settleCaptured, slotLimit, takeBossPiece, takeFreeCard, takeFreePawn, takeRecruit, takeUpgrade,
  buyUp, canMakeRoom, isTrained, offerOk, takeShopCard, upCount, upPrice, whyNot, type Meta, type Offer, type Run,
} from '../run/run';

export interface BotOptions {
  level: Level;
  /** Limits on thinking, so results don't depend on how busy the computer is. */
  nodes: number;
  enemyNodes: number;
  enemy?: (battle: number) => Level;
  maxTurns?: number;
}
export class Broken extends Error {}

export function playBattle(s0: State, o: BotOptions, battle: number, r: Rng, leg = 1, diff = 1): State {
  let s = s0;
  const foe = o.enemy ? o.enemy(battle) : { ...aiLevel(battle, leg, diff), ms: 1e9 };
  let steps = 0;
  const cap = o.maxTurns ?? 1200;
  while (!s.over) {
    const mine = s.turn === 0;
    const m = choose(s, mine ? o.level : foe, r.int(2 ** 31), mine ? o.nodes : o.enemyNodes);
    s = play(s, m);
    const bad = problems(s);
    if (bad.length) throw new Broken(`${bad.join('; ')} after ${JSON.stringify(m)}`);
    if (++steps > cap) throw new Broken('battle did not end after ' + cap + ' steps');
  }
  return s;
}

const cardValue = (run: Run, id: string): number => {
  const c = CARD[id]!;
  let v = PRICE[c.tier] + (c.last === 'run' ? 3 : 0);
  if (c.type === 'Damage') v += 2;
  if (c.type === 'Health' && run.hp < maxHp(run)) v += 2;
  if (c.type === 'Trick') v -= 2;
  return v;
};

/** For a full piece: the upgrade it can best do without. */
const worst = (run: Run, o: Offer): number => {
  const u = run.army.find((x) => x.id === o.unit)!;
  const v = (id: string): number => ({ common: 1, rare: 2, royal: 3 })[UP[id]!.tier] + u.ups.filter((x) => x === id).length;
  return u.ups.map((id, i) => [v(id), i] as const).sort((a, b) => a[0] - b[0])[0]?.[1] ?? 0;
};
/** One battle, for measuring. */
export interface Fought { b: number; first: number; hp: number; fhp: number; win: number }
export interface RunResult {
  /** Per battle: [points, pieces] of the player and of the enemy at the start. */
  gap: number[][][];
  /** Per battle: upgrades and pieces in the player's army at the start, and upgrades of the enemy. */
  ups: number[][];
  /** Upgrades bought in shops, and money left after each shop. */
  bought2: number;
  left: number[];
  log: Fought[];
  foe: (Run['foe'] & { act: number }) | null;
  won: boolean;
  battle: number;
  hp: number[];
  used: string[];
  offered: string[];
  bought: string[];
  who: string;
  how: string;
  turns: number[];
  money: number;
  kits: Record<string, number>;
}

/** Plays a run from start to finish and returns what happened. */
export function botRun(meta: Meta, seed: number, o: BotOptions, diff = 1): { run: Run; res: RunResult } {
  const r = new Rng(seed ^ 0x5bd1e995);
  const keep = meta.carry
    ? meta.carry.army.filter((u) => u.t !== 'k').sort((a, b) => VAL[b.t] + b.ups.length - VAL[a.t] - a.ups.length).slice(0, keepLimit(meta) - 1).map((u) => u.id)
    : undefined;
  const offer = buffOffer(meta, r);
  const run = newRun(meta, { diff, army: r.pick(meta.armies), keep, buff: offer.length ? r.pick(offer) : null, seed });
  const res: RunResult = { won: false, battle: 0, hp: [], used: [], offered: [], bought: [], who: '', how: '', turns: [], money: 0, kits: {}, gap: [], ups: [], bought2: 0, left: [], log: [], foe: null };
  let guard = 0;
  const sizes: number[] = ((res as unknown as { sizes: number[] }).sizes = []);
  while (run.phase !== 'over' && run.phase !== 'won') {
    if (++guard > 2000) throw new Broken('the run got stuck in ' + run.phase);
    if (run.money < 0 || !Number.isInteger(run.money)) throw new Broken('money is ' + run.money);
    if (run.hp < 1 || run.hp > maxHp(run)) throw new Broken(`run health is ${run.hp} of ${maxHp(run)}`);
    if (run.army.filter((u) => u.t === 'k').length !== 1 || armySize(run) > armyLimit(run)) throw new Broken('army is wrong');
    switch (run.phase) {
      case 'map':
        sizes.push(run.army.length);
        openSetup(run);
        res.ups.push([upCount(run), armySize(run), run.foe!.ups.flat().length]);
        break;
      case 'setup': {
        for (let i = run.hand.length - 1; i >= 0; i--) {
          const id = run.hand[i]!;
          if (id === 'e5' || id === 'm8' || whyNot(run, i, 'setup')) continue;
          // Save short cards for bosses when the hand has room.
          const c = CARD[id]!;
          if (typeof c.last === 'number' && c.last === 1 && run.foe!.kind === 'normal' && cardCount(run) < handLimit(run) - 1) continue;
          playCard(run, meta, i);
          res.used.push(id);
          i = Math.min(i, run.hand.length);
        }
        beginBattle(run);
        res.gap.push([0, 1].map((d) => run.state!.ps.filter((p) => p.side === d && p.t !== 'k')).map((l) => [l.reduce((n, p) => n + VAL[p.t], 0), l.length]));
        break;
      }
      case 'battle': {
        const who = run.foe!.who || 'normal';
        res.foe = { ...run.foe!, act: run.active.length }; const b0 = { b: run.battle, first: run.state!.turn, hp: run.state!.hp[0], fhp: run.state!.hp[1], win: 0 }; res.log.push(b0);
        const end = playBattle(run.state!, o, run.battle, r, run.leg, run.diff);
        run.state = end;
        b0.win = end.over!.win === 0 ? 1 : 0;
        res.turns.push(end.tn[0]);
        endBattle(run, meta);
        res.hp.push(run.hp);
        res.battle = run.battle;
        if (end.over!.win === 1) {
          res.who = who;
          res.how = end.over!.how;
        }
        break;
      }
      case 'captured': {
        const rw = run.reward!;
        const left = rw.captured.filter((u) => !rw.lost.includes(u) && !rw.saved.includes(u));
        const val = (id: number): number => {
          const u = run.army.find((x) => x.id === id)!;
          return VAL[u.t] + u.ups.length * 0.8;
        };
        left.sort((a, b) => val(a) - val(b));
        const u = left[0]!;
        const pay = val(u) >= 3 && run.money >= saveCost(run, u);
        settleCaptured(run, meta, u, pay);
        break;
      }
      case 'bosspiece': {
        const pc = run.reward!.pieceChoices;
        const t = pc.map((_, i) => i).sort((a, b) => VAL[pc[b]!] - VAL[pc[a]!])[0]!;
        const weak = canMakeRoom(run, pc[t]!).sort((a, b) => VAL[a.t] + a.ups.length - VAL[b.t] - b.ups.length)[0];
        if (!takeBossPiece(run, t, weak?.id)) takeBossPiece(run, null);
        break;
      }
      case 'upgrade': {
        const of = run.reward!.offers.map((o, i) => ({ o, i }));
        if (!armyFull(run) && r.chance(0.6) && takeRecruit(run, meta, 0)) break;
        const open = of.filter(({ o }) => !isTrained(run, o.unit));
        const x = open.length ? r.pick(open) : r.pick(of);
        takeUpgrade(run, meta, x ? x.i : null, x && worst(run, x.o));
        break;
      }
      case 'card': {
        const list = run.reward!.freeCards;
        res.offered.push(...list);
        const best = list.slice().sort((a, b) => cardValue(run, b) - cardValue(run, a))[0] ?? null;
        takeFreeCard(run, meta, !cardsFull(run) ? best : null);
        break;
      }
      case 'shop': {
        const shop = run.shop!;
        res.offered.push(...shop.cards.map((c) => c.id));
        res.money += run.money;
        takeFreePawn(run);
        const gift = shop.free.slice().sort((a, b) => cardValue(run, b) - cardValue(run, a))[0];
        if (gift && !cardsFull(run)) takeShopCard(run, gift);
        for (let i = run.hand.length - 1; i >= 0; i--) {
          const c = CARD[run.hand[i]!]!;
          if (c.id === 'e5' || c.id === 'e6' || c.id === 'm8' || c.id === 'm10' || c.kind !== 'now' || whyNot(run, i, 'shop')) continue;
          res.used.push(c.id);
          playCard(run, meta, i);
          i = Math.min(i, run.hand.length);
        }
        const missing = (): number => maxHp(run) - run.hp;
        const kit = (k: 'full' | 'patch' | 'gamble'): void => {
          if (buyKit(run, k) >= 0) res.kits[k] = (res.kits[k] ?? 0) + 1;
        };
        if (missing() >= 1) kit('gamble');
        if (missing() >= 7 && run.money >= kitPrice(run, 'full')) kit('full');
        while (missing() >= 3 && run.hp <= 7 && run.money >= kitPrice(run, 'patch')) kit('patch');
        // One upgrade, if there is money for it.
        const at = shop.ups.findIndex((o) => offerOk(run, o) && !isTrained(run, o.unit) && upPrice(run, o.up) <= run.money);
        if (at >= 0 && buyUp(run, at)) res.bought2++;
        shop.units.map((u, i) => ({ u, i })).sort((a, b) => VAL[b.u.t] - VAL[a.u.t]).forEach(({ u, i }) => {
          if (piecePrice(run, u.t) <= run.money) buyPiece(run, i);
        });
        shop.cards.forEach((c, i) => {
          if (run.hand.length < slotLimit(run) && cardPrice(run, c.id) <= run.money && buyCard(run, i)) res.bought.push(c.id);
        });
        res.left.push(run.money);
        advance(run, meta);
        break;
      }
    }
  }
  res.won = run.phase === 'won';
  return { run, res };
}
export const allCards = CARDS.map((c) => c.id);
export type { PT };
