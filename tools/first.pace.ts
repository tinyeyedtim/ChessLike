/** How long a late battle takes to set up. Results go to .tools/first.txt. SIM=pace npx vitest run tools/first.pace.ts */
import { writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { beginBattle, newRun, openSetup } from '../src/run/run';
import { metaAt } from './runs';
test('first', { timeout: 1e9 }, () => {
  const ms: number[] = [];
  for (let i = 0; i < 60; i++) {
    const run = newRun(metaAt(7 + (i % 4), i + 1), { diff: 1, army: 'start', keep: Array.from({ length: 16 }, (_, k) => k + 1), buff: null, seed: i + 1 });
    run.battle = 1 + (i % 10); openSetup(run); const t = performance.now(); beginBattle(run); ms.push(performance.now() - t);
  }
  ms.sort((a, b) => a - b); writeFileSync('.tools/first.txt', `ms: middle ${ms[30]!.toFixed(0)}, 9 in 10 below ${ms[54]!.toFixed(0)}, most ${ms[59]!.toFixed(0)}\n`);
});
