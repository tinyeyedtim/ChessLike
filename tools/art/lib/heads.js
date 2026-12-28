// Different heads: skull, nose, eyes, brows, mouth and beard are chosen one by one.
import { f1, rng } from './core.js'; import { dot } from './shapes.js';
const S2 = [-1, 1], n = (v) => f1(v);
/** [temple, cheek, jaw, jaw height, chin, chin height, roundness] */
const SKULL = { sharp: [78, 80, 52, 84, 18, 132, 4], square: [82, 88, 76, 96, 44, 128, 6], round: [80, 104, 88, 78, 40, 126, 26], long: [72, 72, 50, 104, 20, 160, 10], gaunt: [78, 66, 42, 92, 20, 148, 6], wide: [86, 112, 98, 90, 58, 128, 16], heart: [84, 86, 46, 74, 12, 122, 6], brute: [80, 92, 92, 108, 62, 146, 6] };
const NOSE = {
  straight: ['M-7,-14L-16,34Q-22,46 -10,48Q0,56 10,48Q22,46 16,34L7,-14Q0,-20 -7,-14Z', 'M-12,46q4,-5 7,0M12,46q-4,-5 -7,0'],
  hook: ['M-9,-18Q-26,8 -22,36Q-22,62 2,66Q10,58 18,46Q22,40 14,32L8,-18Q0,-24 -9,-18Z', 'M-14,46q8,-6 12,4M14,42q-4,-4 -8,0M-20,10q8,-2 12,4'],
  broad: ['M-10,-10Q-14,14 -26,26Q-40,40 -26,52Q0,62 26,52Q40,40 26,26Q14,14 10,-10Q0,-18 -10,-10Z', 'M-22,48q8,-8 14,0M22,48q-8,-8 -14,0M-32,34q2,-8 8,-8M32,34q-2,-8 -8,-8'],
  long: ['M-6,-16L-13,50Q-20,66 -8,68Q0,78 8,68Q20,66 13,50L6,-16Q0,-22 -6,-16Z', 'M-10,64q4,-5 6,0M10,64q-4,-5 -6,0'],
  broken: ['M-8,-16L-20,8L-6,20L-22,40Q-24,52 -8,50Q2,58 14,48Q24,44 16,34L20,14L8,-16Q0,-20 -8,-16Z', 'M-16,46q6,-6 10,0M16,44q-6,-6 -10,0M-20,6l24,8M-16,14l18,6'],
  bulb: ['M-7,-12L-14,20Q-34,26 -30,44Q-24,60 0,60Q24,60 30,44Q34,26 14,20L7,-12Q0,-18 -7,-12Z', 'M-18,52q6,-6 10,0M18,52q-6,-6 -10,0M-20,32q4,-6 10,-6'],
  snub: ['M-5,4L-14,28Q-20,42 0,42Q20,42 14,28L5,4Q0,0 -5,4Z', 'M-9,38q4,-6 7,0M9,38q-4,-6 -7,0'],
};
/** Eyes: [half width, height up, height down, tilt, y, pupil] */
const EYE = { fierce: [19, 9, 4, 3, -8, 'slit'], tired: [18, 5, 8, -5, -4, 'dot'], round: [16, 16, 13, 0, -6, 'dot'], narrow: [21, 3, 3, 5, -8, 'none'], sly: [20, 7, 3, 7, -8, 'dot'], small: [11, 7, 6, 0, -6, 'dot'], sad: [19, 9, 6, -8, -6, 'dot'], wide: [20, 13, 9, 2, -8, 'dot'] };
export function head(R, f, o = {}) {
  const [tw, cw, jw, jy, hw, cy, rd] = SKULL[f.skull], B = { cx: 0, r: Math.max(cw, 84) }, hair = f.hairKey ?? 'hair', g = rng(f.seed ?? 6), old = f.old ?? 0;
  for (const s of S2) { const e = cw - 6, k = f.ears ?? 1; R.part(`M${s * e},${-26 * k}q${s * 26 * k},${-16 * k} ${s * 22 * k},${18 * k}q${s * -4},${28 * k} ${s * -20 * k},${30 * k}Z`, { k: 'skin', cx: s * 50, r: 60 }); if (f.ring) R.part(dot(s * (e + 12), 26 * k, 7), { k: 'gold', cx: s * e, r: 7, thin: 1 }); }
  R.part(`M${-tw},-74C${-cw - 10},-14 ${-cw - 2},40 ${-jw},${jy}L${-hw},${cy}Q0,${cy + rd} ${hw},${cy}L${jw},${jy}C${cw + 2},40 ${cw + 10},-14 ${tw},-74Q0,-98 ${-tw},-74Z`, { k: 'skin', ...B });
  if (f.warpaint) for (const s of S2) R.part(`M${s * 20},14L${s * 78},6L${s * 74},26L${s * 26},30Z`, { k: 'cloth', cx: 0, r: 80, thin: 1 });
  // Lines: hollow cheeks for the thin, folds for the old, chin for the strong
  for (const s of S2) {
    if (['gaunt', 'long', 'sharp'].includes(f.skull)) R.part(`M${s * (cw - 6)},26Q${s * (jw + 4)},44 ${s * (jw - 12)},${jy - 8}Q${s * (jw + 12)},${jy - 20} ${s * (cw - 6)},26Z`, { k: 'shade', cx: 0, r: 92, thin: 1 });
    if (['round', 'wide'].includes(f.skull)) R.line(`M${s * 34},48Q${s * 52},64 ${s * 46},86M${s * (cw - 12)},30Q${s * (cw - 24)},50 ${s * (cw - 14)},66`, 2.2);
    for (let i = 0; i <= old; i++) R.line(`M${s * (22 + i * 3)},${16 + i * 7}q${s * 14},${7 - i} ${s * 30},${2 - i}`, 1.7);
    if (old > 1) R.line(`M${s * 28},44q${s * 14},14 ${s * 10},32M${s * 70},-18l${s * 12},-7M${s * 70},-10l${s * 13},0`, 2);
  }
  if (['square', 'brute'].includes(f.skull)) R.line(`M0,${cy - 16}v10M${-hw - 6},${jy + 6}q8,-8 14,-6M${hw + 6},${jy + 6}q-8,-8 -14,-6`, 2.4);
  for (let i = 0; i <= old; i++) R.line(`M${-34 + i * 4},${-52 - i * 7}q${34 - i * 4},${-9} ${68 - i * 8},0`, 1.4);
  // Eyes
  const [ew, up, dn, tl, ey, pu] = EYE[f.eye], X = f.apart ?? 38, lit = f.lit ? 'glow' : 'eye';
  if (o.eyes) o.eyes(R); else for (const s of S2) {
    if (f.patch === s) { R.part(`M${s * (X - 26)},-30L${s * (X + 30)},-36L${s * (X + 26)},12Q${s * X},24 ${s * (X - 22)},8Z`, { k: 'hole', cx: s * X, r: 30, thin: 1 }); R.line(`M${s * (X - 26)},-28L${-s * 84},-54M${s * (X + 28)},-32L${s * 90},-42`, 5); continue; }
    const p = (a, b) => `${n(s * (X + a))},${n(ey + b - (a / ew) * tl)}`;
    R.part(`M${p(-ew - 7, 2)}Q${p(0, -up - 12)} ${p(ew + 8, 0)}Q${p(4, dn + 12)} ${p(-ew - 7, 2)}Z`, { k: 'shade', cx: 0, r: 92, thin: 1 });
    R.part(`M${p(-ew, 0)}Q${p(0, -up * 1.6)} ${p(ew, 0)}Q${p(2, dn * 1.6)} ${p(-ew, 0)}Z`, { k: lit, cx: s * X, r: 8, thin: 1, eye: 1 });
    if (pu !== 'none') { if (!f.lit) R.part(dot(s * X, ey, Math.min(6.5, up)), { k: 'iris', cx: s * X, r: 5, thin: 1, eye: 1 }); R.part(dot(s * X, ey, pu === 'slit' ? 2 : 3, pu === 'slit' ? 5 : 3.2), { k: 'hole', cx: s * X, r: 3, thin: 1, eye: 1 }); }
    if (['tired', 'sad'].includes(f.eye)) R.line(`M${p(-ew, dn + 5)}Q${p(0, dn + 16)} ${p(ew, dn + 4)}`, 2.2);
    if (f.lid) R.part(`M${p(-ew - 4, 0)}Q${p(0, -up * 1.6 - 5)} ${p(ew + 4, -1)}Q${p(0, -up * 0.5)} ${p(-ew - 4, 0)}Z`, { k: 'skin', cx: 0, r: 92, thin: 1 });
  }
  // Brows
  const by = ey - up - 10, br = f.brow;
  if (br && br !== 'none') for (const s of S2) {
    if (f.patch === s) continue;
    const q = { angry: [-14, 13, 8], thin: [-3, 5, 2], bushy: [-4, 20, 14], arch: [-2, 9, -16], flat: [-2, 14, 0], worried: [8, 9, -3], uni: [-6, 14, 5] }[br], [a, h, t] = q, x0 = br === 'uni' ? 0 : X - 27;
    R.part(`M${s * x0},${by + t}Q${s * X},${by - h * 0.5 + Math.min(0, t)} ${s * (X + 36)},${by + a - 4}Q${s * (X + 6)},${by - h - 3 + Math.min(0, t)} ${s * x0},${by + t - h}Z`, { k: hair, cx: 0, r: 92, thin: 1 });
    if (br === 'bushy') for (let i = 0; i < 9; i++) R.line(`M${s * (X - 24 + i * 7)},${by - 2 - (i % 3) * 3}l${s * (3 + g() * 7)},${-9 - g() * 9}`, 2.6);
  }
  if (br === 'angry' || br === 'uni') R.line('M-5,-26q-3,-8 -1,-16M5,-26q3,-8 1,-16', 2.2);
  const N = NOSE[f.nose]; R.part(N[0], { k: 'skin', cx: -2, r: 22, thin: 1 }); R.line(N[1], 2.4);
  for (const s of f.scars ?? []) { R.line(s, 3); }
  // Mouth and beard
  const my = f.my ?? (f.nose === 'long' || f.nose === 'hook' ? 88 : 80), bd = f.beard ?? 'none';
  if (o.mouth) return o.mouth(R);
  const strands = (w, y0, y1, k = 1) => { for (let i = -8; i <= 8; i++) { const a = i / 8; R.line(`M${n(a * w)},${n(y0 - a * a * 16)}Q${n(a * w * 1.06)},${n((y0 + y1) / 2)} ${n(a * w * k)},${n(y1 - Math.abs(a) * 26)}`, 1.6); } };
  if (bd === 'full') { R.part(`M${-cw + 4},14C${-cw - 12},${cy - 40} ${-jw - 6},${cy + 30} 0,${cy + 44}C${jw + 6},${cy + 30} ${cw + 12},${cy - 40} ${cw - 4},14Q${cw * 0.7},54 40,${my - 14}Q0,${my - 2} -40,${my - 14}Q${-cw * 0.7},54 ${-cw + 4},14Z`, { k: hair, cx: 0, r: cw }); strands(cw - 14, my + 18, cy + 34, 0.7); }
  if (bd === 'point') { R.part(`M-62,62Q-52,${cy - 12} -32,${cy - 4}L0,${cy + 96}L32,${cy - 4}Q52,${cy - 12} 62,62Q0,${my + 2} -62,62Z`, { k: hair, cx: 0, r: 60 }); strands(48, my + 10, cy + 84, 0.12); }
  if (bd === 'goatee') { R.part(`M-20,${my + 16}Q-26,${cy} 0,${cy + 38}Q26,${cy} 20,${my + 16}Q0,${my + 24} -20,${my + 16}Z`, { k: hair, cx: 0, r: 22 }); }
  if (bd === 'chops') for (const s of S2) { R.part(`M${s * (cw + 4)},-34C${s * (cw + 26)},20 ${s * (cw + 10)},${jy} ${s * (jw - 14)},${jy + 18}Q${s * 40},${my + 4} ${s * 40},${my - 10}Q${s * (cw - 18)},30 ${s * (cw + 4)},-34Z`, { k: hair, cx: s * 70, r: 40 }); for (let i = 0; i < 6; i++) R.line(`M${s * (cw - 4 - i * 5)},${8 + i * 11}l${s * 16},${16}`, 2); }
  if (bd === 'stubble') { let d = ''; for (let i = 0; i < 90; i++) { const a = (g() - 0.5) * 2, x = a * (jw + 2), y = my - 6 + Math.abs(a) * -14 + g() * (cy - my + 4 - Math.abs(a) * 24); d += `M${n(x)},${n(y)}l${n(a * 2)},4`; } R.line(d, 1.5); }
  if (bd === 'braids') { R.part(`M${-jw},50Q${-jw - 4},${cy + 4} -44,${cy + 16}H44Q${jw + 4},${cy + 4} ${jw},50Q0,${my + 6} ${-jw},50Z`, { k: hair, cx: 0, r: jw }); for (const x of [-34, 0, 34]) { for (let i = 0; i < 5; i++) R.part(dot(x * (1 + i * 0.04), cy + 18 + i * 19 + (x ? 0 : 12), 13 - i, 12), { k: hair, cx: x, r: 13 }); R.part(`M${x * 1.18 - 9},${cy + 108 + (x ? 0 : 12)}h18v12h-18Z`, { k: 'gold', cx: x, r: 9, thin: 1 }); } strands(jw - 16, my + 14, cy + 14, 0.8); }
  const m = f.mouth ?? 'line', M = {
    line: () => { R.line(`M-30,${my}Q0,${my + 5} 30,${my}`, 4); R.line(`M-14,${my + 13}q14,5 28,0`, 2); },
    frown: () => { R.line(`M-36,${my + 10}Q0,${my - 12} 36,${my + 10}M-38,${my + 8}l-6,9M38,${my + 8}l6,9`, 4); R.line(`M-14,${my + 16}q14,-5 28,0`, 2.4); },
    snarl: () => { R.part(`M-42,${my + 6}Q-20,${my - 14} 0,${my - 6}Q20,${my - 14} 44,${my - 2}Q36,${my + 24} 0,${my + 20}Q-34,${my + 24} -42,${my + 6}Z`, { k: 'hole', cx: 0, r: 42, thin: 1 }); for (let i = -3; i <= 3; i++) R.part(`M${i * 11 - 5},${my - 5 + Math.abs(i)}h10v${Math.abs(i) === 2 ? 15 : 9}h-10Z`, { k: 'pearl', cx: i * 11, r: 5, thin: 1 }); },
    grin: () => { R.part(`M-48,${my - 12}Q0,${my + 8} 50,${my - 20}Q40,${my + 24} 0,${my + 24}Q-38,${my + 20} -48,${my - 12}Z`, { k: 'pearl', cx: 0, r: 90, flat: 1 }); R.line(`M-42,${my + 2}Q0,${my + 16} 45,${my - 6}M-24,${my - 5}v22M-8,${my - 2}v26M8,${my - 2}v26M25,${my - 8}v25`, 2.2); },
    smirk: () => { R.line(`M-26,${my + 6}Q10,${my + 8} 40,${my - 12}M40,${my - 18}q6,8 0,14`, 4.2); R.line(`M-10,${my + 17}q14,3 24,-3`, 2); },
    small: () => { R.line(`M-15,${my}Q0,${my + 4} 15,${my}`, 4.4); R.line(`M-8,${my + 11}q8,3 16,0`, 2); },
  }; M[m]();
  const mu = f.must; // Mustaches
  if (mu === 'droop') for (const s of S2) R.part(`M0,${my - 18}Q${s * 34},${my - 28} ${s * 48},${my + 4}Q${s * 58},${my + 50} ${s * 46},${my + 82}Q${s * 42},${my + 40} ${s * 32},${my + 14}Q${s * 20},${my - 4} 0,${my - 6}Z`, { k: hair, cx: 0, r: 80, thin: 1 });
  if (mu === 'curl') for (const s of S2) { R.part(`M0,${my - 16}Q${s * 26},${my - 28} ${s * 52},${my - 14}Q${s * 78},${my - 6} ${s * 84},${my - 34}Q${s * 92},${my + 4} ${s * 56},${my + 2}Q${s * 26},${my} 0,${my - 6}Z`, { k: hair, cx: 0, r: 80, thin: 1 }); }
  if (mu === 'brush') { R.part(`M-40,${my + 2}Q-34,${my - 24} 0,${my - 22}Q34,${my - 24} 40,${my + 2}Q0,${my - 6} -40,${my + 2}Z`, { k: hair, cx: 0, r: 40, thin: 1 }); for (let i = -5; i <= 5; i++) R.line(`M${i * 6},${my - 19}l${i},16`, 1.8); }
  if (mu === 'thin') R.line(`M-2,${my - 14}Q-20,${my - 16} -38,${my - 4}M2,${my - 14}Q20,${my - 16} 38,${my - 4}`, 4.5);
  if (mu === 'walrus') { R.part(`M0,${my - 20}Q-40,${my - 34} -66,${my + 20}Q-50,${my + 34} -34,${my + 26}Q-14,${my + 34} 0,${my + 12}Q14,${my + 34} 34,${my + 26}Q50,${my + 34} 66,${my + 20}Q40,${my - 34} 0,${my - 20}Z`, { k: hair, cx: 0, r: 70 }); for (let i = -6; i <= 6; i++) R.line(`M${i * 5},${my - 14 + Math.abs(i)}L${i * 9},${my + 22}`, 1.8); }
}
