/** Copycat, copying every card it can copy, through a whole battle. */
import { expect, test } from 'vitest';
import { CARDS } from '../src/data/cards';
import { choose } from '../src/engine/ai';
import { problems } from '../src/engine/check';
import { play } from '../src/engine/play';
import { Rng } from '../src/engine/rng';
import { activeIds, beginBattle, endBattle, newMeta, playCard, whyNot } from '../src/run/run';
import { runWith } from './alone';

const fast = { depth: 1, noise: 0.5, blunder: 0.1, ms: 1e9 };
const can = CARDS.filter((c) => c.kind !== 'now' && c.last !== 'use' && c.tier !== 'legendary' && c.id !== 'x41' && c.id !== 'x42');
test.each(can.map((c) => [c.id, c.name] as const))('Copycat copies %s %s', (id) => {
  const run = runWith(id, 9, false);
  const meta = newMeta();
  run.active = [];
  run.lastCard = id;
  run.hand = ['x41'];
  expect(whyNot(run, 0, 'setup')).toBe('');
  playCard(run, meta, 0);
  expect(activeIds(run)).toEqual([id]);
  beginBattle(run);
  let s = run.state!;
  const r = new Rng(3);
  for (let n = 0; !s.over && n < 900; n++) {
    s = play(s, choose(s, fast, r.int(1e9), 800));
    expect(problems(s)).toEqual([]);
  }
  expect(s.over).toBeTruthy();
  // Count it as a win, because after a loss the run is over and nothing runs out.
  run.state = { ...s, over: { win: 0, how: 'health' }, hp: [Math.max(1, s.hp[0]), s.hp[1]] };
  endBattle(run, meta);
  const last = CARDS.find((c) => c.id === id)!.last;
  // It runs out when the copied card would.
  expect(run.active.length).toBe(last === 1 ? 0 : 1);
});
