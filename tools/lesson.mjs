// Plays the lesson as a new player would. node tools/lesson.mjs <name> <w> <h> [touch]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [name, w, h, touch = ''] = process.argv.slice(2), out = `.tools/shots/${name}`; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chromium', args: ['--mute-audio'] });
const p = await (await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: !!touch, isMobile: !!touch, deviceScaleFactor: touch ? 2 : 1 })).newPage(); p.setDefaultTimeout(8000);
const bad = []; p.on('pageerror', (e) => bad.push(e.message));
let n = 0; const shot = async (t) => { await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.jpg`, type: 'jpeg', quality: 78 }); };
await p.goto('http://localhost:5180/?test'); await p.click('#book'); await p.click('#lesson');
const T0 = Date.now(); let last = '';
while (Date.now() - T0 < 45000) {
  if (await p.locator('#new').count()) break;
  if (await p.locator('#continue').count()) { await shot('done'); await p.click('#continue'); await p.waitForTimeout(400); continue; }
  const m = await p.evaluate(() => { const v = window.__game.live(); if (!v?.s || v.busy || v.s.turn || v.s.over) return null; const val = (x) => { const s = window.__game.play(v.s, x); return s.over?.win === 0 ? 99 : (v.s.hp[1] - s.hp[1]) * 9 + Math.random(); }; const x = v.legal.filter((y) => y.k === 'm').sort((a, c) => val(c) - val(a))[0]; return { l: v.run.lesson, from: x.from, to: x.to }; });
  if (!m) { await p.waitForTimeout(100); continue; }
  if (last !== m.l) { last = m.l; await shot('lesson' + m.l); }
  for (const q of [m.from, m.to]) { const at = await p.evaluate((x) => window.__game.live().b.screen(x), q); if (touch) await p.touchscreen.tap(at.x, at.y); else await p.mouse.click(at.x, at.y); await p.waitForTimeout(80); }
  await p.waitForTimeout(300);
}
console.log(name, 'back at menu', !!(await p.locator('#new').count()), 'lesson', last, 'problems', bad.length, bad.slice(0, 3).join(' | ')); await b.close();
