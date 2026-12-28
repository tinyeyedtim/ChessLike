// Things to scatter around a page. Each is drawn about 100 units tall, standing on (0,0).
import { alpha, dark, light, mix, noise } from './kit.js';
const P = (a, d, c, ink = 2.4, o = {}) => a.shape(d, c, { ink, ...o });
export const box = (x, y, w, h) => `M${x},${y}h${w}v${h}h${-w}Z`;
export const oval = (x, y, rx, ry = rx) => `M${x - rx},${y}a${rx},${ry} 0 1,0 ${2 * rx},0a${rx},${ry} 0 1,0 ${-2 * rx},0Z`;
const steel = (a, x0, x1) => a.lin(x0, 0, x1, 0, '#6f747e', '#f3f5f7', '#9aa0ab', '#4a4e58');
const gold = (a, x0, x1) => a.lin(x0, 0, x1, 0, '#7a4d10', '#f1c75a', '#fff2b8', '#c98f27', '#6b420c');
const wood = (a, x0, x1, c = '#7a4d2a') => a.lin(x0, 0, x1, 0, dark(c, 0.35), light(c, 0.22), c, dark(c, 0.45));

export const prop = {
  candle(a, o = {}) {
    a.shadow(4, 0, 40, 9);
    P(a, oval(0, -4, 34, 9), gold(a, -34, 34)); P(a, 'M-9,-8h18v-14h-18Z', gold(a, -9, 9)); P(a, 'M32,-6c14,-6 20,6 8,9', null, 3.5);
    P(a, 'M-11,-20C-13,-50 -11,-70 -10,-78Q0,-84 10,-78C12,-60 11,-40 12,-20Z', a.lin(-12, 0, 12, 0, '#a89a78', '#fff7de', '#dccfa8', '#8e7f5d'));
    a.stroke('M-10,-70c-5,10 1,18 -2,28M8,-74c5,14 -1,20 4,36', 2);
    if (o.lit !== false) { a.stroke('M0,-80v-9', 2.5); P(a, 'M0,-122C-13,-103 -10,-90 0,-87C10,-90 12,-102 0,-122Z', a.lin(0, -122, 0, -86, '#fff6c4', '#ffce4a', '#f08a24'), 1.6); a.glow(0, -102, o.glow ?? 130, '#ffb54d', o.a ?? 0.75); }
  },
  inkjar(a, o = {}) {
    const c = o.color ?? '#23304d';
    a.shadow(4, 0, 38, 9);
    P(a, 'M-28,0C-38,-12 -36,-38 -16,-44V-54H16V-44C36,-38 38,-12 28,0Q0,6 -28,0Z', a.lin(-34, 0, 34, 0, dark(c, 0.4), light(c, 0.35), c, dark(c, 0.6)), 2.6, { spot: o.spot });
    P(a, box(-20, -62, 40, 9), a.lin(-20, 0, 20, 0, '#6d6250', '#d8ccae', '#7d725c')); a.stroke('M-24,-30q-4,12 2,22', 3, '#ffffffaa');
  },
  quill(a, o = {}) {
    const c = o.color ?? '#e9e2cf';
    P(a, 'M-2,0C4,-40 14,-84 46,-128C50,-96 40,-54 6,-14Z', a.lin(0, 0, 50, 0, light(c, 0.4), c, dark(c, 0.25)), 2.2, { spot: o.spot });
    a.stroke('M-3,4C6,-40 20,-88 45,-126', 2.6); for (let i = 0; i < 9; i++) { const t = 0.2 + i * 0.085; a.stroke(`M${2 + 40 * t * t * 1.05},${-126 * t}l${11 - i * 0.6},${-9}`, 1.1); }
  },
  pot(a, o = {}) { const c = o.color ?? '#8a5a34'; a.shadow(3, 0, 40, 9); P(a, 'M-22,0C-46,-16 -42,-56 -16,-64L-20,-76H20L16,-64C42,-56 46,-16 22,0Z', wood(a, -42, 42, c), 2.6, { spot: o.spot }); a.stroke('M-36,-38q36,12 72,0M-33,-28q33,11 66,0', 1.8); a.stroke('M-39,-34l8,10l8,-8l8,11l8,-9l8,10l8,-10l8,8l8,-10l8,7', 1.6); },
  book(a, o = {}) { const c = o.color ?? '#5d3a2a'; a.shadow(0, 2, 66, 8); P(a, box(-54, -22, 108, 22), a.lin(0, -22, 0, 0, light(c, 0.2), c, dark(c, 0.4)), 2.6, { spot: o.spot }); P(a, box(-50, -18, 102, 14), a.lin(0, -18, 0, -4, '#f5ecd2', '#c9bc97')); a.stroke('M-48,-14h98M-48,-10h98M-48,-7h98', 0.9); P(a, 'M-54,-22h14v22h-14Z', gold(a, -54, -40), 2); },
  openbook(a) {
    a.shadow(0, 4, 100, 14);
    P(a, 'M0,0C-28,-14 -66,-12 -96,-2V-58C-66,-70 -28,-70 0,-54C28,-70 66,-70 96,-58V-2C66,-12 28,-14 0,0Z', a.lin(-96, 0, 96, 0, '#d8c79c', '#f8efd6', '#9d8b62', '#f8efd6', '#d1bf93'), 3);
    a.stroke('M0,0V-54', 2.4); for (let i = 0; i < 6; i++) { a.stroke(`M-84,${-52 + i * 7}q36,-9 72,1`, 1.1); if (i > 1) a.stroke(`M14,${-51 + i * 7}q36,-9 70,0`, 1.1); } P(a, box(14, -57, 15, 17), '#b8862c', 1.6, { spot: true });
  },
  sword(a, o = {}) { P(a, 'M-6,-30L-5,-150L0,-166L5,-150L6,-30Z', steel(a, -7, 7), 2.2); a.stroke('M0,-34V-146', 1.3); P(a, 'M-26,-30q26,-10 52,0l-3,7q-23,-7 -46,0Z', gold(a, -26, 26), 2.4); P(a, box(-4, -25, 8, 20), '#3c2820', 2); P(a, oval(0, 0, 7), gold(a, -7, 7), 2.2, { spot: o.spot }); },
  dagger(a) { P(a, 'M-7,-24L-4,-84L0,-94L4,-84L7,-24Z', steel(a, -7, 7), 2.2); P(a, box(-15, -26, 30, 6), gold(a, -15, 15), 2); P(a, box(-4, -20, 8, 18), '#2d1e1a', 2); P(a, oval(0, 1, 5), gold(a, -5, 5), 2); },
  shield(a, o = {}) { const c = o.color ?? '#6a6f7a'; a.shadow(4, 0, 40, 8); P(a, 'M-42,-96Q0,-110 42,-96C44,-46 28,-14 0,2C-28,-14 -44,-46 -42,-96Z', a.lin(-42, 0, 42, 0, light(c, 0.3), c, dark(c, 0.4)), 3, { spot: o.spot }); P(a, 'M-7,-102h14V-8l-7,8l-7,-8ZM-41,-72h82v14h-82Z', gold(a, -42, 42), 2); },
  skull(a) { a.shadow(2, 0, 34, 8); P(a, 'M-30,-34C-32,-70 32,-70 30,-34C29,-22 20,-20 19,-14V0H-19V-14C-20,-20 -29,-22 -30,-34Z', a.lin(-30, 0, 30, 0, '#b8ab8b', '#f6eed8', '#cfc2a0', '#83775a'), 2.6); P(a, oval(-12, -32, 8, 9), '#1b1512', 1.6); P(a, oval(12, -32, 8, 9), '#1b1512', 1.6); P(a, 'M0,-22l-5,9h10Z', '#1b1512', 1.4); a.stroke('M-12,-10v9M-6,-10v10M0,-10v10M6,-10v10M12,-10v9', 1.6); },
  scroll(a) { a.shadow(0, 2, 60, 8); P(a, 'M-50,-26h100v24h-100Z', a.lin(0, -26, 0, 0, '#fbf2d9', '#d8c79c', '#8f7d55')); P(a, oval(-50, -14, 7, 13), '#cdbb8e'); P(a, oval(50, -14, 7, 13), '#eadcb7'); a.stroke('M50,-20a4,6 0 1 1 -2,10', 1.6); P(a, box(-8, -28, 13, 28), '#7b2f3a', 2, { spot: true }); P(a, oval(-1, -10, 9), '#6a2430', 2, { spot: true }); },
  coins(a, o = {}) { const n = o.n ?? 9; a.shadow(0, 0, 50, 9); for (let i = 0; i < n; i++) { const x = (a.r() - 0.5) * 74, y = -a.r() * 6; P(a, oval(x, y, 13, 5.5), gold(a, x - 13, x + 13), 1.8); } for (let s = 0; s < (o.stack ?? 2); s++) { const x = -20 + s * 32, hgt = 3 + ((a.r() * 6) | 0); for (let i = 0; i < hgt; i++) P(a, oval(x, -8 - i * 7, 14, 6), gold(a, x - 14, x + 14), 1.8); } },
  chest(a, o = {}) { a.shadow(0, 0, 80, 14); P(a, box(-60, -50, 120, 50), wood(a, -60, 60)); P(a, 'M-62,-50C-62,-96 62,-96 62,-50Z', wood(a, -62, 62, '#6a3f22')); if (o.open) { P(a, 'M-62,-52L-50,-112H70L62,-52Z', wood(a, -62, 70, '#4d2e1a')); P(a, 'M-56,-50Q-30,-76 0,-66Q34,-80 56,-50Z', gold(a, -56, 56)); a.glow(0, -64, 80, '#ffd45e', 0.6); } for (const x of [-44, 34]) P(a, box(x, -50, 10, 50), gold(a, x, x + 10), 2); P(a, box(-9, -56, 18, 20), gold(a, -9, 9), 2); P(a, oval(0, -45, 3), '#1b1512', 1); },
  banner(a, o = {}) { const c = o.color ?? '#5b6070'; P(a, box(-3, -150, 6, 150), wood(a, -3, 3)); P(a, 'M-40,-146h80v96l-20,-14l-20,22l-20,-22l-20,14Z', a.lin(-40, 0, 40, 0, dark(c, 0.3), light(c, 0.25), c, dark(c, 0.35), light(c, 0.1)), 2.8, { spot: o.spot ?? true }); P(a, box(-46, -152, 92, 7), gold(a, -46, 46), 2.2); a.stroke('M-40,-134h80M-26,-140v66M26,-140v66', 1.6); P(a, oval(0, -102, 16), gold(a, -16, 16), 2); (o.mark ?? ((q) => q.stroke('M-8,-102h16M0,-110v16', 3.4)))(a); },
  lantern(a, o = {}) { P(a, 'M-13,-8h26v-44h-26Z', a.lin(0, -52, 0, -8, '#ffe9a0', '#ffb63d', '#b8661a'), 2.4); a.stroke('M-5,-8v-44M5,-8v-44', 1.8); P(a, 'M-18,-52L0,-70L18,-52Z', '#4a3a2c'); P(a, box(-17, -9, 34, 7), '#4a3a2c'); a.stroke('M-7,-68c0,-18 14,-18 14,0', 2.4); a.glow(0, -30, o.glow ?? 110, '#ffb54d', 0.7); },
  tree(a, o = {}) {
    const c = o.color ?? '#3d5a34', bark = o.bark ?? '#4a3728';
    P(a, 'M-16,0C-8,-30 -14,-60 -10,-96L-44,-140L-6,-112L4,-160L10,-112L46,-136L14,-92C14,-54 12,-24 24,0Q4,6 -16,0Z', wood(a, -16, 24, bark), 3);
    a.stroke('M-4,-8q4,-40 0,-80M8,-12q-2,-30 0,-60', 1.8);
    if (o.leaves !== false) for (const [x, y, r] of [[-42, -146, 34], [40, -144, 36], [0, -178, 42], [-18, -124, 26], [24, -118, 26]]) leaf(a, x, y, r, c, o.spot);
  },
  bush(a, o = {}) { for (const [x, y, r] of [[-34, -16, 24], [30, -18, 26], [0, -30, 32]]) leaf(a, x, y, r, o.color ?? '#46663a', o.spot); },
  rock(a, o = {}) { const c = o.color ?? '#7a7672'; a.shadow(0, 0, 64, 10); P(a, 'M-54,0L-46,-30L-20,-50L14,-46L42,-28L56,0Z', a.lin(-54, -50, 56, 0, light(c, 0.4), c, dark(c, 0.5)), 2.8); a.stroke('M-20,-50L-8,-22L-20,0M14,-46L8,-24L-8,-22M42,-28L22,-10', 1.8); },
  arch(a, o = {}) {
    const c = o.color ?? '#77726c', w = 70, h = 190;
    P(a, `M${-w},0V${-h + 60}C${-w},${-h - 20} ${w},${-h - 20} ${w},${-h + 60}V0h-22V${-h + 66}C${w - 22},${-h + 10} ${-w + 22},${-h + 10} ${-w + 22},${-h + 66}V0Z`, a.lin(-w, 0, w, 0, light(c, 0.25), c, dark(c, 0.35)), 3);
    for (let i = 0; i < 6; i++) { a.stroke(`M${-w},${-i * 22 - 12}h22M${w},${-i * 22 - 20}h-22`, 1.8); } for (let i = 1; i < 8; i++) { const t = Math.PI * (i / 8); a.stroke(`M${-Math.cos(t) * (w - 21)},${-h + 62 - Math.sin(t) * 40}L${-Math.cos(t) * (w - 1)},${-h + 58 - Math.sin(t) * 62}`, 1.8); }
  },
  pillar(a, o = {}) { const c = o.color ?? '#8a8378', h = o.h ?? 200; P(a, box(-18, -h, 36, h), a.lin(-18, 0, 18, 0, light(c, 0.35), light(c, 0.1), c, dark(c, 0.5)), 3); a.stroke(`M-8,${-h + 14}V-14M2,${-h + 14}V-14M11,${-h + 14}V-14`, 1.5); P(a, box(-27, -14, 54, 14), light(c, 0.1), 2.8); P(a, `M-28,${-h}h56l-6,16h-44Z`, light(c, 0.1), 2.8); },
  gear(a, o = {}) { const c = o.color ?? '#b98332', n = o.n ?? 12, R = 46; let d = ''; for (let i = 0; i < n; i++) { const t = (i / n) * 6.283, q = 6.283 / n; for (const [r, k] of [[R, 0], [R + 11, 0.12], [R + 11, 0.42], [R, 0.55]]) d += `${d ? 'L' : 'M'}${(Math.cos(t + q * k) * r).toFixed(1)},${(Math.sin(t + q * k) * r).toFixed(1)}`; } P(a, d + 'Z', a.rad(-14, -16, 74, light(c, 0.6), c, dark(c, 0.45)), 3); P(a, oval(0, 0, 32), dark(c, 0.35), 2.4); for (let i = 0; i < 5; i++) { const t = i * 1.2566; P(a, `M${Math.cos(t) * 34},${Math.sin(t) * 34}L${Math.cos(t + 0.22) * 34},${Math.sin(t + 0.22) * 34}L${Math.cos(t + 0.5) * 9},${Math.sin(t + 0.5) * 9}L${Math.cos(t - 0.3) * 9},${Math.sin(t - 0.3) * 9}Z`, c, 1.8); } P(a, oval(0, 0, 12), light(c, 0.35), 2.4); },
  mushroom(a, o = {}) { const c = o.color ?? '#a35a38'; P(a, 'M-8,0C-4,-16 -6,-28 -7,-36H9C7,-24 6,-12 11,0Z', '#e6d9bb'); P(a, 'M-34,-32C-34,-66 34,-66 34,-32Q0,-22 -34,-32Z', a.rad(-8, -50, 48, light(c, 0.35), c, dark(c, 0.4))); for (const [x, y, r] of [[-14, -44, 5], [6, -51, 6], [19, -39, 4]]) P(a, oval(x, y, r, r * 0.7), '#efe2c4', 1.2); },
  moon(a, o = {}) { P(a, 'M18,-50A50,50 0 1 0 18,46A40,40 0 1 1 18,-50Z', a.lin(-40, 0, 20, 0, '#fff6d6', '#e4c67c'), 2.8); P(a, 'M-20,-6a6,5 0 0 1 10,2M-22,20q8,8 16,0', null, 2.2); a.glow(-10, 0, o.glow ?? 170, '#ffe9a8', 0.4); },
  sun(a, lit = 1) { for (let i = 0; i < 16; i++) { const t = i * 0.3927; a.at(0, 0, 1, t, () => P(a, i % 2 ? 'M-7,-42L0,-74L7,-42Z' : 'M-6,-42Q8,-58 -2,-78Q14,-62 8,-42Z', gold(a, -8, 8), 1.8)); } P(a, oval(0, 0, 40), a.rad(-10, -10, 50, '#fff3b4', '#f3c24b', '#c98724'), 3); a.stroke('M-19,-14l13,6M19,-14l-13,6M-15,-3h8M7,-3h8M-13,15q13,-7 26,0M0,-4l-4,10h6', 3); if (lit) a.glow(0, 0, 200, '#ffcf5c', 0.5); },
  chain(a, o = {}) { for (let i = 0; i < (o.n ?? 7); i++) P(a, oval(0, i * 15, i % 2 ? 3.5 : 7, 10), null, 3.4, { inkColor: '#2a2a30' }); },
  cleaver(a) { P(a, 'M-34,-108H30V-44H-34Z', a.lin(-34, 0, 30, 0, '#e9ecef', '#8e949e', '#c9ced5')); a.stroke('M-34,-52H30', 1.8); P(a, oval(-22, -98, 4), '#1b1512', 1.4); P(a, box(14, -44, 13, 44), '#4a2c1e'); },
  spoon(a) { P(a, oval(0, -80, 14, 20), steel(a, -14, 14)); P(a, 'M-3,-60h6l2,60h-10Z', steel(a, -4, 4)); },
  snail(a) { P(a, 'M-46,0C-30,-14 20,-10 34,-22C40,-34 50,-32 50,-20C50,-6 34,0 20,0Z', '#b9a77d'); a.stroke('M44,-30l4,-14M48,-28l9,-11', 2.2); P(a, oval(-4, -26, 25), a.rad(-10, -34, 34, '#f0d9a4', '#b07f45', '#5e3b22'), 2.6, { spot: true }); a.stroke('M-4,-26m0,0a6,6 0 1 1 -7,7a13,13 0 1 0 14,-18a19,19 0 0 0 -24,10', 2.2); },
  rabbit(a) { P(a, 'M-30,0C-40,-30 -12,-46 6,-36C10,-60 40,-60 38,-38C37,-28 28,-26 24,-22L28,0Z', '#cbbd9d'); P(a, 'M14,-54C2,-76 4,-92 12,-92C20,-88 22,-70 20,-56ZM26,-56C26,-80 32,-92 40,-88C42,-76 36,-64 32,-52Z', '#d9ccae'); P(a, oval(28, -44, 2.6), '#1b1512', 1); a.stroke('M36,-38l6,2M20,-22L56,-40', 2); P(a, 'M54,-46l10,-6l-4,12Z', steel(a, 52, 64), 1.6); P(a, oval(-34, -10, 9), '#f4ecd8', 2); },
  crow(a) { P(a, 'M-46,-10C-20,-18 -14,-44 8,-46C10,-60 34,-60 34,-46L50,-42L34,-38C34,-16 14,-2 -8,-6Z', '#2b2932'); a.stroke('M0,-6v10M10,-8v12M-20,-20q18,-2 30,-16M-30,-14q20,0 36,-10', 2.2, '#0b0a0d'); P(a, oval(26, -48, 2.6), '#f3e6b8', 1); },
};
function leaf(a, x, y, r, c, spot) {
  let d = ''; const n = 11; for (let i = 0; i <= n; i++) { const t = (i / n) * 6.283, q = r * (0.9 + a.r() * 0.18), X = x + Math.cos(t) * q, Y = y + Math.sin(t) * q * 0.85; d += i ? `Q${x + Math.cos(t - 0.28) * r * 1.28},${y + Math.sin(t - 0.28) * r * 1.1} ${X},${Y}` : `M${X},${Y}`; }
  P(a, d + 'Z', a.rad(x - r * 0.3, y - r * 0.4, r * 1.5, light(c, 0.4), c, dark(c, 0.55)), 2.2, { spot }); for (let i = 0; i < 6; i++) a.stroke(`M${x + (a.r() - 0.5) * r * 1.2},${y + (a.r() - 0.4) * r}q5,-7 10,0`, 1.5);
}
/** Splashes and stains on the page. */
export function blot(a, x, y, r, c, alphaV = 0.8) {
  const g = a.paint; g.save(); g.globalAlpha = alphaV; g.fillStyle = c; g.beginPath();
  for (let i = 0; i < 26; i++) { const t = (i / 26) * 6.283, q = r * (0.72 + a.r() * 0.5); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * q, y + Math.sin(t) * q); } g.fill();
  for (let i = 0; i < 16; i++) { const t = a.r() * 6.283, d = r * (1.1 + a.r() * 1.7), s = r * (0.03 + a.r() * 0.14); g.beginPath(); g.arc(x + Math.cos(t) * d, y + Math.sin(t) * d, s, 0, 7); g.fill(); } g.restore();
}
export function ring(a, x, y, r, c = '#5a4630') { const g = a.paint; g.save(); g.strokeStyle = c; for (let i = 0; i < 3; i++) { g.globalAlpha = 0.3; g.lineWidth = 2 + a.r() * 5; g.beginPath(); g.arc(x + a.r() * 3, y + a.r() * 3, r + a.r() * 3, a.r() * 6, 5 + a.r() * 6); g.stroke(); } g.restore(); }
export function planks(a, y0, y1, c = '#5b3d28', n = 7) {
  const w = a.w, ph = (y1 - y0) / n;
  for (let i = 0; i < n; i++) { const y = y0 + i * ph, k = mix(c, a.r() < 0.5 ? '#2a1a12' : '#8a6340', a.r() * 0.35); a.shape(box(-5, y, w + 10, ph), a.lin(0, y, 0, y + ph, light(k, 0.12), k, dark(k, 0.3)), { ink: 3 }); for (let j = 0; j < 7; j++) { const yy = y + a.r() * ph, x = a.r() * w; a.stroke(`M${x},${yy}q${60 + a.r() * 160},${(a.r() - 0.5) * 12} ${180 + a.r() * 300},0`, 1 + a.r()); } for (let j = 0; j < 2; j++) { const x = a.r() * w, yy = y + ph * 0.5; a.stroke(oval(x, yy, 16 + a.r() * 12, 7) + oval(x, yy, 7, 3), 1.4); } }
}
export function stones(a, x0, y0, x1, y1, c = '#6e6a66', s = 90) {
  a.shape(box(x0, y0, x1 - x0, y1 - y0), dark(c, 0.45), { ink: 0 });
  let row = 0; for (let y = y0; y < y1; y += s * 0.55, row++) for (let x = x0 - (row % 2 ? s * 0.5 : 0); x < x1; ) { const w = s * (0.75 + a.r() * 0.6), k = mix(c, a.r() < 0.5 ? '#2c2a2c' : '#a39c90', a.r() * 0.35); const j = () => (a.r() - 0.5) * 5; a.shape(`M${x + 3 + j()},${y + 3 + j()}L${x + w - 3 + j()},${y + 3 + j()}L${x + w - 3 + j()},${y + s * 0.55 - 3 + j()}L${x + 3 + j()},${y + s * 0.55 - 3 + j()}Z`, a.lin(0, y, 0, y + s * 0.55, light(k, 0.2), k, dark(k, 0.35)), { ink: 2.6 }); if (a.r() < 0.35) a.stroke(`M${x + w * 0.3},${y + 6}l${8 + j()},${12 + j()}l${-6},${10}`, 1.6); x += w; }
}
export function sky(a, h, ...cols) { a.shape(box(0, 0, a.w, h), a.lin(0, 0, 0, h, ...cols), { ink: 0 }); }
export function clouds(a, y, n, c, s = 1) { for (let i = 0; i < n; i++) { const x = a.r() * a.w, yy = y + (a.r() - 0.5) * a.h * 0.16, k = s * (0.7 + a.r() * 0.9) * (a.w / 1600); a.at(x, yy, k, () => { a.shape('M-120,20C-150,-10 -100,-40 -70,-22C-60,-62 0,-66 14,-30C40,-52 90,-40 84,-8C124,-8 126,24 96,24Z', a.lin(0, -50, 0, 26, light(c, 0.45), c, dark(c, 0.25)), { ink: 2.2, a: 0.9 }); a.stroke('M-66,2a16,16 0 1 1 22,10M2,-6a18,18 0 1 1 24,12M58,6a10,10 0 1 1 14,6', 1.8); }); } }
export function hills(a, y, c, amp = 60, seed = 3, o = {}) { const n = noise(seed); let d = `M-5,${a.h + 5}`; for (let x = -5; x <= a.w + 20; x += 20) d += `L${x},${y - (n(x / 230, seed) - 0.3) * amp * 2}`; const p = a.shape(d + `V${a.h + 5}Z`, a.lin(0, y - amp, 0, Math.min(a.h, y + amp * 4), light(c, 0.3), c, dark(c, 0.45)), { ink: 3, ...o }); return p; }
export function peaks(a, y, c, hgt, n, snow) { for (let i = 0; i < n; i++) { const x = ((i + 0.2 + a.r() * 0.6) / n) * a.w, h = hgt * (0.6 + a.r() * 0.6), w = h * (0.7 + a.r() * 0.4); a.shape(`M${x - w},${y}L${x - w * 0.3},${y - h * 0.62}L${x},${y - h}L${x + w * 0.35},${y - h * 0.55}L${x + w},${y}Z`, a.lin(x - w, 0, x + w, 0, light(c, 0.35), c, dark(c, 0.5)), { ink: 3 }); a.stroke(`M${x},${y - h}L${x + w * 0.05},${y - h * 0.5}L${x - w * 0.12},${y - h * 0.3}L${x + w * 0.06},${y}`, 2); if (snow) a.shape(`M${x - w * 0.17},${y - h * 0.79}L${x},${y - h}L${x + w * 0.16},${y - h * 0.79}L${x + w * 0.05},${y - h * 0.84}L${x},${y - h * 0.74}L${x - w * 0.07},${y - h * 0.83}Z`, '#f4f8fb', { ink: 2 }); } }
export function waves(a, y0, y1, c, rows = 7) { for (let i = 0; i < rows; i++) { const t = i / rows, y = y0 + (y1 - y0) * t, s = 46 + 70 * t; let d = `M${-s},${y}`; const off = a.r() * s; for (let x = -s + off - s; x < a.w + s; x += s) d += `L${x},${y}q${s * 0.55},${-s * 0.42} ${s * 0.72},${-s * 0.06}q${-s * 0.2},${-s * 0.02} ${-s * 0.24},${s * 0.12}q${s * 0.2},${s * 0.12} ${s * 0.52},${-s * 0.06}`; a.shape(d + `V${a.h + 5}H-60Z`, a.lin(0, y - s * 0.4, 0, y + s * 1.4, light(c, 0.55 - t * 0.2), mix(c, '#0a2030', t * 0.3), dark(c, 0.3 + t * 0.2)), { ink: 2.6 }); } }
export function drape(a, x, y, w, h, c, o = {}) { const n = 6, p = `M${x},${y}h${w}C${x + w * 0.86},${y + h * 0.4} ${x + w * 0.95},${y + h * 0.8} ${x + w * 0.7},${y + h}Q${x + w * 0.35},${y + h * 0.9} ${x},${y + h}Z`; const flip = o.flip; const f = () => { a.shape(p, a.lin(x, 0, x + w, 0, dark(c, 0.4), light(c, 0.2), dark(c, 0.25), light(c, 0.3), dark(c, 0.4), c, dark(c, 0.5)), { ink: 3.4, spot: o.spot }); for (let i = 1; i < n; i++) a.stroke(`M${x + (w * i) / n},${y}C${x + ((w * i) / n) * 0.9},${y + h * 0.4} ${x + ((w * i) / n) * 0.95},${y + h * 0.7} ${x + ((w * i) / n) * 0.72},${y + h * 0.95}`, 2.4); a.stroke(`M${x},${y + h * 0.94}Q${x + w * 0.35},${y + h * 0.84} ${x + w * 0.72},${y + h * 0.94}`, 2.6); }; if (flip) a.at(a.w, 0, [-1, 1], f); else f(); }
export function vignette(a, k = 0.6, col = '10,6,10') { const g = a.paint, R = Math.hypot(a.w, a.h) / 2; const r = g.createRadialGradient(a.w / 2, a.h / 2, R * 0.45, a.w / 2, a.h / 2, R); r.addColorStop(0, `rgba(${col},0)`); r.addColorStop(1, `rgba(${col},${k})`); g.fillStyle = r; g.fillRect(0, 0, a.w, a.h); }
export function rays(a, x, y, len, n, c, al = 0.16, from = 0.2, to = 2.9) { const g = a.paint; g.save(); g.globalCompositeOperation = 'screen'; for (let i = 0; i < n; i++) { const t = from + ((to - from) * (i + a.r() * 0.6)) / n, w = 0.03 + a.r() * 0.07; const G = g.createRadialGradient(x, y, 0, x, y, len); G.addColorStop(0, alpha(c, al)); G.addColorStop(1, alpha(c, 0)); g.fillStyle = G; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t - w) * len, y + Math.sin(t - w) * len); g.lineTo(x + Math.cos(t + w) * len, y + Math.sin(t + w) * len); g.fill(); } g.restore(); }
export function vine(a, x, y, len, c = '#4d6b3a', dir = 1, o = {}) { let d = `M${x},${y}`; const n = Math.round(len / 60), leaves = []; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; d += `q${s * 34 * dir},20 0,60`; leaves.push([x + s * 20 * dir, y + i * 60 + 30, s * dir]); } a.stroke(d, 5, '#2c2417'); for (const [lx, ly, s] of leaves) { P(a, `M${lx},${ly}q${s * 14},-26 ${s * 40},-14q${-s * 6},26 ${-s * 40},14Z`, a.lin(lx, ly - 20, lx, ly + 10, light(c, 0.35), dark(c, 0.2)), 2.2, { spot: o.spot }); a.stroke(`M${lx},${ly}l${s * 28},-10`, 1.4); P(a, oval(lx - s * 20, ly + 10, 6), '#c9962f', 2); } }
