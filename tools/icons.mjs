// Draws the app icons. node tools/icons.mjs
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
mkdirSync('public/icons', { recursive: true });
const king = readFileSync('public/art/pieces/light-k-color.webp', 'base64');
const b = await chromium.launch();
for (const [f, s, pad] of [['icon-192', 192, 0.04], ['icon-512', 512, 0.04], ['icon-180', 180, 0], ['icon-mask-512', 512, 0]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } });
  const r = pad ? s * 0.2 : 0;
  await p.setContent(`<body style="margin:0;background:transparent"><div style="position:absolute;inset:${s * pad}px;border-radius:${r}px;background:radial-gradient(circle at 40% 30%,#7a3040,#34121b 80%);display:grid;place-items:center;box-shadow:inset 0 0 0 ${s * 0.02}px #34121b,inset 0 0 0 ${s * 0.04}px #d8a33e"><img style="height:${pad ? 78 : 62}%" src="data:image/webp;base64,${king}"></div>`);
  await p.waitForTimeout(150);
  await p.screenshot({ path: `public/icons/${f}.png`, omitBackground: true });
}
await b.close();
