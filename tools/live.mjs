// Opens the real website, starts a battle, and in Chromium also reloads it with the internet off. node tools/live.mjs
import { chromium, firefox, webkit } from '@playwright/test';
const url = 'https://tinyeyedtim.github.io/ChessLike/';
await Promise.all([['chromium', chromium], ['firefox', firefox], ['webkit', webkit]].map(async ([n, k]) => {
  const b = await k.launch(n === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {});
  try {
    const c = await b.newContext({ viewport: n === 'webkit' ? { width: 390, height: 844 } : { width: 1366, height: 768 } }), p = await c.newPage(); p.setDefaultTimeout(20000);
    const bad = []; p.on('pageerror', (e) => bad.push(e.message)); p.on('response', (r) => r.status() >= 400 && bad.push(r.status() + ' ' + r.url()));
    const start = async () => { await p.click('#book'); await p.click('#new'); if (await p.locator('#learn').waitFor({ timeout: 2500 }).then(() => 1, () => 0)) await p.locator('.btn', { hasText: 'find out' }).click(); await p.click('#begin'); await p.click('#go'); await p.waitForTimeout(800); await p.click('#fight'); await p.waitForSelector('.battle .calm'); await p.waitForTimeout(1200); };
    const t = Date.now(); await p.goto(url); await p.waitForSelector('#book'); const book = Date.now() - t; await start();
    await p.screenshot({ path: `.tools/shots/live-${n}.jpg`, type: 'jpeg', quality: 75 });
    let off = '';
    if (n === 'chromium') {
      const total = await p.evaluate(async () => (await (await fetch('./files.json')).json()).length); let have = 0;
      while (Date.now() - t < 75000 && have < total) { await p.waitForTimeout(2000); have = await p.evaluate(async () => (await (await caches.open('art')).keys()).length + (await (await caches.open('music')).keys()).length); }
      await c.setOffline(true); await p.reload(); await p.click('#book'); await p.waitForSelector('.battle'); off = `| kept ${have} of ${total}, offline reload works`;
    }
    console.log(n, 'book after', book, 'ms, battle opens', off, '| problems', bad.length, bad.slice(0, 3).join(' ; '));
  } catch (e) { console.log(n, 'FAILED', String(e).split('\n')[0]); } finally { await b.close(); }
}));
