// Runs the finished game on this computer. With "phone" it also answers phones on the same Wi-Fi. Nothing goes online.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import QR from 'qrcode';
const phone = process.argv.includes('phone');
const quiet = process.argv.includes('quiet') || !!process.env.CHESSLIKE_QUIET;
const root = join(import.meta.dirname, '..', 'dist');
if (!existsSync(join(root, 'index.html'))) { console.log('The game has not been built yet.'); process.exit(1); }
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const score = (n, a) => (/virtual|vethernet|wsl|docker|vmware|vpn|loopback|tailscale|zerotier/i.test(n) ? 9 : 0) + (/^wi-?fi|wlan/i.test(n) ? 0 : 1) + (a.startsWith('192.168.') ? 0 : 1);
const lan = Object.entries(networkInterfaces()).flatMap(([n, l]) => l.filter((x) => x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254')).map((x) => ({ n, a: x.address, s: score(n, x.address) }))).sort((a, b) => a.s - b.s);
const page = async (port) => {
  const all = lan.map((x) => `http://${x.a}:${port}/`);
  const qr = all[0] ? await QR.toString(all[0], { type: 'svg', margin: 1 }) : '';
  return `<!doctype html><meta charset="utf-8"><title>Chesslike on your phone</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#2a1a12;font:20px Georgia,serif;color:#241812"><div style="background:#ecdfc1;padding:30px 44px;border:3px double #6e4f26;border-radius:10px;text-align:center;max-width:560px"><h1>Play on your phone</h1>${all[0] ? `<p>1. Put your phone on the same Wi-Fi as this computer.<br>2. Point your phone's camera at this square and tap the link.</p><div style="width:270px;margin:auto">${qr}</div><p>Or type this in your phone's browser:<br><b style="font-size:26px">${all[0]}</b></p>${all.length > 1 ? `<p style="font-size:16px">If that doesn't open, try: ${all.slice(1).join(' or ')}</p>` : ''}` : '<p>This computer isn\'t on a network. Connect it to your Wi-Fi and start again.</p>'}<p style="font-size:16px">If Windows asks about the firewall, choose <b>Allow</b> for private networks.<br>Keep the black window open while you play. <a href="/">Play on this computer</a></p></div>`;
};
const server = createServer(async (q, r) => {
  let path;
  try { path = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
  if (path === '/phone') { r.writeHead(200, { 'content-type': TYPE['.html'] }).end(await page(server.address().port)); return; }
  const file = normalize(join(root, path === '/' ? 'index.html' : path));
  if (!file.startsWith(root + sep) || !existsSync(file) || !statSync(file).isFile()) { r.writeHead(404).end('Not found'); return; }
  const size = statSync(file).size;
  const ext = extname(file);
  const head = { 'content-type': TYPE[ext] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': /[\\/]assets[\\/]/.test(file) ? 'max-age=31536000, immutable' : 'no-cache' };
  const m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range ?? '');
  if (m && (m[1] || m[2])) {
    const a = m[1] ? +m[1] : Math.max(0, size - +m[2]);
    const z = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (a > z) { r.writeHead(416, { 'content-range': `bytes */${size}` }).end(); return; }
    r.writeHead(206, { ...head, 'content-range': `bytes ${a}-${z}/${size}`, 'content-length': z - a + 1 });
    createReadStream(file, { start: a, end: z }).pipe(r);
    return;
  }
  if (/\.(js|css|html|webmanifest)$/.test(file) && /gzip/.test(q.headers['accept-encoding'] ?? '')) { r.writeHead(200, { ...head, 'content-encoding': 'gzip' }).end(gzipSync(readFileSync(file))); return; }
  r.writeHead(200, { ...head, 'content-length': size });
  createReadStream(file).pipe(r);
});
let port = 5180;
server.on('error', (e) => { if (e.code === 'EADDRINUSE' && port < 5190) server.listen(++port, phone ? '0.0.0.0' : '127.0.0.1'); else { console.log(String(e)); process.exit(1); } });
server.on('listening', () => {
  const url = `http://localhost:${port}/${phone ? 'phone' : ''}`;
  console.log(`\n  Chesslike is running.\n\n  On this computer: http://localhost:${port}/`);
  if (phone) lan.forEach((x) => console.log(`  On your phone:    http://${x.a}:${port}/   (${x.n})`));
  console.log('\n  Keep this window open while you play. Close it to stop.\n');
  if (!quiet) spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
});
server.listen(port, phone ? '0.0.0.0' : '127.0.0.1');
