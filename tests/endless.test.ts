/** A battle must always end, even when a card takes all the damage out of every check. */
import { expect, test } from 'vitest';
import { make, sq } from '../src/engine/make';
import { legal, play } from '../src/engine/play';
import type { State } from '../src/engine/types';

const go = (s: State, a: string, b: string): State => play(s, legal(s).find((m) => m.k === 'm' && m.from === sq(a) && m.to === sq(b))!);
const start = (card: boolean): State => {
  const s = make({ put: [{ t: 'k', side: 0, sq: sq('a1') }, { t: 'r', side: 0, sq: sq('h7') }, { t: 'k', side: 1, sq: sq('e8') }, { t: 'n', side: 1, sq: sq('d8') }, { t: 'n', side: 1, sq: sq('f8') }], hp: [10, 9], max: [10, 9] });
  s.fx = [{}, card ? { x14: 1 } : {}];
  return s;
};
test('checks that do no damage no longer hold off sudden death', () => {
  let s = start(true);
  const his = s.hp[1];
  s = go(s, 'h7', 'e7');
  expect(s.ev!.some((e) => e.e === 'check')).toBe(true);
  expect(s.hp[1]).toBe(his);
  expect(s.quiet).toBe(1);
});
test('a check that hurts still does', () => {
  let s = start(false);
  s.quiet = 4;
  s = go(s, 'h7', 'e7');
  expect(s.hp[1]).toBeLessThan(9);
  expect(s.quiet).toBe(0);
});
