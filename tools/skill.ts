/** Enemy skill alone: equal armies, no cards, against one fixed opponent. Shows whether levels really play better. */
import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { aiLevel } from '../src/data/tuning';
import { choose } from '../src/engine/ai';
import { play } from '../src/engine/play';
import { fromFen } from '../src/engine/make';
const at = [[1, 1], [5, 1], [10, 1], [10, 4], [10, 7], [10, 10]] as const;
export const skill = (k: number): void => test('skill ' + k, { timeout: 1e9 }, () => {
  const until = Date.now() + +(process.env.SECS ?? 50) * 1000;
  const me = { depth: 1.5, noise: 0.3, blunder: 0.15, ms: 1e9 };
  for (let g = 0; Date.now() < until; g++) for (const diff of [0, 1]) for (const [battle, run] of at) {
    const lv = { ...aiLevel(battle, run, diff), ms: 1e9 };
    const seed = k * 100003 + g;
    let s = fromFen(`rnbqk3/pppp4/8/8/8/8/PPPP4/RNBQK3 ${g % 2 ? 'b' : 'w'} - -`, { hp: [8, 8], max: [8, 8], seed });
    for (let j = 0; !s.over && j < 400; j++) s = play(s, choose(s, s.turn === 0 ? me : lv, seed * 31 + j, 3000));
    appendFileSync('.tools/tmp/skill.jsonl', JSON.stringify([diff, run, battle, s.over?.win === 1 ? 1 : 0]) + '\n');
  }
});
