/** Capturing in passing lands beside the captured piece. Nothing else may appear on that square. */
import { expect, test } from 'vitest';
import { problems } from '../src/engine/check';
import { fromFen, sq } from '../src/engine/make';
import { legal, play } from '../src/engine/play';

test('a queen that vanishes never comes back under the pawn that took her in passing', () => {
  // The square nearest the middle of her back row is the one the pawn lands on.
  for (const [pawn, queen, to] of [['e7', 'd7', 'd8'], ['d7', 'e7', 'e8']] as const) {
    const s = fromFen('8/8/8/8/8/k7/8/7K w - -'.replace('8/8', pawn === 'e7' ? '8/3qP3' : '8/3Pq3'));
    const q = s.b[sq(queen)]!;
    q.ups = ['vanish'];
    s.fx = [{ m20: 1 }, {}];
    s.last = [0, q.id];
    const m = legal(s).find((x) => x.k === 'm' && x.from === sq(pawn) && x.to === sq(to) && x.cap === sq(queen))!;
    expect(m).toBeTruthy();
    const n = play(s, m);
    expect(problems(n)).toEqual([]);
    expect(n.b[sq(to)]?.side).toBe(0);
    expect(n.ps.some((p) => p.id === q.id && p.sq !== sq(to))).toBe(true);
  }
});
