// Final backgrounds, wide and tall. Fights get an ink version too, so color can flood in.
import { LAND, PORT, SCENES, scene } from './scenes.js';
export const GROUP = {};
for (const n of Object.keys(SCENES)) for (const [k, size] of [['wide', LAND], ['tall', PORT]]) GROUP[`${n}-${k}`] = () => {
  const s = scene(n, size), out = {}, add = (v) => (out[`scenes/${n}-${k}-${v}`] = { c: s[v], q: v === 'spot' ? 0.7 : 0.8 });
  if (/^(desk|under|boss)/.test(n)) add('ink');
  if (n === 'death') add('ink'); else if (!n.startsWith('under')) add('color');
  if (n.startsWith('under')) add('spot');
  return out;
};
