// Closes and reopens the page in the middle of a fight. Opening the book must lead straight back to the same position.
import { chromium, firefox, webkit } from '@playwright/test';
await Promise.all([['chromium', chromium], ['firefox', firefox], ['webkit', webkit]].map(async ([n, k]) => {
  const b = await k.launch(n === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {}), p = await b.newPage({ viewport: { width: 1200, height: 800 } }); p.setDefaultTimeout(12000);
  const ready = () => p.waitForFunction(() => { const v = window.__game.live(); return v?.s && !v.busy && v.s.turn === 0; });
  const pos = () => p.evaluate(() => { const s = window.__game.live().s; return JSON.stringify([s.ps.map((x) => [x.id, x.sq, x.side]), s.hp, s.tn, s.turn]); });
  await p.goto('http://localhost:5180/?test'); await p.click('#book'); await p.click('#new'); await p.click('#begin'); await p.click('#go'); await p.waitForTimeout(600); await p.click('#fight'); await ready();
  const m = await p.evaluate(() => { const v = window.__game.live(), x = v.legal.find((y) => y.k === 'm'); return [v.b.screen(x.from), v.b.screen(x.to)]; });
  for (const q of m) { await p.mouse.click(q.x, q.y); await p.waitForTimeout(150); }
  await p.waitForTimeout(400); await ready(); const a = await pos();
  await p.reload(); await p.click('#book'); await p.waitForTimeout(1500);
await ready();
  console.log(n, 'same position after reload:', a === (await pos()), 'turn', JSON.parse(a)[2]); await b.close();
}));
