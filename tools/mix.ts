/** Random sets of 5 cards mixed with upgrades, buffs, bosses and difficulties. */
import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { CARDS } from '../src/data/cards';
import { BOSSES, BUFFS } from '../src/data/foes';
import { pickUpgrade } from '../src/run/battle';
import { playBattle } from '../src/sim/bot';
import { Rng } from '../src/engine/rng';
import type { PT } from '../src/engine/types';
import { beginBattle, endBattle, maxHp, newMeta, newRun, openSetup } from '../src/run/run';

const list = CARDS.filter((c) => c.kind !== 'now' && c.id !== 'x41');
/** Up to n upgrades, copies included. */
const some = (r: Rng, t: PT, n: number): string[] => {
  const ups: string[] = [];
  for (let i = 0; i < n; i++) { const x = pickUpgrade(r, t, ups, 10); if (x) ups.push(x.id); }
  return ups;
};
const lv = { depth: 1, noise: 0.6, blunder: 0.1, ms: 1e9 };
export function mix(k: number, sets?: (i: number) => string[] | null): void {
  test('mix ' + k, { timeout: 1e9 }, () => {
    const until = Date.now() + +(process.env.SECS ?? 40) * 1000;
    let n = 0;
    for (let i = 0; Date.now() < until; i++) {
      const seed = k * 10_000_019 + i + +(process.env.SEED ?? 0);
      const r = new Rng(seed);
      const cards = sets ? sets(i) : r.shuffle(list).slice(0, 5).map((c) => c.id);
      if (!cards) break;
      const diff = 1;
      const run = newRun(newMeta(), { diff, army: 'start', buff: null, seed });
      if (!sets) {
        run.leg = 1 + r.int(10);
        run.buffs = r.shuffle(BUFFS.map((b) => b.id)).slice(0, r.int(10));
      }
      const size = 3 + r.int(13);
      const ts = r.shuffle(['p', 'n', 'b', 'r', 'q', 'p', 'p', 'n', 'b', 'r', 'p', 'p', 'p', 'p', 'p'] as PT[]).slice(0, size);
      run.army = (['k', ...ts] as PT[]).map((t, j) => ({ id: j + 1, t, ups: r.chance(0.5) ? some(r, t, 1 + r.int(5)) : [] }));
      run.nid = 100;
      run.hp = maxHp(run);
      run.battle = 1 + r.int(10);
      if (r.chance(0.4)) run.battle = 10;
      else if (r.chance(0.4)) run.battle = r.pick([4, 7]);
      run.boss = r.pick(BOSSES).id;
      const mine = !sets || i % 2 === 0;
      try {
        openSetup(run);
        if (mine) run.active = cards.map((id) => ({ id, left: null }));
        else {
          run.foe!.queue = cards.filter((c) => CARDS.find((x) => x.id === c)!.boss);
          run.foe!.kind = 'normal';
        }
        beginBattle(run);
        run.state = playBattle(run.state!, { level: lv, nodes: 300, enemyNodes: 300, enemy: () => lv, maxTurns: 1500 }, run.battle, r);
        const how = run.state.over!;
        const turns = run.state.tn[0];
        endBattle(run, newMeta());
        n++;
        if (sets) appendFileSync(`.tools/mix-${k}.jsonl`, JSON.stringify([cards, mine, how.win, how.how, turns]) + '\n');
      } catch (e) {
        appendFileSync('.tools/mix-errors.txt', `${seed} ${cards} foe=${run.foe?.who}/${run.foe?.trait} mods=${run.foe?.mods} buffs=${run.buffs} N=${run.N} ${e instanceof Error ? e.stack!.split('\n').slice(0, 4).join(' | ') : e}\n`);
      }
    }
    appendFileSync(".tools/mix-counts.txt", `${k} ${n}\n`);
  });
}
