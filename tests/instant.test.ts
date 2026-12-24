/** Every pair of instant cards, played one after the other in a shop, followed by the next battle. */
import { expect, test } from 'vitest';
import { CARD, CARDS } from '../src/data/cards';
import { armyLimit, armySize, beginBattle, endBattle, maxHp, newMeta, newRun, openSetup, playCard, Run, takeFreeCard, takeUpgrade, whyNot, type Meta } from '../src/run/run';
import type { PT } from '../src/engine/types';

const now = CARDS.filter((c) => c.kind === 'now').map((c) => c.id);
const ARMY: PT[] = ['k', 'p', 'p', 'p', 'p', 'p', 'p', 'n', 'b', 'r'];
function shopRun(hand: string[]): { run: Run; meta: Meta } {
  const meta = newMeta();
  const run = newRun(meta, { diff: 1, army: 'start', buff: null, seed: 4 });
  run.battle = 2;
  openSetup(run);
  beginBattle(run);
  run.state = { ...run.state!, over: { win: 0, how: 'health' } };
  endBattle(run, meta);
  takeUpgrade(run, meta, null, null);
  takeFreeCard(run, meta, null);
  expect(run.phase).toBe('shop');
  run.army = ARMY.map((t, i) => ({ id: 100 + i, t, ups: [] }));
  run.nid = 200;
  run.room = ARMY.length;
  run.hand = hand;
  run.money = 10;
  return { run, meta };
}
const sound = (run: Run, why: string): void => {
  expect(Number.isInteger(run.money) && run.money >= 0, why + ' money ' + run.money).toBe(true);
  expect(run.army.filter((u) => u.t === 'k').length, why).toBe(1);
  expect(armySize(run), why).toBeLessThanOrEqual(armyLimit(run));
  expect(new Set(run.army.map((u) => u.id)).size, why).toBe(run.army.length);
  expect(run.hp >= 1 && run.hp <= maxHp(run), why).toBe(true);
  expect(run.hand.every((id) => !!CARD[id]), why).toBe(true);
};
test.each(now)('%s works with every other instant card', (a) => {
  for (const b of now) {
    const why = `${CARD[a]!.name} then ${CARD[b]!.name}`;
    const { run: r0, meta } = shopRun(b === a ? [a, 'e1', a] : [a, b, 'e1']);
    // Saving and loading in between must not change anything.
    let run = r0;
    for (const id of [a, b]) {
      const i = run.hand.indexOf(id);
      if (i < 0 || whyNot(run, i, 'shop')) continue;
      playCard(run, meta, i);
      sound(run, why);
      run = Run.load(JSON.parse(JSON.stringify(run)));
    }
    run.battle = 3;
    run.phase = 'map';
    openSetup(run);
    beginBattle(run);
    run.state = { ...run.state!, over: { win: 0, how: 'health' } };
    endBattle(run, meta);
    sound(run, why + ', after a battle');
  }
});
