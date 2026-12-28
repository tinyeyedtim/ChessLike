// Final backgrounds, wide and tall. Bosses also get the same place in deep shadow, so color can flood in when he is found.
import { LAND, PORT, SCENES, scene } from './scenes.js';
export const GROUP = {};
for (const n of Object.keys(SCENES)) for (const [k, size] of [['wide', LAND], ['tall', PORT]]) GROUP[`${n}-${k}`] = () => {
  const s = scene(n, size), out = { [`scenes/${n}-${k}-color`]: { c: s.color, q: 0.8 } };
  if (n.startsWith('boss')) out[`scenes/${n}-${k}-ink`] = { c: s.ink, q: 0.6 };
  if (n.startsWith('under')) out[`scenes/${n}-${k}-spot`] = { c: s.spot, q: 0.7 };
  return out;
};
