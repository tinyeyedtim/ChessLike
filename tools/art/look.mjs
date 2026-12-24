// Puts finished pictures side by side. node tools/art/look.mjs <folder> <columns> <width> <out.jpg> [only these start letters]
import { readdirSync, readFileSync } from 'node:fs';
process.env.PLAYWRIGHT_BROWSERS_PATH ??= 'S:/Chesslike/game/.tools/browsers';
const { chromium } = await import('@playwright/test');
const [dir, cols, w, out, only = ''] = process.argv.slice(2);
const num = (x) => +(x.match(/\d+/)?.[0] ?? 0);
const f = readdirSync(dir).filter((x) => x.endsWith('.webp') && x.startsWith(only)).sort((a, b) => a[0].localeCompare(b[0]) || num(a) - num(b));
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: cols * w, height: 300 } });
await p.setContent(`<body style="margin:0;background:#e9dcb8;display:grid;grid-template-columns:repeat(${cols},1fr);font:bold 13px sans-serif">` + f.map((x) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/webp;base64,${readFileSync(dir + '/' + x, 'base64')}"><span style="position:absolute;left:2px;top:2px;background:#fff;padding:0 3px">${x.replace('.webp', '')}</span></div>`).join(''));
await p.waitForTimeout(400); await p.screenshot({ path: out, type: 'jpeg', quality: 82, fullPage: true }); await b.close();
