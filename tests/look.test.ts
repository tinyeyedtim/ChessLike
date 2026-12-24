/** Tapping an enemy piece: what the player is told about it. */
import { describe, expect, test } from 'vitest';
import { reach } from '../src/engine/look';
import { fromFen, make, sq } from '../src/engine/make';
import { known, visible } from '../src/engine/play';
import type { State } from '../src/engine/types';

const at = (s: State, n: string): number => s.b[sq(n)]!.id;
const by = (s: State, n: string): Record<string, string> => Object.fromEntries(reach(s, at(s, n)).map((r) => [r.sq, r.by]));
const give = (s: State, n: string, ...ups: string[]): State => {
  s.b[sq(n)]!.ups = ups;
  return s;
};

describe('what an enemy piece can do', () => {
  test('a plain knight has eight plain jumps', () => {
    const r = reach(fromFen('4k3/8/8/3n4/8/8/8/4K3 w - -'), at(fromFen('4k3/8/8/3n4/8/8/8/4K3 w - -'), 'd5'));
    expect(r.length).toBe(8);
    expect(r.every((x) => x.by === '' && x.kind === 'move' && !x.once)).toBe(true);
  });
  test('Steady Step shows its four extra squares and names the upgrade', () => {
    const r = by(give(fromFen('4k3/8/8/3n4/8/8/8/4K3 w - -'), 'd5', 'steady'), 'd5');
    expect(Object.keys(r).length).toBe(12);
    for (const n of ['d4', 'd6', 'c5', 'e5']) expect(r[sq(n)]).toBe('steady');
    expect(r[sq('e3')]).toBe('');
  });
  test('two upgrades are told apart, and an extra capture is a capture', () => {
    const s = give(fromFen('4k3/8/8/3n4/3P4/8/8/4K3 w - -'), 'd5', 'hooves', 'longlegs', 'steady');
    const r = by(s, 'd5');
    expect(r[sq('d4')]).toBe('steady');
    expect(r[sq('e2')]).toBe('longlegs');
    expect(reach(s, at(s, 'd5')).find((x) => x.sq === sq('d4'))?.kind).toBe('take');
  });
  test('a card that changes movement is named, and a used-up one is gone', () => {
    const s = fromFen('4k3/8/8/3n4/8/8/8/4K3 w - -');
    s.fx = [{}, { e32: 1 }];
    const r = reach(s, at(s, 'd5')).find((x) => x.sq === sq('d4'));
    expect(r).toMatchObject({ by: 'e32', once: true });
    s.u = [{}, { e32: 1 }];
    expect(reach(s, at(s, 'd5')).length).toBe(8);
  });
  test('Archbishop jumps are special', () => {
    const s = fromFen('4k3/8/8/3b4/8/8/8/4K3 w - -');
    s.b[sq('d5')]!.u = { arch: 1 };
    expect(by(s, 'd5')[sq('e3')]).toBe('arch');
    expect(by(s, 'd5')[sq('e4')]).toBe('');
  });
  test('a pawn shows where it could capture', () => {
    const s = fromFen('4k3/8/8/3p4/4P3/8/8/4K3 w - -');
    const r = Object.fromEntries(reach(s, at(s, 'd5')).map((x) => [x.sq, x.kind]));
    expect(r).toEqual({ [sq('d4')]: 'move', [sq('e4')]: 'take', [sq('c4')]: 'guard' });
  });
  test('frozen and pinned pieces show no moves they cannot make', () => {
    const s = fromFen('4k3/4n3/8/8/8/8/4R3/4K3 w - -');
    expect(reach(s, at(s, 'e7'))).toEqual([]);
    const f = fromFen('4k3/8/8/3p4/8/8/8/4K3 w - -');
    f.b[sq('d5')]!.fr = 1;
    expect(reach(f, at(f, 'd5'))).toEqual([]);
  });
});

describe('fog stays fair', () => {
  const put = (hidden: boolean) => [
    { t: 'k' as const, side: 0 as const, sq: sq('e1') }, { t: 'k' as const, side: 1 as const, sq: sq('h8') }, { t: 'r' as const, side: 1 as const, sq: sq('a4') },
    ...(hidden ? [{ t: 'n' as const, side: 1 as const, sq: sq('a7') }] : []),
  ];
  test('a hidden piece shows nothing, and never changes what a visible one shows', () => {
    const [w, o] = [make({ put: put(true), fog: [false, true] }), make({ put: put(false), fog: [false, true] })];
    expect(visible(w, 0)[sq('a7')]).toBe(0);
    expect(known(w, 0).ps.some((p) => p.sq === sq('a7'))).toBe(false);
    expect(reach(w, at(w, 'a7'))).toEqual([]);
    expect(reach(w, at(w, 'a4'))).toEqual(reach(o, at(o, 'a4')));
    expect(reach(w, at(w, 'a4')).some((r) => r.sq === sq('a8'))).toBe(true);
  });
  test('looking changes nothing in the game', () => {
    const s = make({ put: put(true), fog: [false, true] });
    const was = JSON.stringify(s);
    reach(s, at(s, 'a4'));
    expect(JSON.stringify(s)).toBe(was);
  });
});
