// Pictures of the color picker, the bright outline, the shop and the collection. node tools/colors.mjs <name> <w> <h> [touch]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [name, w, h, touch = ''] = process.argv.slice(2), out = `.tools/shots/${name}`;
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] });
const p = await (await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1 })).newPage();
p.setDefaultTimeout(6000);
const bad = []; p.on('pageerror', (e) => bad.push(e.message));
let n = 0; const shot = async (t) => { await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.jpg`, type: 'jpeg', quality: 78 }); };
await p.goto('http://localhost:5180/?test');
await p.evaluate(() => { window.__game.game.meta.sets = ['twins', 'moth', 'puppet']; window.__game.game.meta.cards = ['e1', 'e9', 'm3', 'm34', 'x6', 'x36', 'l1', 'l3']; });
await p.click('#book'); await p.locator('.btn', { hasText: 'Your chess set' }).click(); await shot('sets');
for (const [part, i] of [['cloth', 3], ['trim', 2], ['body', 5]]) { await p.locator(`[aria-label="${part} color ${i}"]`).click(); await p.waitForTimeout(500); }
await p.locator('#mylook').scrollIntoViewIfNeeded(); await shot('own-colors');
await p.locator('.choice', { hasText: 'Moth' }).click(); await p.waitForTimeout(500); await p.locator('.paints').last().scrollIntoViewIfNeeded(); await shot('moth-colors');
await p.locator('.choice', { hasText: 'First Set' }).click(); await p.waitForTimeout(400);
await p.evaluate(() => { const i = document.querySelector('[aria-label="Any body color"]'); i.value = '#4a4453'; i.dispatchEvent(new Event('change')); }); await p.waitForTimeout(400);
await p.evaluate(() => { const i = document.querySelector('[aria-label="Any cloth color"]'); i.value = '#4b2f63'; i.dispatchEvent(new Event('change')); }); await shot('dark-colors');
await p.locator('.btn', { hasText: 'Back' }).click(); await p.locator('.btn', { hasText: 'Collection' }).click(); await shot('collection');
await p.locator('.btn', { hasText: 'Back' }).click(); await p.click('#new'); await p.click('#begin'); await p.click('#go'); await p.waitForSelector('#fight'); await p.waitForTimeout(800); await p.click('#fight'); await p.waitForTimeout(1200); await shot('outline');
await p.evaluate(() => { const v = window.__game.live(); v.s = { ...v.s, over: { win: 0, how: 'health' } }; v.run.state = v.s; v.run.battle = 9; void v.finish(); });
await p.click('#continue'); await p.waitForTimeout(400); await p.click('#skip'); await p.click('#nocard'); await p.waitForSelector('#leave'); await shot('shop');
console.log(name, n, 'problems', bad.length, bad.slice(0, 3).join(' | ')); await b.close();
