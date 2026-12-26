// Loses a battle on purpose and looks at "why did I lose", with pictures. node tools/lost.mjs   (BROWSER=firefox|webkit)
import * as PW from '@playwright/test';
import { mkdirSync } from 'node:fs';
const out = '.tools/shots/lost'; mkdirSync(out, { recursive: true });
const kind = process.env.BROWSER ?? 'chromium';
const b = await PW[kind].launch(kind === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {});
await Promise.all([['phone', 390, 844, true], ['small', 360, 640, true], ['side', 844, 390, true], ['laptop', 1366, 768, false]].map(async ([name, w, h, touch], i) => {
  const bad = []; const no = (t) => bad.push(t); let info = '';
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, ...(kind === 'firefox' ? {} : { isMobile: touch }) })).newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => no(e.message));
  const shot = (t) => p.screenshot({ path: `${out}/${i + 1}-${kind}-${name}-${t}.jpg`, type: 'jpeg', quality: 80 });
  try {
    await p.goto('http://localhost:5180/?test'); await p.click('#book'); await p.click('#new'); await p.click('#begin'); await p.click('#go'); await p.waitForSelector('#fight'); await p.waitForTimeout(500); await p.click('#fight');
    await p.waitForFunction(() => window.__game.live()?.legal?.length);
    // Three health left, and careless moves with everything but the king.
    await p.evaluate(() => { const v = window.__game.live(); v.s = { ...v.s, hp: [3, 12], max: [10, 12] }; v.run.state = v.s; v.run.tale = { s: v.s, ms: [] }; });
    for (let t = 0; t < 150 && !(await p.locator('.sheet.over').count()); t++) {
      await p.evaluate(() => { const v = window.__game.live(); if (v && !v.busy && v.s.turn === 0 && !v.s.over && v.legal.length) { const l = v.legal.filter((m) => m.k === 'm'); v.go(l[(v.s.tn[0] * 7) % l.length] ?? v.legal[0]); } });
      await p.waitForTimeout(250);
    }
    await p.waitForSelector('.sheet.over.lost', { timeout: 5000 });
    const t0 = Date.now(); await p.waitForFunction(() => !/Looking back/.test(document.querySelector('.why').textContent), null, { timeout: 20000 }); info = `looked back in ${Date.now() - t0} ms: ` + await p.innerText('.why'); await shot('1-defeat');
    if (await p.locator('#showwhy').count()) {
      await p.click('#showwhy'); const n = await p.locator('.acts [id^="look"]').count(); if (n < 3) no('steps ' + n);
      for (let k = 0; k < n; k++) { await p.click('#look' + k); await p.waitForTimeout(150); info += ' / ' + await p.innerText('.msg'); await shot(`${k + 2}-look`); }
      if (await p.evaluate(() => window.__game.game.run.phase) !== 'battle') no('ended early');
      const cut = await p.evaluate(() => { const r = document.querySelector('#continue').getBoundingClientRect(); return r.bottom > innerHeight || r.right > innerWidth; }); if (cut) no('Continue is cut off');
      // A reload in the middle of looking back gives the same page again.
      if (name === 'phone') { await p.reload(); await p.click('#book'); await p.waitForSelector('.sheet.over.lost'); await p.waitForFunction(() => !document.querySelector('#showwhy')?.disabled); }
    }
    await p.click('#continue'); await p.waitForSelector('.lost.page, .end.page');
  } catch (e) { no(String(e).split('\n')[0]); await shot('error').catch(() => {}); }
  console.log(kind, name, bad.length ? 'PROBLEM ' + bad.join(' | ') : 'fine', '|', info.replace(/\n/g, ' '));
}));
await b.close();
