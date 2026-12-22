/** Plays full runs by computer. RUNS, SHARD, DIFF and DEPTH come from the environment. */
import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { botRun } from '../src/sim/bot';
import { newMeta } from '../src/run/run';

const e = process.env;
export function batch(k: number): void {
  test('runs ' + k, { timeout: 1e9 }, () => {
    const until = Date.now() + +(e.SECS ?? 50) * 1000;
    let seed = k * 1_000_003 + +(e.SEED ?? 0);
    while (Date.now() < until) {
      seed++;
      const meta = newMeta();
      try {
        const { res } = botRun(meta, seed, { level: { depth: +(e.DEPTH ?? 2), noise: 0.05, blunder: +(e.SLIP ?? 0), ms: 1e9 }, nodes: 1500, enemyNodes: 1500 }, +(e.DIFF ?? 1));
        appendFileSync('.tools/runs.jsonl', JSON.stringify({ seed, ...res }) + '\n');
      } catch (x) {
        appendFileSync('.tools/runs.jsonl', JSON.stringify({ seed, error: String(x) }) + '\n');
      }
    }
  });
}
