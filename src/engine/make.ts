/** Builds a battle position from a simple list of pieces. */
import { blank } from './play';
import type { Fx, Piece, PT, Side, State } from './types';

export interface Put {
  t: PT;
  side: Side;
  sq: number;
  ups?: readonly string[];
  own?: number;
  lent?: boolean;
  fake?: boolean;
  fr?: number;
  u?: Record<string, number>;
}
export interface Setup {
  N?: number;
  put: Put[];
  first?: Side;
  hp?: [number, number];
  max?: [number, number];
  fx?: [Fx, Fx];
  trait?: readonly string[];
  fog?: [boolean, boolean];
  seed?: number;
  reserve?: number;
}

export function make(o: Setup): State {
  const N = o.N ?? 8;
  const s: State = {
    N, b: new Array<Piece | null>(N * N).fill(null), ps: [], dead: [], turn: o.first ?? 0, tn: [0, 0],
    hp: o.hp ?? [10, 10], max: o.max ?? [10, 10], fx: o.fx ?? [{}, {}], u: [{}, {}], trait: o.trait ?? [],
    ep: -1, last: [0, 0], same: [0, 0], moved: [], quiet: 0, active: false, walls: [], paint: [], mines: [], sand: [],
    bonus: null, zug: 0, fog: o.fog ?? [false, false], skewer: null, reserve: o.reserve ?? 0, chill: 0, over: null,
    rng: o.seed ?? 1, nid: 1, ev: null,
  };
  for (const q of o.put) {
    if (s.b[q.sq]) throw new Error('Two pieces on square ' + q.sq);
    const p = blank(s.nid++, q.side, q.t, q.sq);
    p.ups = q.ups ?? [];
    p.own = q.own ?? 0;
    p.lent = q.lent ?? false;
    p.fake = q.fake ?? false;
    p.fr = q.fr ?? 0;
    p.u = q.u ?? {};
    s.ps.push(p);
    s.b[q.sq] = p;
  }
  return s;
}

/** Reads the usual chess notation for a position. Side 0 is White. */
export function fromFen(fen: string, extra: Partial<Setup> = {}): State {
  const [rows, turn, castle, ep] = fen.split(' ');
  const put: Put[] = [];
  rows!.split('/').forEach((r, i) => {
    let x = 0;
    for (const c of r) {
      if (/\d/.test(c)) x += +c;
      else {
        put.push({ t: c.toLowerCase() as PT, side: c === c.toLowerCase() ? 1 : 0, sq: (7 - i) * 8 + x });
        x++;
      }
    }
  });
  const s = make({ put, first: turn === 'b' ? 1 : 0, ...extra });
  for (const p of s.ps) {
    const home = p.side === 0 ? 0 : 7;
    if (p.t === 'p' && ((p.sq / 8) | 0) !== (p.side === 0 ? 1 : 6)) p.n = 1;
    if (p.t === 'r') {
      const right = p.sq === home * 8 + 7 ? 'k' : p.sq === home * 8 ? 'q' : '';
      const key = p.side === 0 ? right.toUpperCase() : right;
      if (!right || !(castle ?? '-').includes(key)) p.n = 1;
    }
  }
  if (ep && ep !== '-') {
    s.ep = (+ep[1]! - 1) * 8 + ep.charCodeAt(0) - 97;
    const pawn = s.b[s.ep + (s.turn === 0 ? -8 : 8)];
    if (pawn) s.last[pawn.side] = pawn.id;
  }
  return s;
}
export const sq = (name: string, N = 8): number => (+name.slice(1) - 1) * N + name.charCodeAt(0) - 97;
