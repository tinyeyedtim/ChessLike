import { describe, expect, test } from 'vitest';
import { CARDS, PRICE, CARD } from '../src/data/cards';
import { BOSSES, BUFFS, UNDERBOSSES } from '../src/data/foes';
import { kindOf, T } from '../src/data/tuning';
import { VAL } from '../src/engine/moves';
import { currentMods, fieldArmy, hanging } from '../src/run/battle';
import { Rng } from '../src/engine/rng';
import {
  advance, beginBattle, buffDue, buffOffer, buyCard, cardCount, cardPrice, cardsFull, endBattle, gainCard, handLimit, keepLimit, loseRun, newMeta, newRun, openSetup, playCard,
  sellCard, sellValue, settleCaptured, takeBossPiece, takeFreeCard, takeUpgrade, tradeCard, type Meta, type Run,
} from '../src/run/run';

const start = (meta: Meta, diff = 1, seed = 5): Run => {
  const r = new Rng(seed);
  const keep = meta.carry?.army.filter((u) => u.t !== 'k').slice(0, keepLimit(meta) - 1).map((u) => u.id);
  return newRun(meta, { diff, army: 'start', keep, buff: buffOffer(meta, r)[0] ?? null, seed });
};
/** Wins the current battle without playing it, then takes whatever is offered. */
function winBattle(run: Run, meta: Meta): void {
  openSetup(run);
  beginBattle(run);
  const s = run.state!;
  s.over = { win: 0, how: 'health' };
  s.hp[1] = 0;
  s.hp[0] = Math.max(1, s.hp[0]);
  endBattle(run, meta);
  while (run.phase === 'captured') settleCaptured(run, run.reward!.captured.find((u) => !run.reward!.lost.includes(u))!, false);
  if (run.phase === 'bosspiece') takeBossPiece(run, run.army.length < 16 ? run.reward!.pieceChoices[0]! : null);
  if (run.phase === 'upgrade') {
    const o = Object.entries(run.reward!.offers)[0];
    takeUpgrade(run, meta, o ? +o[0] : null, o ? o[1][0]! : null);
  }
  if (run.phase === 'card') takeFreeCard(run, meta, null);
  else if (run.phase === 'shop') advance(run, meta);
}
const winRunNow = (run: Run, meta: Meta): void => {
  while (run.phase !== 'won') winBattle(run, meta);
};

describe('the whole game', () => {
  test('underbosses are at 5, 10, 15 and 20, and the final boss at 25', () => {
    const at = (k: string): number[] => Array.from({ length: 25 }, (_, i) => i + 1).filter((b) => kindOf(b) === k);
    expect(at('underboss')).toEqual([5, 10, 15, 20]);
    expect(at('boss')).toEqual([25]);
    expect(at('normal').length).toBe(20);
  });
  test('ten wins in a row meet all ten bosses, ending with the Last King', { timeout: 60000 }, () => {
    const meta = newMeta();
    const met: string[] = [];
    const unders: string[] = [];
    for (let leg = 1; leg <= 10; leg++) {
      const run = start(meta, 1, leg * 17);
      expect(run.leg).toBe(leg);
      expect(run.buffs.length).toBe(leg - 1);
      expect(new Set(run.buffs).size).toBe(leg - 1);
      expect(run.N).toBe(leg >= 8 ? 10 : 8);
      if (leg > 1) expect(run.army.length).toBeLessThanOrEqual([0, 0, 6, 8, 10, 12, 14, 16, 16, 16, 16][leg]!);
      if (leg === 1) expect(Object.keys(run.twist)).toEqual([]);
      met.push(run.boss);
      unders.push(...run.unders);
      winRunNow(run, meta);
      expect(run.army.length).toBeLessThanOrEqual(16);
    }
    expect(met[9]).toBe('mirror');
    expect(new Set(met).size).toBe(BOSSES.length);
    expect(new Set(unders.slice(0, 12)).size).toBe(UNDERBOSSES.length);
    expect(meta.sets.length).toBe(10);
    expect(meta.crowns).toEqual([1]);
    expect(meta.streak).toBe(0);
    expect(meta.carry).toBe(null);
  });
  test('a King who loses goes back to run 1 but keeps the chess sets', () => {
    const meta = newMeta();
    winRunNow(start(meta), meta);
    expect(meta.streak).toBe(1);
    const run = start(meta);
    openSetup(run);
    beginBattle(run);
    loseRun(run, meta);
    expect([meta.streak, meta.carry, meta.sets.length]).toEqual([0, null, 1]);
    expect(start(meta).buffs).toEqual([]);
  });
  test('a Squire who loses starts the same run again with the same things', () => {
    const meta = newMeta();
    winRunNow(start(meta, 0), meta);
    const a = start(meta, 0, 9);
    winBattle(a, meta);
    loseRun(a, meta);
    expect(buffDue(meta)).toBe(false);
    const b = start(meta, 0, 9);
    expect([b.leg, b.boss, b.buffs, b.money]).toEqual([2, a.boss, a.buffs, meta.carry!.money + (b.buffs.includes('b8') ? 15 : 0)]);
    expect(b.army.length).toBe(Math.min(6, meta.carry!.army.length));
  });
  test('the final boss is unknown in about 1 run in 20', () => {
    let hidden = 0;
    for (let i = 0; i < 4000; i++) if (!newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i * 7 + 1 }).bossKnown) hidden++;
    expect(hidden / 4000).toBeGreaterThan(0.035);
    expect(hidden / 4000).toBeLessThan(0.065);
  });
  test('from run 2, some normal battles have fog or a card', () => {
    const meta = newMeta();
    winRunNow(start(meta), meta);
    let fog = 0;
    let card = 0;
    for (let i = 0; i < 60; i++) {
      const run = start(meta, 1, i + 1);
      for (const [b, t] of Object.entries(run.twist)) {
        expect(kindOf(+b)).toBe('normal');
        run.battle = +b;
        openSetup(run);
        if (t === 'fog') expect(run.foe!.fog).toBe(true);
        else expect(run.foe!.mods).toEqual([t]);
        t === 'fog' ? fog++ : card++;
      }
    }
    expect(fog).toBeGreaterThan(100);
    expect(card).toBeGreaterThan(200);
  });
  test('armies stay within one piece and a few points of each other', () => {
    const r = new Rng(3);
    for (let i = 0; i < 400; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i + 1 });
      const n = 2 + r.int(14);
      run.army = ['k', ...Array.from({ length: n - 1 }, () => (['p', 'p', 'p', 'n', 'b', 'r', 'q'] as const)[r.int(i % 9 ? 6 : 7)]!)].map((t, j) => ({ id: j + 1, t: t as 'k', ups: [] }));
      run.battle = 1 + (i % 4) * 5;
      openSetup(run);
      const foe = run.foe!.units;
      expect(Math.abs(foe.length + 1 - n)).toBeLessThanOrEqual(1);
      const mine = run.army.reduce((a, u) => a + VAL[u.t], 0);
      if (n < 15) expect(Math.abs(foe.reduce((a, t) => a + VAL[t], 0) - mine)).toBeLessThanOrEqual(3);
    }
  });
});

describe('fair numbers', () => {
  test('no enemy ever starts more than two pieces ahead, cards included', () => {
    const r = new Rng(11);
    for (let i = 0; i < 1500; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i + 1 });
      run.leg = 1 + (i % 10);
      run.N = run.leg >= 8 ? 10 : 8;
      run.boss = BOSSES[i % 10]!.id;
      run.battle = [25, 5, 10, 15, 20, 25][i % 6]!;
      run.lastElite = i % 3 ? '' : 'x4';
      const n = 3 + r.int(13);
      run.army = ['k', ...Array.from({ length: n - 1 }, () => (['p', 'p', 'n', 'b', 'r', 'q'] as const)[r.int(6)]!)].map((t, j) => ({ id: j + 1, t: t as 'k', ups: [] }));
      openSetup(run);
      const foe = run.foe!;
      foe.roll = 1;
      run.buffs = BUFFS.slice(0, 9).map((b) => b.id);
      const all = [{ id: 0, t: 'k' as const, ups: [] }, ...foe.units.map((t, j) => ({ id: j + 1, t, ups: [] }))];
      expect(fieldArmy(all, currentMods(run, foe), run.N).length, `${foe.who} ${currentMods(run, foe)}`).toBeLessThanOrEqual(n + 2);
    }
  });
});

describe('fair starts', () => {
  test('armies start without much that can be taken for free', () => {
    const r = new Rng(21);
    let bad = 0;
    let points = 0;
    for (let i = 0; i < 300; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i + 1 });
      const n = 4 + r.int(12);
      run.army = ['k', ...Array.from({ length: n - 1 }, () => (['p', 'p', 'n', 'b', 'r', 'q'] as const)[r.int(6)]!)].map((t, j) => ({ id: j + 1, t: t as 'k', ups: [] }));
      run.battle = 6 + (i % 4);
      openSetup(run);
      beginBattle(run);
      const h = hanging(run.state!);
      points += h;
      if (h > 0) bad++;
    }
    // Picking the first legal layout instead gives 0.62 and 3.8.
    expect(bad / 300).toBeLessThan(0.18);
    expect(points / 300).toBeLessThan(0.7);
  });
});

describe('cards', () => {
  const shopRun = (): { run: Run; meta: Meta } => {
    const meta = newMeta();
    const run = newRun(meta, { diff: 1, army: 'start', buff: null, seed: 8 });
    winBattle(run, meta);
    openSetup(run);
    beginBattle(run);
    run.state!.over = { win: 0, how: 'health' };
    endBattle(run, meta);
    takeUpgrade(run, meta, null, null);
    expect(run.phase).toBe('shop');
    run.hand = [];
    run.active = [];
    return { run, meta };
  };
  test('seven cards in total, in use or not', () => {
    const { run, meta } = shopRun();
    for (const id of ['m25', 'm3', 'x6', 'm29', 'm31', 'e9', 'e27']) expect(gainCard(run, id)).toBe(true);
    for (let i = 0; i < 5; i++) playCard(run, meta, 0);
    expect(cardCount(run)).toBe(7);
    expect(cardsFull(run)).toBe(true);
    expect(gainCard(run, 'e12')).toBe(false);
    run.money = 99;
    expect(buyCard(run, 0)).toBe(false);
    run.buffs = ['b11'];
    expect(handLimit(run)).toBe(10);
  });
  test('selling pays half price, throwing away pays nothing, and trading in works when full', () => {
    const { run } = shopRun();
    run.hand = ['x6', 'm3', 'e9', 'e27', 'm25', 'm29', 'm31'];
    run.money = 0;
    expect(sellCard(run, 'hand', 0)).toBe(7);
    expect(sellCard(run, 'hand', 0)).toBe(5);
    expect(sellCard(run, 'hand', 0)).toBe(2);
    expect(sellCard(run, 'hand', 0, true)).toBe(0);
    expect(run.money).toBe(14);
    run.hand = ['x6', 'm3', 'e9', 'e27', 'm25', 'm29', 'm31'];
    const c = run.shop!.cards[0]!;
    run.money = cardPrice(run, c.id) - 7;
    expect(tradeCard(run, 0, 'hand', 1)).toBe(false);
    expect(tradeCard(run, 0, 'hand', 0)).toBe(true);
    expect([run.money, run.hand.length, run.hand.at(-1)]).toEqual([0, 7, c.id]);
  });
  test('no card can be sold for more than it cost', () => {
    const { run } = shopRun();
    for (const buffs of [[], ['b10']]) {
      run.buffs = buffs;
      for (const c of CARDS) {
        run.hand = [c.id];
        expect(sellValue(run, 'hand', 0)).toBeLessThan(cardPrice(run, c.id));
      }
    }
    expect(PRICE[CARD.x1!.tier]).toBe(15);
  });
  test('every shop has 5 cards and every free pick has 4', () => {
    const { run } = shopRun();
    expect(run.shop!.cards.length).toBe(5);
    expect(T.freeChoices).toBe(4);
    expect(BUFFS.length).toBe(25);
  });
});
