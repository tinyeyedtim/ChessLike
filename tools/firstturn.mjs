// The Double Jump button is gray on turn 1 and works on turn 2. node tools/firstturn.mjs (BROWSER=firefox|webkit)
import * as PW from '@playwright/test';
import { mkdirSync } from 'node:fs';
const kind = process.env.BROWSER ?? 'chromium';
mkdirSync('.tools/shots/first', { recursive: true });
const b = await PW[kind].launch(kind === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {});
await Promise.all([[390, 780], [667, 330], [1280, 800]].map(async ([w, h]) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(), bad = [];
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => bad.push(e.message));
  try {
    await p.goto('http://localhost:5180/?test');
    await p.evaluate(() => localStorage.setItem('chesslike.v1.settings', JSON.stringify({ fast: true, taught: true }))); await p.reload();
    await p.click('#book'); await p.click('#new'); await p.click('#begin'); await p.waitForSelector('#go');
    await p.evaluate(() => { const g = window.__game, r = g.game.run; r.army = [...'kppprn'].map((t, i) => ({ id: i + 1, t, ups: t === 'n' ? ['djump'] : [] })); r.nid = 20; g.route(); });
    await p.click('#go'); await p.waitForSelector('#fight'); await p.waitForTimeout(700); await p.click('#fight');
    const mine = () => p.waitForFunction(() => { const v = window.__game.live(); return v?.s && !v.busy && v.s.turn === 0; });
    await mine(); await p.waitForTimeout(500);
    const text = await p.innerText('.ability.later');
    if (!/from turn 2/.test(text)) bad.push('button says ' + text);
    await p.screenshot({ path: `.tools/shots/first/${kind}-${w}.jpg`, type: 'jpeg', quality: 80 });
    await p.click('.ability.later');
    const why = await p.waitForFunction(() => document.body.innerText.includes('Nobody can move twice'), null, { timeout: 3000 }).catch(() => null);
    await p.screenshot({ path: `.tools/shots/first/${kind}-${w}-tapped.jpg`, type: 'jpeg', quality: 80 });
    if (!why) bad.push('no reason given: ' + await p.evaluate(() => [...document.querySelectorAll('.msg')].map((x) => x.textContent + '/' + getComputedStyle(x).display).join(';')));
    if (await p.evaluate(() => !!window.__game.live().s.u[0]['arm:jump'])) bad.push('it switched on');
    await p.evaluate(() => { const v = window.__game.live(); void v.go(v.legal.find((m) => m.k === 'm' && v.s.b[m.from].t === 'p')); });
    await p.waitForFunction(() => window.__game.live().s.tn[0] === 1); await mine(); await p.waitForTimeout(400);
    if (await p.locator('.ability.later').count()) bad.push('still gray on turn 2');
    await p.locator('.ability', { hasText: 'Double jump' }).click();
    if (!await p.evaluate(() => !!window.__game.live().s.u[0]['arm:jump'])) bad.push('does not switch on in turn 2');
  } catch (e) { bad.push(String(e).slice(0, 200)); }
  console.log(kind, w, 'problems', bad.length, bad.join(' | '));
}));
await b.close();
