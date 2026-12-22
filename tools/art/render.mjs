// node tools/art/render.mjs <group> [--preview]   Draws a group of pictures into public/art.
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
process.env.PLAYWRIGHT_BROWSERS_PATH ??= 'S:/Chesslike/game/.tools/browsers';
const { chromium } = await import('@playwright/test');
const [group, ...rest] = process.argv.slice(2), only = rest.find((a) => !a.startsWith('--')), preview = rest.includes('--preview');
const srv = createServer((q, r) => { try { const f = join('tools/art', new URL(q.url, 'http://x').pathname); r.setHeader('content-type', extname(f) === '.js' ? 'text/javascript' : 'text/html'); r.end(readFileSync(f)); } catch { r.statusCode = 404; r.end(); } });
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', (e) => { console.error('ERROR', e.stack ?? e); process.exitCode = 1; });
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
const names = await p.evaluate(async (g) => { window.G = await import(`./${g}.js`); return Object.keys(window.G.GROUP); }, group);
for (const n of names.filter((x) => !only || x.includes(only))) {
  const out = await p.evaluate(async (k) => { const r = await window.G.GROUP[k](); return Object.entries(r).filter(([, c]) => c).map(([f, c]) => [f, c.q ? c.c.toDataURL(c.t ?? 'image/webp', c.q) : c.toDataURL('image/webp', 0.88)]); }, n);
  for (const [f, u] of out) { const to = join(preview ? '.tools/art-preview' : 'public/art', f + (u.startsWith('data:image/jpeg') ? '.jpg' : u.startsWith('data:image/png') ? '.png' : '.webp')); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, Buffer.from(u.split(',')[1], 'base64')); }
}
await b.close(); srv.close();
