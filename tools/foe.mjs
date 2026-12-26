// Tries the enemy page and tapping enemy pieces, with pictures. node tools/foe.mjs   (BROWSER=firefox|webkit)
import * as PW from '@playwright/test';
import { mkdirSync } from 'node:fs';
const out = '.tools/shots/foe'; mkdirSync(out, { recursive: true });
const kind = process.env.BROWSER ?? 'chromium';
const b = await PW[kind].launch(kind === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {});
await Promise.all([['phone', 390, 844, true], ['small', 360, 640, true], ['side', 844, 390, true], ['laptop', 1366, 768, false]].map(async ([name, w, h, touch]) => {
  const bad = []; const no = (t) => bad.push(t);
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, ...(kind === 'firefox' ? {} : { isMobile: touch }) })).newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => no(e.message));
  const shot = (t) => p.screenshot({ path: `${out}/${kind}-${name}-${t}.jpg`, type: 'jpeg', quality: 80 });
  const tap = async (q) => { const a = await p.evaluate((x) => window.__game.live().b.screen(x), q); if (touch) await p.touchscreen.tap(a.x, a.y); else await p.mouse.click(a.x, a.y); await p.waitForTimeout(150); };
  const ready = () => p.waitForFunction(() => { const v = window.__game.live(); return v?.legal?.length && !v.busy && v.s.turn === 0; });
  const see = () => p.evaluate(() => { const v = window.__game.live(); return { peek: v.peek, sel: v.sel, msg: v.el.msg.textContent }; });
  try {
    await p.goto('http://localhost:5180/?test'); await p.click('#book'); await p.click('#new'); await p.click('#begin'); await p.waitForSelector('#go');
    await p.evaluate(() => { const r = window.__game.game.run; r.battle = 3; window.__game.route(); }); await p.click('#go');
    await p.waitForSelector('#foebtn'); await p.waitForTimeout(900); await shot('1-setup'); await p.click('#foebtn'); await shot('2-setup-page');
    if (!/Unknown until the fight/.test(await p.innerText('.foepage'))) no('setup page gives the army away'); await p.click('#foeback');
    // The player's own page, before the fight.
    const wide = () => p.evaluate(() => { const s = document.querySelector('.sheet'); return s.scrollWidth > s.clientWidth + 1; });
    await p.evaluate(() => { const r = window.__game.game.run; r.army.find((u) => u.t === 'r').ups = ['ram', 'sidedoor']; r.active = [{ id: 'e24', left: 2 }]; r.buffs = ['b15']; window.__game.route(); }); await p.waitForSelector('#mybtn'); await p.waitForTimeout(500);
    await p.click('#mybtn'); await shot('2b-my-setup'); const mine = await p.innerText('.foepage'); for (const t of ['Battering Ram', 'Side Door', 'Quick Learner', '2 battles left', 'No upgrades:']) if (!mine.includes(t)) no('my setup page lacks ' + t); if (await wide()) no('my page too wide');
    await p.locator('.foerow .btn').first().click(); if (await p.locator('.back').count()) no('my page stays open'); await shot('2c-my-shown');
    await p.click('#fight'); await p.waitForTimeout(300); if (await p.locator('#fight').count()) await p.click('#fight');
    await ready();
    // A knight with Steady Step in the open, and a second upgraded piece.
    const q = await p.evaluate(() => { const v = window.__game.live(), s = structuredClone({ ...v.s, ev: null }); s.fog = [false, false]; const N = s.N; const n = s.ps.find((x) => x.side === 1 && x.t !== 'k'); const to = [...Array(N).keys()].map((x) => N * 3 + x).filter((x) => x % N > 0 && x % N < N - 1).find((x) => !s.b[x] && !s.walls.includes(x)); s.b[n.sq] = null; n.sq = to; n.t = n.base = 'n'; n.ups = ['steady']; s.b[to] = n; s.b = s.b.map((x, i) => s.ps.find((y) => y.sq === i) ?? null);
      const o = s.ps.find((x) => x.side === 1 && x.t === 'p') ?? s.ps.find((x) => x.side === 1 && x !== n && x.t !== 'k'); if (o) o.ups = o.t === 'p' ? ['martyr', 'stoneskin', 'quickfeet'] : ['steady']; v.s = s; v.run.state = s; v.run.foe.mods = ['e32', 'm12', 'x1']; v.settle(); return { n: to, id: n.id, o: o?.sq, oid: o?.id, me: v.legal.find((m) => m.k === 'm').id, my: v.legal.find((m) => m.k === 'm').from, turns: s.tn[0] }; });
    await tap(q.n); let v = await see(); if (v.peek !== q.id || !/Steady Step/.test(v.msg)) no('tap on knight: ' + JSON.stringify(v)); if (await p.locator('.peektip').count()) no('tip covers the note'); await shot('3-knight');
    if (q.o !== undefined) { await tap(q.o); v = await see(); if (v.peek !== q.oid) no('second piece ' + JSON.stringify(v)); await shot('4-three-upgrades'); await tap(q.o); v = await see(); if (v.peek || /Enemy/.test(v.msg)) no('second tap should clear'); }
    await tap(q.n); await p.click('.msg .btn'); if (!/Steady Step/.test(await p.innerText('.sheet'))) no('Read more'); await p.keyboard.press('Escape');
    await tap(q.my); v = await see(); if (v.peek || v.sel !== q.me) no('own piece after looking ' + JSON.stringify(v));
    await p.click('#foebtn'); await p.waitForTimeout(250); await shot('5-page'); const over = await p.evaluate(() => { const s = document.querySelector('.sheet'); return s.scrollWidth > s.clientWidth + 1; }); if (over) no('page too wide');
    await p.keyboard.press('Escape'); await p.click('#mybtn'); await p.waitForTimeout(250); await shot('6-my-page'); if (!/Battering Ram/.test(await p.innerText('.foepage'))) no('my page in the fight'); if (/Steady Step|Martyr/.test(await p.innerText('.foepage'))) no('enemy upgrades on my page'); if (await wide()) no('my page too wide in the fight');
    await p.locator('.foerow .btn').first().click(); v = await see(); if (await p.locator('.back').count() || (!v.sel && !/no legal move|can’t help/.test(v.msg))) no('Show me, mine ' + JSON.stringify(v)); await p.click('#foebtn');
    await p.locator('.foerow .btn').first().click(); v = await see(); if (!v.peek || await p.locator('.back').count()) no('Show me ' + JSON.stringify(v));
    await tap(q.my); const to = await p.evaluate((id) => window.__game.live().legal.find((m) => m.k === 'm' && m.id === id).to, q.me); await tap(to); await p.waitForTimeout(600);
    if (await p.evaluate(() => window.__game.live().s.tn[0]) <= q.turns) no('could not move afterwards');
  } catch (e) { no(String(e).split('\n')[0]); await shot('error').catch(() => {}); }
  console.log(kind, name, bad.length ? bad.join(' | ') : 'fine');
}));
await b.close();
