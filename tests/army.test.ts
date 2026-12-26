/** "Your upgrades": what the player is told about their own army. */
import { describe, expect, test } from 'vitest';
import { blank } from '../src/engine/play';
import type { Piece } from '../src/engine/types';
import { pieceNotes, sortArmy } from '../src/ui/words';

const p = (o: Partial<Piece>): Piece => ({ ...blank(1, 0, 'p', 0), ...o });

describe('your own army page', () => {
  test('every piece is listed exactly once, in the right group', () => {
    const list = [p({ t: 'k' }), p({ t: 'r', ups: ['ram'] }), p({ lent: true }), p({ t: 'n', lent: true, ups: ['steady'] }), p({ fr: 2 }), p({ u: { named: 1 } }), p({})];
    const r = sortArmy(list);
    expect(r.special).toEqual([list[1], list[3], list[4], list[5]]);
    expect(r.lent).toEqual([list[2]]);
    expect(r.plain).toEqual([list[0], list[6]]);
  });
  test('changes from cards and freezing are told, and an ordinary piece has none', () => {
    expect(pieceNotes(p({}))).toEqual([]);
    expect(pieceNotes(p({ fr: 1 }))).toEqual(['Can’t move for 1 more turn.']);
    expect(pieceNotes(p({ u: { arch: 1, brave: 1 }, burn: true, lent: true })).length).toBe(4);
  });
  test('a used-up mark is not told, and the enemy’s lent and named marks stay secret', () => {
    expect(pieceNotes(p({ u: { named: 0, brave: 0 } }))).toEqual([]);
    expect(pieceNotes(p({ side: 1, lent: true, u: { named: 1 } }))).toEqual([]);
  });
});
