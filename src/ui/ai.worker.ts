/** The enemy thinks here, away from the screen, so the game never freezes. */
import { choose, plannedPiece, type Level } from '../engine/ai';
import { review, type Tale } from '../engine/review';
import type { State } from '../engine/types';

export type Ask = { n: number; s: State; lv: Level; seed: number; kind: 'move' | 'plan' } | { n: number; kind: 'review'; tale: Tale };
self.onmessage = (e: MessageEvent<Ask>) => {
  const { n } = e.data;
  try {
    if (e.data.kind === 'review') return self.postMessage({ n, out: review(e.data.tale) });
    const { s, lv, seed, kind } = e.data;
    self.postMessage({ n, out: kind === 'move' ? choose(s, lv, seed) : plannedPiece(s, lv, seed) });
  } catch (x) {
    self.postMessage({ n, err: String(x) });
  }
};
