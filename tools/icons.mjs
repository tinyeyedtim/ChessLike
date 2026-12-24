// A page with every icon and its name. node tools/icons.mjs -> .tools/shots/icons.jpg
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const v = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { ICON } = await v.ssrLoadModule('/src/ui/icons.ts'); await v.close();
const b = await chromium.launch({ channel: 'chromium' }), p = await b.newPage({ viewport: { width: 1500, height: 900 } });
await p.setContent(`<body style="margin:8px;background:#ecdfc1;color:#241812;font:13px sans-serif;display:grid;grid-template-columns:repeat(16,1fr);gap:8px;text-align:center">${Object.entries(ICON).map(([n, d]) => `<div><svg viewBox="0 0 24 24" width="50" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d.trim().startsWith('<') ? d : `<path d="${d}"/>`}</svg><br>${n}</div>`).join('')}`);
await p.screenshot({ path: '.tools/shots/icons.jpg', type: 'jpeg', quality: 85, fullPage: true }); console.log(Object.keys(ICON).length, 'icons'); await b.close();
