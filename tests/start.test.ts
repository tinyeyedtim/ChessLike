import { expect, test } from 'vitest';
import { problems } from '../src/engine/check';
import { startBattle } from '../src/run/battle';
import { lasting, runWith } from './alone';

test('nobody ever starts in check', () => {
  for (let i = 0; i < 300; i++) {
    const run = runWith(lasting[i % lasting.length]!.id, i + 1, i % 2 === 0);
    const { state } = startBattle(run, run.foe!);
    expect(problems(state)).toEqual([]);
    expect(state.dead.length).toBe(0);
  }
});
