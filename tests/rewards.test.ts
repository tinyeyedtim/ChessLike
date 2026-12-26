/** Army limits, one reward per win, upgrade offers, shops, and when an army is fully trained. */
import { describe, expect, test } from 'vitest';
import { giftAt, T, upLimit } from '../src/data/tuning';
import { UP, UPGRADES } from '../src/data/upgrades';
import { Rng } from '../src/engine/rng';
import type { PT } from '../src/engine/types';
import { matchArmy, planFoe } from '../src/run/battle';
import { fewestPawns, pawnToSpare, whyNotArmy } from '../src/run/limits';
import {
  advance, beginBattle, buyPiece, buyUp, canMakeRoom, endBattle, horses, isTrained, maxHp, newMeta, newRun, openSetup, playCard, Run, settleCaptured, swapOffers, takeBossPiece, takeFreeCard,
  takeShopCard, takeUpgrade, tradeUp, upCount, upPrice, whyNot, whyNotJoin, type Meta,
} from '../src/run/run';

const army = (list: string): Run['army'] => [...list].map((t, i) => ({ id: i + 1, t: t as PT, ups: [] }));
const fresh = (list = 'kpppr', leg = 1, diff = 1, seed = 3): { run: Run; meta: Meta } => {
  const meta = newMeta();
  const run = newRun(meta, { diff, army: 'start', buff: null, seed });
  run.leg = leg;
  run.army = army(list);
  run.nid = 100;
  run.room = Math.max(run.army.length, Math.min(16, 5 + 2 * (leg - 1)));
  return { run, meta };
};
/** Ends the battle as a win. `lost` are the player's units that were captured. */
const win = (run: Run, meta: Meta, lost: PT[] = []): void => {
  openSetup(run);
  beginBattle(run);
  const s = run.state!;
  for (const t of lost) {
    const p = s.ps.find((x) => x.side === 0 && x.t === t)!;
    s.ps.splice(s.ps.indexOf(p), 1);
    s.b[p.sq] = null;
    s.dead.push(p);
  }
  s.over = { win: 0, how: 'health' };
  endBattle(run, meta);
};

describe('army limits', () => {
  test('3 queens, 4 rooks, 4 bishops, 6 knights', () => {
    for (const [t, n] of [['q', 3], ['r', 4], ['b', 4], ['n', 6]] as [PT, number][]) {
      const has = (k: number): PT[] => ['k', 'p', 'p', ...new Array<PT>(k).fill(t)];
      expect(whyNotArmy(has(n - 1), has(n))).toBe('');
      expect(whyNotArmy(has(n), has(n + 1))).toContain(`${n} `);
      // An old save over the limit may stay as it is.
      expect(whyNotArmy(has(n + 2), [...has(n + 2), 'p'])).toBe('');
    }
  });
  test('2 pawns, 3 from 10 pieces, 4 from 14', () => {
    expect([2, 9, 10, 13, 14, 16].map(fewestPawns)).toEqual([2, 2, 3, 3, 4, 4]);
    expect(pawnToSpare([...'kpppr'] as PT[])).toBe(true);
    expect(pawnToSpare([...'kppr'] as PT[])).toBe(false);
    expect(pawnToSpare([...'kpnn'] as PT[])).toBe(false);
    // The Riders start with 1 pawn and may still grow, up to 9 pieces.
    expect(whyNotArmy([...'kpnn'] as PT[], [...'kpnnb'] as PT[])).toBe('');
    expect(whyNotArmy([...'kppnnbbrr'] as PT[], [...'kppnnbbrrq'] as PT[])).toContain('3 pawns');
    expect(whyNotArmy([...'kppnnbbrr'] as PT[], [...'kppnnbbrrp'] as PT[])).toBe('');
  });
  test('a pawn at the minimum can’t be swapped, traded, sold or lost', () => {
    const { run, meta } = fresh('kppr');
    run.room = 4;
    expect(canMakeRoom(run, 'n').map((u) => u.t)).toEqual(['r']);
    expect(whyNotJoin(run, 'n', 2)).not.toBe('');
    run.hand = ['e5', 'm8'];
    expect([whyNot(run, 0, 'shop'), whyNot(run, 1, 'shop')].every(Boolean)).toBe(true);
    win(run, meta, ['p']);
    expect(run.reward!.captured).toEqual([]);
    const b = fresh('kpppr');
    win(b.run, b.meta, ['p']);
    expect(b.run.phase).toBe('captured');
    settleCaptured(b.run, b.meta, b.run.reward!.captured[0]!, false);
    expect(b.run.army.length).toBe(4);
  });
  test('Trade Up takes 2 pawns, and Horse Trader stops at the limit', () => {
    const a = fresh('kppppr');
    expect(tradeUp(a.run)).toEqual(['n', 'b']);
    a.run.hand = ['m8'];
    playCard(a.run, a.meta, 0, { to: 'b' });
    expect(a.run.army.map((u) => u.t).sort().join('')).toBe('bkppr');
    const b = fresh('kppnnnnnb');
    b.run.hand = ['m10'];
    playCard(b.run, b.meta, 0, { to: 'b' });
    expect(b.run.army.filter((u) => u.t === 'b').length).toBe(4);
    expect(b.run.army.filter((u) => u.t === 'n').length).toBe(2);
    expect(horses(fresh('kppbbbbn').run)).toEqual(['n']);
  });
  test('enemy armies follow the same rules', () => {
    const r = new Rng(5);
    for (const mine of ['kppppqqqrrrrbbbb', 'kppppnnnnnnrrrqq', 'kpppqrrbbnnn', 'kpppr', 'kppppppqqrrbbnn'])
      for (let i = 0; i < 60; i++) {
        const foe = matchArmy(r, army(mine), 8, 9, T.sizeOdds);
        const n = (t: PT): number => foe.filter((x) => x === t).length;
        expect(n('q')).toBeLessThanOrEqual(3);
        expect(n('r')).toBeLessThanOrEqual(4);
        expect(n('b')).toBeLessThanOrEqual(4);
        expect(n('n')).toBeLessThanOrEqual(6);
        expect(n('p')).toBeGreaterThanOrEqual(fewestPawns(foe.length + 1));
      }
  });
});

describe('one thing after every win', () => {
  test('card, upgrade, shop, piece, upgrade, shop, piece, upgrade, shop, boss', () => {
    const phases: string[] = [];
    for (let b = 1; b <= 10; b++) {
      const { run, meta } = fresh();
      run.battle = b;
      win(run, meta);
      phases.push(run.phase);
      expect(giftAt(b)).toBeTruthy();
    }
    expect(phases).toEqual(['card', 'upgrade', 'shop', 'bosspiece', 'upgrade', 'shop', 'bosspiece', 'upgrade', 'shop', 'upgrade']);
  });
  test('three offers in total, each for one piece, and taking one goes on to the map', () => {
    for (let seed = 1; seed < 60; seed++) {
      const { run, meta } = fresh('kpppr', 1, 1, seed);
      run.battle = 2;
      win(run, meta);
      const rw = run.reward!;
      expect(rw.offers.length).toBe(3);
      expect(new Set(rw.offers.map((o) => o.unit)).size).toBe(3);
      for (const o of rw.offers) expect(UPGRADES[run.army.find((u) => u.id === o.unit)!.t].some((x) => x.id === o.up)).toBe(true);
      const o = rw.offers[1]!;
      expect(takeUpgrade(run, meta, 1)).toBe(true);
      expect(run.army.find((u) => u.id === o.unit)!.ups).toEqual([o.up]);
      expect([run.phase, run.battle]).toEqual(['map', 3]);
    }
  });
  test('other offers cost $2, then $3', () => {
    const { run, meta } = fresh();
    run.battle = 2;
    win(run, meta);
    run.money = 6;
    expect([swapOffers(run), swapOffers(run), swapOffers(run), run.money]).toEqual([true, true, false, 1]);
  });
  test('a piece that is full has to forget one', () => {
    const { run, meta } = fresh();
    run.battle = 2;
    run.army = run.army.map((u) => ({ ...u, ups: u.t === 'p' ? ['martyr', 'loyal'] : u.t === 'r' ? ['walls', 'watch'] : ['stout', 'rest'] }));
    win(run, meta);
    run.reward!.offers = [{ unit: 5, up: 'ram' }];
    expect(isTrained(run, 5)).toBe(true);
    expect(takeUpgrade(run, meta, 0)).toBe(false);
    expect(takeUpgrade(run, meta, 0, 0)).toBe(true);
    expect(run.army.find((u) => u.id === 5)!.ups).toEqual(['watch', 'ram']);
  });
  test('Stout Heart: 1, 2 and 4 more health, and it goes when it is forgotten', () => {
    const { run } = fresh();
    expect([0, 1, 2, 3].map((k) => { run.army = run.army.map((u) => (u.t === 'k' ? { ...u, ups: new Array<string>(k).fill('stout') } : u)); return maxHp(run); })).toEqual([10, 11, 12, 14]);
  });
  test('an underboss piece gets an upgrade at once, and only pieces that fit are offered', () => {
    for (let seed = 1; seed < 40; seed++) {
      const { run, meta } = fresh('kppnnbbrr', 3, 1, seed);
      run.room = 9;
      run.battle = 4;
      win(run, meta);
      // The tenth piece must be a pawn.
      expect(run.reward!.pieceChoices).toEqual(['p']);
      expect(takeBossPiece(run, 0)).toBe(true);
      expect(new Set(run.reward!.offers.map((o) => o.unit))).toEqual(new Set([run.reward!.mustUpgrade]));
      expect(run.reward!.offers.length).toBe(3);
    }
  });
  test('after losing a piece to an underboss, the reward is still one that may join', () => {
    // Full, 3 of 4 pawns (an old save). With a knight gone, only a pawn may fill the place.
    const { run, meta } = fresh('kpppqrrbbbnnnnnn', 6);
    run.battle = 7;
    win(run, meta, ['n']);
    settleCaptured(run, meta, run.reward!.captured[0]!, false);
    expect(run.phase).toBe('bosspiece');
    expect(run.reward!.pieceChoices).toEqual(['p']);
    expect(takeBossPiece(run, 0)).toBe(true);
  });
  test('a final boss gives 2 upgrades. Squires who are behind get up to 3 more, Kings do not', () => {
    for (const [diff, picks] of [[0, 5], [1, 2]] as const) {
      const { run, meta } = fresh('kpppr', 2, diff);
      run.battle = 10;
      win(run, meta);
      expect([run.reward!.picks, run.reward!.offers.length]).toEqual([picks, 5]);
      for (let i = 0; i < picks; i++) expect(takeUpgrade(run, meta, 0)).toBe(true);
      expect(run.phase).toBe('won');
      expect(upCount(run)).toBe(picks);
    }
  });
  test('upgrades that earn money pay after a win', () => {
    const { run, meta } = fresh('kpprb');
    run.army = run.army.map((u) => ({ ...u, ups: u.t === 'b' ? ['tithe', 'tithe'] : u.t === 'k' ? ['royalpurse'] : u.t === 'r' ? ['plunder'] : [] }));
    win(run, meta);
    const got = Object.fromEntries(run.reward!.money);
    expect([got[UP.tithe!.name], got[UP.royalpurse!.name], got[UP.plunder!.name]]).toEqual([2, 1, undefined]);
  });
  test('the shop has one free card, two upgrades at their price, and refreshing brings no more than two', () => {
    const { run, meta } = fresh();
    run.battle = 3;
    win(run, meta);
    const shop = run.shop!;
    expect([shop.free.length, shop.ups.length]).toEqual([3, 2]);
    const id = shop.free[1]!;
    expect(takeShopCard(run, id)).toBe(true);
    expect([run.hand.includes(id), takeShopCard(run, id)]).toEqual([true, false]);
    const o = shop.ups[0]!;
    const price = T.upPrice[UP[o.up]!.tier];
    expect(upPrice(run, o.up)).toBe(price);
    run.money = price - 1;
    expect(buyUp(run, 0)).toBe(false);
    run.money = price;
    expect([buyUp(run, 0), run.money, buyUp(run, 0)]).toEqual([true, 0, false]);
    expect(buyPiece(run, 0)).toBe(false);
  });
  test('a save from before this version still opens on its upgrade page', () => {
    const { run, meta } = fresh();
    run.battle = 2;
    win(run, meta);
    const old = JSON.parse(JSON.stringify(run)) as { reward: Record<string, unknown> };
    old.reward.offers = { 1: ['stout'] };
    delete old.reward.picks;
    delete old.reward.swaps;
    const z = Run.load(old);
    expect([z.reward!.offers.length, z.reward!.picks]).toEqual([3, 1]);
    expect(takeUpgrade(z, meta, 0)).toBe(true);
  });
});

describe('a gentle start', () => {
  const plans = (leg: number, battle: number, diff: number, n = 150) => Array.from({ length: n }, (_, i) => {
    const { run } = fresh('kpppr', leg, diff, i + 1);
    run.battle = battle;
    run.army[4]!.ups = ['ram', 'walls'];
    run.army[1]!.ups = ['loyal', 'spear'];
    return planFoe(run);
  });
  const share = (l: { first: number }[]): number => l.filter((x) => x.first === 0).length / l.length;
  test('the player moves first against bosses in runs 1 to 3', () => {
    for (const b of [4, 7, 10]) expect(share(plans(1, b, 0))).toBe(1);
    expect(share(plans(3, 10, 1))).toBeGreaterThan(0.6);
    expect(share(plans(4, 10, 0))).toBeLessThan(0.65);
  });
  test('no enemy upgrades before battle 6 (Squire) or 4 (King) of run 1, and at most 1 card', () => {
    for (const [diff, from] of [[0, 6], [1, 4]] as const) {
      expect(plans(1, from - 1, diff).every((p) => p.ups.flat().length === 0)).toBe(true);
      expect(plans(1, from, diff).some((p) => p.ups.flat().length > 0)).toBe(true);
      expect(plans(1, 9, diff).every((p) => p.cap <= 1)).toBe(true);
    }
  });
  test('enemy upgrades keep to the limit per piece and are never ones he can’t use', () => {
    for (const leg of [1, 4, 7, 10]) {
      const { run } = fresh('kppppqrrbbbnnnnr', leg);
      const r = new Rng(leg);
      run.army = run.army.map((u) => ({ ...u, ups: r.shuffle(UPGRADES[u.t].map((x) => x.id)).slice(0, upLimit(leg)) }));
      run.battle = 9;
      const p = planFoe(run);
      const mine = run.army.reduce((n, u) => n + (u.t === 'k' ? 0 : u.ups.length), 0);
      const share = p.ups.flat().length / mine;
      expect(share).toBeGreaterThan(0.5);
      expect(share).toBeLessThanOrEqual(1);
      for (const u of p.ups) expect(u.length).toBeLessThanOrEqual(upLimit(leg));
      expect(p.ups.flat().every((id) => UP[id]!.foe)).toBe(true);
    }
  });
});

describe('when the whole army is trained', () => {
  /** Wins a whole game. Returns the run and battle at whose start all 80 places were full, as run * 10 + battle, or 999. */
  const life = (seed: number, diff: number, buys: boolean): number => {
    const meta = newMeta();
    for (let leg = 1; leg <= 10; leg++) {
      const run = newRun(meta, { diff, army: 'start', keep: meta.carry?.army.map((u) => u.id), buff: null, seed: seed * 100 + leg });
      while (run.phase !== 'won') {
        if (run.phase === 'map') {
          if (run.army.length === 16 && upCount(run) === 80) return leg * 10 + run.battle - 1;
          openSetup(run);
          // Only the result matters here, so the board is never set up.
          run.state = { N: 8, over: { win: 0, how: 'health' }, hp: [10, 0], tn: [9, 9], u: [{}, {}], ps: [], dead: [] } as never;
          endBattle(run, meta);
        } else if (run.phase === 'captured') settleCaptured(run, meta, run.reward!.captured[0]!, false);
        else if (run.phase === 'bosspiece') takeBossPiece(run, run.army.length < run.room ? 0 : null);
        else if (run.phase === 'upgrade') {
          const i = run.reward!.offers.findIndex((o) => !isTrained(run, o.unit));
          takeUpgrade(run, meta, i < 0 ? null : i);
        } else if (run.phase === 'card') takeFreeCard(run, meta, null);
        else if (run.phase === 'shop') {
          if (buys) buyUp(run, 0);
          if (run.army.length < run.room) buyPiece(run, 0);
          advance(run, meta);
        }
      }
    }
    return 999;
  };
  test.each([['Squire', 0], ['King', 1]] as const)('%s: a careful player who buys one upgrade per shop gets there between run 9 battle 1 and run 10 battle 2', (_, diff) => {
    const at = Array.from({ length: 40 }, (_, i) => life(i + 1, diff, true)).sort((a, b) => a - b);
    expect(at[0]!).toBeGreaterThanOrEqual(90);
    expect(at[37]!).toBeLessThanOrEqual(101);
  });
  test('nobody gets there before run 9, and a King who never buys upgrades is late', () => {
    const at = Array.from({ length: 40 }, (_, i) => life(i + 1, 1, false)).sort((a, b) => a - b);
    expect(at[0]!).toBeGreaterThanOrEqual(90);
    expect(at[20]!).toBeGreaterThan(101);
  });
});
