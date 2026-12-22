import { expect, test } from 'vitest';
import { CARDS } from '../src/data/cards';
import { problems } from '../src/engine/check';
import { choose, type Level } from '../src/engine/ai';
import { play } from '../src/engine/play';
import { Rng } from '../src/engine/rng';
import type { PT } from '../src/engine/types';
import { beginBattle, endBattle, newMeta, newRun, openSetup, type Run } from '../src/run/run';

const fast: Level = { depth: 1, noise: 0.5, blunder: 0.1, ms: 1e9 };
const ARMY: PT[] = ['k', 'p', 'p', 'p', 'p', 'n', 'b', 'b', 'r', 'r', 'q', 'n'];

export function runWith(card: string, seed: number, foe: boolean): Run {
  const run = newRun(newMeta(), { diff: 0, army: 'start', buff: null, seed });
  run.army = ARMY.map((t, i) => ({ id: i + 1, t, ups: [] }));
  run.nid = 99;
  run.battle = 11;
  openSetup(run);
  if (foe) {
    run.foe!.units = ARMY.slice(1);
    run.foe!.kind = 'normal';
    run.foe!.queue = [card];
  } else run.active = [{ id: card, left: null }];
  return run;
}
export const lasting = CARDS.filter((c) => c.kind !== 'now');

export function aloneTests(tier: string): void {
  test.each(lasting.filter((c) => c.tier === tier).map((c) => [c.id, c.name, c.boss] as const))('%s %s can be played without breaking a battle', (id, _name, boss) => {
  for (const foe of boss ? [false, true] : [false]) {
    for (let seed = 1; seed <= 3; seed++) {
      const run = runWith(id, seed * 77, foe);
      beginBattle(run);
      let s = run.state!;
      expect(problems(s)).toEqual([]);
      const r = new Rng(seed);
      let n = 0;
      while (!s.over && n++ < 900) {
        s = play(s, choose(s, fast, r.int(1e9), 1500));
        const bad = problems(s);
        if (bad.length) throw new Error(`${id} seed ${seed} foe ${foe}: ${bad.join('; ')}`);
      }
      expect(s.over).toBeTruthy();
      run.state = s;
      endBattle(run, newMeta());
    }
  }
});
}
