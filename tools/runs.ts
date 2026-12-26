/** Plays full runs by computer. RUNS, SHARD, DIFF, DEPTH, LEG (which run, 1 to 10) and OUT come from the environment. */
import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { BUFFS } from '../src/data/foes';
import { ARMIES, T } from '../src/data/tuning';
import { pickUpgrade } from '../src/run/battle';
import { Rng } from '../src/engine/rng';
import type { PT } from '../src/engine/types';
import { botRun } from '../src/sim/bot';
import { newMeta, type Meta } from '../src/run/run';

const e = process.env;
/** TUNE tries other numbers without editing the game, for example TUNE='{"winHeal":3}'. */
if (e.START) (ARMIES[0] as { pieces: string[] }).pieces = [...e.START];
if (e.TUNE) Object.assign(T, JSON.parse(e.TUNE));
/** A save as it might look after winning `leg - 1` runs: a mixed army, a few upgrades each, one buff per win. */
export function metaAt(leg: number, seed: number): Meta {
  const meta = newMeta();
  if (leg <= 1) return meta;
  const r = new Rng(seed ^ 0x77aa);
  meta.streak = leg - 1;
  meta.order = r.shuffle(['beggar', 'twins', 'puppet', 'moth', 'clockwork', 'butcher', 'blind', 'winter', 'tide']).concat('mirror');
  const order: PT[] = ['r', 'p', 'p', 'n', 'b', 'p', 'r', 'p', 'n', 'p', 'b', 'p', 'q', 'p', 'p'];
  const army = (['k', ...order.slice(0, Math.min(T.armyMax, T.armyStart + 2 * (leg - 1)) - 1)] as PT[]).map((t, i) => {
    return { id: i + 1, t, ups: [] as string[] };
  });
  // As many upgrades as the plan says an army should have by now.
  for (let left = T.upGoal[leg - 2]!, k = 0; left > 0 && k < 999; k++) {
    const u = r.pick(army);
    const x = u.ups.length < T.upLimit[leg - 2]! ? pickUpgrade(r, u.t, u.ups, leg - 1) : undefined;
    if (x) { u.ups.push(x.id); left--; }
  }
  meta.carry = { army, hand: [], money: 10, buffs: r.shuffle(BUFFS.map((b) => b.id)).slice(0, leg - 1), diff: +(e.DIFF ?? 1) };
  return meta;
}
export function batch(k: number): void {
  test('runs ' + k, { timeout: 1e9 }, () => {
    const until = Date.now() + +(e.SECS ?? 50) * 1000;
    const out = e.OUT ?? '.tools/runs.jsonl';
    let seed = k * 1_000_003 + +(e.SEED ?? 0);
    while (Date.now() < until) {
      seed++;
      try {
        const { res } = botRun(metaAt(+(e.LEG ?? 1), seed), seed, { level: { depth: +(e.DEPTH ?? 2), noise: 0.05, blunder: +(e.SLIP ?? 0), ms: 1e9 }, nodes: +(e.BOT ?? 1500), enemyNodes: +(e.NODES ?? 1500) }, +(e.DIFF ?? 1));
        appendFileSync(out, JSON.stringify({ seed, ...res }) + '\n');
      } catch (x) {
        appendFileSync(out, JSON.stringify({ seed, error: String(x) }) + '\n');
      }
    }
  });
}
