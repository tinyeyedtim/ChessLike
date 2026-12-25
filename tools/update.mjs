// Checks that a new version opens by itself with the save untouched. node tools/update.mjs chess|grow <folder of the version before> <folder of the new version>
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { cpSync, existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
const [game, before, after] = process.argv.slice(2), chess = game === 'chess', tmp = mkdtempSync(join(tmpdir(), 'upd'));
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
let root = before, broken = false;
const srv = createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(root, p === '/' ? 'index.html' : p);
  if (!existsSync(f) || !statSync(f).isFile() || (broken && (/\.css$/.test(p) || (q.headers['sec-fetch-dest'] === 'empty' && p.endsWith('index.html'))))) return void r.writeHead(404).end();
  r.writeHead(200, { 'content-type': TYPE[extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(readFileSync(f));
}).listen(0);
await new Promise((r) => srv.once('listening', r));
const url = `http://localhost:${srv.address().port}/${chess ? '' : '?sw'}`;
/** A copy of the new version with another page title, as if it were published later. */
const later = (name) => {
  const d = join(tmp, name); cpSync(after, d, { recursive: true, filter: (s) => !/[\\/](\.git|Reference|references)([\\/]|$)/.test(s) && !/[\\/]music[\\/]./.test(s) });
  writeFileSync(join(d, 'index.html'), readFileSync(join(d, 'index.html'), 'utf8').replace(/<title>.*?<\/title>/, `<title>${name}</title>`));
  const sw = readFileSync(join(d, 'sw.js'), 'utf8'); writeFileSync(join(d, 'sw.js'), chess ? sw.replace(/(url:"index\.html",revision:")[^"]+|(revision:")[^"]+(",url:"index\.html")/, (m, a, b, c) => (a ? a + name : b + name + c)) : sw.replace(/grow-empire-\w+/, 'grow-empire-' + name)); return d;
};
let fails = 0; const ok = (n, v, note = '') => { console.log(v ? 'PASS' : 'FAIL', game + ':', n, note); if (!v) fails++; };
const b = await chromium.launch(chess ? { channel: 'chromium', args: ['--mute-audio'] } : { channel: 'chrome', args: ['--mute-audio', '--use-angle=d3d11', '--enable-gpu'] }), c = await b.newContext({ viewport: { width: 900, height: 700 } });
const bad = []; let p, loads;
const open = async () => { if (p) await p.close(); p = await c.newPage(); p.setDefaultTimeout(20000); loads = 0; p.on('pageerror', (e) => bad.push(e.message)); p.on('load', () => loads++); await p.goto(url); };
const ready = () => (chess ? p.waitForSelector('#book') : p.waitForFunction(() => window.__up && !document.getElementById('boot')));
const settle = () => p.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise((r) => setTimeout(r, 700))));
const save = () => p.evaluate((chess) => { if (chess) return ['meta', 'run', 'settings'].map((k) => localStorage.getItem('chesslike.v1.' + k)).join('|'); const k = Object.keys(localStorage).find((x) => /save$/.test(x)), s = JSON.parse(localStorage.getItem(k)); return JSON.stringify([s.v, s.loc, s.level, s.xp, s.cash, s.strains, s.up, s.slots.map((x) => x.sid), s.stats.harvests, s.age, s.tut]); }, chess);
try {
  // Grow turns offline play on after its age question, so its save goes in first.
  if (!chess) { p = await c.newPage(); await p.goto(url.replace('?sw', 'tools/load.html')).then(() => p.evaluate(async () => { const { makeSave } = await import('./saves.js'), st = await import('../js/state.js'); makeSave(2); st.save(); })); }
  await open(); await ready(); await settle();
  if (chess) { await p.click('#book'); await p.click('#new'); await p.locator('.btn', { hasText: 'find out' }).click(); await p.click('#begin'); await p.click('#go'); await p.waitForTimeout(800); await p.click('#fight'); await p.waitForSelector('.battle .calm'); await p.waitForTimeout(1200); }
  await open(); await ready(); await settle(); const mine = await save(); ok('there is a save to protect', mine.length > 60, mine.length + ' letters');
  root = after; await open(); await ready(); await settle(); await p.waitForTimeout(1500); await open(); await ready();
  const isNew = () => p.evaluate(async (chess) => (chess ? [...document.scripts].map((s) => s.src).join() : (await (await fetch('js/main.js')).text())), chess);
  const want = chess ? /assets\/index-[\w-]+\.js/.exec(readFileSync(join(after, 'index.html'), 'utf8'))[0] : './update.js'; ok('players on the old version get this one', (await isNew()).includes(want)); ok('save untouched', (await save()) === mine);
  await settle(); root = later('v2'); await open(); await ready(); ok('next version opens by itself, first time', (await p.title()) === 'v2', `${loads} loads`); ok('save untouched again', (await save()) === mine);
  if (chess) { await p.click('#book'); await p.waitForSelector('.battle'); ok('the battle goes on', true); }
  root = later('v3'); const n0 = loads; await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update()); await p.waitForTimeout(4000); ok('no reload or notice in the middle of play', loads === n0 && !(await p.locator('#update').count()));
  await open(); await ready(); ok('that one opens next time', (await p.title()) === 'v3');
  await p.evaluate(() => sessionStorage.clear()); root = later('v4'); broken = true; let t = Date.now(); await open(); await ready(); ok('a broken upload changes nothing', (await p.title()) === 'v3', Date.now() - t + ' ms'); broken = false;
  await c.setOffline(true); t = Date.now(); await open(); await ready(); ok('opens without internet', true, Date.now() - t + ' ms'); await c.setOffline(false); ok('save untouched at the end', (await save()) === mine); ok('no errors', !bad.length, bad.slice(0, 3).join(' | '));
} catch (e) { ok('finished', false, String(e).split('\n').slice(0, 3).join(' ')); } finally { await b.close(); srv.close(); }
process.exit(fails ? 1 : 0);
