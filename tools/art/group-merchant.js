// The merchant, five times, richer every time: blanket, cart, tent, hall, treasury.
import { Art, dark, finish, light } from './kit.js';
import { box, oval, prop } from './props.js';
export const GROUP = {};
const W = 440, H = 520, X = 220;
const LOOKS = [
  { robe: '#6d5a48', under: '#8a7a62', hat: '#5a4a3c', beard: '#8d8272' },
  { robe: '#56703f', under: '#b89a62', hat: '#7a4a2a', beard: '#8d8272' },
  { robe: '#a34a2c', under: '#d8b46a', hat: '#2f6a6a', beard: '#94897a' },
  { robe: '#3d3f86', under: '#c9a24a', hat: '#7a2540', beard: '#a59b8c' },
  { robe: '#7a1f3a', under: '#e0b84e', hat: '#4a2a6a', beard: '#cfc6b6' },
];
function man(n) {
  const L = LOOKS[n], a = new Art(W, H, 400 + n), big = n * 7;
  const gold = (x0, x1) => a.lin(x0, 0, x1, 0, '#7a4d10', '#f1c75a', '#fff2b8', '#c98f27', '#6b420c');
  // Body
  a.shape(`M${X - 120 - big},${H + 5}C${X - 135 - big},${H - 130} ${X - 100 - big},${H - 205} ${X - 46},${H - 228}H${X + 46}C${X + 100 + big},${H - 205} ${X + 135 + big},${H - 130} ${X + 120 + big},${H + 5}Z`, a.lin(X - 130, 0, X + 130, 0, dark(L.robe, 0.45), L.robe, light(L.robe, 0.25), L.robe, dark(L.robe, 0.55)), { ink: 5 });
  a.shape(`M${X - 34},${H - 224}L${X - 26},${H + 5}H${X + 26}L${X + 34},${H - 224}Z`, a.lin(X - 34, 0, X + 34, 0, dark(L.under, 0.35), light(L.under, 0.25), dark(L.under, 0.3)), { ink: 3.4 });
  for (const d of [-1, 1]) a.stroke(`M${X + d * 60},${H - 196}Q${X + d * 78},${H - 100} ${X + d * 66},${H}M${X + d * 92},${H - 160}Q${X + d * 108},${H - 80} ${X + d * 100},${H}`, 2.6);
  if (n === 0) { for (const [x, y, c, r] of [[X - 80, H - 90, '#8a6a4a', -0.2], [X + 84, H - 130, '#5f6a58', 0.2]]) a.at(x, y, 1, r, () => { a.shape(box(-20, -18, 40, 36), c, { ink: 2.6 }); a.stroke('M-14,-24v12M0,-24v12M14,-24v12M-14,12v12M0,12v12M14,12v12M-26,-8h12M-26,8h12M14,-8h12M14,8h12', 2.2); }); a.stroke(`M${X - 30},${H - 60}q30,14 60,0`, 9, '#a58a5a'); }
  if (n === 1) { a.shape(`M${X - 70},${H - 226}Q${X},${H - 176} ${X + 70},${H - 226}L${X + 62},${H - 192}Q${X},${H - 146} ${X - 62},${H - 192}Z`, '#c25a3a', { ink: 3.6 }); a.shape(`M${X + 28},${H - 176}l34,86l-30,8l-20,-88Z`, '#b04c30', { ink: 3.4 }); }
  if (n === 2) for (const d of [-1, 1]) for (let i = 0; i < 4; i++) a.stroke(`M${X + d * (52 + i * 19)},${H - 208 + i * 14}Q${X + d * (64 + i * 21)},${H - 90} ${X + d * (54 + i * 20)},${H}`, 6, i % 2 ? '#e6c06a' : '#2f6a6a');
  if (n >= 3) { const c = n === 3 ? '#8a6a48' : '#f7f1e2'; a.shape(`M${X - 104},${H - 206}C${X - 70},${H - 262} ${X + 70},${H - 262} ${X + 104},${H - 206}C${X + 84},${H - 150} ${X + 48},${H - 130} ${X + 40},${H + 5}H${X + 14}L${X},${H - 170}L${X - 14},${H + 5}H${X - 40}C${X - 48},${H - 130} ${X - 84},${H - 150} ${X - 104},${H - 206}Z`, a.lin(X - 100, 0, X + 100, 0, dark(c, 0.3), light(c, 0.3), c, dark(c, 0.3)), { ink: 4 }); for (let i = 0; i < 16; i++) { const d = i % 2 ? 1 : -1, y = H - 210 + i * 13; a.stroke(n === 3 ? `M${X + d * (70 - i * 2.6)},${y}l${d * -4},14` : `M${X + d * (62 - i * 2.4)},${y}l-3,11M${X + d * (62 - i * 2.4)},${y}l3,11`, 3, n === 3 ? '#3a2a1c' : '#1d1512'); } }
  if (n >= 2) { let d = ''; for (let i = 0; i <= 10; i++) { const t = i / 10, x = X - 62 + t * 124, y = H - 196 + Math.sin(t * Math.PI) * (n === 4 ? 96 : 66); d += oval(x, y, 8, 7); } a.shape(d, gold(X - 62, X + 62), { ink: 2.8 }); a.shape(oval(X, H - 100 + (n === 4 ? 14 : -18), 20), gold(X - 20, X + 20), { ink: 3.4 }); a.shape(oval(X, H - 100 + (n === 4 ? 14 : -18), 9), n === 4 ? '#c0322b' : '#2f7a6a', { ink: 2.4 }); }
  // Head
  const y = 226, skin = '#d9a77c';
  for (const d of [-1, 1]) a.shape(oval(X + d * 64, y + 10, 15, 21), skin, { ink: 3.6 });
  a.shape(`M${X - 62},${y - 40}C${X - 74},${y + 30} ${X - 50},${y + 84} ${X},${y + 88}C${X + 50},${y + 84} ${X + 74},${y + 30} ${X + 62},${y - 40}Q${X},${y - 84} ${X - 62},${y - 40}Z`, a.rad(X - 20, y - 14, 118, light(skin, 0.45), skin, dark(skin, 0.45)), { ink: 5 });
  // Beard, longer and better combed with money
  const l = 60 + n * 12, B = L.beard;
  a.shape(`M${X - 65},${y + 18}C${X - 72},${y + 70} ${X - 44},${y + 78 + l * 0.6} ${X + (n ? 0 : -8)},${y + 72 + l}C${X + 44},${y + 78 + l * 0.6} ${X + 72},${y + 70} ${X + 65},${y + 18}C${X + 46},${y + 46} ${X + 26},${y + 36} ${X},${y + 40}C${X - 26},${y + 36} ${X - 46},${y + 46} ${X - 65},${y + 18}Z`, a.lin(X - 60, 0, X + 60, 0, dark(B, 0.35), light(B, 0.35), B, dark(B, 0.4)), { ink: 4.4 });
  for (const k of [-40, -22, 0, 22, 40]) a.stroke(`M${X + k},${y + 62}Q${X + k * 0.9 + (n ? 0 : 6)},${y + 80 + l * 0.3} ${X + k * 0.55},${y + 66 + l * 0.72}`, 2.4);
  a.stroke(`M${X - 20},${y + 54}Q${X + 2},${y + 66 + n} ${X + 26},${y + 50 - n * 1.5}`, 5);
  a.shape(`M${X},${y + 34}C${X - 20},${y + 22} ${X - 44},${y + 34} ${X - 54},${y + 48}C${X - 36},${y + 50} ${X - 14},${y + 52} ${X},${y + 42}C${X + 14},${y + 52} ${X + 36},${y + 50} ${X + 54},${y + 48}C${X + 44},${y + 34} ${X + 20},${y + 22} ${X},${y + 34}Z`, light(B, 0.12), { ink: 3.4 });
  // Eyes: one always a little narrowed
  for (const d of [-1, 1]) { const h = d < 0 ? 9 : 12.5; a.shape(oval(X + d * 27, y - 8, 14, h), '#fdf6e4', { ink: 3 }); a.shape(oval(X + d * 27 + 4, y - 6, 6, Math.min(6, h - 2)), '#3a2618', { ink: 0 }); a.shape(oval(X + d * 27 + 6, y - 9, 2), '#ffffff', { ink: 0 }); a.stroke(`M${X + d * 27 - 12},${y + 10}q12,6 24,0`, 2); }
  a.stroke(`M${X - 48},${y - 24}Q${X - 28},${y - 28} ${X - 10},${y - 18}`, 9, dark(B, 0.35)); a.stroke(`M${X + 10},${y - 30}Q${X + 30},${y - 44} ${X + 48},${y - 30}`, 9, dark(B, 0.35));
  a.shape(`M${X - 9},${y - 14}C${X - 14},${y + 8} ${X - 26},${y + 14} ${X - 22},${y + 28}Q${X},${y + 42} ${X + 24},${y + 28}C${X + 28},${y + 12} ${X + 12},${y + 8} ${X + 9},${y - 14}`, a.rad(X - 4, y + 16, 34, '#efbf95', '#d08d63', '#a8623f'), { ink: 3.8 });
  // Hat
  const T = L.hat, wash = a.lin(X - 90, 0, X + 90, 0, dark(T, 0.45), light(T, 0.25), T, dark(T, 0.5));
  if (n === 0) { a.shape(`M${X - 84},${y + 46}C${X - 104},${y - 60} ${X - 60},${y - 140} ${X + 18},${y - 146}C${X + 64},${y - 140} ${X + 104},${y - 60} ${X + 84},${y + 46}C${X + 72},${y + 20} ${X + 74},${y - 30} ${X + 52},${y - 52}Q${X},${y - 86} ${X - 52},${y - 52}C${X - 74},${y - 30} ${X - 72},${y + 20} ${X - 84},${y + 46}Z`, wash, { ink: 5 }); a.at(X + 34, y - 100, 1, 0.3, () => { a.shape(box(-15, -13, 30, 26), '#8a6a4a', { ink: 2.4 }); a.stroke('M-10,-18v10M4,-18v10M-10,8v10M4,8v10', 2); }); }
  if (n === 1) { a.shape(`M${X - 56},${y - 54}C${X - 60},${y - 140} ${X + 50},${y - 150} ${X + 58},${y - 54}Z`, wash, { ink: 4.6 }); a.shape(`M${X - 112},${y - 42}Q${X},${y - 86} ${X + 112},${y - 42}Q${X},${y - 24} ${X - 112},${y - 42}Z`, wash, { ink: 4.6 }); a.at(X + 40, y - 62, 0.85, 0.5, () => prop.quill(a, { color: '#d8c9a0' })); }
  if (n === 2) { a.shape(`M${X - 70},${y - 34}C${X - 104},${y - 110} ${X - 40},${y - 150} ${X},${y - 148}C${X + 40},${y - 150} ${X + 104},${y - 110} ${X + 70},${y - 34}Q${X},${y - 80} ${X - 70},${y - 34}Z`, wash, { ink: 5 }); a.stroke(`M${X - 80},${y - 70}Q${X},${y - 134} ${X + 80},${y - 70}M${X - 72},${y - 104}Q${X},${y - 146} ${X + 72},${y - 104}M${X - 30},${y - 60}Q${X + 20},${y - 100} ${X + 66},${y - 118}`, 3.4); a.shape(oval(X, y - 76, 14, 17), '#e0b84e', { ink: 3.4 }); a.shape(oval(X + 64, y + 38, 9), null, { ink: 6 }); a.shape(oval(X + 64, y + 38, 9), null, { ink: 3, inkColor: '#f1c75a' }); }
  if (n >= 3) {
    a.shape(`M${X - 78},${y - 48}C${X - 126},${y - 120} ${X - 60},${y - 164} ${X + 10},${y - 158}C${X + 96},${y - 158} ${X + 134},${y - 100} ${X + 80},${y - 48}Z`, wash, { ink: 5 }); a.stroke(`M${X - 60},${y - 70}Q${X - 40},${y - 130} ${X},${y - 150}M${X + 10},${y - 72}Q${X + 22},${y - 120} ${X + 20},${y - 154}M${X + 60},${y - 74}Q${X + 76},${y - 110} ${X + 50},${y - 146}`, 2.8);
    a.shape(`M${X - 80},${y - 32}Q${X},${y - 76} ${X + 80},${y - 32}V${y - 60}Q${X},${y - 104} ${X - 80},${y - 60}Z`, n === 3 ? a.lin(X - 80, 0, X + 80, 0, '#4a3524', '#a8855c', '#4a3524') : gold(X - 80, X + 80), { ink: 4 });
    a.shape(oval(X, y - 78, 13, 15), n === 3 ? '#4fa08a' : '#c0322b', { ink: 3.4 });
    a.at(X + 62, y - 84, n === 3 ? 0.75 : 0.95, 0.25, () => prop.quill(a, { color: n === 3 ? '#f1ead6' : '#d9507a' }));
    if (n === 4) for (const k of [-54, -28, 28, 54]) a.shape(oval(X + k, y - 60 - 10 * Math.cos(k / 40), 6), k % 54 ? '#4fa0d8' : '#5fa34f', { ink: 2.2 });
  }
  // Hands and what he holds
  const hand = (x, h, f = 1) => { a.at(x, h, [f, 1], () => { a.shape('M-24,40C-34,10 -26,-14 -6,-18C12,-22 28,-10 28,8C28,26 22,36 18,44Z', skin, { ink: 4 }); a.stroke('M-4,-16q-6,14 0,26M10,-16q-4,14 2,26M22,-6q-4,10 0,18', 2.6); if (n >= 3) { a.shape(oval(2, 2, 7, 5), '#f1c75a', { ink: 2.2 }); a.shape(oval(2, -3, 5), n === 4 ? '#c0322b' : '#4fa08a', { ink: 2 }); } }); a.at(x, h, [f, 1], () => a.shape('M-34,34H30L44,96H-52Z', a.lin(-40, 0, 40, 0, dark(L.robe, 0.3), light(L.robe, 0.2), dark(L.robe, 0.4)), { ink: 4 })); };
  if (n === 0) { a.at(74, 430, 0.8, () => prop.candle(a, { glow: 90 })); hand(74, 436); }
  if (n === 1) { a.at(80, 440, 1, () => { a.shape('M-34,0C-48,-40 -26,-58 -12,-66L-18,-82H18L12,-66C26,-58 48,-40 34,0Z', '#a87a4a', { ink: 4 }); a.stroke('M-14,-66h28', 5); }); hand(84, 444); }
  if (n === 2) { a.at(72, 440, 0.95, () => prop.lantern(a, {})); hand(76, 444); }
  if (n >= 3) { a.at(82, 440, n === 4 ? 1.15 : 0.9, () => { for (let i = 0; i < (n === 4 ? 8 : 5); i++) a.shape(oval((i % 3) * 5 - 5, -i * 11, 27, 9), gold(-28, 28), { ink: 2.6 }); }); hand(82, 444); }
  hand(364, 440, -1); a.shape(oval(364, 402, 21), gold(343, 385), { ink: 3.6 }); a.stroke(oval(364, 402, 14), 2); a.stroke('M358,408v-12l6,5l6,-5v12Z', 2);
  return a;
}
for (let n = 0; n < 5; n++) GROUP['stage' + n] = () => ({ ['merchant/' + n]: { c: finish(man(n), { brush: { sizes: [11, 6, 3], gap: 0.8, jitter: 15 }, wobble: 1.6, wobbleScale: 24 }).color, q: 0.86 } });
