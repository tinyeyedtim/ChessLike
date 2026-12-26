/** Results go to .tools/pace.txt. When is a whole army trained? Wins whole games without playing them. SIM=pace npx vitest run */
import { appendFileSync } from 'node:fs';
import { test } from 'vitest';
import { T } from '../src/data/tuning';
import { Rng } from '../src/engine/rng';
import { advance, buyPiece, buyUp, endBattle, isTrained, newMeta, newRun, openSetup, saveCost, settleCaptured, takeBossPiece, takeFreeCard, takeUpgrade, upCount } from '../src/run/run';

const life = (seed: number, buy: number, lose: number): [number, number] => {
  let steps = 0; const meta = newMeta(); const r = new Rng(seed); let full = 999, end = 0;
  for (let leg = 1; leg <= 10; leg++) {
    const run = newRun(meta, { diff: 0, army: 'start', keep: meta.carry?.army.map((u) => u.id), buff: null, seed: seed * 100 + leg });
    while (run.phase !== 'won') {
      if (++steps > 3000) throw new Error("stuck in " + run.phase + " run " + leg + " battle " + run.battle + " " + JSON.stringify(run.reward));
      if (run.phase === 'map') {
        if (full === 999 && run.army.length === 16 && upCount(run) === 80) full = leg * 10 + run.battle - 1;
        if (leg === 10 && run.battle === 2) end = upCount(run);
        openSetup(run);
        // Only the result matters here, so the board is never set up. That is what makes this quick.
        const u = r.chance(lose) ? r.pick(run.army.filter((x) => x.t !== 'k')) : null;
        run.state = { N: 8, over: { win: 0, how: 'health' }, hp: [10, 0], tn: [9, 9], u: [{}, {}], ps: [], dead: u ? [{ side: 0, own: u.id, t: u.t, base: u.t, ups: u.ups }] : [] } as never;
        endBattle(run, meta);
      } else if (run.phase === 'captured') { const u = run.reward!.captured[0]!; settleCaptured(run, meta, u, run.money >= saveCost(run, u) && r.chance(0.5)); }
      else if (run.phase === 'bosspiece') takeBossPiece(run, run.army.length < run.room ? 0 : null);
      else if (run.phase === 'upgrade') { const i = run.reward!.offers.findIndex((o) => !isTrained(run, o.unit)); takeUpgrade(run, meta, i < 0 ? null : i); }
      else if (run.phase === 'card') takeFreeCard(run, meta, null);
      else if (run.phase === 'shop') { if (r.chance(buy)) buyUp(run, 0); if (run.army.length < run.room) buyPiece(run, 0); advance(run, meta); }
    }
  }
  return [full, end];
};
const name = (f: number): string => (f === 999 ? 'never' : `run ${Math.floor(f / 10)} battle ${(f % 10) + 1}`);
test('pace', { timeout: 1e9 }, () => {
  for (const c of [+(process.env.C ?? 0)]) {
    T.catchUp = [c, c];
    for (const [n, buy, lose] of [['buys every visit, loses none', 1, 0], ['buys every visit, loses some', 1, 0.3], ['buys half the time, loses some', 0.5, 0.3], ['never buys, loses some', 0, 0.3]] as const) {
      const l = Array.from({ length: +(process.env.LIVES ?? 100) }, (_, i) => life(i + 1, buy, lose)); const f = l.map((x) => x[0]).sort((a, b) => a - b);
      appendFileSync('.tools/pace.txt', `catch-up ${c} | ${n} | first ${name(f[0]!)} | middle ${name(f[50]!)} | full by run 10 battle 2: ${Math.round((100 * f.filter((x) => x <= 101).length) / 100)}% | then has ${(l.reduce((a, x) => a + x[1], 0) / 100).toFixed(0)} of 80\n`);
    }
  }
});
