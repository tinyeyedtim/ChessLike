// Loads the game once, cuts the internet and plays on. Then puts out a "new version" and looks for the notice.
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
const b = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] });
const c = await b.newContext({ viewport: { width: 900, height: 700 } }), p = await c.newPage(); p.setDefaultTimeout(8000);
const bad = []; p.on('pageerror', (e) => bad.push(e.message));
const t0 = Date.now(), at = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';
await p.goto('http://localhost:5180/');
const total = await p.evaluate(async () => (await (await fetch('./files.json')).json()).length);
let have = 0; while (Date.now() - t0 < 70000 && have < total) { await p.waitForTimeout(2000); have = await p.evaluate(async () => (await (await caches.open('art')).keys()).length + (await (await caches.open('music')).keys()).length); }
console.log(at(), 'kept', have, 'of', total);
await c.setOffline(true); await p.reload();
await p.click('#book'); await p.click('#new'); await p.locator('.btn', { hasText: 'find out' }).click(); await p.click('#begin'); await p.click('#go'); await p.waitForSelector('#fight'); await p.waitForTimeout(700); await p.click('#fight'); await p.waitForTimeout(900);
const broken = await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).length);
await p.screenshot({ path: '.tools/shots/offline.jpg', type: 'jpeg', quality: 75 });
console.log(at(), 'offline battle open', !!(await p.locator('.battle .calm').count()), 'broken pictures', broken);
await c.setOffline(false); await p.goto('http://localhost:5180/'); await p.waitForTimeout(500);
const sw = readFileSync('dist/sw.js', 'utf8');
try { writeFileSync('dist/sw.js', sw + '\n// next version'); await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update()); await p.waitForSelector('#update'); console.log(at(), 'notice shown'); await p.screenshot({ path: '.tools/shots/update.jpg', type: 'jpeg', quality: 75 }); await Promise.all([p.waitForNavigation(), p.locator('#update .gold').click()]); console.log(at(), 'updated and reloaded'); } finally { writeFileSync('dist/sw.js', sw); }
console.log('problems', bad.length, bad.slice(0, 3).join(' | ')); await b.close();
