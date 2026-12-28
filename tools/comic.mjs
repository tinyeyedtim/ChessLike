// Photographs the comic moments for every boss and underboss. node tools/comic.mjs <a|b|c> [phone|pc]   (needs tools/serve.mjs)
import * as PW from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [part = 'a', size = 'phone'] = process.argv.slice(2);
const B = ['blind', 'tide', 'twins', 'clockwork', 'moth', 'beggar', 'butcher', 'winter', 'puppet', 'mirror'], U = ['gatekeeper', 'sergeant', 'horselord', 'deacon', 'mason', 'avenger', 'trapper', 'pikeman', 'tower', 'runaway', 'squatter', 'gambler'];
const jobs = { a: B.slice(0, 5), b: B.slice(5), c: U.slice(0, 6), d: U.slice(6) }[part];
const out = `.tools/shots/comic-${part}-${size}`; mkdirSync(out, { recursive: true });
const kind = process.env.BROWSER ?? 'chromium', b = await PW[kind].launch(kind === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {});
const p = await b.newPage({ viewport: size === 'phone' ? { width: 390, height: 844 } : { width: 1366, height: 768 } }), bad = [];
p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text())); p.on('response', (r) => r.status() > 399 && bad.push(r.status() + ' ' + r.url()));
await p.goto('http://localhost:5180/?test'); await p.click('#book'); await p.click('#new'); await p.click('#begin'); await p.waitForSelector('#go');
let n = 0; const shot = (t) => p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.jpg`, type: 'jpeg', quality: 75 });
for (const id of jobs) {
  const boss = B.includes(id);
  await p.evaluate(([id, boss]) => { const g = window.__game, r = g.game.run; r.phase = 'map'; r.state = null; r.foe = null; r.battle = boss ? 10 : 4; r.leg = 1; if (boss) { r.boss = id; r.bossKnown = true; } else r.unders[0] = id; r.army = ['k', 'q', 'r', 'b', 'n', 'p', 'p', 'p'].map((t, i) => ({ id: i + 1, t, ups: [] })); g.route(); }, [id, boss]);
  await p.click('#go'); await p.waitForSelector('#fight'); await p.waitForTimeout(300); await p.click('#fight'); await p.waitForSelector('.splash'); await p.waitForTimeout(1700); await shot(id + '-splash');
  await p.click('.splash'); await p.waitForFunction(() => !document.querySelector('.splash')); await p.waitForTimeout(500);
  const fog = await p.evaluate(() => window.__game.live().s.fog[1]);
  if (boss || jobs.indexOf(id) < 2) await shot(id + (fog ? '-hidden' : '-battle'));
  if (fog) { await p.evaluate(() => { const v = window.__game.live(); v.s = { ...v.s, fog: [v.s.fog[0], false] }; void v.reveal(v.s).then(() => v.settle()); }); await p.waitForTimeout(1300); if (boss) await shot(id + '-flood'); await p.waitForTimeout(boss ? 2100 : 900); await shot(id + '-found'); }
  else { await p.evaluate((id) => { const v = window.__game.live(); void v.big(0, 4, v.s); }, id); await p.waitForTimeout(450); await shot(id + '-eyes'); }
}
console.log(part, size, 'pictures', n, 'problems', bad.length, bad.slice(0, 4).join(' ; ')); await b.close();
