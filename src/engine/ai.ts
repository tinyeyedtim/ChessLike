/**
 * The enemy's thinking. It works from `known()`, so it only uses what its side may see.
 * If the other king is hidden it imagines him on a random square it can't see.
 */
import { ALL8, attackedBy, dist, genArms, inCheck, isPassed, kings, near, other, relY, VAL } from './moves';
import { blank, children, clone, known, legal, play, SUDDEN_AFTER, visible } from './play';
import { Rng } from './rng';
import type { Move, Side, State } from './types';

export interface Level {
  /** Moves it looks ahead. 1.5 means half its turns look 1 ahead and half look 2 ahead. */
  depth: number;
  noise: number;
  /** Chance to pick a small mistake instead of the best move. Never a random move. */
  blunder: number;
  /** The most a slip may cost, in pawns. */
  slip?: number;
  ms: number;
}
const MATE = 1000;
/** The usual limit for a slip. A free piece or an open checkmate is never missed. */
const SLIP = 1.7;

/** What a king's health is worth. The last points matter most. */
const life = (hp: number): number => 3.2 * Math.sqrt(Math.max(0, hp));

/**
 * What makes the side that is ahead go for the king: drive him to the edge, bring your own king,
 * and take away his squares. Read from the losing king's side of the board.
 */
function hunt(s: State, hunter: Side, by: number): number {
  const prey = kings(s, other(hunter))[0];
  const own = kings(s, hunter)[0];
  if (!prey || !own || s.fog[other(hunter)]) return 0;
  const N = s.N;
  const x = prey.sq % N;
  const y = (prey.sq / N) | 0;
  const mid = (N - 1) / 2;
  let v = 0.14 * (Math.abs(x - mid) + Math.abs(y - mid)) + 0.1 * (N - dist(s, own.sq, prey.sq));
  if (s.ps.length <= 8)
    for (const [dx, dy] of ALL8) {
      const cx = x + dx;
      const cy = y + dy;
      if (cx < 0 || cy < 0 || cx >= N || cy >= N || attackedBy(s, cy * N + cx, hunter)) v += 0.07;
    }
  return v * Math.min(1, by / 4);
}

function score(s: State, side: Side): number {
  let v = 0;
  const N = s.N;
  const mid = (N - 1) / 2;
  let n0 = 0;
  let n1 = 0;
  let lead = 0;
  const goal = [s.fog[1] ? -1 : kings(s, 1)[0]?.sq ?? -1, s.fog[0] ? -1 : kings(s, 0)[0]?.sq ?? -1];
  for (const p of s.ps) {
    let x = VAL[p.t];
    const cx = Math.abs((p.sq % N) - mid);
    const cy = Math.abs(((p.sq / N) | 0) - mid);
    if (p.t === 'p') {
      const y = relY(s, p.side, p.sq);
      const left = N - 1 - y;
      x += 0.04 * y;
      if (isPassed(s, p)) x += 1.6 / (left * left * 0.35 + 0.6) + 0.1 * y;
    } else if (p.t === 'k') {
      if (!p.fake) {
        // Shelter: own pieces nearby are good, the open middle is risky while officers remain.
        for (const o of s.ps) if (o.side === p.side && near(s, o.sq, p.sq)) x += 0.08;
        x -= 0.05 * (mid - cy);
      }
    } else {
      if (goal[p.side]! >= 0) x += 0.05 * (N - dist(s, p.sq, goal[p.side]!));
      x += 0.05 * (N - cx - cy) + 0.02 * relY(s, p.side, p.sq);
      if (p.fr > 0) x -= 0.4;
      x += 0.35 * p.ups.length;
    }
    if (p.side === 0) n0++;
    else n1++;
    lead += p.side === 0 ? VAL[p.t] : -VAL[p.t];
    v += p.side === side ? x : -x;
  }
  v += (n0 > n1 ? 0.15 : n1 > n0 ? -0.15 : 0) * (side === 0 ? 1 : -1);
  if (Math.abs(lead) >= 2) {
    const up: Side = lead > 0 ? 0 : 1;
    v += hunt(s, up, Math.abs(lead)) * (up === side ? 1 : -1);
  }
  v += life(s.hp[side]) - life(s.hp[other(side)]);
  // As sudden death comes closer, quiet moves suit whoever has more health. The other side must act.
  const near0 = s.quiet / (SUDDEN_AFTER * 2);
  if (near0 > 0.3) {
    const soon = (x: Side): number => life(s.hp[x]) - life(s.hp[x] - 2);
    const tie = s.hp[0] === s.hp[1] ? (side === 0 ? 0.3 : -0.3) : 0;
    v += Math.min(1.5, near0) * (soon(other(side)) - soon(side) + tie);
  }
  return v;
}

interface Ctx {
  nodes: number;
  max: number;
  until: number;
  stop: boolean;
}

function search(s: State, depth: number, alpha: number, beta: number, ply: number, c: Ctx): number {
  const me = s.turn;
  if (s.over) return s.over.win === me ? MATE - ply : -MATE + ply;
  c.nodes++;
  if (c.nodes > c.max || ((c.nodes & 63) === 0 && Date.now() > c.until)) {
    c.stop = true;
    return score(s, me);
  }
  if (depth <= 0) return quiet(s, alpha, beta, ply, 3, c);
  const kids = children(s);
  if (!kids.length) {
    if (inCheck(s, me)) return -MATE + ply;
    const t = clone(s);
    t.hp[me] -= 3;
    return t.hp[me] <= 0 ? -MATE + ply : score(t, me) - 0.5;
  }
  const list = kids.map((k) => ({ k, v: order(s, k.m, k.s) })).sort((a, b) => b.v - a.v);
  let best = -Infinity;
  for (const { k } of list) {
    const same = k.s.turn === me && !k.s.over;
    const v = same ? search(k.s, depth - 1, alpha, beta, ply + 1, c) : -search(k.s, depth - 1, -beta, -alpha, ply + 1, c);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta || c.stop) break;
  }
  return best;
}

function order(s: State, m: Move, n: State): number {
  let v = (s.hp[other(s.turn)] - n.hp[other(s.turn)]) * 2;
  if (m.k === 'm') {
    if (m.cap >= 0) {
      const t = s.b[m.cap];
      const a = s.b[m.from];
      v += 10 + (t ? VAL[t.t] : 0) - (a ? VAL[a.t] / 10 : 0);
    }
    if (m.promo) v += VAL[m.promo];
  }
  return v;
}

function quiet(s: State, alpha: number, beta: number, ply: number, left: number, c: Ctx): number {
  const me = s.turn;
  if (s.over) return s.over.win === me ? MATE - ply : -MATE + ply;
  const stand = score(s, me);
  if (stand >= beta || left <= 0) return stand;
  if (stand > alpha) alpha = stand;
  let best = stand;
  c.nodes++;
  const kids = children(s, true).map((k) => ({ k, v: order(s, k.m, k.s) })).sort((a, b) => b.v - a.v);
  for (const { k } of kids) {
    const same = k.s.turn === me && !k.s.over;
    const v = same ? quiet(k.s, alpha, beta, ply + 1, left - 1, c) : -quiet(k.s, -beta, -alpha, ply + 1, left - 1, c);
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

/** The position this side imagines: what it sees, plus a guess at a hidden king. */
export function imagine(real: State, side: Side, r: Rng): State {
  const k = known(real, side);
  const foe = other(side);
  if (!kings(k, foe).length) {
    const v = visible(real, side);
    const spots: number[] = [];
    for (let q = 0; q < v.length; q++) if (!v[q] && !k.b[q] && relY(k, foe, q) < 2) spots.push(q);
    if (!spots.length) for (let q = 0; q < v.length; q++) if (!v[q] && !k.b[q]) spots.push(q);
    const at = spots.length ? r.pick(spots) : k.b.findIndex((p) => !p);
    const g = blank(k.nid++, foe, 'k', at);
    k.ps.push(g);
    k.b[at] = g;
  }
  return k;
}

export interface Thought {
  m: Move;
  v: number;
}

/** Scores every legal move for the side to move. Best first. */
export function think(real: State, lv: Level, r: Rng, maxNodes = 60000): Thought[] {
  const me = real.turn;
  const moves = legal(real);
  if (real.bonus) moves.push({ k: 'pass' });
  if (moves.length <= 1) return moves.map((m) => ({ m, v: 0 }));
  const s = imagine(real, me, r);
  const c: Ctx = { nodes: 0, max: maxNodes, until: Date.now() + lv.ms, stop: false };
  let list = moves.map((m) => {
    // It may be about to hit something it can't see. It plans as if the square were empty.
    const n = play(s, m.k === 'm' && m.cap >= 0 && !s.b[m.cap] ? { ...m, cap: -1 } : m, true);
    return { m, n, v: order(s, m, n) };
  });
  list.sort((a, b) => b.v - a.v);
  // Every enemy, even the first one, takes a checkmate it can see.
  if (!real.fog[other(me)])
    for (const k of list)
      if (k.n.over ? k.n.over.win === me : k.n.turn !== me && inCheck(k.n, k.n.turn) && !children(k.n).length)
        return [{ m: k.m, v: MATE }, ...list.filter((o) => o !== k).map((o) => ({ m: o.m, v: 0 }))];
  // Slips need honest scores further down the list.
  const slack = lv.blunder || lv.noise > 0.6 ? (lv.slip ?? SLIP) + 0.1 : 0.6;
  for (let d = 1; d <= lv.depth && !c.stop; d++) {
    const next: typeof list = [];
    let alpha = -Infinity;
    for (const k of list) {
      const same = k.n.turn === me && !k.n.over;
      // A little slack keeps scores honest for moves close to the best one.
      const a = alpha - slack;
      const v = k.n.over
        ? (k.n.over.win === me ? MATE : -MATE)
        : same ? search(k.n, d - 1, a, Infinity, 1, c) : -search(k.n, d - 1, -Infinity, -a, 1, c);
      if (c.stop && d > 1) break;
      next.push({ ...k, v });
      if (v > alpha) alpha = v;
    }
    if (next.length === list.length) list = next.sort((a, b) => b.v - a.v);
    if (list[0]!.v > MATE - 50) break;
  }
  return list.map(({ m, v }) => ({ m, v }));
}

/** Picks what to do: a move, or an ability to switch on first. */
export function choose(real: State, level: Level, seed: number, maxNodes?: number): Move {
  const r = new Rng(seed);
  const whole = Math.floor(level.depth);
  const lv: Level = { ...level, depth: whole + (level.depth > whole && r.chance(level.depth - whole) ? 1 : 0) };
  const list = think(real, lv, r, maxNodes);
  if (!list.length) return { k: 'pass' };
  if (list.length === 1) return list[0]!.m;
  if (list[0]!.v > MATE - 5) return list[0]!.m;

  const me = real.turn;
  const armed = Object.keys(real.u[me]).some((k) => k.startsWith('arm:') && real.u[me][k]);
  if (!armed && !real.bonus && !inCheck(real, me)) {
    const quick: Level = { ...lv, depth: Math.min(2, lv.depth), noise: 0, ms: lv.ms / 3 };
    let gain = 0.9;
    let pick: Move | null = null;
    const foePieces = real.ps.length;
    for (const a of genArms(real, me)) {
      if (a.k === 'zug') {
        // Force a valuable piece to move, but only now and then: it is hard to judge.
        const t = real.ps.find((p) => p.id === a.id);
        if (!t || t.t === 'k' || VAL[t.t] < 3 || foePieces > 14 || !r.chance(0.12)) continue;
        if (!known(real, me).ps.some((p) => p.id === a.id)) continue;
        return a;
      }
      if (a.k !== 'arm') continue;
      const n = play(real, a, true);
      const best = armedValue(n, quick, r);
      if (best - list[0]!.v > gain) {
        gain = best - list[0]!.v;
        pick = a;
      }
    }
    if (pick) return pick;
  }

  if (lv.blunder && r.chance(lv.blunder)) {
    const ok = list.filter((t) => t.v > -MATE + 50 && t.v >= list[0]!.v - (lv.slip ?? SLIP));
    if (ok.length) return r.pick(ok).m;
  }
  if (!lv.noise) return list[0]!.m;
  let best = list[0]!;
  let top = -Infinity;
  for (const t of list) {
    if (t.v < list[0]!.v - (lv.slip ?? SLIP)) continue;
    const v = t.v + (Math.abs(t.v) > MATE - 50 ? 0 : (r.f() + r.f() - 1) * lv.noise);
    if (v > top) {
      top = v;
      best = t;
    }
  }
  return best.m;
}

/** Value of having an ability switched on: the best two-step plan, or a free turn. */
function armedValue(s: State, lv: Level, r: Rng): number {
  const me = s.turn;
  const t = think(s, { ...lv, depth: 1 }, r, 4000).slice(0, 6);
  let best = -Infinity;
  for (const k of t) {
    const g = imagine(s, me, r);
    const n = play(g, k.m.k === 'm' && k.m.cap >= 0 && !g.b[k.m.cap] ? { ...k.m, cap: -1 } : k.m, true);
    if (n.over) return n.over.win === me ? MATE : -MATE;
    if (n.turn !== me) continue;
    const c = think(n, { ...lv, depth: 1 }, r, 4000)[0];
    if (c && c.v > best) best = c.v;
  }
  return best;
}

/** Used by Mind Reader: the piece the enemy would move if it were its turn now. */
export function plannedPiece(real: State, lv: Level, seed: number): number {
  if (real.over || real.bonus) return 0;
  const s = clone(real);
  s.turn = other(real.turn);
  if (inCheck(s, real.turn)) return 0;
  const t = think(s, { ...lv, noise: 0, blunder: 0 }, new Rng(seed), 20000)[0];
  return t && t.m.k === 'm' ? t.m.id : 0;
}

