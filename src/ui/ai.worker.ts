/** The enemy thinks here, away from the screen, so the game never freezes. */
import { choose, plannedPiece, type Level } from '../engine/ai';
import type { State } from '../engine/types';

export type Ask = { n: number; s: State; lv: Level; seed: number; kind: 'move' | 'plan' };
self.onmessage = (e: MessageEvent<Ask>) => {
  const { n, s, lv, seed, kind } = e.data;
  try {
    self.postMessage({ n, out: kind === 'move' ? choose(s, lv, seed) : plannedPiece(s, lv, seed) });
  } catch (x) {
    self.postMessage({ n, err: String(x) });
  }
};
