/**
 * Playing a turn: carrying out moves, damage, fog, special effects and winning.
 *
 * Order at the end of every turn (this is the one place that decides clashes):
 *  1. check damage: start at 1, add bonuses, highest multiplier, cap at 5, reductions, never below 0
 *  2. boss reactions to check (Flutter, Decoy)
 *  3. pins, forks and freezes
 *  4. returning pieces (Rally the Troops, Mirror, reserves)
 *  5. counters, then the turn passes
 *  6. sudden death, then checkmate or stalemate
 */
import {
  ALL8, attackedBy, attackersOf, attacks, bestDead, byId, canDoubleJump, canUse, dist, fwd, gen, genActions,
  FOUR, has, inCheck, isWall, kings, lv, marriageOn, near, other, promoRow, relY, spent, up, VAL,
  firstTurn,
} from './moves';
import { nextRand } from './rng';
import type { Bonus, Ev, How, Move, Piece, PT, Side, State } from './types';

export const MAX_CHECK = 5;
/** Quiet turns before both kings start losing health. */
export const SUDDEN_AFTER = 5;
export const STALE_DAMAGE = 3;

export function clone(s: State): State {
  const b: (Piece | null)[] = new Array(s.b.length).fill(null);
  const ps: Piece[] = new Array(s.ps.length);
  for (let i = 0; i < s.ps.length; i++) {
    const p = { ...s.ps[i]! };
    ps[i] = p;
    b[p.sq] = p;
  }
  return {
    ...s, b, ps, dead: s.dead.slice(), tn: [s.tn[0], s.tn[1]], hp: [s.hp[0], s.hp[1]], max: [s.max[0], s.max[1]],
    u: [s.u[0], s.u[1]], last: [s.last[0], s.last[1]], same: [s.same[0], s.same[1]], fog: [s.fog[0], s.fog[1]], ev: null,
  };
}

const log = (s: State, e: Ev): void => {
  if (s.ev) s.ev.push(e);
};
const mark = (s: State, side: Side, k: string, by = 1): void => {
  s.u[side] = { ...s.u[side], [k]: (s.u[side][k] ?? 0) + by };
};
const setU = (s: State, side: Side, k: string, v: number): void => {
  s.u[side] = { ...s.u[side], [k]: v };
};
const markP = (p: Piece, k: string): void => {
  p.u = { ...p.u, [k]: (p.u[k] ?? 0) + 1 };
};

function hurt(s: State, side: Side, amt: number, why: string[]): void {
  if (amt <= 0) return;
  if (has(s, side, 'e29') && !spent(s, side, 'e29')) {
    mark(s, side, 'e29');
    log(s, { e: 'dmg', side, amt: 0, why: [...why, 'e29'] });
    return;
  }
  s.hp[side] = Math.max(0, s.hp[side] - amt);
  log(s, { e: 'dmg', side, amt, why });
}
function heal(s: State, side: Side, amt: number, why: string): void {
  const got = Math.min(amt, s.max[side] - s.hp[side]);
  if (got <= 0 || s.hp[side] <= 0) return;
  s.hp[side] += got;
  log(s, { e: 'heal', side, amt: got, why });
}

function lift(s: State, p: Piece): void {
  s.b[p.sq] = null;
  s.ps.splice(s.ps.indexOf(p), 1);
}
function drop(s: State, p: Piece, sq: number): void {
  p.sq = sq;
  s.b[sq] = p;
  s.ps.push(p);
}
function shift(s: State, p: Piece, sq: number): void {
  s.b[p.sq] = null;
  p.sq = sq;
  s.b[sq] = p;
}

/** Removes a piece from play. It counts as captured. */
function kill(s: State, p: Piece, why: string): void {
  log(s, { e: 'gone', id: p.id, sq: p.sq, why });
  lift(s, p);
  s.dead.push(p);
  s.active = true;
  lostPiece(s, p);
}

/** Things that happen to a side when it loses a piece, however it was lost. `by` took it, and lands on `to`. */
function lostPiece(s: State, p: Piece, by?: Piece, to = -1): void {
  const d = p.side;
  const officer = p.t !== 'p';
  const stick = (why: string): void => {
    // Counted down at the end of this same turn, so 2 means all of its next turn.
    if (!by || by.t === 'k' || by.fr >= 2) return;
    by.fr = 2;
    log(s, { e: 'freeze', id: by.id, why });
  };
  if (p.t === 'p') {
    const n = lv(p, 'martyr');
    if (n) heal(s, d, Math.min(2, n), 'martyr');
    if (n >= 3) hurt(s, other(d), 1, ['martyr']);
    if (up(p, 'grudge')) stick('grudge');
  }
  if (p.t === 'b') {
    const n = lv(p, 'rites');
    if (n) heal(s, d, Math.min(2, n), 'rites');
    if (n >= 3) stick('rites');
  }
  if (p.t === 'q' && up(p, 'vengeance')) hurt(s, other(d), 2, ['vengeance']);
  if (p.t === 'n' && up(p, 'dismount')) {
    const spot = homeSpot(s, d, 'p', 2, p.sq % s.N, to);
    if (spot >= 0) lend(s, d, spot, 'dismount');
  }
  if (officer && canUse(s, d, 'e49')) {
    mark(s, d, 'e49');
    heal(s, d, 1, 'e49');
  }
  if (has(s, d, 'm29')) setU(s, d, 'revenge', 1);
  if (officer && has(s, d, 'm30')) setU(s, d, 'sac', 1);
}

/** A pawn that is only here for this battle. */
function lend(s: State, side: Side, sq: number, why: string): void {
  const p = blank(s.nid++, side, 'p', sq);
  p.lent = true;
  p.n = 1;
  drop(s, p, sq);
  log(s, { e: 'spawn', id: p.id, sq, why });
}

/** An empty square on a side's back rows where a piece can appear without giving check. Never `not`. */
export function homeSpot(s: State, side: Side, t: PT, rows = 1, nearX = -1, not = -1): number {
  const N = s.N;
  const foes = kings(s, other(side));
  for (let r = 0; r < rows; r++) {
    const y = side === 0 ? r : N - 1 - r;
    let best = -1;
    let bestD = 99;
    for (let x = 0; x < N; x++) {
      const sq = y * N + x;
      if (s.b[sq] || sq === not || isWall(s, sq)) continue;
      const probe: Piece = blank(0, side, t, sq);
      if (foes.some((k) => attacks(s, probe, k.sq))) continue;
      const d = nearX < 0 ? Math.abs(x - (N - 1) / 2) : Math.abs(x - nearX);
      if (d < bestD) {
        bestD = d;
        best = sq;
      }
    }
    if (best >= 0) return best;
  }
  return -1;
}

export function blank(id: number, side: Side, t: PT, sq: number): Piece {
  return { id, side, t, sq, ups: [], own: 0, lent: false, n: 0, start: sq, base: t, fr: 0, slip: false, burn: false, fake: false, u: {} };
}

function revive(s: State, p: Piece, sq: number, why: string): void {
  s.dead.splice(s.dead.indexOf(p), 1);
  const back: Piece = { ...p, t: p.base, fr: 0, slip: false, burn: false, n: Math.max(1, p.n) };
  drop(s, back, sq);
  log(s, { e: 'spawn', id: p.id, sq, why });
}

/** Handles a capture. Returns what happened to the attacker. `to` is where the attacker lands, so nothing else may appear there. */
function capture(s: State, a: Piece, v: Piece, from: number, to: number): 'took' | 'bounce' | 'gone' {
  const A = a.side;
  const D = v.side;
  s.active = true;
  const best = has(s, D, 'x45') && !spent(s, D, 'x45') && isBest(s, v);
  if ((v.t === 'p' && up(v, 'stoneskin') && !v.u.stoneskin) || best) {
    if (v.t === 'p' && up(v, 'stoneskin') && !v.u.stoneskin) markP(v, 'stoneskin');
    else mark(s, D, 'x45');
    log(s, { e: 'bounce', id: v.id, by: a.id, sq: v.sq, from });
    return 'bounce';
  }
  if (v.t === 'q' && up(v, 'vanish') && !v.u.vanish) {
    const spot = homeSpot(s, D, 'q', 1, -1, to);
    if (spot >= 0) {
      markP(v, 'vanish');
      const at = v.sq;
      shift(s, v, spot);
      log(s, { e: 'move', id: v.id, from: at, to: spot });
      log(s, { e: 'note', side: D, why: 'vanish' });
      return 'took';
    }
  }
  const sq = v.sq;
  const wasPawn = v.t === 'p';
  log(s, { e: 'cap', id: v.id, by: a.id, sq });
  lift(s, v);
  s.dead.push(v);
  lostPiece(s, v, a, to);
  if (up(a, 'slippery')) a.slip = true;

  const foeKings = kings(s, D);
  if (a.t === 'k' && up(a, 'handson')) hurt(s, D, lv(a, 'handson'), ['handson']);
  if (a.t === 'n' && (a.u.ambush ?? 0) < lv(a, 'ambush')) {
    markP(a, 'ambush');
    hurt(s, D, 1, ['ambush']);
  }
  if (a.t === 'q' && (a.u.grace ?? 0) < FOUR[lv(a, 'grace')]!) {
    markP(a, 'grace');
    heal(s, A, 1, 'grace');
  }
  if (a.t === 'p' && up(a, 'pickpocket')) mark(s, A, 'coins', lv(a, 'pickpocket'));
  if (!wasPawn) {
    const n = Math.max(0, ...kings(s, A).map((k) => lv(k, 'spoils')));
    if (n && spent(s, A, 'spoils') < FOUR[n]!) {
      mark(s, A, 'spoils');
      heal(s, A, 1, 'spoils');
    }
  }
  if (has(s, A, 'm3') && foeKings.some((k) => !k.fake && near(s, k.sq, sq))) hurt(s, D, 1, ['m3']);
  if (has(s, A, 'x6') && spent(s, A, 'x6') < 4) {
    mark(s, A, 'x6');
    hurt(s, D, 1, ['x6']);
  }
  if (A === 1 && s.trait.includes('butcher') && spent(s, 1, 'butcher') < 5) {
    mark(s, 1, 'butcher');
    hurt(s, 0, 1, ['butcher']);
  }
  if (a.t === 'q' && has(s, A, 'x36')) heal(s, A, 1, 'x36');
  if (!wasPawn && has(s, A, 'm36')) mark(s, A, 'm36');
  const k = s.skewer;
  if (k && k.side === A && isBehind(s, k.from, k.dir, sq)) hurt(s, D, 2, ['m49']);

  if (wasPawn) {
    if (has(s, D, 'x28') && spent(s, D, 'x28') < 2 && v.start !== sq && v.start !== to && v.start !== a.sq && !s.b[v.start] && !isWall(s, v.start)) {
      const probe = { ...v, sq: v.start };
      if (!kings(s, A).some((q) => attacks(s, probe, q.sq))) {
        mark(s, D, 'x28');
        revive(s, v, v.start, 'x28');
        const back = s.b[v.start];
        if (back) back.n = 0;
      }
    }
    if (canUse(s, A, 'x19')) {
      const spot = homeSpot(s, A, 'p', 1, sq % s.N, to);
      if (spot >= 0) {
        mark(s, A, 'x19');
        lend(s, A, spot, 'x19');
      }
    }
    if (a.t !== 'k') {
      if (has(s, D, 'x31')) return 'gone';
      if (has(s, D, 'b1')) a.burn = true;
    }
  }
  return 'took';
}

function isBest(s: State, v: Piece): boolean {
  for (const p of s.ps) if (p.side === v.side && VAL[p.t] > VAL[v.t]) return false;
  return true;
}
function isBehind(s: State, from: number, dir: number, sq: number): boolean {
  const N = s.N;
  let q = from;
  let x = q % N;
  const dx = ((dir % N) + N + 1) % N - 1;
  for (let i = 0; i < N; i++) {
    q += dir;
    x += dx;
    if (x < 0 || x >= N || q < 0 || q >= N * N) return false;
    if (q === sq) return true;
    if (s.b[q]) return false;
  }
  return false;
}

/** Carries out the move itself, without ending the turn. */
export function step(s: State, m: Move): void {
  const side = s.turn;
  if (m.k === 'arm') {
    setU(s, side, 'arm:' + m.use, spent(s, side, 'arm:' + m.use) ? 0 : 1);
    return;
  }
  if (m.k === 'zug') {
    mark(s, side, 'x29');
    s.zug = m.id;
    log(s, { e: 'note', side, why: 'x29' });
    return;
  }
  if (m.k === 'pass') return;
  if (s.moved.length === 0) s.ep = -1;

  if (m.k === 'swap') {
    const a = byId(s, m.id)!;
    const b = byId(s, m.id2)!;
    const sa = a.sq;
    const sb = b.sq;
    a.sq = sb;
    b.sq = sa;
    s.b[sb] = a;
    s.b[sa] = b;
    a.n++;
    b.n++;
    if (m.use === 'tradeplaces') markP(b, m.use);
    else mark(s, side, m.use);
    s.moved = [...s.moved, a.id, b.id];
    track(s, side, a.id);
    log(s, { e: 'move', id: a.id, from: sa, to: sb });
    log(s, { e: 'move', id: b.id, from: sb, to: sa });
    return;
  }
  if (m.k === 'raise') {
    const d = bestDead(s, side)!;
    const spot = homeSpot(s, side, d.base, 2);
    mark(s, side, 'x20');
    if (spot >= 0) revive(s, d, spot, 'x20');
    track(s, side, 0);
    return;
  }
  if (m.k === 'gambit') {
    const q = byId(s, m.id)!;
    mark(s, side, 'x25');
    kill(s, q, 'x25');
    hurt(s, other(side), 5, ['x25']);
    track(s, side, 0);
    return;
  }

  const p = byId(s, m.id)!;
  const wasBurning = p.burn;
  const blocking = has(s, side, 'm28') && p.t !== 'k' && m.cap < 0 && inCheck(s, side);
  // Only a pawn going forward counts, or stepping about could put off sudden death forever.
  if (p.t === 'p' && relY(s, side, m.to) > relY(s, side, m.from)) s.active = true;
  if (m.use) {
    if (m.us === 'p') markP(p, m.use);
    else mark(s, side, m.use);
  }
  s.moved = [...s.moved, p.id];
  track(s, side, p.id);

  let fate: 'took' | 'bounce' | 'gone' = 'took';
  if (m.cap >= 0) {
    const v = s.b[m.cap]!;
    fate = capture(s, p, v, m.from, m.to);
  }
  if (fate === 'bounce') {
    p.n++;
  } else {
    if (s.b[p.sq] === p) s.b[p.sq] = null;
    p.sq = m.to;
    s.b[m.to] = p;
    p.n++;
    log(s, { e: 'move', id: p.id, from: m.from, to: m.to, castle: m.castle !== undefined });
    if (m.castle !== undefined) {
      const r = byId(s, m.castle)!;
      const rf = r.sq;
      if (s.b[rf] === r) s.b[rf] = null;
      r.sq = m.rookTo!;
      s.b[r.sq] = r;
      r.n++;
      s.moved = [...s.moved, r.id];
      log(s, { e: 'move', id: r.id, from: rf, to: r.sq, castle: true });
      if (has(s, side, 'm24')) heal(s, side, 2, 'm24');
      if (up(r, 'homecoming')) heal(s, side, 2, 'homecoming');
    }
    if (m.dbl !== undefined) s.ep = m.dbl;
    if (fate === 'gone') kill(s, p, 'x31');
    else afterLanding(s, p, m, wasBurning);
  }
  if (blocking && !inCheck(s, side)) hurt(s, other(side), 1, ['m28']);
}

function afterLanding(s: State, p: Piece, m: Extract<Move, { k: 'm' }>, wasBurning: boolean): void {
  const side = p.side;
  if (p.t === 'p') {
    const i = s.mines.findIndex((w) => w.sq === p.sq && w.side !== side);
    if (i >= 0) {
      s.mines = s.mines.filter((_, j) => j !== i);
      kill(s, p, 'm43');
      return;
    }
    if (relY(s, side, p.sq) >= promoRow(s, p)) {
      p.t = m.promo ?? 'q';
      log(s, { e: 'promo', id: p.id, t: p.t });
      if (up(p, 'entrance')) hurt(s, other(side), lv(p, 'entrance'), ['entrance']);
      if (canUse(s, side, 'e50')) {
        mark(s, side, 'e50');
        heal(s, side, 1, 'e50');
      }
    }
  }
  if (m.cap >= 0 && p.t === 'n' && up(p, 'thunder'))
    for (const o of s.ps) if (o.side !== side && o.t === 'p' && near(s, o.sq, p.sq)) freeze(s, o, 1, 'thunder');
  const sand = s.sand.findIndex((w) => w.sq === p.sq && w.side !== side);
  if (sand >= 0 && p.t !== 'k') {
    s.sand = s.sand.filter((_, j) => j !== sand);
    p.fr = 3;
    log(s, { e: 'freeze', id: p.id, why: 'm40' });
  }
  if (p.t !== 'k' && s.trait.includes('tide') && s.tn[side] >= 7) {
    const x = p.sq % s.N;
    if (x === 0 || x === s.N - 1) {
      p.fr = Math.max(p.fr, 2);
      log(s, { e: 'freeze', id: p.id, why: 'tide' });
    }
  }
  if (wasBurning && p.t !== 'k') kill(s, p, 'b1');
}

function track(s: State, side: Side, id: number): void {
  if (s.last[side] === id && id) s.same[side]++;
  else s.same[side] = 1;
  s.last[side] = id;
}

/** After the first move, does this side get another one? */
function nextBonus(s: State, m: Move): Bonus | null {
  if (s.bonus || m.k !== 'm') return null;
  const side = s.turn;
  const p = byId(s, m.id);
  const armed = (k: string): boolean => spent(s, side, 'arm:' + k) > 0;
  if (p) {
    if (m.cap >= 0 && p.sq === m.to) {
      if (p.base === 'p' && has(s, side, 'x2') && (p.t === 'p' || m.promo)) return { why: 'x2', id: p.id };
      const v = s.dead[s.dead.length - 1];
      if (p.t === 'r' && up(p, 'breakthrough') && !p.u.breakthrough && v && v.t === 'p') return { why: 'breakthrough', id: p.id };
      if (p.t === 'n' && v) {
        const n = lv(p, 'trample');
        if ((p.u.trample ?? 0) < Math.min(2, n) && (v.t === 'p' || n >= 3)) return { why: 'trample', id: p.id };
      }
      if (p.t === 'q' && up(p, 'encore') && !p.u.encore && v && v.t !== 'p') return { why: 'encore', id: p.id, noCheck: true };
    }
    if (m.promo && has(s, side, 'x38')) return { why: 'x38', id: p.id };
    if (armed('jump') && canDoubleJump(s, p)) return { why: 'jump', id: p.id };
    if (armed('m18') && p.t === 'p') return { why: 'm18', pawns: true, not: p.id };
  }
  if (armed('x18')) return { why: 'x18', noCheck: true };
  if (side === 1 && s.trait.includes('clockwork') && (s.tn[1] + 1) % 5 === 0) return { why: 'clockwork', noCheck: true };
  return null;
}

function spendBonus(s: State, b: Bonus): void {
  const side = s.turn;
  if (b.why === 'm18' || b.why === 'x18') mark(s, side, b.why);
  const p = b.id ? byId(s, b.id) : undefined;
  if (!p) return;
  if (b.why === 'breakthrough' || b.why === 'trample' || b.why === 'encore') markP(p, b.why);
  if (b.why === 'jump') markP(p, up(p, 'djump') && !p.u.djump ? 'djump' : 'x9');
}

/** Would this position be allowed after the side to move made this move? */
function allowed(before: State, after: State, m: Move): boolean {
  const side = before.turn;
  if (inCheck(after, side)) return false;
  if (before.bonus?.noCheck && m.k === 'm') {
    const foe = other(side);
    for (const k of kings(after, foe)) {
      for (const a of attackersOf(after, k.sq, side)) {
        const old = byId(before, a.id);
        const ok = byId(before, k.id);
        if (!old || !ok || !attacks(before, old, ok.sq)) return false;
      }
    }
  }
  return true;
}

function pseudo(s: State, full: boolean): Move[] {
  const side = s.turn;
  const out: Move[] = [];
  const b = s.bonus;
  const chk = inCheck(s, side);
  const forced = s.zug && byId(s, s.zug)?.side === side ? s.zug : 0;
  for (const p of s.ps) {
    if (p.side !== side || p.fr > 0) continue;
    if (forced && p.id !== forced) continue;
    if (b) {
      if (b.id !== undefined && p.id !== b.id) continue;
      if (b.pawns && p.t !== 'p') continue;
      if (b.not === p.id) continue;
    }
    gen(s, p, out, full, chk);
  }
  if (b?.why === 'jump' || b?.why === 'trample') return out.filter((m) => m.k === 'm' && isJump(s, m.from, m.to));
  if (!forced) genActions(s, side, out, full, chk);
  return out;
}
function isJump(s: State, a: number, b: number): boolean {
  const dx = Math.abs((a % s.N) - (b % s.N));
  const dy = Math.abs(((a / s.N) | 0) - ((b / s.N) | 0));
  return dx > 0 && dy > 0 && dx + dy >= 3;
}

/** Every legal move that uses the turn. Add `pass` yourself when `s.bonus` is set. */
export function legal(s: State, full = false): Move[] {
  if (s.over) return [];
  const out: Move[] = [];
  for (const m of pseudo(s, full)) {
    const c = clone(s);
    step(c, m);
    if (allowed(s, c, m)) out.push(m);
  }
  return out;
}

export function anyLegal(s: State): boolean {
  for (const m of pseudo(s, false)) {
    const c = clone(s);
    step(c, m);
    if (allowed(s, c, m)) return true;
  }
  return false;
}

/** For the AI: legal moves with the position after each one. Skips the checkmate test. */
export function children(s: State, loud = false): { m: Move; s: State }[] {
  const out: { m: Move; s: State }[] = [];
  for (const m of pseudo(s, false)) {
    if (loud && (m.k !== 'm' || (m.cap < 0 && !m.promo))) continue;
    const c = clone(s);
    step(c, m);
    if (!allowed(s, c, m)) continue;
    after(c, m, true);
    out.push({ m, s: c });
  }
  if (s.bonus) {
    const c = clone(s);
    finish(c, true);
    out.push({ m: { k: 'pass' }, s: c });
  }
  return out;
}

function after(s: State, m: Move, lite: boolean): void {
  if (m.k === 'arm' || m.k === 'zug') return;
  settle(s);
  if (s.over) return;
  if (s.bonus) {
    finish(s, lite);
    return;
  }
  let b = nextBonus(s, m);
  // One move on a side's first turn. The power is not used up.
  if (b && firstTurn(s, s.turn)) {
    log(s, { e: 'wait', side: s.turn, why: b.why });
    b = null;
  }
  if (b) {
    s.bonus = b;
    if (anyLegal(s)) {
      spendBonus(s, b);
      log(s, { e: 'bonus', side: s.turn, why: b.why });
      return;
    }
    s.bonus = null;
  }
  finish(s, lite);
}

/** Plays a move and everything that follows from it. Returns a new state; the old one is unchanged. */
export function play(s0: State, m: Move, lite = false): State {
  const s = clone(s0);
  if (!lite) s.ev = [];
  if (s.over) return s;
  if (m.k === 'pass') {
    finish(s, lite);
    return s;
  }
  step(s, m);
  after(s, m, lite);
  return s;
}

function win(s: State, side: Side, how: How): void {
  s.over = { win: side, how };
  s.bonus = null;
  log(s, { e: 'over', win: side, how });
}

/** Has anyone run out of health? If both have, the player wins with 1 left. */
function settle(s: State): void {
  if (s.over) return;
  if (s.hp[1] <= 0) {
    if (s.hp[0] <= 0) s.hp[0] = 1;
    win(s, 0, 'health');
  } else if (s.hp[0] <= 0) {
    if (canUse(s, 0, 'b20')) {
      mark(s, 0, 'b20');
      s.hp[0] = 1;
      log(s, { e: 'heal', side: 0, amt: 1, why: 'b20' });
    } else win(s, 1, 'health');
  }
}

export interface CheckInfo {
  amt: number;
  why: string[];
  by: Piece[];
  kings: Piece[];
  /** One-time effects to spend if this check really happens. */
  spend: string[];
}

/** Works out the damage side S's checks would do right now. */
export function checkInfo(s: State, S: Side): CheckInfo | null {
  const D = other(S);
  if (marriageOn(s, D)) return null;
  const hit = kings(s, D).filter((k) => !k.fake && attackedBy(s, k.sq, S));
  if (!hit.length) return null;
  const N = s.N;
  const by = [...new Set(hit.flatMap((k) => attackersOf(s, k.sq, S)))];
  const why: string[] = [];
  const spend: string[] = [];
  let bonus = 0;
  let mult = 1;
  let multWhy = '';
  const got: Record<string, number> = {};
  const plus = (k: string, n = 1): void => {
    // Two pieces with the same bonus count once, at the higher of the two.
    if (!why.includes(k)) why.push(k);
    bonus += Math.max(0, n - (got[k] ?? 0));
    got[k] = Math.max(n, got[k] ?? 0);
  };
  /** An upgrade that adds 1, or 2 on this piece's first such check, or always 2, for 1, 2 or 3 copies. */
  const hard = (a: Piece, k: string): void => {
    const n = lv(a, k);
    if (!n) return;
    const first = n === 2 && !a.u['1' + k];
    plus(k, n >= 3 || first ? 2 : 1);
    if (first) spend.push(`one:${a.id}:1${k}`);
  };
  const times = (k: string, n: number): void => {
    if (n > mult) {
      mult = n;
      multWhy = k;
    }
  };
  const firstOf = (k: string, n = 1): void => {
    if (canUse(s, S, k)) {
      plus(k, n);
      spend.push(k);
    }
  };
  firstOf('e9');
  firstOf('b18');
  if (has(s, S, 'm29') && spent(s, S, 'revenge')) {
    plus('m29', 2);
    spend.push('-revenge');
  }
  if (has(s, S, 'm30') && spent(s, S, 'sac')) {
    times('m30', 2);
    spend.push('-sac');
  }
  if (has(s, S, 'm41')) {
    const c = N / 2;
    let n = 0;
    for (const [cx, cy] of [[c, c], [c - 1, c], [c, c - 1], [c - 1, c - 1]] as const) if (s.b[cy * N + cx]?.side === S) n++;
    if (n >= 2) plus('m41');
  }
  if (has(s, S, 'x24') && count(s, S) < count(s, D)) plus('x24');
  if (has(s, S, 'x50')) plus('x50');
  if (s.hp[S] <= 3 && !spent(s, S, 'battlecry') && kings(s, S).some((k) => up(k, 'battlecry'))) {
    plus('battlecry', 2);
    spend.push('battlecry');
  }
  if (has(s, S, 'x46') && spent(s, S, 'streak') > 0) plus('x46', spent(s, S, 'streak'));
  if (has(s, S, 'b19') && s.hp[S] <= 3) times('b19', 2);
  if (by.length >= 2 && has(s, S, 'x13')) times('x13', 3);

  for (const k of hit)
    for (const a of attackersOf(s, k.sq, S)) {
      const d = dist(s, a.sq, k.sq);
      const ax = a.sq % N;
      const ay = (a.sq / N) | 0;
      const straight = ax === k.sq % N || ay === ((k.sq / N) | 0);
      if (a.t === 'n') {
        firstOf('e10');
        hard(a, 'hooves');
        if (up(a, 'pair') && s.ps.some((o) => o !== a && o.side === S && o.t === 'n')) plus('pair');
        if (up(a, 'forkh') && a.u.fh) {
          plus('forkh', lv(a, 'forkh'));
          spend.push('fh:' + a.id);
        }
        if (has(s, S, 'x21') && kingRoom(s, k) <= 2) times('x21', 2);
        if (has(s, S, 'x49')) times('x49', 2);
      }
      if (a.t === 'b') {
        firstOf('e11');
        if (canUse(s, S, 'b3')) {
          times('b3', 2);
          spend.push('b3');
        }
        if (has(s, S, 'm11') && s.ps.filter((p) => p.side === S && p.t === 'b').length >= 2) plus('m11');
        if (has(s, S, 'm15') && !straight) {
          const kx = k.sq % N;
          const ky = (k.sq / N) | 0;
          if ((ax === ay && kx === ky) || (ax + ay === N - 1 && kx + ky === N - 1)) plus('m15');
        }
        if (d >= 4) hard(a, 'sniper');
        if (by.length >= 2 && up(a, 'crossfire')) plus('crossfire', 2);
        if (has(s, S, 'x49')) times('x49', 2);
        if ((a.u.blessing ?? 0) < FOUR[lv(a, 'blessing')]!) spend.push('bless:' + a.id);
        if (canUse(s, S, 'e7')) spend.push('pray');
        if (has(s, S, 'x35') && !straight && backed(s, a, k, 'b')) times('x35', 2);
      }
      if (a.t === 'r') {
        firstOf('e12');
        hard(a, 'ram');
        if (relY(s, D, a.sq) <= 1) hard(a, 'siege');
        if (up(a, 'lone') && !s.ps.some((o) => o !== a && o.side === S && o.t === 'r')) plus('lone', 2);
        if (has(s, S, 'm13') && ax === k.sq % N && !s.ps.some((p) => p.t === 'p' && p.sq % N === ax)) plus('m13');
        if (has(s, S, 'm14') && relY(s, D, a.sq) === 1) times('m14', 2);
        if (has(s, S, 'x34') && straight && backed(s, a, k, 'r')) times('x34', 2);
      }
      if (a.t === 'q') {
        hard(a, 'fury');
        if (up(a, 'decree') && !a.u.decree) spend.push('decree:' + a.id);
        if (has(s, S, 'x34') && straight && backed(s, a, k, 'r')) times('x34', 2);
        if (has(s, S, 'x35') && !straight && backed(s, a, k, 'b')) times('x35', 2);
      }
      if (a.t === 'p') {
        firstOf('e13');
        if (has(s, S, 'm2')) times('m2', 2);
        hard(a, 'spear');
      }
      if (has(s, S, 'x22') && d >= 5) plus('x22', 2);
      if (has(s, S, 'x23') && s.moved.length && !s.moved.includes(a.id)) times('x23', 2);
      if (has(s, S, 'x33') && s.ps.some((q) => q.side === D && q.t === 'q' && attacks(s, a, q.sq))) plus('x33', 3);
      if (s.ps.some((q) => q.side === S && q.t === 'q' && q !== a && up(q, 'commander'))) plus('commander');
    }

  let amt = ((hit.length >= 2 ? 2 : 1) + bonus) * mult;
  if (hit.length >= 2) why.push('twin');
  if (multWhy) why.push(multWhy);
  if (amt > MAX_CHECK) amt = MAX_CHECK;

  const less = (k: string, n: number): void => {
    amt -= n;
    why.push(k);
  };
  if (canUse(s, D, 'm25')) {
    less('m25', amt);
    spend.push('D:m25');
  } else if (has(s, D, 'x14') && hit.some((k) => s.ps.filter((p) => p.side === D && p !== k && near(s, p.sq, k.sq)).length >= 2)) {
    less('x14', amt);
  } else {
    if (spent(s, D, 'brave') < Math.max(...hit.map((k) => FOUR[lv(k, 'brave')]!))) {
      less('brave', 1);
      spend.push('D:brave');
    }
    const wall = Math.max(0, ...s.ps.map((r) => (r.side === D && r.t === 'r' && up(r, 'buttress') && hit.some((k) => near(s, k.sq, r.sq)) ? FOUR[lv(r, 'buttress')]! : 0)));
    if (spent(s, D, 'buttress') < wall) {
      less('buttress', 1);
      spend.push('D:buttress');
    }
    if (canUse(s, D, 'e28')) {
      less('e28', 1);
      spend.push('D:e28');
    }
  }
  return { amt: Math.max(0, amt), why, by, kings: hit, spend: [...new Set(spend)] };
}

const count = (s: State, side: Side): number => s.ps.reduce((n, p) => n + (p.side === side && !p.fake ? 1 : 0), 0);

/** Is another rook, bishop or queen lined up directly behind this attacker? */
function backed(s: State, a: Piece, k: Piece, kind: 'r' | 'b'): boolean {
  const N = s.N;
  const dx = Math.sign((a.sq % N) - (k.sq % N));
  const dy = Math.sign(((a.sq / N) | 0) - ((k.sq / N) | 0));
  // The partner may stand behind the attacker or, with a pass-through card, in front of it.
  for (const f of [1, -1]) {
    let x = (a.sq % N) + dx * f;
    let y = ((a.sq / N) | 0) + dy * f;
    while (x >= 0 && y >= 0 && x < N && y < N) {
      const o = s.b[y * N + x];
      if (o) {
        if (o.side === a.side && (kind === 'r' ? (o.t === 'r' || (o.t === 'q' && a.t === 'r')) : (o.t === 'b' && a.t === 'q') || (o.t === 'q' && a.t === 'b')))
          return true;
        break;
      }
      x += dx * f;
      y += dy * f;
    }
  }
  return false;
}

/** How many squares this king could step to. */
export function kingRoom(s: State, k: Piece): number {
  const N = s.N;
  const foe = other(k.side);
  let n = 0;
  s.b[k.sq] = null;
  for (const [dx, dy] of ALL8) {
    const x = (k.sq % N) + dx;
    const y = ((k.sq / N) | 0) + dy;
    if (x < 0 || y < 0 || x >= N || y >= N) continue;
    const q = y * N + x;
    const o = s.b[q];
    if ((o && o.side === k.side) || isWall(s, q) || attackedBy(s, q, foe)) continue;
    n++;
  }
  s.b[k.sq] = k;
  return n;
}

function resolveCheck(s: State, S: Side): void {
  const D = other(S);
  // The Puppet King's fake falls apart the moment it is checked.
  for (const k of kings(s, D))
    if (k.fake && attackedBy(s, k.sq, S)) {
      log(s, { e: 'fake', id: k.id, sq: k.sq });
      lift(s, k);
      s.active = true;
    }
  const c = checkInfo(s, S);
  if (!c) {
    if (spent(s, S, 'streak')) setU(s, S, 'streak', 0);
    if (s.skewer?.side === S) s.skewer = null;
    return;
  }
  // A check that does no damage doesn't hold off sudden death, or a battle could go on forever.
  if (c.amt > 0) s.active = true;
  log(s, { e: 'check', side: D, by: c.by.map((p) => p.id), kings: c.kings.map((k) => k.id) });
  if (s.fog[D]) {
    s.fog[D] = false;
    log(s, { e: 'fog', side: D });
  }
  for (const k of c.spend) {
    if (k === '-revenge') setU(s, S, 'revenge', 0);
    else if (k === '-sac') setU(s, S, 'sac', 0);
    else if (k === 'pray') {
      mark(s, S, 'e7');
      heal(s, S, 1, 'e7');
    } else if (k.startsWith('fh:')) {
      const p = byId(s, +k.slice(3));
      if (p) p.u = { ...p.u, fh: 0 };
    } else if (k.startsWith('bless:')) {
      const p = byId(s, +k.slice(6));
      if (p) markP(p, 'blessing');
      heal(s, S, 1, 'blessing');
    } else if (k.startsWith('one:')) {
      const [, id, key] = k.split(':');
      const p = byId(s, +id!);
      if (p) markP(p, key!);
    } else if (k.startsWith('decree:')) {
      const p = byId(s, +k.slice(7));
      if (p) markP(p, 'decree');
      const v = s.ps.filter((o) => o.side === D && o.t !== 'k').sort((x, y) => VAL[y.t] - VAL[x.t])[0];
      if (v) freeze(s, v, 1, 'decree');
    } else if (k.startsWith('D:')) mark(s, D, k.slice(2));
    else mark(s, S, k);
  }
  mark(s, S, 'streak');
  mark(s, S, 'checks');
  if (c.amt > 0) hurt(s, D, c.amt, c.why);
  else log(s, { e: 'dmg', side: D, amt: 0, why: c.why });

  s.skewer = null;
  if (has(s, S, 'm49')) {
    const k = c.kings[0]!;
    const a = c.by.find((p) => (p.t === 'b' || p.t === 'r' || p.t === 'q') && attacks(s, p, k.sq));
    if (a) {
      const N = s.N;
      const dx = Math.sign((k.sq % N) - (a.sq % N));
      const dy = Math.sign(((k.sq / N) | 0) - ((a.sq / N) | 0));
      s.skewer = { side: S, dir: dy * N + dx, from: k.sq, king: k.id };
    }
  }
  if (D === 1 && s.trait.includes('moth') && !spent(s, 1, 'moth') && s.hp[1] > 0) {
    mark(s, 1, 'moth');
    const k = c.kings[0]!;
    const spot = safeSpot(s, k, true);
    if (spot >= 0) {
      const from = k.sq;
      shift(s, k, spot);
      s.skewer = null;
      log(s, { e: 'note', side: 1, why: 'moth' });
      log(s, { e: 'move', id: k.id, from, to: spot });
    }
  }
}

/** An empty square where this king would not be in check. */
function safeSpot(s: State, k: Piece, backRankOnly: boolean): number {
  const N = s.N;
  const foe = other(k.side);
  const at = k.sq;
  s.b[at] = null;
  let best = -1;
  let score = -1;
  for (let q = 0; q < N * N; q++) {
    if (q === at || s.b[q] || isWall(s, q)) continue;
    const r = relY(s, k.side, q);
    if (backRankOnly && r !== 0) continue;
    if (attackedBy(s, q, foe)) continue;
    const v = dist(s, q, at) - r * 3 + 50;
    if (v > score) {
      score = v;
      best = q;
    }
  }
  s.b[at] = k;
  return best;
}

function finish(s: State, lite: boolean): void {
  const S = s.turn;
  const D = other(S);
  resolveCheck(s, S);
  settle(s);
  if (s.over) return;

  // Pins
  if (has(s, S, 'x30') && spent(s, S, 'x30') < 4 && pinsAny(s, S)) {
    mark(s, S, 'x30');
    hurt(s, D, 1, ['x30']);
    settle(s);
    if (s.over) return;
  }
  // Knights: forks and freezes
  for (const p of s.ps) {
    if (p.side !== S || p.t !== 'n') continue;
    const wantsFork = has(s, S, 'x32') && s.moved.includes(p.id);
    if (!wantsFork && !up(p, 'forkh') && !has(s, S, 'b2')) continue;
    const hits = s.ps.filter((o) => o.side === D && attacks(s, p, o.sq));
    if (hits.length >= 2) {
      if (up(p, 'forkh')) p.u = { ...p.u, fh: 1 };
      if (wantsFork) {
        const v = hits.filter((o) => o.t !== 'k').sort((a, b) => VAL[b.t] - VAL[a.t])[0];
        if (v) freeze(s, v, 1, 'x32');
      }
    }
    if (has(s, S, 'b2')) for (const o of hits) if (o.t !== 'k' && o.id === s.last[D]) freeze(s, o, 1, 'b2');
  }
  // Returning pieces
  for (const side of [0, 1] as const)
    if (canUse(s, side, 'x39') && s.hp[other(side)] * 2 < s.max[other(side)]) rally(s, side, 99, 'x39');
  if (s.trait.includes('mirror') && !spent(s, 1, 'mirror') && s.hp[1] * 2 <= s.max[1]) {
    mark(s, 1, 'mirror');
    rally(s, 1, 2, 'mirror');
  }

  // Counters
  for (const p of s.ps) {
    if (p.side === S && p.fr > 0) p.fr--;
    if (p.side === D) p.slip = false;
  }
  if (S === 0 && s.trait.includes('blind') && s.same[0] >= 2) {
    const p = byId(s, s.last[0]);
    if (p && p.t !== 'k') {
      freeze(s, p, 1, 'blind');
      s.same[0] = 0;
    }
  }
  s.tn[S]++;
  // Counted before that side's own turn, so if it runs out the king can still answer the check.
  if (has(s, D, 'x48') && marriageOn(s, D)) mark(s, D, 'x48');
  if (s.zug && byId(s, s.zug)?.side === S) s.zug = 0;
  if (S === 1) bossClock(s);
  s.quiet = s.active ? 0 : s.quiet + 1;
  s.active = false;
  s.moved = [];
  s.bonus = null;
  const frozen = spent(s, S, 'arm:x47') > 0;
  s.u[S] = disarm(s.u[S]);

  if (!lite) lookThroughFog(s);

  if (frozen && !inCheck(s, D)) {
    mark(s, S, 'x47');
    s.tn[D]++;
    for (const p of s.ps) if (p.side === D && p.fr > 0) p.fr--;
    log(s, { e: 'skip', side: D, why: 'x47' });
  } else s.turn = D;

  sudden(s);
  if (s.over) return;
  if (s.zug && byId(s, s.zug)?.side === s.turn && !anyLegal(s)) s.zug = 0;
  if (!lite) status(s);
}

function disarm(u: State['u'][0]): State['u'][0] {
  let dirty = false;
  for (const k in u) if (k.startsWith('arm:') && u[k]) dirty = true;
  if (!dirty) return u;
  const c: Record<string, number> = {};
  for (const k in u) if (!k.startsWith('arm:')) c[k] = u[k]!;
  return c;
}

function freeze(s: State, p: Piece, n: number, why: string): void {
  if (p.fr >= n) return;
  p.fr = n;
  log(s, { e: 'freeze', id: p.id, why });
}

function pinsAny(s: State, S: Side): boolean {
  const D = other(S);
  for (const k of kings(s, D)) {
    if (k.fake) continue;
    for (const p of s.ps) {
      if (p.side !== D || p === k) continue;
      s.b[p.sq] = null;
      const pinned = s.ps.some((a) => a.side === S && (a.t === 'b' || a.t === 'r' || a.t === 'q') && attacks(s, a, k.sq));
      s.b[p.sq] = p;
      if (pinned && !attackedBy(s, k.sq, S)) return true;
    }
  }
  return false;
}

function rally(s: State, side: Side, max: number, why: string): void {
  if (why === 'x39') mark(s, side, 'x39');
  const list = s.dead.filter((d) => d.side === side && !d.fake).sort((a, b) => VAL[b.base] - VAL[a.base]);
  let n = 0;
  for (const d of list) {
    if (n >= max) break;
    const spot = homeSpot(s, side, d.base, 2);
    if (spot < 0) break;
    revive(s, d, spot, why);
    n++;
  }
}

/** Things bosses do on a schedule. */
function bossClock(s: State): void {
  const t = s.tn[1];
  if (s.trait.includes('beggar') && s.reserve > 0 && t % 2 === 0 && s.ps.filter((p) => p.side === 1).length < s.ps.filter((p) => p.side === 0).length + 2) {
    const spot = homeSpot(s, 1, 'p', 2);
    if (spot >= 0) {
      s.reserve--;
      const p = blank(s.nid++, 1, 'p', spot);
      drop(s, p, spot);
      log(s, { e: 'spawn', id: p.id, sq: spot, why: 'beggar' });
    }
  }
  if (s.trait.includes('winter')) {
    if (t % 4 === 3) {
      const c = s.ps.filter((p) => p.side === 0 && p.t !== 'k');
      if (c.length) {
        const [v, r] = nextRand(s.rng);
        s.rng = r;
        s.chill = c[Math.floor(v * c.length)]!.id;
        log(s, { e: 'warn', id: s.chill, why: 'winter' });
      }
    } else if (t % 4 === 0 && s.chill) {
      const p = byId(s, s.chill);
      if (p) freeze(s, p, 1, 'winter');
      s.chill = 0;
    }
  }
}

function sudden(s: State): void {
  if (s.quiet < SUDDEN_AFTER * 2 || s.quiet % 2) return;
  log(s, { e: 'sudden' });
  for (const side of [0, 1] as const) {
    const calm = Math.max(0, ...kings(s, side).map((k) => FOUR[lv(k, 'nerves')]!));
    if (spent(s, side, 'nerves') < calm) {
      mark(s, side, 'nerves');
      log(s, { e: 'dmg', side, amt: 0, why: ['nerves'] });
      continue;
    }
    s.hp[side] = Math.max(0, s.hp[side] - 1);
    log(s, { e: 'dmg', side, amt: 1, why: ['sudden'] });
  }
  settle(s);
}
/** Full turns left before sudden death starts. */
export const calmLeft = (s: State): number => Math.max(0, SUDDEN_AFTER - (s.quiet >> 1));

/** Checkmate, stalemate, or nothing to do but wait. */
export function status(s: State): void {
  for (let guard = 0; guard < 200 && !s.over; guard++) {
    const T = s.turn;
    if (anyLegal(s)) return;
    if (inCheck(s, T)) {
      const k = kings(s, T)[0]!;
      if (T === 0 && canUse(s, 0, 'x12')) {
        const spot = safeSpot(s, k, false);
        if (spot >= 0) {
          mark(s, 0, 'x12');
          const from = k.sq;
          shift(s, k, spot);
          s.hp[0] = 1;
          log(s, { e: 'move', id: k.id, from, to: spot });
          log(s, { e: 'note', side: 0, why: 'x12' });
          continue;
        }
      }
      win(s, other(T), 'checkmate');
      return;
    }
    const thaw = clone(s);
    for (const p of thaw.ps) p.fr = 0;
    if (anyLegal(thaw)) log(s, { e: 'skip', side: T, why: 'frozen' });
    else {
      log(s, { e: 'stale', side: T });
      hurt(s, T, STALE_DAMAGE, ['stale']);
      settle(s);
      if (s.over) return;
    }
    s.tn[T]++;
    s.quiet++;
    for (const p of s.ps) if (p.side === T && p.fr > 0) p.fr--;
    s.turn = other(T);
    sudden(s);
  }
}

// ---------------------------------------------------------------- Fog

/** Rows at the far end that fog can cover for this viewer. */
export function fogRows(s: State, viewer: Side): number {
  return s.N / 2 - (has(s, viewer, 'b16') ? 1 : 0);
}

/** 1 for every square this side can see. */
export function visible(s: State, viewer: Side): Uint8Array {
  const N = s.N;
  const foe = other(viewer);
  const v = new Uint8Array(N * N).fill(1);
  if (!s.fog[foe]) return v;
  const rows = fogRows(s, viewer);
  for (let q = 0; q < N * N; q++) if (relY(s, foe, q) < rows) v[q] = 0;
  const see = (x: number, y: number): void => {
    if (x >= 0 && y >= 0 && x < N && y < N) v[y * N + x] = 1;
  };
  const out: Move[] = [];
  const checked = inCheck(s, viewer);
  for (const p of s.ps) {
    if (p.side !== viewer) continue;
    v[p.sq] = 1;
    const x = p.sq % N;
    const y = (p.sq / N) | 0;
    if (p.t === 'p') {
      const f = fwd(viewer);
      see(x, y + f);
      see(x - 1, y + f);
      see(x + 1, y + f);
    } else for (let q = 0; q < N * N; q++) if (!v[q] && attacks(s, p, q)) v[q] = 1;
    out.length = 0;
    gen(s, p, out, false, checked);
    for (const m of out)
      if (m.k === 'm') {
        v[m.to] = 1;
        // En passant takes a piece on another square: if it can be captured, it can be seen.
        if (m.cap >= 0) v[m.cap] = 1;
      }
    if (p.t === 'r' && up(p, 'watch')) for (let j = 0; j < N; j++) see(x, j);
    if (p.t === 'n' && up(p, 'nighteyes')) {
      const n = 1 + lv(p, 'nighteyes');
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) see(x + i, y + j);
    }
    if ((p.t === 'b' && up(p, 'gaze')) || (p.t === 'q' && up(p, 'allseeing')))
      for (const [dx, dy] of p.t === 'q' ? ALL8 : ALL8.slice(4)) {
        let hits = 0;
        for (let cx = x + dx, cy = y + dy; cx >= 0 && cy >= 0 && cx < N && cy < N && hits < 2; cx += dx, cy += dy) {
          see(cx, cy);
          if (s.b[cy * N + cx]) hits++;
        }
      }
  }
  // A piece that gives check is never hidden.
  for (const k of kings(s, viewer)) for (const a of attackersOf(s, k.sq, foe)) v[a.sq] = 1;
  return v;
}

function lookThroughFog(s: State): void {
  for (const viewer of [0, 1] as const) {
    const foe = other(viewer);
    if (!s.fog[foe]) continue;
    if (foe === 1 && s.trait.includes('puppet')) continue;
    const v = visible(s, viewer);
    if (kings(s, foe).some((k) => v[k.sq])) {
      s.fog[foe] = false;
      log(s, { e: 'fog', side: foe });
    }
  }
}
/** Used when a battle begins, in case the king can already be seen. */
export const firstLook = lookThroughFog;

/** The position as one side is allowed to know it. */
export function known(s: State, viewer: Side): State {
  const foe = other(viewer);
  const c = clone(s);
  c.mines = c.mines.filter((m) => m.side === viewer);
  c.sand = c.sand.filter((m) => m.side === viewer);
  const v = visible(s, viewer);
  const shadow = has(s, foe, 'b5');
  const gone = c.ps.filter((p) => p.side === foe && (!v[p.sq] || (shadow && p.t === 'q' && p.n === 0)));
  for (const p of gone) lift(c, p);
  // The player must not be able to tell the Puppet King's fake from the real one.
  for (const p of c.ps) if (p.side === foe) p.fake = false;
  return c;
}
