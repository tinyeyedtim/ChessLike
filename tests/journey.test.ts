import { describe, expect, test } from 'vitest';
import { CARDS, PRICE, CARD } from '../src/data/cards';
import { BOSSES, BUFFS, UNDERBOSSES } from '../src/data/foes';
import { kindOf, T } from '../src/data/tuning';
import { VAL } from '../src/engine/moves';
import { currentMods, fieldArmy, hanging, openers, riders } from '../src/run/battle';
import { Rng } from '../src/engine/rng';
import type { PT } from '../src/engine/types';
import { whyNotArmy } from '../src/run/limits';
import {
  advance, armyFull, armySize, beginBattle, buyPiece, maxHp, buffDue, buffOffer, buyCard, cardCount, cardPrice, cardsFull, endBattle, gainCard, handLimit, keepLimit, loseRun, newMeta, newRun, openSetup, playCard,
  sellCard, sellValue, settleCaptured, takeBossPiece, takeFreeCard, takeRecruit, takeUpgrade, tradeCard, type Meta, type Run,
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
  while (run.phase === 'captured') settleCaptured(run, meta, run.reward!.captured.find((u) => !run.reward!.lost.includes(u))!, false);
  if (run.phase === 'bosspiece') takeBossPiece(run, !armyFull(run) ? 0 : null);
  while (run.phase === 'upgrade') expect(takeUpgrade(run, meta, run.reward!.offers.length ? 0 : null, 0)).toBe(true);
  if (run.phase === 'card') takeFreeCard(run, meta, null);
  if ((run.phase as string) === 'shop') advance(run, meta);
}
const winRunNow = (run: Run, meta: Meta): void => {
  while (run.phase !== 'won') winBattle(run, meta);
};

describe('the whole game', () => {
  test('underbosses are at 4 and 7, and the final boss at 10', () => {
    const at = (k: string): number[] => Array.from({ length: 10 }, (_, i) => i + 1).filter((b) => kindOf(b) === k);
    expect(at('underboss')).toEqual([4, 7]);
    expect(at('boss')).toEqual([10]);
    expect(at('normal').length).toBe(7);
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
      expect(run.N).toBe(leg >= 8 && run.army.length >= 10 ? 10 : run.army.length < 8 ? 6 : 8);
      expect([run.army.length, run.room]).toEqual(new Array(2).fill(Math.min(16, 3 + leg * 2)));
      expect(Object.keys(run.twist).length).toBe(6);
      met.push(run.boss);
      unders.push(...run.unders);
      winRunNow(run, meta);
      expect(run.army.length).toBe(Math.min(16, 5 + leg * 2));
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
    expect(b.army.length).toBe(meta.carry!.army.length);
  });
  test('the final boss is unknown in about 1 run in 20', () => {
    let hidden = 0;
    for (let i = 0; i < 4000; i++) if (!newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i * 7 + 1 }).bossKnown) hidden++;
    expect(hidden / 4000).toBeGreaterThan(0.035);
    expect(hidden / 4000).toBeLessThan(0.065);
  });
  test('every normal battle after the first has something different, never twice in a row', () => {
    for (let i = 0; i < 200; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i + 1 });
      expect(run.twist[1]).toBe(undefined);
      let was = '';
      for (let b = 2; b < 10; b++) {
        if (kindOf(b) !== 'normal') continue;
        expect(Object.keys(T.twists)).toContain(run.twist[b]);
        expect(run.twist[b]).not.toBe(was);
        if (b < 5) expect(run.twist[b]).not.toBe('fog');
        was = run.twist[b]!;
      }
      run.battle = [2, 3, 5][i % 3]!;
      openSetup(run);
      const tw = run.twist[run.battle];
      const s = (beginBattle(run), run.state!);
      if (tw === 'walls') expect(s.walls.length).toBeGreaterThanOrEqual(2);
      if (tw === 'riders') expect(run.foe!.units).toContain('n');
      expect(run.foe!.rich).toBe(tw === 'rich');
    }
  });
  test('enemy cards and upgrades grow with the run and stay close to the player', () => {
    const cards: number[] = [];
    for (const [battle, own, ups] of [[1, 0, 0], [3, 0, 2], [6, 2, 4], [9, 4, 6], [9, 0, 0]] as const) {
      let sum = 0;
      for (let i = 0; i < 120; i++) {
        const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i * 3 + 1 });
        // Runs 1 and 2 hold his cards back on purpose.
        run.leg = 3;
        run.battle = battle;
        run.army = run.army.concat([{ id: 50, t: 'n', ups: [] }, { id: 51, t: 'b', ups: [] }]).map((u, j) => ({ ...u, ups: u.t !== 'k' && j <= ups ? ['x', 'y'].slice(0, Math.ceil(ups / 5)) : [] }));
        run.active = ['m25', 'm3', 'm31', 'm34'].slice(0, own).map((id) => ({ id, left: null }));
        const mine = run.army.reduce((n, u) => n + u.ups.length, 0);
        openSetup(run);
        const n = currentMods(run, run.foe!).length;
        sum += n;
        expect(n).toBeLessThanOrEqual(own + 1);
        expect(run.foe!.ups.flat().length).toBeLessThanOrEqual(Math.max(1, mine));
      }
      cards.push(sum / 120);
    }
    expect(cards[0]).toBe(0);
    expect(cards[1]).toBe(1);
    expect(cards[2]).toBeGreaterThan(1.2);
    expect(cards[3]).toBeGreaterThan(2);
    expect(cards[4]).toBe(1);
  });
  test('nobody can be recruited after the first battle', () => {
    for (const battle of [1, 2]) {
      const meta = newMeta();
      const run = start(meta);
      run.battle = battle;
      openSetup(run);
      beginBattle(run);
      const s = run.state!;
      const p = s.ps.find((x) => x.side === 1 && x.t !== 'k')!;
      s.ps.splice(s.ps.indexOf(p), 1);
      s.b[p.sq] = null;
      s.dead.push(p);
      s.over = { win: 0, how: 'health' };
      endBattle(run, meta);
      expect(run.reward!.recruits.length).toBe(battle - 1);
    }
  });
  test('a recruited piece keeps its upgrades and costs money', () => {
    const meta = newMeta();
    const run = start(meta);
    run.battle = 2;
    openSetup(run);
    run.foe!.units = ['n', 'p'];
    run.foe!.ups = [['longlegs'], []];
    beginBattle(run);
    const s = run.state!;
    const n = s.ps.find((p) => p.side === 1 && p.t === 'n')!;
    s.ps.splice(s.ps.indexOf(n), 1);
    s.b[n.sq] = null;
    s.dead.push(n);
    s.over = { win: 0, how: 'health' };
    endBattle(run, meta);
    expect(run.reward!.recruits).toEqual([{ t: 'n', ups: ['longlegs'], cost: 6 }]);
    run.money = 5;
    expect(takeRecruit(run, meta, 0)).toBe(false);
    run.money = 6;
    // The army is full, so somebody has to give up a place.
    expect(takeRecruit(run, meta, 0)).toBe(false);
    expect(takeRecruit(run, meta, 0, run.army.find((u) => u.t === 'p')!.id)).toBe(true);
    expect(run.army.length).toBe(5);
    expect([run.money, run.army.at(-1)!.t, run.army.at(-1)!.ups, run.phase]).toEqual([0, 'n', ['longlegs'], 'map']);
  });
  test('riders never bring more than four knights, and cost the same points', () => {
    expect(riders(['b', 'b', 'n', 'n', 'n', 'n', 'n', 'p'])).toEqual(['n', 'n', 'n', 'n', 'b', 'b', 'b', 'p']);
    expect(riders(['b', 'p'])).toEqual(['n', 'p']);
  });
  test('about 1 battle in 1,000 is stacked', () => {
    let n = 0;
    for (let i = 0; i < 20000; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i * 11 + 1 });
      run.battle = 5;
      openSetup(run);
      if (run.foe!.stacked) n++;
    }
    expect(n).toBeGreaterThan(5);
    expect(n).toBeLessThan(45);
  });
  test('armies stay within one piece and a few points of each other', () => {
    const r = new Rng(3);
    for (let i = 0; i < 400; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i + 1 });
      const n = 2 + r.int(14);
      // Armies a player could really have: enough pawns, and never too many of one piece.
      let list: PT[] = [];
      do list = ['k', ...Array.from({ length: n - 1 }, () => (['p', 'p', 'p', 'n', 'b', 'r', 'q'] as const)[r.int(i % 9 ? 6 : 7)]!)]; while (whyNotArmy(['k'], list));
      run.leg = 4;
      run.army = list.map((t, j) => ({ id: j + 1, t, ups: [] }));
      run.battle = [1, 5, 6, 9][i % 4]!;
      run.twist = {};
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
      run.boss = BOSSES[i % 10]!.id;
      run.battle = [10, 4, 7, 6, 9, 10][i % 6]!;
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
      run.battle = [5, 6, 8, 9][i % 4]!;
      run.twist = {};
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

describe('first moves', () => {
  test('nobody can be checkmated by the very first move', { timeout: 60000 }, () => {
    const r = new Rng(77);
    let mates = 0;
    let slow = 0;
    for (let i = 0; i < 400; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i + 1 });
      run.leg = 1 + (i % 10);
      run.battle = 1 + (i % 10);
      const n = 4 + r.int(Math.min(12, 1 + run.battle));
      run.army = ['k', ...Array.from({ length: n - 1 }, () => (['p', 'p', 'n', 'b', 'r', 'q'] as const)[r.int(6)]!)].map((t, j) => ({ id: j + 1, t: t as 'k', ups: [] }));
      openSetup(run);
      const t0 = performance.now();
      beginBattle(run);
      slow = Math.max(slow, performance.now() - t0);
      if (openers(run.state!) >= 1000) mates++;
    }
    expect(mates).toBe(0);
    expect(slow).toBeLessThan(1500);
  });
});

describe('first turns of two moves', () => {
  test('nobody can be checkmated on the first turn by a double jump or a second move', { timeout: 60000 }, () => {
    // Seen on 2026-12-26: a late army lost on turn 1 to two jumps in a row.
    let slow = 0;
    for (let i = 0; i < 60; i++) {
      const run = newRun(newMeta(), { diff: 1, army: 'start', buff: null, seed: i + 1 });
      run.leg = 7;
      run.battle = 9;
      const U: Partial<Record<PT, string[]>> = { n: ['djump', 'trample', 'trample', 'trample'], q: ['encore', 'dancer'], r: ['breakthrough', 'ram'], b: ['ricochet', 'pilgrim'], p: ['lunge', 'loyal'] };
      run.army = [...'kqqrrrbbbnnnpppp'].map((t, j) => ({ id: j + 1, t: t as PT, ups: U[t as PT] ?? [] }));
      openSetup(run);
      run.N = 8;
      run.foe!.ups = run.foe!.units.map((t) => U[t] ?? []);
      if (i % 2) run.foe!.queue = ['x9'];
      const t0 = performance.now();
      beginBattle(run);
      slow = Math.max(slow, performance.now() - t0);
      expect(openers(run.state!)).toBeLessThan(1000);
    }
    expect(slow).toBeLessThan(4000);
  });
});

describe('legendary cards', () => {
  const withCard = (id: string, seed = 5): { run: Run; meta: Meta } => {
    const meta = newMeta();
    const run = start(meta, 1, seed);
    run.hand = [id];
    playCard(run, meta, 0);
    return { run, meta };
  };
  test('are offered about 5 times in 100, never for sale', () => {
    let seen = 0;
    for (let i = 0; i < 6000; i++) {
      const meta = newMeta();
      const run = start(meta, 1, i + 1);
      run.battle = 3;
      openSetup(run);
      run.state = { over: { win: 0, how: 'health' }, hp: [10, 0], tn: [5, 5], u: [{}, {}], ps: [], dead: [] } as never;
      endBattle(run, meta);
      if (run.shop!.free.some((c) => CARD[c]!.tier === 'legendary')) seen++;
      expect(run.shop!.cards.some((c) => CARD[c.id]!.tier === 'legendary')).toBe(false);
    }
    expect(seen / 6000).toBeGreaterThan(0.038);
    expect(seen / 6000).toBeLessThan(0.062);
  });
  test('Sister Queens take no room, are not matched by the enemy, and are gone for good', () => {
    const { run, meta } = withCard('l1');
    expect([run.army.filter((u) => u.t === 'q').length, armySize(run), armyFull(run)]).toEqual([2, 5, true]);
    openSetup(run);
    expect(run.foe!.units.length).toBeLessThanOrEqual(5);
    expect(run.foe!.units.reduce((n, u) => n + VAL[u], 0)).toBeLessThanOrEqual(10);
    beginBattle(run);
    const s = run.state!;
    const q = s.ps.find((p) => p.side === 0 && p.t === 'q')!;
    s.ps.splice(s.ps.indexOf(q), 1);
    s.b[q.sq] = null;
    s.dead.push(q);
    s.over = { win: 0, how: 'health' };
    endBattle(run, meta);
    expect(run.phase).toBe('card');
    expect(run.army.filter((u) => u.t === 'q').length).toBe(1);
    winRunNow((takeFreeCard(run, meta, null), run), meta);
    expect(meta.carry!.army.some((u) => u.t === 'q')).toBe(false);
  });
  test('Living Wall fills every empty square around the king', () => {
    for (let seed = 1; seed < 40; seed++) {
      const { run } = withCard('l2', seed);
      openSetup(run);
      beginBattle(run);
      const s = run.state!;
      const k = s.ps.find((p) => p.side === 0 && p.t === 'k')!;
      for (const p of [k.sq - 1, k.sq + 1, k.sq + s.N - 1, k.sq + s.N, k.sq + s.N + 1])
        if (Math.abs((p % s.N) - (k.sq % s.N)) <= 1 && p >= 0) expect(s.b[p]?.side).toBe(0);
      expect(openers(s)).toBeLessThan(1000);
    }
  });
  test('Second Dawn gives one more try at the same battle, once', () => {
    const { run, meta } = withCard('l3');
    openSetup(run);
    const foe = run.foe;
    for (const end of ['setup', 'over']) {
      beginBattle(run);
      run.state!.over = { win: 1, how: 'health' };
      run.state!.hp[0] = 0;
      endBattle(run, meta);
      expect(run.phase).toBe(end);
      if (end === 'setup') expect([run.hp, run.foe, run.battle, run.active.length]).toEqual([maxHp(run), foe, 1, 0]);
    }
  });
});

describe('cards', () => {
  const shopRun = (): { run: Run; meta: Meta } => {
    const meta = newMeta();
    const run = newRun(meta, { diff: 1, army: 'start', buff: null, seed: 8 });
    winBattle(run, meta);
    run.battle = 3;
    openSetup(run);
    beginBattle(run);
    run.state!.over = { win: 0, how: 'health' };
    endBattle(run, meta);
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
  test('a full army can only swap, and a lost piece can be replaced', () => {
    const { run } = shopRun();
    run.money = 99;
    expect(armyFull(run)).toBe(true);
    expect(buyPiece(run, 0)).toBe(false);
    expect(run.money).toBe(99);
    expect(buyPiece(run, 0, run.army.find((u) => u.t === 'p')!.id)).toBe(true);
    expect(run.army.length).toBe(5);
    run.army.pop();
    expect(buyPiece(run, 1)).toBe(true);
    expect(run.army.length).toBe(5);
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
    expect([T.freeChoices, run.shop!.free.length, run.shop!.ups.length]).toEqual([4, 3, 2]);
    expect(BUFFS.length).toBe(25);
  });
});
