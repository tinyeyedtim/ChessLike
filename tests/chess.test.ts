import { expect, test } from 'vitest';
import { fromFen } from '../src/engine/make';
import { legal, play } from '../src/engine/play';
import type { State } from '../src/engine/types';

function perft(s: State, d: number): number {
  const ms = legal(s, true);
  if (d === 1) return ms.length;
  let n = 0;
  // Plenty of health, so damage never ends a line early.
  for (const m of ms) n += perft(play(s, m, true), d - 1);
  return n;
}
const hp = { hp: [999, 999] as [number, number], max: [999, 999] as [number, number] };
test.each([
  ['start', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', [20, 400, 8902]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', [48, 2039]],
  ['endgame', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812, 43238]],
  ['promotions', 'n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - -', [24, 496, 9483]],
  ['tricky', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', [6, 264, 9467]],
])('move counts match published chess numbers: %s', (_, fen, want) => {
  want.forEach((n, i) => expect(perft(fromFen(fen, hp), i + 1)).toBe(n));
});
