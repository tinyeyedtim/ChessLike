// Plays the real game in a real browser and takes pictures. node tools/play.mjs <name> <width> <height> [touch] [battles]
import * as PW from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [name, w, h, touch = '', max = '3', from = '1', leg = '1', url = 'http://localhost:5180/?test'] = process.argv.slice(2);
const out = `.tools/shots/${name}`;
mkdirSync(out, { recursive: true });
const kind = process.env.BROWSER ?? 'chromium';
const b = await PW[kind].launch(kind !== 'chromium' ? {} : { channel: 'chromium', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio'] });
const c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: !!touch, ...(kind === 'firefox' ? {} : { isMobile: !!touch }), deviceScaleFactor: touch ? 2 : 1 });
const p = await c.newPage();
const bad = [];
p.on('pageerror', (e) => bad.push('ERR ' + e.stack?.slice(0, 400)));
p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && bad.push('CON ' + m.text().slice(0, 300)));
p.on('crash', () => { console.log('PAGE CRASHED at', ((Date.now() - t0) / 1000).toFixed(1)); });
/** MEM=1 prints how much memory the browser uses at every map. */
const cdp = process.env.MEM ? await b.newBrowserCDPSession() : null;
const memory = async () => {
  if (!cdp) return;
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  const rows = execFileSync('powershell', ['-NoProfile', '-Command', `Get-Process -Id ${processInfo.map((x) => x.id).join()} | ForEach-Object { "$($_.Id) $([int]($_.PrivateMemorySize64/1MB))" }`]).toString().trim().split(/\s*\n/).map((x) => x.split(' '));
  const heap = await p.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1e6));
  console.log('  MB', processInfo.filter((x) => /renderer|GPU/i.test(x.type)).map((x) => x.type + ' ' + rows.find((r) => +r[0] === x.id)?.[1]).join(', '), 'js', heap);
};
let n = 0;
const shot = (t) => p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.jpg`, type: 'jpeg', quality: 70 });
const t0 = Date.now();
await p.goto(url);
await p.evaluate(() => localStorage.setItem('chesslike.v1.settings', JSON.stringify({ fast: true })));
await p.reload();
await p.waitForSelector('#book');
await p.waitForTimeout(1200);
await shot('book');
await p.click('#book');
await p.waitForSelector('#new');
await p.waitForTimeout(900);
await shot('menu');
await p.click('#new');
await p.waitForSelector('#begin');
await shot('new');
await p.click('#diff1');
await p.click('#begin');
await p.waitForSelector('#go');
await p.evaluate(([from, leg, BOSS]) => { const g = window.__game, r = g.game.run; r.battle = +from; r.money = 60; if (+leg > 1) { r.leg = +leg; r.buffs = ['b1', 'b3']; }
  if (+leg >= 8) r.N = 10;
  if (BOSS) { r.boss = BOSS; r.bossKnown = false; }
  if (+from > 5) { r.room = 9; r.army = ['k', 'q', 'r', 'b', 'n', 'n', 'p', 'p', 'p'].map((t, i) => ({ id: i + 1, t, ups: i % 2 ? [] : [{ k: 'stout', r: 'ram', n: 'forkh', q: 'regal', b: 'gaze', p: 'spear' }[t]].filter(Boolean) })); r.nid = 20; r.hand = ['m25', 'x1', 'e25']; }
  g.route(); }, [from, leg, process.env.BOSS]);
const LIMIT = +(process.env.LIMIT ?? 8);
const phase = () => p.evaluate(() => window.__game.game.run?.phase);
const seen = new Set();
const once = async (t) => { if (!seen.has(t)) { seen.add(t); await shot(t); } };
/** Taps a square through the canvas, like a finger. */
const tap = async (sq) => {
  const at = await p.evaluate((q) => window.__game.live().b.screen(q), sq);
  if (touch) await p.touchscreen.tap(at.x, at.y); else await p.mouse.click(at.x, at.y);
};
let inB = 0, turns = 0, battles = 0, last = '';
while (Date.now() - t0 < 58000) {
  const ph = await phase();
  if (ph !== last) console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ph), last = ph;
  if (ph === 'map') { await p.waitForSelector('#go'); await p.waitForTimeout(500); await once('map'); await memory(); if (battles >= +max) break; await p.click('#go'); }
  else if (ph === 'setup') { await p.waitForSelector('#fight'); await p.waitForTimeout(1300); await once('setup');
    if (await p.locator('.setup .strip > .card:not(.off)').count()) { await p.locator('.setup .strip > .card:not(.off)').first().click(); await p.waitForTimeout(200); await once('cardread'); if (!(await p.locator('#play:not([disabled])').count())) { console.log('  no play button; page answers:', await p.evaluate(() => document.querySelector('.readcard')?.innerText?.replace(/\n+/g, ' | ') ?? 'no pop-up')); await shot('noplay'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); } else await p.click('#play'); await p.waitForTimeout(300); for (let k = 0; k < 4 && await p.locator('.back').count(); k++) { await once('question'); const u = p.locator('.back .unit, .back .strip .card'); if (await u.count()) await u.first().click(); const g = p.locator('.back .btn.gold:not([disabled])'); if (await g.count()) await g.first().click(); await p.waitForTimeout(250); } await once('setup-cards'); }
    if (await p.locator('#fight').count()) await p.click('#fight', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(300); if (await p.locator('#fight').count()) await p.click('#fight', { timeout: 3000 }).catch(() => {}); }
  else if (ph === 'battle') {
    if (process.env.BOSS && turns > 2 && await p.evaluate(() => window.__game.live()?.s?.fog?.[1] === false)) { await p.waitForTimeout(600); await once('found'); }
    if (await p.locator('#continue').count()) { await once('end-of-battle'); battles++; inB = 0; await p.click('#continue'); await p.waitForTimeout(300); continue; }
    const m = await p.evaluate(async () => {
      const v = window.__game.live();
      if (!v?.s || v.busy || v.s.turn !== 0 || v.s.over || !v.legal.length) return null;
      if (document.querySelector('.back')) return null;
      const T = window.__think ??= {};
      const ms = v.legal.filter((x) => x.k === 'm');
      const finds = (x) => { try { return v.s.fog[1] && window.__game.play(v.s, x).ev.some((e) => e.e === 'fog') ? 50 : 0; } catch { return 0; } };
      const val = (x) => finds(x) + (v.preview(x)?.amt ?? 0) * 5 + (x.cap >= 0 ? 4 : 0) + Math.random();
      const x = ms.sort((a, b) => val(b) - val(a))[0];
      return x ? { from: x.from, to: x.to, promo: x.promo } : null;
    });
    if (!m) { await p.waitForTimeout(80); continue; }
    turns++; inB++;
    if (inB > LIMIT) { inB = 0; await p.evaluate(() => { const v = window.__game.live(); v.s = { ...v.s, over: { win: 0, how: 'health' }, dead: v.s.dead.length || !v.s.ps.some((x) => x.side === 0 && x.own && x.t !== 'k') ? v.s.dead : [v.s.ps.find((x) => x.side === 0 && x.own && x.t !== 'k')], ps: v.s.dead.length ? v.s.ps : v.s.ps.filter((y) => y !== v.s.ps.find((x) => x.side === 0 && x.own && x.t !== 'k')) }; v.run.state = v.s; void v.finish(); }); await p.waitForTimeout(700); continue; }
    await tap(m.from); await p.waitForTimeout(60);
    if (turns === 2) await shot('selected');
    await tap(m.to); await p.waitForTimeout(120);
    if (m.promo && await p.locator('.sheet .unit').count()) await p.locator('.sheet .unit').first().click();
    if (await p.locator('.sheet .btns .btn').count() && !(await p.locator('#continue').count())) await p.locator('.sheet .btns .btn').first().click();
    if (turns === 5 || turns === 14) await shot('battle' + turns);
    if (await p.evaluate(() => (window.__game.live()?.s?.hp?.[0] ?? 9) <= 3)) await p.evaluate(() => { const v = window.__game.live(); v.s = { ...v.s, hp: [10, v.s.hp[1]] }; });
  }
  else if (ph === 'captured') { await p.waitForSelector('.unit'); await p.locator('.page .unit').first().click(); await once('captured'); await p.click('#letgo'); }
  else if (ph === 'bosspiece') { await once('spoils'); await p.locator('.page .unit').last().click(); await once('spoils2'); await p.click('#take'); }
  else if (ph === 'upgrade') { await p.waitForSelector('#skip'); if (!(await p.locator('.offer').count()) && await p.locator('.unit:not(.off)').count()) await p.locator('.unit:not(.off)').first().click(); await once('upgrade'); if (await p.locator('.offer').count()) { await p.locator('.offer').first().click(); await p.waitForTimeout(150); if (await p.locator('[data-drop]').count()) await p.locator('[data-drop]').first().click(); } else await p.click('#skip'); }
  else if (ph === 'card') { await p.waitForTimeout(300); await once('card'); await p.locator('.page .card').first().click(); await p.click('#takecard'); }
  else if (ph === 'shop') { await p.waitForTimeout(900); await once('shop'); await p.click('#leave'); }
  else if (ph === 'over' || ph === 'won') { await p.waitForTimeout(900); await shot(ph); break; }
  else await p.waitForTimeout(100);
}
const fps = await p.evaluate(() => new Promise((ok) => { let k = 0; const s = performance.now(); const f = () => { k++; performance.now() - s < 1000 ? requestAnimationFrame(f) : ok(k); }; f(); }));
console.log(name, 'battles', battles, 'turns', turns, 'phase', await phase(), 'fps(no graphics card)', fps, 'problems', bad.length);
[...new Set(bad)].slice(0, 6).forEach((x) => console.log(x));
await b.close();
