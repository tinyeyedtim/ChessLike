/** Plays whole Squire games against a weak enemy, to see what armies turn into by run 10. K=<worker> TUNE='{}' SIM=car npx vitest run, then node tools/career.mjs */
import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { ARMIES, T } from '../src/data/tuning';
import { botRun } from '../src/sim/bot';
import { newMeta } from '../src/run/run';
if (process.env.START) (ARMIES[0] as { pieces: string[] }).pieces = [...process.env.START]; Object.assign(T, JSON.parse(process.env.TUNE ?? '{}'));
test('career', { timeout: 1e9 }, () => {
  const until = Date.now() + 50000; let seed = +(process.env.K ?? 1) * 777001;
  while (Date.now() < until) {
    const meta = newMeta();
    for (let i = 0; i < 60 && meta.streak < 10 && Date.now() < until + 15000; i++) {
      const leg = meta.streak + 1;
      const { run, res } = botRun(meta, ++seed, { level: { depth: 1, noise: 0.05, blunder: 0, ms: 1e9 }, nodes: 400, enemyNodes: 150, enemy: () => ({ depth: 1, noise: 3, blunder: 1, slip: 9, ms: 1e9 }) } as any, 0);
      const f = res.foe!;
      appendFileSync('.tools/career.jsonl', JSON.stringify({ leg, won: res.won, me: run.army.map((u) => [u.t, u.ups]), foe: f.units.map((t, i) => [t, f.ups[i]]), mods: f.mods, N: run.N, act: f.act, ups: res.ups, b2: res.bought2, left: res.left, res: { gap: res.gap }, b: run.battle }) + '\n');
      if (meta.streak === 0) break;
    }
  }
});
