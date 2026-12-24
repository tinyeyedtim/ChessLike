/** The enemy must feel like a chess opponent from the first battle on. */
import { describe, expect, test } from 'vitest';
import { aiLevel } from '../src/data/tuning';
import { choose } from '../src/engine/ai';
import { fromFen, sq } from '../src/engine/make';
import { play } from '../src/engine/play';
import type { State } from '../src/engine/types';

const levels = [0, 1].flatMap((diff) => [1, 3, 5, 7, 10].map((battle) => ({ ...aiLevel(battle, 1, diff), ms: 1e9 })));
const each = (fen: string, tries: number, f: (s: State, n: State) => void): void => {
  for (const lv of levels)
    for (let i = 0; i < tries; i++) {
      const s = fromFen(fen);
      f(s, play(s, choose(s, lv, i * 7919 + 3, 1500)));
    }
};

describe('the enemy plays chess', () => {
  test('always takes an open checkmate, at every level', () => {
    each('r5k1/8/8/8/8/8/5PPP/6K1 b - -', 25, (_, n) => expect(n.over).toEqual({ win: 1, how: 'checkmate' }));
  });
  test('always takes a free rook or knight, at every level', () => {
    each('4k3/8/2n5/8/1R6/8/8/6K1 b - -', 25, (_, n) => expect(n.b[sq('b4')]?.side).toBe(1));
    each('4k3/3b4/8/8/6N1/8/8/K7 b - -', 25, (_, n) => expect(n.b[sq('g4')]?.side).toBe(1));
  });
  test('a king, rook and pawn beat a lone king, even from far behind in health', { timeout: 120000 }, () => {
    let won = 0;
    let turns = 0;
    const lv = { ...aiLevel(1, 1, 1), ms: 1e9 };
    const me = { depth: 2, noise: 0.05, blunder: 0, ms: 1e9 };
    for (let i = 0; i < 30; i++) {
      let s = fromFen('r3k3/3p4/8/8/8/8/8/4K3 w - -', { hp: [10, 4], max: [10, 4], seed: i + 1 });
      for (let j = 0; !s.over && j < 400; j++) s = play(s, choose(s, s.turn === 0 ? me : lv, i * 997 + j, 1500));
      if (s.over?.win === 1) won++;
      turns += s.tn[0];
    }
    console.log('beats a lone king', won, 'of 30, turns', turns / 30);
    expect(won).toBeGreaterThanOrEqual(24);
  });
});

describe('the enemy gets better as you go', () => {
  test.each([['Squire', 0], ['King', 1]] as const)('on %s, every battle and every run is a step up', (_name, diff) => {
    const better = (a: ReturnType<typeof aiLevel>, b: ReturnType<typeof aiLevel>): boolean => b.depth > a.depth && b.blunder < a.blunder && b.noise < a.noise;
    for (let run = 1; run <= 10; run++)
      for (let battle = 1; battle <= 10; battle++) {
        const now = aiLevel(battle, run, diff);
        if (battle < 10) expect(better(now, aiLevel(battle + 1, run, diff)), `run ${run} battle ${battle}`).toBe(true);
        if (run < 10) expect(better(now, aiLevel(battle, run + 1, diff)), `battle ${battle} run ${run}`).toBe(true);
      }
  });
  test('a King enemy is always better than a Squire enemy', () => {
    for (let run = 1; run <= 10; run++) for (let battle = 1; battle <= 10; battle++) {
      const [s, k] = [aiLevel(battle, run, 0), aiLevel(battle, run, 1)];
      expect(k.blunder < s.blunder && k.noise < s.noise && k.depth >= s.depth).toBe(true);
    }
  });
});
