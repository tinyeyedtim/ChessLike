// Pictures of the reward pages with a big, fully trained army. node tools/rewards.mjs <name> <w> <h> [touch] (BROWSER=firefox|webkit)
import * as PW from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [name, w, h, touch = ''] = process.argv.slice(2);
const kind = process.env.BROWSER ?? 'chromium', out = `.tools/shots/${name}`;
mkdirSync(out, { recursive: true });
const b = await PW[kind].launch(kind === 'chromium' ? { channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--mute-audio'] } : {});
const c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: !!touch, ...(kind === 'firefox' ? {} : { isMobile: !!touch }), deviceScaleFactor: touch ? 2 : 1 });
const p = await c.newPage(), bad = [];
p.on('pageerror', (e) => bad.push(e.stack?.slice(0, 300)));
let n = 0;
const shot = (t) => p.waitForTimeout(500).then(() => p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.jpg`, type: 'jpeg', quality: 70 }));
const wide = async (t) => { const o = await p.evaluate(() => { const m = document.querySelector('.page') ?? document.body; return m.scrollWidth - m.clientWidth; }); if (o > 1) bad.push(`${t} is ${o}px too wide`); };
await p.goto('http://localhost:5180/?test');
await p.evaluate(() => localStorage.setItem('chesslike.v1.settings', JSON.stringify({ fast: true, taught: true })));
await p.reload();
await p.click('#book'); await p.waitForSelector('#new'); await p.waitForTimeout(700); await p.click('#new'); await p.waitForSelector('#begin'); await p.click('#begin'); await p.waitForSelector('#go');
await shot('map'); await wide('map');
/** Puts a big army in place, then wins the given battle. */
const win = async (battle, leg, full) => {
  await p.evaluate(([battle, leg, full]) => { const g = window.__game, r = g.game.run; r.leg = leg; r.battle = battle; r.phase = 'map'; r.reward = r.shop = r.foe = r.place = r.state = null; r.money = 40; r.room = 16;
    const U = { k: ['stout', 'stout', 'stout', 'brave', 'battlecry'], q: ['fury', 'fury', 'regal', 'vanish', 'encore'], r: ['ram', 'ram', 'siege', 'cannon', 'rolling'], b: ['heart', 'ricochet', 'sniper', 'sniper', 'pilgrim'], n: ['trample', 'trample', 'trample', 'djump', 'hooves'], p: ['lunge', 'loyal', 'grudge', 'stoneskin', 'martyr'] };
    if (leg > 1) r.army = [...'kqqrrrbbbnnnpppp'].map((t, i) => ({ id: i + 1, t, ups: full ? U[t] : U[t].slice(0, 3) })); r.nid = 50; g.route(); }, [battle, leg, full]);
  await p.click('#go'); await p.waitForSelector('#fight'); await p.waitForTimeout(900); if (battle === 8) await shot('setup'); await p.click('#fight');
  await p.waitForFunction(() => window.__game.live()?.s?.turn === 0 && !window.__game.live().busy, null, { timeout: 20000 });
  if (battle === 8) await shot('battle');
  await p.evaluate(() => { const v = window.__game.live(); const kill = v.s.ps.find((x) => x.side === 1 && x.t === 'n'); v.s = { ...v.s, over: { win: 0, how: 'health' }, dead: kill ? [kill] : [], ps: v.s.ps.filter((x) => x !== kill) }; const m = v.legal.find((x) => x.k === 'm'); void v.go(m); });
  await p.waitForSelector('#continue', { timeout: 15000 }); await p.click('#continue'); await p.waitForTimeout(400);
};
const phase = () => p.evaluate(() => window.__game.game.run.phase);
try {
  await win(2, 1, false); await shot('upgrade'); await wide('upgrade'); await p.locator('.offer').first().click(); await p.waitForTimeout(300); if (await phase() !== 'map') bad.push('upgrade did not end: ' + await phase());
  await win(8, 9, true); await shot('upgrade-full'); await wide('upgrade-full'); await p.click('#other'); await p.locator('.offer').first().click(); await shot('forget'); await p.locator('[data-drop]').first().click(); await p.waitForTimeout(300); if (await phase() !== 'map') bad.push('swap did not end: ' + await phase());
  await win(3, 1, false); await shot('shop'); await wide('shop'); await p.locator('#freecards .card').first().click(); await p.click('#takecard'); await p.waitForTimeout(300); if (await p.locator('#freecards').count()) bad.push('free card is still there');
  await p.locator('.offer').first().click(); await p.waitForTimeout(400); if (await p.locator('[data-drop]').count()) await p.locator('[data-drop]').first().click(); await p.waitForTimeout(300); if (await p.locator('.offer.sold').count() !== 1) bad.push('upgrade was not sold'); await p.evaluate(() => document.querySelector('.offers')?.scrollIntoView()); await shot('shop-bought'); await p.click('#leave');
  await win(4, 9, false); await shot('spoils'); await wide('spoils'); await p.locator('.page .unit').first().click(); await p.waitForTimeout(200); if (await p.locator('#take[disabled]').count()) await p.locator('.page .units').last().locator('.unit').last().click(); await shot('spoils-room'); await p.click('#take'); await shot('learns'); await p.click('#skip');
  await win(10, 5, false); await shot('boss'); await wide('boss'); for (let i = 0; i < 8 && await phase() === 'upgrade'; i++) { await p.locator('.offer').first().click(); await p.waitForTimeout(200); if (await p.locator('[data-drop]').count()) await p.locator('[data-drop]').first().click(); await p.waitForTimeout(250); } if (await phase() !== 'won') bad.push('boss rewards did not end: ' + await phase());
} catch (e) { bad.push(String(e).slice(0, 300)); await shot('stuck'); }
console.log(name, 'pictures', n, 'problems', bad.length, bad.join(' | '));
await b.close();
