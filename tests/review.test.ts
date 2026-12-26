/** "Why did I lose": looking back at a battle. */
import { describe, expect, test } from 'vitest';
import { choose } from '../src/engine/ai';
import { fromFen, make, sq } from '../src/engine/make';
import { known, legal, play } from '../src/engine/play';
import { positions, review, type Tale } from '../src/engine/review';
import type { Move, State } from '../src/engine/types';
import { endWords, turnWords } from '../src/ui/words';

const LV = { depth: 2, noise: 0, blunder: 1, slip: 5000, ms: 1e9 };
const mv = (s: State, a: string, b: string): Move => legal(s).find((m) => m.k === 'm' && m.from === sq(a) && m.to === sq(b))!;
const tale = (s: State, ...l: [string, string][]): Tale => {
  const ms: Move[] = [];
  let at = s;
  for (const [a, b] of l) {
    const m = mv(at, a, b);
    ms.push(m);
    at = play(at, m);
  }
  return { s, ms };
};

describe('looking back at a lost battle', () => {
  test('finds the move that gave the queen away, and says what it cost', () => {
    const t = tale(fromFen('3rk3/8/8/8/8/8/P7/1Q2K3 w - -'), ['a2', 'a3'], ['e8', 'e7'], ['b1', 'd3'], ['d8', 'd3'], ['a3', 'a4']);
    const v = review(t, LV);
    expect(v.turn).toMatchObject({ at: 2, turn: 2, lost: ['q'] });
    const w = turnWords(v.turn!, 8);
    expect(w.did).toBe('You moved your queen to d3. This is where it turned.');
    expect(w.then).toContain('you lost your queen');
  });
  test('a missed checkmate is named as a win', () => {
    const v = review(tale(fromFen('6k1/5ppp/8/8/8/8/8/R3K3 w - -'), ['a1', 'a2']), LV);
    expect(v.turn?.wins).toBe(true);
    expect(turnWords(v.turn!, 8).better).toBe('Your rook to a8 would have won the battle.');
  });
  test('good play has no turning point', () => {
    let s = fromFen('4k3/pppp4/8/8/8/8/PPPP4/4K3 w - -');
    const t: Tale = { s, ms: [] };
    for (let i = 0; i < 6; i++) {
      const m = choose(s, { ...LV, blunder: 0 }, 1);
      t.ms.push(m);
      s = play(s, m);
    }
    expect(review(t, LV).turn).toBeNull();
  });
  test('playing the moves again gives the very same battle, and health adds up', () => {
    let s = make({ put: [{ t: 'k', side: 0, sq: sq('e1') }, { t: 'p', side: 0, sq: sq('a2') }, { t: 'k', side: 1, sq: sq('e8') }, { t: 'q', side: 1, sq: sq('d8') }, { t: 'r', side: 1, sq: sq('h8') }], hp: [4, 5], max: [10, 5] });
    const t: Tale = { s, ms: [] };
    while (!s.over) {
      const m = choose(s, { ...LV, blunder: 0 }, 3, 1500);
      t.ms.push(m);
      s = play(s, m);
    }
    expect(positions(t).at(-1)).toEqual(s);
    const v = review(t, LV, 3000);
    const h = v.hurt;
    if (!s.ev!.some((e) => e.e === 'heal')) expect(h.check + h.sudden + h.stale + h.other).toBeGreaterThanOrEqual(4 - s.hp[0]);
    expect(endWords(v)).toMatch(/health/);
  });
  test('it never names a better capture of something fog hid', () => {
    const s = make({ put: [{ t: 'k', side: 0, sq: sq('e1') }, { t: 'p', side: 0, sq: sq('a2') }, { t: 'n', side: 0, sq: sq('b1') }, { t: 'k', side: 1, sq: sq('h8') }, { t: 'q', side: 1, sq: sq('g7') }], fog: [false, true] });
    expect(known(s, 0).ps.some((p) => p.t === 'q')).toBe(false);
    for (const m of legal(s)) expect(review({ s, ms: [m] }, LV).turn?.better.takes ?? null).toBeNull();
  });
});
