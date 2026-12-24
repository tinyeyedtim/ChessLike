// On mobile data nothing big may download until the player says yes in Settings.
import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.setDefaultTimeout(12000);
await p.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { type: 'cellular' } }));
const songs = () => p.evaluate(async () => (await (await caches.open('art')).keys()).length);
await p.goto('http://localhost:5180/'); await p.click('#book'); await p.waitForTimeout(9000); const a = await songs(); await p.waitForTimeout(3000); const c = await songs();
await p.locator('.mitem', { hasText: 'Settings' }).click(); await p.locator('#offline').scrollIntoViewIfNeeded(); await p.screenshot({ path: '.tools/shots/mobiledata.jpg', type: 'jpeg', quality: 80 });
await p.locator('#offline button').click(); await p.waitForTimeout(3000);
console.log('kept while waiting', a, c, '(must be equal), after saying yes', await songs(), '|', await p.locator('#offline').innerText()); await b.close();
