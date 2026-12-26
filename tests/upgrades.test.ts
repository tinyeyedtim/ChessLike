/** What every new upgrade does with 1, 2 and 3 copies. White (capitals) is the player. */
import { describe, expect, test } from 'vitest';
import { UP, UPGRADES, canLearn, copies, stacks, upText } from '../src/data/upgrades';
import { CARDS } from '../src/data/cards';
import { BUFFS } from '../src/data/foes';
import { fromFen, sq } from '../src/engine/make';
import { checkInfo, legal, play, visible } from '../src/engine/play';
import { UP_ICON } from '../src/ui/icons';
import type { Move, State } from '../src/engine/types';

type Ups = Record<string, string | string[]>;
/** 'lunge*3' is three copies. */
const at = (fen: string, ups: Ups = {}): State => {
  const s = fromFen(fen.includes(' ') ? fen : fen + ' w - -');
  for (const [n, u] of Object.entries(ups)) s.b[sq(n)]!.ups = [u].flat().flatMap((x) => { const [id, k] = x.split('*'); expect(UP[id!], id).toBeTruthy(); return new Array<string>(+(k ?? 1)).fill(id!); });
  s.hp = [6, 10];
  return s;
};
const find = (s: State, a: string, b: string): Move | undefined => legal(s).find((m) => m.k === 'm' && m.from === sq(a) && m.to === sq(b));
const can = (s: State, a: string, b: string): boolean => !!find(s, a, b);
const go = (s: State, ...ms: string[]): State => ms.reduce((z, m) => {
  const [a, b] = m.split('-') as [string, string];
  const x = find(z, a, b);
  expect(x, m).toBeTruthy();
  return play(z, x!);
}, s);
const dmg = (s: State): number => checkInfo(s, 0)?.amt ?? 0;

describe('the list', () => {
  test('77 upgrades: 13 for each piece and 12 for the king, all with their own name, symbol and texts', () => {
    expect(Object.entries(UPGRADES).map(([t, l]) => t + l.length).join()).toBe('p13,n13,b13,r13,q13,k12');
    const all = Object.values(UPGRADES).flat();
    expect(new Set(all.map((x) => x.id)).size).toBe(77);
    const names = [...all, ...CARDS, ...BUFFS].map((x) => x.name);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    for (const x of all) {
      expect(UP_ICON[x.id], x.id).toBeTruthy();
      if (x.more) expect(new Set([x.text, ...x.more]).size, x.id).toBe(3);
      if (x.tier === 'royal') expect(x.more, x.id).toBe(undefined);
    }
  });
  test('copies are counted, and stop at 3', () => {
    expect(copies(['ram', 'siege', 'ram'], 'ram')).toBe(2);
    expect(stacks(['ram', 'siege', 'ram'])).toEqual([['ram', 2], ['siege', 1]]);
    expect(upText('ram', 3)).toBe('Its checks deal 2 extra damage.');
    expect([0, 1, 2, 3].map((n) => canLearn(new Array<string>(n).fill('ram'), UP.ram!))).toEqual([true, true, true, false]);
    expect(canLearn(['walls'], UP.walls!)).toBe(false);
  });
});

describe('damage that grows with copies', () => {
  test.each([
    ['ram', 'k7/8/8/8/8/8/8/R6K', 'a1'], ['fury', 'k7/8/8/8/8/8/8/Q6K', 'a1'], ['sniper', '7k/8/8/8/8/8/1B6/7K', 'b2'], ['spear', '8/8/k7/1P6/8/8/8/7K', 'b5'], ['hooves', 'k7/2N5/8/8/8/8/8/7K', 'c7'], ['siege', 'k3R3/8/8/8/8/8/8/7K', 'e8'],
  ])('%s adds 1, then 2 on the first check, then always 2', (id, fen, n) => {
    const s = (k: number): State => at(fen, { [n]: `${id}*${k}` });
    expect([1, 2, 3].map((k) => dmg(s(k)))).toEqual([2, 3, 3]);
    // Really give the first check.
    const z = play({ ...s(2) }, { k: 'm', id: s(2).ps.find((p) => p.side === 0 && p.t === 'k')!.id, from: sq('h1'), to: sq('g1'), cap: -1 });
    expect(z.hp[1]).toBe(7);
    expect(dmg(z)).toBe(2);
  });
  test('Sniper and Siege only count from the right squares', () => {
    expect(dmg(at('8/8/8/3k4/8/1B6/8/7K', { b3: 'sniper*3' }))).toBe(1);
    expect(dmg(at('k7/8/8/8/8/8/8/R6K', { a1: 'siege*3' }))).toBe(1);
  });
  test('Fork Hunter', () => {
    for (const k of [1, 2, 3]) {
      const s = at('k7/2N5/8/8/8/8/8/7K', { c7: `forkh*${k}` });
      s.b[sq('c7')]!.u = { fh: 1 };
      expect(dmg(s)).toBe(1 + k);
    }
  });
  test('Riding Together, Lone Tower and Crossfire', () => {
    expect(dmg(at('k7/2N5/8/8/8/8/8/7K', { c7: 'pair' }))).toBe(1);
    expect(dmg(at('k7/2N5/8/8/8/8/8/1N5K', { c7: 'pair' }))).toBe(2);
    expect(dmg(at('k7/8/8/8/8/8/8/R6K', { a1: 'lone' }))).toBe(3);
    expect(dmg(at('k7/8/8/8/8/8/8/RR5K', { a1: 'lone' }))).toBe(1);
    expect(dmg(at('k7/8/8/8/8/8/6B1/7K', { g2: 'crossfire' }))).toBe(1);
    expect(dmg(at('k7/8/8/8/8/8/6B1/R6K', { g2: 'crossfire' }))).toBe(3);
  });
  test('Battle Cry works once, at 3 health or less', () => {
    const s = at('k7/8/8/8/8/8/8/R6K', { h1: 'battlecry' });
    expect(dmg(s)).toBe(1);
    s.hp = [3, 10];
    expect(dmg(s)).toBe(3);
    expect(dmg(go(s, 'h1-g1'))).toBe(1);
  });
  test('no check ever deals more than 5', () => {
    const s = at('k7/8/8/8/8/8/6B1/R6K', { a1: ['ram*3', 'lone'], g2: ['crossfire', 'sniper*3'], h1: 'battlecry' });
    s.hp = [1, 10];
    expect(dmg(s)).toBe(5);
  });
});

describe('the king takes less', () => {
  test('Brave Face covers 1, 2 or 4 checks', () => {
    for (const [k, n] of [[1, 1], [2, 2], [3, 4]] as const) {
      const s = at('k7/8/8/8/8/8/8/R6K', { a8: `brave*${k}` });
      for (let i = 0; i < 5; i++) {
        s.u = [{}, { brave: i }];
        expect(dmg(s)).toBe(i < n ? 0 : 1);
      }
    }
  });
  test('Buttress needs the rook next to the king', () => {
    for (const [k, n] of [[1, 1], [2, 2], [3, 4]] as const) {
      const s = at('kr6/8/8/8/8/8/8/R6K', { b8: `buttress*${k}` });
      for (let i = 0; i < 5; i++) {
        s.u = [{}, { buttress: i }];
        expect(dmg(s)).toBe(i < n ? 0 : 1);
      }
    }
    expect(dmg(at('k1r5/8/8/8/8/8/8/R6K', { c8: 'buttress*3' }))).toBe(1);
  });
  test('Steady Nerves takes away sudden death hits', () => {
    for (const [k, n] of [[1, 1], [2, 2], [3, 4]] as const) {
      let s = at('k7/8/8/8/8/8/8/7K', { h1: `nerves*${k}` });
      s.quiet = 9;
      s = go(s, 'h1-g1');
      for (let i = 0; i < 5; i++) s = go(s, i % 2 ? 'b8-a8' : 'a8-b8', i % 2 ? 'h1-g1' : 'g1-h1');
      expect(10 - s.hp[1] - (6 - s.hp[0])).toBe(n);
    }
  });
});

describe('extra moves', () => {
  test('Quick Feet: two, three or all moves', () => {
    for (const [k, last] of [[1, 1], [2, 2], [3, 9]] as const)
      for (let n = 1; n < 6; n++) {
        const s = at('k7/8/8/8/8/P7/8/7K', { a3: `quickfeet*${k}` });
        s.b[sq('a3')]!.n = n;
        expect(can(s, 'a3', 'a5')).toBe(n <= last);
      }
  });
  test('Wide Reach and Step Back run out, and Step Back never puts off sudden death', () => {
    for (const [id, to, max] of [['wide', 'b4', [1, 2, 999]], ['stepback', 'a3', [1, 2, 4]]] as const)
      for (const k of [1, 2, 3])
        for (let n = 0; n < 6; n++) {
          const s = at('k7/8/8/8/P7/8/8/7K', { a4: `${id}*${k}` });
          s.b[sq('a4')]!.u = { [id]: n };
          expect(can(s, 'a4', to), id + k + n).toBe(n < max[k - 1]!);
        }
    const s = at('k7/8/8/8/P7/8/8/7K', { a4: 'stepback' });
    s.quiet = 4;
    expect(go(s, 'a4-a3').quiet).toBe(5);
    expect(go(s, 'a4-a5').quiet).toBe(0);
  });
  test('Lunge captures straight ahead. Only three copies give check that way', () => {
    const s = at('7k/8/8/8/p7/P7/8/7K', { a3: 'lunge' });
    const z = go(s, 'a3-a4');
    expect(z.dead.length).toBe(1);
    expect(z.b[sq('a4')]!.u.lunge).toBe(1);
    expect(can(at('7k/8/8/8/8/P7/8/7K', { a3: 'lunge' }), 'a3', 'a4')).toBe(true);
    expect(dmg(at('8/8/k7/P7/8/8/8/7K', { a5: 'lunge*2' }))).toBe(0);
    expect(dmg(at('8/8/k7/P7/8/8/8/7K', { a5: 'lunge*3' }))).toBe(1);
  });
  test('Forward March: pawns next to the king', () => {
    const s = at('k7/8/8/8/8/P5P1/6K1/8', { g2: 'forward' });
    for (const n of ['a3', 'g3']) s.b[sq(n)]!.n = 1;
    expect([can(s, 'g3', 'g5'), can(s, 'a3', 'a5')]).toEqual([true, false]);
  });
  test('Pilgrim steps up and down, and gives check', () => {
    const s = at('7k/8/8/8/3B4/8/8/7K', { d4: 'pilgrim' });
    expect([can(s, 'd4', 'd5'), can(s, 'd4', 'd3'), can(s, 'd4', 'e4')]).toEqual([true, true, false]);
    expect(dmg(at('8/8/3k4/3B4/8/8/8/7K', { d5: 'pilgrim' }))).toBe(1);
  });
  test('Ricochet bounces once off the side, never gives check, and is used up', () => {
    const s = at('6k1/8/8/8/8/8/8/2B4K', { c1: 'ricochet' });
    // c1-a3, then on to b4, c5, d6...
    expect(find(s, 'c1', 'b4')).toMatchObject({ use: 'ricochet' });
    expect(find(s, 'c1', 'e7')).toMatchObject({ use: 'ricochet' });
    expect(find(s, 'c1', 'a3')).not.toHaveProperty('use');
    const z = go(s, 'c1-b4', 'g8-g7');
    expect(can(z, 'b4', 'c7')).toBe(false);
    expect(dmg(at('5k2/8/8/8/8/8/8/2B4K', { c1: 'ricochet' }))).toBe(0);
    expect(can(at('6k1/8/8/8/8/p7/8/2B4K', { c1: 'ricochet' }), 'c1', 'b4')).toBe(false);
  });
  test('Leapfrog passes one enemy pawn, 1, 2 or 4 times', () => {
    for (const [k, max] of [[1, 1], [2, 2], [3, 4]] as const)
      for (let n = 0; n < 6; n++) {
        const s = at('7k/8/7n/6p1/5p2/8/8/2B4K', { c1: `leapfrog*${k}` });
        s.b[sq('c1')]!.u = { leapfrog: n };
        expect(can(s, 'c1', 'g5')).toBe(n < max);
        expect(can(s, 'c1', 'h6')).toBe(false);
      }
    expect(can(at('7k/8/8/6p1/5n2/8/8/2B4K', { c1: 'leapfrog' }), 'c1', 'g5')).toBe(false);
  });
  test('Rolling Tower passes one of your pawns, and gives check through it', () => {
    expect(can(at('7k/8/8/8/8/P7/8/R6K', { a1: 'rolling' }), 'a1', 'a5')).toBe(true);
    expect(can(at('7k/8/8/8/8/N7/8/R6K', { a1: 'rolling' }), 'a1', 'a5')).toBe(false);
    expect(dmg(at('k7/8/8/8/8/P7/8/R6K', { a1: 'rolling' }))).toBe(1);
  });
  test('Cannon jumps exactly one piece to capture, once, without check', () => {
    const s = at('r6k/8/p7/8/8/P7/8/R6K', { a1: 'cannon' });
    expect(can(s, 'a1', 'a6')).toBe(true);
    expect([can(s, 'a1', 'a8'), can(s, 'a1', 'a5')]).toEqual([false, false]);
    expect(can(go(s, 'a1-a6', 'a8-b8', 'a6-a5', 'b8-a8'), 'a5', 'a8')).toBe(true);
    const t = at('r6k/p7/8/8/8/8/8/R6K', { a1: 'cannon' });
    t.b[sq('a1')]!.u = { cannon: 1 };
    expect(can(t, 'a1', 'a8')).toBe(false);
    expect(dmg(at('k7/p7/8/8/8/8/8/R6K', { a1: 'cannon' }))).toBe(0);
  });
  test('Dancer and Light Feet: 1, 2 or 4 times', () => {
    for (const [k, max] of [[1, 1], [2, 2], [3, 4]] as const)
      for (let n = 0; n < 6; n++) {
        const s = at('7k/8/8/8/3Q4/8/8/K7', { d4: `dancer*${k}`, a1: `lightfeet*${k}` });
        s.b[sq('d4')]!.u = { dancer: n };
        s.b[sq('a1')]!.u = { lightfeet: n };
        const t = at('7k/8/8/8/3Q4/8/8/K7', { a1: `lightfeet*${k}` });
        t.b[sq('a1')]!.u = { lightfeet: n };
        expect(can(t, 'a1', 'a3')).toBe(n < max);
        const u = at('8/7k/8/8/3Q4/8/8/K7', { d4: `dancer*${k}` });
        u.b[sq('d4')]!.u = { dancer: n };
        expect(can(u, 'd4', 'e6')).toBe(n < max);
      }
  });
  test('Narrow Escape only works in check, once', () => {
    expect(can(at('7k/8/8/8/8/8/8/K7', { a1: 'escape' }), 'a1', 'b3')).toBe(false);
    const s = at('r6k/8/8/8/8/8/8/K7', { a1: 'escape' });
    expect(can(s, 'a1', 'b3')).toBe(true);
    s.b[sq('a1')]!.u = { escape: 1 };
    expect(can(s, 'a1', 'b3')).toBe(false);
  });
  test('Trade Places: once, not in check, and it uses the turn', () => {
    const t = at('6k1/8/8/8/3Q4/8/8/K7', { d4: 'tradeplaces' });
    const m = legal(t).find((x) => x.k === 'swap')!;
    const z = play(t, m);
    expect([z.b[sq('a1')]!.t, z.b[sq('d4')]!.t, z.turn]).toEqual(['q', 'k', 1]);
    expect(legal(go(z, 'g8-f7')).some((x) => x.k === 'swap')).toBe(false);
    expect(legal(at('r5k1/8/8/8/3Q4/8/8/K7', { d4: 'tradeplaces' })).some((x) => x.k === 'swap')).toBe(false);
  });
  test('Homecoming heals 2 when the king castles with that rook', () => {
    const s = at('4k3/8/8/8/8/8/8/4K2R w K -', { h1: 'homecoming' });
    expect(go(s, 'e1-g1').hp[0]).toBe(8);
  });
});

describe('moving again', () => {
  const late = (...a: Parameters<typeof at>): State => ({ ...at(...a), tn: [1, 1] });
  test('not on the first turn, and it is not used up', () => {
    for (const [fen, from, to, u] of [['7k/8/8/3p4/8/2N5/8/7K', 'c3', 'd5', 'trample'], ['7k/8/8/3p4/8/8/8/3R3K', 'd1', 'd5', 'breakthrough'], ['7k/8/8/3r4/8/8/8/3Q3K', 'd1', 'd5', 'encore']] as const) {
      const s = go(at(fen, { [from]: u }), `${from}-${to}`);
      expect([s.turn, s.bonus, s.b[sq(to)]!.u[u] ?? 0], u).toEqual([1, null, 0]);
      expect(go(late(fen, { [from]: u }), `${from}-${to}`).bonus?.why).toBe(u);
    }
  });
  const fen = '7k/8/8/3p4/8/2N5/8/7K';
  test('Trample: after a pawn, or after anything with three copies, and only a jump', () => {
    const s = go(late(fen, { c3: 'trample' }), 'c3-d5');
    expect(s.bonus?.why).toBe('trample');
    expect(legal(s).every((m) => m.k === 'm' && m.id === s.b[sq('d5')]!.id)).toBe(true);
    const officer = fen.replace('p', 'r');
    expect([1, 2, 3].map((k) => go(late(officer, { c3: `trample*${k}` }), 'c3-d5').bonus?.why)).toEqual([undefined, undefined, 'trample']);
    for (const [k, max] of [[1, 1], [2, 2], [3, 2]] as const)
      for (let n = 0; n < 4; n++) {
        const z = late(fen, { c3: `trample*${k}` });
        z.b[sq('c3')]!.u = { trample: n };
        expect(!!go(z, 'c3-d5').bonus).toBe(n < max);
      }
  });
  test('Encore: after a piece, not a pawn, and no new check', () => {
    const s = go(late('7k/8/8/3r4/8/8/8/3Q3K', { d1: 'encore' }), 'd1-d5');
    expect(s.bonus).toMatchObject({ why: 'encore', noCheck: true });
    expect(can(s, 'd5', 'd8')).toBe(false);
    expect(can(s, 'd5', 'd2')).toBe(true);
    expect(go(late('7k/8/8/3p4/8/8/8/3Q3K', { d1: 'encore' }), 'd1-d5').bonus).toBe(null);
  });
});

describe('protection', () => {
  /** Can black capture on this square? */
  const safe = (fen: string, ups: Ups, a: string, b: string, tn = 9): boolean => {
    const s = at(fen + ' b - -', ups);
    s.tn = [tn, tn];
    return !can(s, a, b);
  };
  test.each([
    ['thickhide', '7k/8/8/3p4/4N3/8/8/7K', 'e4', 'd5'], ['outreach', '7k/8/8/2n5/4Q3/8/8/7K', 'e4', 'c5'],
  ])('%s', (id, fen, n, by) => {
    expect(safe(fen, {}, by, n)).toBe(false);
    expect(safe(fen, { [n]: id }, by, n)).toBe(true);
  });
  test('Loyal: next to the king, from knights and bishops only', () => {
    expect(safe('7k/8/8/8/3n4/8/4P3/5K2', { e2: 'loyal' }, 'd4', 'e2')).toBe(true);
    expect(safe('7k/8/8/8/3n4/8/4P3/7K', { e2: 'loyal' }, 'd4', 'e2')).toBe(false);
    expect(safe('4r2k/8/8/8/8/8/4P3/5K2', { e2: 'loyal' }, 'e8', 'e2')).toBe(false);
  });
  test('Shoulder to Shoulder: from queens, next to another pawn', () => {
    expect(safe('4q2k/8/8/8/8/8/3PP3/7K', { e2: 'shoulder' }, 'e8', 'e2')).toBe(true);
    expect(safe('4q2k/8/8/8/8/8/4P3/7K', { e2: 'shoulder' }, 'e8', 'e2')).toBe(false);
  });
  test('Sanctuary: 3, 4 or 6 turns', () => {
    for (const [k, n] of [[1, 3], [2, 4], [3, 6]] as const)
      for (let t = 0; t < 8; t++) expect(safe('4r2k/8/8/8/8/8/4B3/7K', { e2: `sanctuary*${k}` }, 'e8', 'e2', t)).toBe(t < n);
  });
  test('Under Her Wing: pawns next to her, not from rooks', () => {
    expect(safe('7k/8/8/8/3n4/8/3QP3/7K', { d2: 'wing' }, 'd4', 'e2')).toBe(true);
    expect(safe('7k/8/8/8/3n4/8/Q3P3/7K', { a2: 'wing' }, 'd4', 'e2')).toBe(false);
    expect(safe('4r2k/8/8/8/8/8/3QP3/7K', { d2: 'wing' }, 'e8', 'e2')).toBe(false);
  });
  test('Shelter: pieces next to the king, from pawns', () => {
    expect(safe('7k/8/8/8/8/3p4/4R3/5K2', { f1: 'shelter' }, 'd3', 'e2')).toBe(true);
    expect(safe('7k/8/8/8/8/3p4/4R3/7K', { h1: 'shelter' }, 'd3', 'e2')).toBe(false);
  });
});

describe('when something is captured', () => {
  test('Grudge and a full Last Rites hold the captor for one turn, never a king', () => {
    for (const [fen, u] of [['4r2k/8/8/8/8/8/4P3/7K b - -', 'grudge'], ['4r2k/8/8/8/8/8/4B3/7K b - -', 'rites*3']] as const) {
      const s = go(at(fen, { e2: u }), 'e8-e2', 'h1-g1');
      expect(can(s, 'e2', 'e3')).toBe(false);
      expect(can(go(s, 'h8-g8', 'g1-h1'), 'e2', 'e3')).toBe(true);
    }
    expect(go(at('8/8/8/8/8/3k4/4P3/7K b - -', { e2: 'grudge' }), 'd3-e2').b[sq('e2')]!.fr).toBe(0);
  });
  test('Martyr and Last Rites heal 1, 2, 2. A full Martyr also hits back', () => {
    for (const [fen, id] of [['4r2k/8/8/8/8/8/4P3/7K b - -', 'martyr'], ['4r2k/8/8/8/8/8/4B3/7K b - -', 'rites']] as const)
      expect([1, 2, 3].map((k) => go(at(fen, { e2: `${id}*${k}` }), 'e8-e2').hp)).toEqual([[7, 10], [8, 10], [8, id === 'martyr' ? 9 : 10]]);
  });
  test('Vengeance hits for 2, but not while Vanish saves her', () => {
    const fen = '4r2k/8/8/8/8/8/4Q3/7K b - -';
    expect(go(at(fen, { e2: 'vengeance' }), 'e8-e2').hp[1]).toBe(8);
    expect(go(at(fen, { e2: ['vengeance', 'vanish'] }), 'e8-e2').hp[1]).toBe(10);
  });
  test('Dismount leaves a borrowed pawn that never gives check', () => {
    const z = go(at('4r2k/8/8/8/8/8/4N3/7K b - -', { e2: 'dismount' }), 'e8-e2');
    const p = z.ps.find((x) => x.side === 0 && x.t === 'p')!;
    expect([p.lent, p.own, (p.sq / 8) | 0]).toEqual([true, 0, 0]);
  });
  test('Ambush: the first 1, 2 or 3 captures', () => {
    for (const k of [1, 2, 3])
      for (let n = 0; n < 5; n++) {
        const s = at('7k/8/8/3p4/8/2N5/8/7K', { c3: `ambush*${k}` });
        s.b[sq('c3')]!.u = { ambush: n };
        expect(go(s, 'c3-d5').hp[1]).toBe(n < k ? 9 : 10);
      }
  });
  test('Grace and Spoils: the first 1, 2 or 4. Spoils ignores pawns', () => {
    for (const [k, max] of [[1, 1], [2, 2], [3, 4]] as const)
      for (let n = 0; n < 6; n++) {
        const s = at('7k/8/8/3r4/8/8/8/3Q3K', { d1: `grace*${k}` });
        s.b[sq('d1')]!.u = { grace: n };
        expect(go(s, 'd1-d5').hp[0]).toBe(n < max ? 7 : 6);
        const t = at('7k/8/8/3r4/8/8/8/3Q3K', { h1: `spoils*${k}` });
        t.u = [{ spoils: n }, {}];
        expect(go(t, 'd1-d5').hp[0]).toBe(n < max ? 7 : 6);
      }
    expect(go(at('7k/8/8/3p4/8/8/8/3Q3K', { h1: 'spoils' }), 'd1-d5').hp[0]).toBe(6);
  });
  test('Hands-On deals 1, 2 or 3', () => {
    expect([1, 2, 3].map((k) => go(at('k7/8/8/8/8/8/6p1/7K', { h1: `handson*${k}` }), 'h1-g2').hp[1])).toEqual([9, 8, 7]);
  });
  test('Thunder holds enemy pawns next to the landing square', () => {
    const s = go(at('7k/8/2p5/3p4/8/2N5/7p/7K', { c3: 'thunder' }), 'c3-d5');
    expect([s.b[sq('c6')]!.fr, s.b[sq('h2')]!.fr]).toEqual([1, 0]);
    expect(can(s, 'c6', 'c5')).toBe(false);
    expect(can(s, 'c6', 'd5')).toBe(false);
  });
  test('Pickpocket counts its captures', () => {
    expect([1, 2, 3].map((k) => go(at('7k/8/8/3p4/4P3/8/8/7K', { e4: `pickpocket*${k}` }), 'e4-d5').u[0].coins)).toEqual([1, 2, 3]);
  });
});

describe('and the rest', () => {
  test('Grand Entrance deals 1, 2 or 3 when the pawn promotes', () => {
    expect([1, 2, 3].map((k) => play(at('8/P6k/8/8/8/8/8/7K', { a7: `entrance*${k}` }), legal(at('8/P6k/8/8/8/8/8/7K')).find((m) => m.k === 'm' && m.promo === 'q')!).hp[1])).toEqual([9, 8, 7]);
  });
  test('Blessing heals on the first 1, 2 or 4 checks', () => {
    for (const [k, max] of [[1, 1], [2, 2], [3, 4]] as const)
      for (let n = 0; n < 6; n++) {
        const s = at('7k/8/8/8/8/8/8/K1B5', { c1: `blessing*${k}` });
        s.b[sq('c1')]!.u = { blessing: n };
        expect(go(s, 'c1-b2').hp[0]).toBe(n < max ? 7 : 6);
      }
  });
  test('Royal Decree holds the strongest piece on her first check only', () => {
    const s = go(at('6k1/8/r7/n7/8/8/8/3Q3K', { d1: 'decree' }), 'd1-d8');
    expect([s.b[sq('a6')]!.fr, s.b[sq('a5')]!.fr]).toEqual([1, 0]);
    const t = at('6k1/8/r7/n7/8/8/8/3Q3K', { d1: 'decree' });
    t.b[sq('d1')]!.u = { decree: 1 };
    expect(go(t, 'd1-d8').b[sq('a6')]!.fr).toBe(0);
  });
  test('Night Eyes sees within 2, 3 or 4, and All-Seeing past the first piece', () => {
    const fog = (fen: string, ups: Ups): Uint8Array => visible({ ...at(fen, ups), fog: [false, true] }, 0);
    for (const k of [1, 2, 3]) {
      const v = fog('k7/8/8/8/3N4/8/8/7K', { d4: `nighteyes*${k}` });
      expect([v[sq('d6')], v[sq('d7')], v[sq('d8')]]).toEqual([1, k > 1 ? 1 : 0, k > 2 ? 1 : 0]);
    }
    expect(fog('k7/8/3p4/8/3Q4/8/8/7K', {})[sq('d7')]).toBe(0);
    expect(fog('k7/8/3p4/8/3Q4/8/8/7K', { d4: 'allseeing' })[sq('d7')]).toBe(1);
  });
});
