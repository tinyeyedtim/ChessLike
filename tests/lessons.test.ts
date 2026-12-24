import { describe, expect, test } from 'vitest';
import { LESSONS } from '../src/data/lessons';
import { inCheck, kings } from '../src/engine/moves';
import { known, legal, play } from '../src/engine/play';
import { lessonRun } from '../src/run/run';

describe('the lesson for new players', () => {
  LESSONS.forEach((l, i) => test(l.title, () => {
    const s = lessonRun(i + 1).state!;
    expect([inCheck(s, 0), inCheck(s, 1), s.turn]).toEqual([false, false, 0]);
    const after = legal(s).map((m) => play(s, m));
    // What the text asks for can be done on the first move.
    if (i === 1) expect(after.some((n) => n.over?.win === 0 && n.over.how === 'checkmate')).toBe(true);
    else expect(after.some((n) => n.hp[1] === l.hp - 1 && !n.over)).toBe(true);
    if (l.fog) {
      expect(kings(known(s, 0), 1).length).toBe(0);
      expect(after.some((n) => n.hp[1] < l.hp && !n.fog[1])).toBe(true);
    }
  }));
});
