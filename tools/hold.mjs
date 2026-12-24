// Holds a finger or the mouse on pieces, closes the page that opens, and checks the game still answers.
// node tools/hold.mjs   (BROWSER=firefox|webkit)
import * as PW from '@playwright/test';
const kind = process.env.BROWSER ?? 'chromium';
const b = await PW[kind].launch(kind === 'chromium' ? { channel: 'chromium', args: ['--mute-audio'] } : {});
let bad = 0;
const ways = kind === 'chromium' ? ['mouse', 'right', 'touch', 'lost'] : ['mouse', 'right'];
await Promise.all(ways.map(async (way) => { for (const side of [1, 0]) for (const close of ['x', 'outside', 'escape']) {
  const touch = way === 'touch' || way === 'lost'; // lost: the browser never reports that the finger lifted
  const c = await b.newContext({ viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 }, hasTouch: touch, ...(touch ? { isMobile: true } : {}) });
  const p = await c.newPage(); p.setDefaultTimeout(6000);
  const err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto(process.env.URL ?? 'http://localhost:5180/?test'); await p.click('#book'); await p.click('#lesson');
  await p.waitForFunction(() => { const v = window.__game.live(); return v?.s && v.legal?.length && !v.busy; });
  const cdp = touch ? await c.newCDPSession(p) : null;
  const at = (q) => p.evaluate((x) => window.__game.live().b.screen(x), q);
  const press = async (x, y, ms) => {
    if (touch) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { const o = { button: way === 'right' && ms > 100 ? 'right' : 'left' }; await p.mouse.move(x, y); await p.mouse.down(o); await p.waitForTimeout(ms); await p.mouse.up(o); }
  };
  const info = await p.evaluate((s) => { const v = window.__game.live(); const m = v.legal.find((x) => x.k === 'm' && x.cap < 0); return { sq: v.s.ps.find((x) => x.side === s).sq, from: m.from, to: m.to, id: m.id }; }, side);
  for (let i = 0; i < 2; i++) {
    const a = await at(info.sq);
    if (way === 'lost' && !i) await p.evaluate(() => { window.__eat ??= (e) => e.stopImmediatePropagation(); for (const n of ['pointerup', 'lostpointercapture']) window.addEventListener(n, window.__eat, true); });
    // Phones also send a right-click for a long press.
    if (touch) setTimeout(() => p.evaluate(([x, y]) => document.elementFromPoint(x, y).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y })), [a.x, a.y]).catch(() => {}), 550);
    await press(a.x, a.y, 800); await p.waitForTimeout(200);
    if (way === 'lost' && !i) await p.evaluate(() => { for (const n of ['pointerup', 'lostpointercapture']) window.removeEventListener(n, window.__eat, true); });
    const open = await p.locator('.back').count();
    if (open !== 1) { bad++; console.log(way, side, close, 'pages open:', open); }
    if (!open) continue;
    if (close === 'x') { const r = await p.locator('.back .x').last().boundingBox(); await press(r.x + 20, r.y + 20, 40); }
    else if (close === 'outside') await press(8, 8, 40);
    else await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    const left = await p.locator('.back').count();
    if (left) { bad++; console.log(way, side, close, 'still open after closing:', left); while (await p.locator('.back').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(80); } }
  }
  const f = await at(info.from); await press(f.x, f.y, 40); await p.waitForTimeout(150);
  const sel = await p.evaluate(() => window.__game.live().sel);
  const t = await at(info.to); await press(t.x, t.y, 40); await p.waitForTimeout(300);
  const moved = await p.evaluate(([id, to]) => { const v = window.__game.live(); return v.s.ps.find((x) => x.id === id)?.sq === to || v.s.tn[0] > 0; }, [info.id, info.to]);
  if (sel !== info.id || !moved || err.length) { bad++; console.log(way, side, close, 'FROZEN: picked', sel === info.id, 'moved', moved, err.join(' | ')); }
  await c.close();
} }));
console.log(kind, bad ? bad + ' problems' : 'all fine');
await b.close();
