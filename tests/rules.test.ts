import { describe, expect, test } from 'vitest';
import { fromFen, make, sq, type Setup } from '../src/engine/make';
import { genArms, inCheck } from '../src/engine/moves';
import { checkInfo, known, legal, play, status, visible } from '../src/engine/play';
import { choose } from '../src/engine/ai';
import type { Fx, Move, State } from '../src/engine/types';

const fx = (...ids: string[]): Fx => Object.fromEntries(ids.map((i) => [i, 1]));
const at = (s: State, a: string) => s.b[sq(a)];
function mv(s: State, a: string, b: string, want: Partial<{ promo: string; use: string }> = {}): State {
  const m = legal(s, true).find((x) => x.k === 'm' && x.from === sq(a) && x.to === sq(b) && (!want.promo || x.promo === want.promo) && (!want.use || x.use === want.use));
  if (!m) throw new Error(`no move ${a}${b}`);
  return play(s, m);
}
const can = (s: State, a: string, b: string): boolean => legal(s, true).some((x) => x.k === 'm' && x.from === sq(a) && x.to === sq(b));
const F = (fen: string, mine: string[] = [], foes: string[] = [], o: Partial<Setup> = {}): State => fromFen(fen, { fx: [fx(...mine), fx(...foes)], ...o });
/** The same, but both sides have had their first turn. */
const L = (...a: Parameters<typeof F>): State => ({ ...F(...a), tn: [1, 1] });

describe('health and damage', () => {
  test('a check deals 1', () => {
    const s = mv(F('4k3/8/8/8/8/8/8/R3K3 w - -'), 'a1', 'a8');
    expect(s.hp).toEqual([10, 9]);
  });
  test('bonuses first, then the best multiplier, then the cap of 5', () => {
    // A check along a row from 7 away: Long Range adds 2, Open File adds nothing.
    let s = mv(F('k7/8/8/8/8/8/8/4K2R w - -', ['m13', 'x22']), 'h1', 'h8');
    expect(s.hp[1]).toBe(7);
    s = mv(F('4k3/8/8/8/8/8/7R/K7 w - -', ['m13', 'x22', 'm30']), 'h2', 'e2');
    expect(s.hp[1]).toBe(6);
    const t = F('4k3/8/8/8/8/8/7R/K7 w - -', ['m13', 'x22', 'm30']);
    t.u[0] = { sac: 1 };
    expect(mv(t, 'h2', 'e2').hp[1]).toBe(5);
  });
  test('reductions come after the cap', () => {
    const t = F('4k3/8/8/8/8/8/7R/K7 w - -', ['m13', 'x22', 'm30'], ['e28']);
    t.u[0] = { sac: 1 };
    expect(mv(t, 'h2', 'e2').hp[1]).toBe(6);
  });
  test('Thick Crown stops only the first check', () => {
    let s = mv(F('4k3/8/8/8/8/8/7R/K7 w - -', [], ['m25']), 'h2', 'h8');
    expect(s.hp[1]).toBe(10);
    s = mv(s, 'e8', 'd7');
    s = mv(s, 'h8', 'h7');
    expect(s.hp[1]).toBe(9);
  });
  test('checks in a row grow with Perpetual Pressure and reset', () => {
    let s = mv(F('4k3/8/8/8/8/8/7R/K7 w - -', ['x46']), 'h2', 'h8');
    s = mv(s, 'e8', 'd7');
    s = mv(s, 'h8', 'h7');
    expect(s.hp[1]).toBe(7);
    s = mv(s, 'd7', 'd6');
    s = mv(s, 'h7', 'g7');
    s = mv(s, 'd6', 'd5');
    s = mv(s, 'g7', 'g5');
    expect(s.hp[1]).toBe(6);
  });
  test('winning by health', () => {
    const s = mv(F('4k3/8/8/8/8/8/8/R3K3 w - -', [], [], { hp: [10, 1] }), 'a1', 'a8');
    expect(s.over).toEqual({ win: 0, how: 'health' });
  });
  test('checkmate wins', () => {
    const s = mv(F('6k1/5ppp/8/8/8/8/8/R3K3 w - -'), 'a1', 'a8');
    expect(s.over).toEqual({ win: 0, how: 'checkmate' });
  });
});

describe('no draws', () => {
  test('stalemate deals 3 and skips the turn', () => {
    const s = mv(F('7k/8/5K2/8/8/8/8/6Q1 w - -'), 'g1', 'g6');
    expect(s.hp[1]).toBe(7);
    expect(s.turn).toBe(0);
    expect(s.over).toBeNull();
  });
  test('sudden death starts after 5 quiet turns, and the player wins ties with 1 health', () => {
    let s = F('4k3/8/8/8/8/8/8/4K3 w - -', [], [], { hp: [3, 3] });
    const loop = [['e1', 'd1'], ['e8', 'd8'], ['d1', 'e1'], ['d8', 'e8']] as const;
    let i = 0;
    while (!s.over && i < 200) s = mv(s, loop[i % 4]![0], loop[i++ % 4]![1]);
    expect(s.over).toEqual({ win: 0, how: 'health' });
    expect(s.hp[0]).toBe(1);
    expect(s.tn[0]).toBe(7);
  });
});

describe('castling', () => {
  test('king moves two toward the rook wherever they stand', () => {
    const t = make({ put: [{ t: 'k', side: 0, sq: sq('b1') }, { t: 'r', side: 0, sq: sq('f1') }, { t: 'k', side: 1, sq: sq('h8') }] });
    const c = legal(t).find((m) => m.k === 'm' && m.castle)!;
    const n = play(t, c);
    expect(at(n, 'd1')?.t).toBe('k');
    expect(at(n, 'c1')?.t).toBe('r');
  });
  test('Panic Room heals 2', () => {
    const t = make({ put: [{ t: 'k', side: 0, sq: sq('e1') }, { t: 'r', side: 0, sq: sq('h1') }, { t: 'k', side: 1, sq: sq('a8') }], hp: [5, 10], fx: [fx('m24'), {}] });
    expect(play(t, legal(t).find((m) => m.k === 'm' && m.castle)!).hp[0]).toBe(7);
  });
});

describe('fog', () => {
  const o: Partial<Setup> = { fog: [false, true] };
  test('hides pieces, and the first check lifts it', () => {
    const s = F('4k2n/8/8/8/8/8/P7/R3K3 w - -', [], [], o);
    expect(visible(s, 0)[sq('h8')]).toBe(0);
    expect(known(s, 0).ps.some((p) => p.side === 1)).toBe(false);
    const t = mv(mv(mv(F('4k2n/8/8/8/8/8/8/3RK3 w - -', [], [], o), 'e1', 'f1'), 'e8', 'f8'), 'd1', 'd8');
    expect(t.fog[1]).toBe(false);
    expect(t.hp[1]).toBe(9);
  });
  test('a pawn that sees the king lifts the fog without damage', () => {
    const s = mv(F('8/4k3/8/8/4P3/8/8/4K3 w - -', [], [], o), 'e4', 'e5');
    expect(s.fog[1]).toBe(true);
    const u = mv(F('8/4k3/8/4P3/8/8/8/4K3 w - -', [], [], o), 'e5', 'e6');
    expect(u.fog[1]).toBe(false);
    expect(u.hp[1]).toBe(10);
  });
  test("seeing the Puppet King doesn't lift the fog, and the fake looks real", () => {
    const s = make({
      put: [{ t: 'k', side: 0, sq: sq('a1') }, { t: 'r', side: 0, sq: sq('b1') }, { t: 'k', side: 1, sq: sq('h8') }, { t: 'k', side: 1, sq: sq('d8'), fake: true }],
      trait: ['puppet'], fog: [false, true],
    });
    expect(known(s, 0).ps.every((p) => !p.fake)).toBe(true);
    const t = mv(s, 'b1', 'd1');
    expect(t.hp[1]).toBe(10);
    expect(t.fog[1]).toBe(true);
    expect(t.ps.filter((p) => p.side === 1).length).toBe(1);
  });
  test('a piece that en passant could take is visible', () => {
    let s = F('4k3/2p5/8/3P4/8/8/8/4K3 b - -', [], [], o);
    s = mv(s, 'c7', 'c5');
    expect(visible(s, 0)[sq('c5')]).toBe(1);
  });
});

describe('special bosses', () => {
  test('Twin Kings: a check on both deals 2', () => {
    const s = make({
      put: [{ t: 'k', side: 0, sq: sq('a1') }, { t: 'n', side: 0, sq: sq('d4') }, { t: 'k', side: 1, sq: sq('c8') }, { t: 'k', side: 1, sq: sq('g8') }],
      trait: ['twins'], hp: [10, 15], max: [10, 15],
    });
    const m = legal(s).find((x) => x.k === 'm' && x.to === sq('e6'));
    expect(m).toBeTruthy();
    const c = { ...s, ...make({ put: [{ t: 'k', side: 0, sq: sq('a1') }, { t: 'n', side: 0, sq: sq('e7') }, { t: 'k', side: 1, sq: sq('c8') }, { t: 'k', side: 1, sq: sq('g8') }], trait: ['twins'] }) };
    expect(checkInfo(c, 0)!.amt).toBe(2);
  });
  test('Moth King takes the damage and flies away, even from checkmate', () => {
    const s = mv(F('6k1/5ppp/8/8/8/8/8/R3K3 w - -', [], [], { trait: ['moth'] }), 'a1', 'a8');
    expect(s.over).toEqual({ win: 0, how: 'checkmate' });
    const t = mv(F('6k1/5ppp/8/8/8/8/8/4K2Q w - -', [], [], { trait: ['moth'] }), 'h1', 'a8');
    expect(t.over).toEqual({ win: 0, how: 'checkmate' });
    const u = mv(F('6k1/5p1p/8/8/8/8/R7/4K3 w - -', [], [], { trait: ['moth'] }), 'a2', 'g2');
    expect(u.over).toBeNull();
    expect(u.hp[1]).toBe(9);
    expect(inCheck(u, 1)).toBe(false);
  });
  test('Clockwork King moves twice on his fifth turn', () => {
    const s = F('4k3/8/8/8/8/8/8/4K3 b - -', [], [], { trait: ['clockwork'] });
    s.tn = [4, 4];
    const t = mv(s, 'e8', 'e7');
    expect(t.turn).toBe(1);
    expect(mv(t, 'e7', 'e6').turn).toBe(0);
  });
  test('Blind King: the same piece twice in a row freezes it', () => {
    let s = F('4k3/8/8/8/8/8/P7/R3K3 w - -', [], [], { trait: ['blind'] });
    s = mv(mv(mv(mv(s, 'a2', 'a3'), 'e8', 'd8'), 'a3', 'a4'), 'd8', 'e8');
    expect(can(s, 'a4', 'a5')).toBe(false);
    s = mv(mv(s, 'e1', 'e2'), 'e8', 'd8');
    expect(can(s, 'a4', 'a5')).toBe(true);
  });
  test('Butcher King hurts for each capture, at most 5', () => {
    const s = F('4k3/8/8/8/8/8/q6P/4K3 b - -', [], [], { trait: ['butcher'] });
    expect(mv(s, 'a2', 'h2').hp[0]).toBe(9);
    const t = F('4k3/8/8/8/8/8/q6P/4K3 b - -', [], [], { trait: ['butcher'] });
    t.u[1] = { butcher: 5 };
    expect(mv(t, 'a2', 'h2').hp[0]).toBe(10);
  });
  test('Beggar King pawns promote two rows early and reserves arrive', () => {
    const s = F('k7/8/8/8/4p3/8/8/7K b - -', [], [], { trait: ['beggar'], reserve: 2 });
    s.tn = [1, 1];
    const t = mv(s, 'e4', 'e3', { promo: 'q' });
    expect(at(t, 'e3')?.t).toBe('q');
    expect(t.reserve).toBe(1);
  });
});

describe('cards', () => {
  const arm = (s: State, use: string): State => play(s, genArms(s, s.turn).find((m) => m.k === 'arm' && m.use === use)!);
  test('Chain Capture lets the pawn go again, once', () => {
    let s = mv(L('4k3/8/2p5/3p4/4P3/8/8/4K3 w - -', ['x2']), 'e4', 'd5');
    expect(s.turn).toBe(0);
    s = mv(s, 'd5', 'c6');
    expect(s.turn).toBe(1);
  });
  test('Tempo Thief gives a second turn that cannot check', () => {
    let s = arm(L('4k3/8/8/8/8/8/8/R3K3 w - -', ['x18']), 'x18');
    s = mv(s, 'e1', 'e2');
    expect(s.turn).toBe(0);
    expect(can(s, 'a1', 'a8')).toBe(false);
    expect(can(s, 'a1', 'a7')).toBe(true);
  });
  test('Freeze the Clock skips the enemy', () => {
    const s = mv(arm(L('4k3/8/8/8/8/8/8/R3K3 w - -', ['x47']), 'x47'), 'a1', 'a7');
    expect(s.turn).toBe(0);
  });
  test('Marching Orders moves two different pawns', () => {
    let s = mv(arm(L('4k3/8/8/8/8/8/PP6/4K3 w - -', ['m18']), 'm18'), 'a2', 'a3');
    expect(legal(s).every((m) => m.k === 'm' && m.from === sq('b2'))).toBe(true);
    s = mv(s, 'b2', 'b4');
    expect(s.turn).toBe(1);
  });
  test('nobody moves twice on their first turn, and the power is kept', () => {
    // Asked for by the owner on 2026-12-26.
    for (const c of ['m18', 'x9', 'x18', 'x47']) {
      const fen = '1n2k3/pp6/8/8/8/8/PP6/1N2K3';
      for (const [side, t] of [[0, 'w'], [1, 'b']] as const) {
        const s = F(`${fen} ${t} - -`, [c], [c]);
        expect(genArms(s, side), c).toEqual([]);
        expect(genArms({ ...s, tn: [1, 1] }, side).length, c).toBe(1);
      }
    }
    let s = mv(F('4k3/7p/2p5/3p4/4P3/8/8/4K3 w - -', ['x2']), 'e4', 'd5');
    expect([s.turn, s.bonus]).toEqual([1, null]);
    expect(s.ev!.some((e) => e.e === 'wait' && e.side === 0)).toBe(true);
    s = mv(mv(s, 'h7', 'h6'), 'd5', 'c6');
    expect(s.turn).toBe(0);
  });
  test('Hydra puts the pawn back twice', () => {
    const t = make({ put: [{ t: 'k', side: 0, sq: 0 }, { t: 'p', side: 0, sq: sq('d2') }, { t: 'k', side: 1, sq: 63 }, { t: 'r', side: 1, sq: sq('h4') }], fx: [fx('x28'), {}] });
    const u = mv(mv(t, 'd2', 'd4'), 'h4', 'd4');
    expect(at(u, 'd2')?.t).toBe('p');
    expect(u.dead.length).toBe(0);
  });
  test('Poisoned Pawn removes the capturer', () => {
    const s = mv(F('r3k3/8/8/8/8/8/P7/4K3 b - -', ['x31']), 'a8', 'a2');
    expect(at(s, 'a2')).toBeNull();
    expect(s.dead.length).toBe(2);
  });
  test('Shield Bearer bounces the first attacker', () => {
    const s = mv(F('q3k3/8/8/8/8/8/8/R3K3 b - -', ['x45']), 'a8', 'a1');
    expect(at(s, 'a1')?.t).toBe('r');
    expect(at(s, 'a8')?.t).toBe('q');
  });
  test('Second Life saves a mated king with 1 health', () => {
    const s = mv(F('4k3/1r6/8/8/8/8/r7/7K b - -', ['x12']), 'b7', 'b1');
    expect(s.over).toBeNull();
    expect(s.hp[0]).toBe(1);
    expect(inCheck(s, 0)).toBe(false);
  });
  test('Royal Marriage never runs out on the turn just played', () => {
    const s = make({
      put: [{ t: 'k', side: 0, sq: sq('e1') }, { t: 'q', side: 0, sq: sq('e2') }, { t: 'p', side: 0, sq: sq('a2') }, { t: 'k', side: 1, sq: sq('h8') }, { t: 'n', side: 1, sq: sq('g2') }],
      fx: [fx('x48'), {}],
    });
    s.u[0] = { x48: 4 };
    const t = mv(s, 'a2', 'a3');
    expect(inCheck(t, 0)).toBe(false);
  });
  test('Straight Shooter, Roadblock, Close Quarters, Skewer', () => {
    expect(can(F('4k3/8/8/8/4p3/4P3/8/4K3 w - -', ['m19']), 'e3', 'e4')).toBe(true);
    const w = F('4k3/8/8/8/8/4P3/8/4K3 w - -');
    w.walls = [sq('e4')];
    expect(can(w, 'e3', 'e4')).toBe(false);
    expect(mv(F('4k3/3p4/8/8/8/8/8/3RK3 w - -', ['m3']), 'd1', 'd7').hp[1]).toBe(9);
    let s = mv(F('3q4/8/8/3k4/8/8/8/R3K3 w - -', ['m49']), 'a1', 'd1');
    s = mv(s, 'd5', 'e5');
    s = mv(s, 'd1', 'd8');
    expect(s.hp[1]).toBe(7);
  });
  test('damage preview matches what happens, for every legal move', () => {
    const s = F('4k3/3p4/8/8/2B5/8/8/R3K2Q w - -', ['m3', 'x22', 'm11', 'x46']);
    for (const m of legal(s) as Move[]) {
      const t = play(s, m);
      const d = t.ev!.reduce((n, e) => n + (e.e === 'dmg' && e.side === 1 ? e.amt : 0), 0);
      expect(s.hp[1] - t.hp[1]).toBe(d);
    }
  });
  test('status finds a finished game at the start', () => {
    const s = F('R5k1/5ppp/8/8/8/8/8/4K3 b - -');
    status(s);
    expect(s.over?.how).toBe('checkmate');
  });
  test('the AI can bump into a queen it cannot see', () => {
    const s = F('4k3/8/8/8/8/8/3p4/2Q1K3 b - -', ['b5']);
    expect(known(s, 1).ps.some((p) => p.t === 'q')).toBe(false);
    for (let i = 0; i < 20; i++) expect(() => choose(s, { depth: 2, noise: 1, blunder: 0.5, ms: 1e9 }, i)).not.toThrow();
  });
});
