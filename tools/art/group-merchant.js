// The merchant, five times, richer every time: blanket, cart, tent, hall, treasury. Same man, same nose, better clothes.
import { BLACK, Bold, cv, king, outline } from './lib/bold.js';
import { mix } from './kit.js';
import { dot } from './lib/shapes.js';
export const GROUP = {};
const duo = (c) => [c, mix(c, '#12081c', 0.55)], S2 = [-1, 1];
const LOOKS = [
  { cloth: '#8a6a3a', hat: '#6a7a2a', gold: '#a8622a', gem: '#c8cede', fur: '#8a7a5a', hair: '#9a9488' },
  { cloth: '#2aa03a', hat: '#c0501a', gold: '#d8902a', gem: '#e8141c', fur: '#c8a060', hair: '#a8a298' },
  { cloth: '#ff7a00', hat: '#0a8a9a', gold: '#ffb82a', gem: '#e8141c', fur: '#0a8a9a', hair: '#b8b2a8' },
  { cloth: '#2a3ae0', hat: '#a01a6a', gold: '#ffc42e', gem: '#3affd8', fur: '#8a5a3a', hair: '#ccc8c0' },
  { cloth: '#c0106a', hat: '#5a1ac0', gold: '#ffd84a', gem: '#e8141c', fur: '#ffffff', hair: '#f0ecf8' },
];
function man(n) {
  const L = LOOKS[n], c = cv(560, 660), x = c.getContext('2d'), R = new Bold(x, 'light', { w: 1.15, mid: 0, rim: '#ffd400' });
  R.P = { ...R.P, ...Object.fromEntries(Object.entries(L).map(([k, v]) => [k, duo(v)])), skin: duo('#e0a06a'), shade: duo('#a0502a'), iris: ['#2a8a3a', '#2a8a3a'], hole: [BLACK, BLACK], tooth: ['#ffd400', '#c07a00'] };
  x.translate(280, 330); x.scale(0.98, 0.98);
  king(R, { bad: 1, fur: n > 1, f: { skull: 'round', nose: 'hook', eye: 'sly', brow: 'arch', beard: 'full', must: 'curl', mouth: 'grin', ring: n > 1, old: 2, my: 92 },
    crown(R) {
      if (n < 2) { R.part('M-92,-62C-100,-150 -50,-186 10,-190C60,-196 120,-220 150,-176C120,-180 104,-150 92,-62Q0,-94 -92,-62Z', { k: 'hat', cx: 0, r: 100 }); R.part('M-104,-50Q0,-88 104,-50l-2,-28Q0,-116 -102,-78Z', { k: 'cloth', cx: 0, r: 104 }); if (n) { R.part('M60,-96C90,-170 100,-240 160,-270C160,-200 130,-140 84,-88Z', { k: 'gem', cx: 110, r: 40 }); R.line('M70,-94Q110,-180 154,-262', 3); } return; }
      R.part('M-112,-50C-150,-150 -70,-214 0,-216C70,-214 150,-150 112,-50Q0,-94 -112,-50Z', { k: 'hat', cx: 0, r: 124 });
      for (const [a, b] of [[-104, 60], [-60, 100], [0, 124]]) { R.line(`M${a},-64Q${a * 0.4},${-150} ${b},-190`, 3); R.line(`M${-a},-64Q${-a * 0.4},${-150} ${-b},-190`, 3); }
      R.part('M-114,-46Q0,-88 114,-46l2,-30Q0,-118 -116,-76Z', { k: 'gold', cx: 0, r: 114, flat: 1 });
      R.part('M-14,-120C-40,-190 -14,-260 26,-290C30,-230 30,-170 14,-120Z', { k: n > 3 ? 'fur' : 'gem', cx: 6, r: 30 });
      R.part('M0,-138l24,28l-24,30l-24,-30Z', { k: 'gem', cx: 0, r: 24 }); if (n > 2) for (const s of S2) for (let i = 1; i < 4; i++) R.part(dot(s * (24 + i * 22), -98 + i * i * 2.6, 7), { k: i % 2 ? 'gem' : 'fur', cx: s * 60, r: 7, ball: 1 });
    },
    last(R) {
      if (n > 1) for (let i = 0; i <= 12; i++) { const t = i / 12, X = -130 + t * 260, Y = 226 + Math.sin(t * 3.14) * 74; R.part(dot(X, Y, 14), { k: 'gold', cx: X, r: 14, ball: 1 }); }
      if (n > 1) { R.part(dot(0, 318, 32), { k: 'gold', cx: 0, r: 32, ball: 1 }); R.part(dot(0, 318, 16), { k: 'gem', cx: 0, r: 16, ball: 1 }); }
      if (!n) for (const [X, Y, k] of [[-150, 280, 'hat'], [130, 300, 'gem']]) { R.part(`M${X - 34},${Y - 28}l68,-5l5,58l-68,6Z`, { k, cx: X, r: 34 }); for (let i = -2; i <= 2; i++) R.line(`M${X + i * 14},${Y - 38}v16M${X + i * 14},${Y + 22}v16`, 3); }
      // One gold tooth and a coin held up
      R.part('M12,86h12v17h-12Z', { k: 'tooth', cx: 18, r: 6, thin: 1 });
      R.part(dot(196, 180, 44), { k: 'gold', cx: 196, r: 44, ball: 1 }); R.part(dot(196, 180, 28), { k: 'gold', cx: 196, r: 28 }); R.line('M184,194v-28l12,12l12,-12v28', 5);
      R.part('M150,330C140,270 146,232 168,214C176,206 190,212 186,226L180,240C196,216 214,206 226,214C240,226 220,240 214,254C230,246 240,254 230,268C222,282 214,300 212,340Z', { k: 'skin', cx: 186, r: 44 }); R.line('M186,240q10,14 6,30M212,254l-16,14', 2.4);
    } });
  return outline(outline(c, 3, BLACK), 4.5, '#ffffff');
}
for (let n = 0; n < 5; n++) GROUP['m' + n] = () => ({ [`merchant/${n}`]: { c: man(n), q: 0.86 } });
export const sheet = () => { const c = cv(2000, 480), x = c.getContext('2d'); x.fillStyle = '#5a8ad0'; x.fillRect(0, 0, 2000, 480); for (let n = 0; n < 5; n++) x.drawImage(man(n), n * 400, 0, 400, 471); return c; };
