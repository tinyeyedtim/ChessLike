/** What an enemy piece could do, worked out only from what the player may know. */
import { attacks, gen, up } from './moves';
import { known, legal } from './play';
import type { Fx, Move, Piece, State } from './types';

export interface Reach {
  sq: number;
  /** 'guard': a pawn could capture here, but only if something stands on it. */
  kind: 'move' | 'take' | 'guard';
  /** The upgrade or card that allows this move, or 'arch' for a knight's move given by a card. '' for normal chess. */
  by: string;
  once: boolean;
}

/** The squares a visible enemy piece could go to if it were his turn now. */
export function reach(real: State, id: number): Reach[] {
  const k = known(real, 0);
  const s: State = { ...k, turn: 1, bonus: null, zug: 0, moved: [], ep: -1, last: [0, k.last[1]], ev: null };
  const p = s.ps.find((x) => x.id === id && x.side === 1);
  if (!p || s.over) return [];
  /** The same piece with only some of its extras. */
  const goes = (ups: readonly string[], fx: Fx, arch: boolean): Set<number> => {
    const q: Piece = { ...p, ups, u: { ...p.u, arch: arch ? 1 : 0 } };
    const t: State = { ...s, fx: [s.fx[0], fx], ps: s.ps.map((x) => (x === p ? q : x)), b: s.b.map((x) => (x === p ? q : x)) };
    const out: Move[] = [];
    gen(t, q, out);
    return new Set(out.flatMap((m) => (m.k === 'm' ? [m.to] : [])));
  };
  const plain = goes([], {}, false);
  const extras: [string, Set<number>][] = [
    ...[...new Set(p.ups)].map((u): [string, Set<number>] => [u, goes(p.ups.filter((x) => x === u), {}, false)]),
    ...(p.u.arch ? [['arch', goes([], {}, true)] as [string, Set<number>]] : []),
    ...Object.keys(s.fx[1]).map((c): [string, Set<number>] => [c, goes([], { [c]: s.fx[1][c]! }, false)]),
  ];
  const out = new Map<number, Reach>();
  for (const m of legal(s)) {
    if (m.k !== 'm' || m.id !== id || (out.has(m.to) && m.use)) continue;
    const by = plain.has(m.to) ? '' : m.use ?? extras.find(([, to]) => to.has(m.to))?.[0] ?? '';
    out.set(m.to, { sq: m.to, kind: m.cap >= 0 ? 'take' : 'move', by, once: !!m.use });
  }
  if (p.t === 'p' && !p.fr) for (let q = 0; q < s.N * s.N; q++) if (!s.b[q] && !out.has(q) && attacks(s, p, q)) out.set(q, { sq: q, kind: 'guard', by: '', once: false });
  return [...out.values()];
}
/** Can this piece still use its once-per-battle double jump? */
export const jumpsTwice = (s: State, p: Piece): boolean => p.t === 'n' && ((up(p, 'djump') && !p.u.djump) || ((s.fx[p.side].x9 ?? 0) > 0 && !p.u.x9));
