import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CARDS } from '../src/data/cards';
import { BOSSES, LINES, UNDERBOSSES } from '../src/data/foes';
import { apart, PARTS, rgb, SWATCHES, tint, TOO_CLOSE } from '../src/ui/paint';

test('colors that look alike are close, and light against dark is not', () => {
  expect(apart(rgb('#4a4453'), rgb('#4a4453'))).toBe(0);
  expect(apart(rgb('#4a4453'), rgb('#54505c'))).toBeLessThan(TOO_CLOSE);
  expect(apart(rgb('#efe2c4'), rgb('#4a4453'))).toBeGreaterThan(TOO_CLOSE);
});
test('recoloring keeps light and shadow', () => {
  const c = rgb('#2f7a4f');
  const [dark, mid, light] = [0.4, 1, 1.5].map((k) => tint(c, k)[1]);
  expect(mid).toBe(c[1]);
  expect(dark).toBeLessThan(mid!);
  expect(light).toBeGreaterThan(mid!);
  expect(Math.max(...tint(rgb('#ffffff'), 3))).toBeLessThanOrEqual(255);
});
test('every picture the game asks for is there', () => {
  for (const c of CARDS) expect(existsSync(`public/art/cards/${c.id}.webp`), c.id).toBe(true);
  for (let i = 0; i < 5; i++) expect(existsSync(`public/art/merchant/${i}.webp`)).toBe(true);
  for (const set of ['light', ...BOSSES.map((b) => 'mine-' + b.id)]) for (const t of 'pnbrqk') expect(existsSync(`public/art/masks/${set}-${t}.webp`), set + t).toBe(true);
  for (const p of PARTS) expect(new Set(SWATCHES[p]).size).toBe(8);
});
test('everyone has a face, eyes, lines and pieces', () => {
  const all = ['light', 'dark', ...BOSSES.map((b) => b.id), ...UNDERBOSSES.map((u) => u.id)];
  for (const id of all) for (const f of [id, id + '-eyes']) expect(existsSync(`public/art/faces/${f}.webp`), f).toBe(true);
  for (const f of ['unknown', 'dark-ink', 'dark-eyes-ink']) expect(existsSync(`public/art/faces/${f}.webp`), f).toBe(true);
  for (const id of ['unknown', ...all.slice(1)]) for (const s of Object.values(LINES[id]!)) expect(s.length, id).toBeGreaterThan(2);
  for (const set of ['light', 'dark', ...BOSSES.flatMap((b) => [b.id, 'mine-' + b.id])]) for (const t of 'pnbrqk') for (const v of ['ink', 'color']) expect(existsSync(`public/art/pieces/${set}-${t}-${v}.webp`), set + t + v).toBe(true);
  for (const b of BOSSES) for (const w of ['wide', 'tall']) for (const v of ['ink', 'color']) expect(existsSync(`public/art/scenes/boss-${b.id}-${w}-${v}.webp`), b.id + w + v).toBe(true);
});
