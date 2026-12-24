// How long until the game can be used on a slow phone connection. node tools/slow.mjs
import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] });
await Promise.all([['slow 3G+ (1.6 Mbit)', 1.6, 150], ['4G (9 Mbit)', 9, 60]].map(async ([n, mbit, latency]) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.setDefaultTimeout(60000);
  const d = await c.newCDPSession(p); await d.send('Network.enable'); await d.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: mbit * 125000, uploadThroughput: 60000 });
  let bytes = 0; d.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
  const t0 = Date.now(), s = () => ((Date.now() - t0) / 1000).toFixed(1) + 's', out = [];
  await p.goto('http://localhost:5180/?test', { waitUntil: 'commit' }); await p.waitForSelector('#book'); out.push('book ' + s() + ' ' + (bytes / 1e6).toFixed(1) + 'MB');
  await p.click('#book'); await p.click('#new'); await p.click('#begin'); await p.waitForSelector('#go'); out.push('map ' + s());
  await p.click('#go'); await p.waitForSelector('#fight'); await p.click('#fight'); await p.waitForFunction(() => { const v = window.__game.live(); return v?.s && !v.busy && v.s.turn === 0; }); out.push('first move ' + s() + ' ' + (bytes / 1e6).toFixed(1) + 'MB');
  console.log(n, out.join(' | '));
}));
await b.close();
