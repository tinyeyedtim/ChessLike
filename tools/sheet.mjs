// Puts screenshots side by side in one picture. node tools/sheet.mjs <folder> <columns> <cell width>
import { chromium } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
const [dir, cols = '2', cw = '720'] = process.argv.slice(2);
const f = readdirSync(dir).filter((x) => /^\d.*\.jpg$/.test(x)).sort();
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: cols * cw, height: 400 } });
await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);align-items:start">` + f.map((x) => `<img style="width:100%" src="data:image/jpeg;base64,${readFileSync(dir + '/' + x, 'base64')}">`).join(''));
await p.waitForTimeout(300);
await p.screenshot({ path: dir + '-sheet.jpg', type: 'jpeg', quality: 80, fullPage: true });
await b.close();
