/**
 * How pieces move and attack.
 *
 * Effect keys: e1-e50, m1-m50 and x1-x50 are cards (easy, medium, elite), b1-b25 are character
 * buffs. Upgrades are words stored on the piece. Boss traits are words in `state.trait`.
 *
 * Two rules keep this simple (see DECISIONS.md):
 *  - A permanent extra move can capture and give check.
 *  - A once-per-battle move can capture but never counts as giving check.
 */
import type { Move, Piece, PT, Side, State } from './types';

export const VAL: Record<PT, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
export const DIAG = [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const;
export const ALL8 = [...ORTHO, ...DIAG] as const;
export const JUMPS = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]] as const;
export const LONGJ = [[1, 3], [3, 1], [-1, 3], [-3, 1], [1, -3], [3, -1], [-1, -3], [-3, -1]] as const;

export const other = (s: Side): Side => (s === 0 ? 1 : 0);
export const has = (s: State, side: Side, k: string): boolean => (s.fx[side][k] ?? 0) > 0;
export const spent = (s: State, side: Side, k: string): number => s.u[side][k] ?? 0;
export const canUse = (s: State, side: Side, k: string, times = 1): boolean =>
  has(s, side, k) && spent(s, side, k) < times;
export const up = (p: Piece, k: string): boolean => p.ups.includes(k);
/** How many copies of an upgrade this piece has, 0 to 3. */
export const lv = (p: Piece, k: string): number => {
  let n = 0;
  for (const x of p.ups) if (x === k) n++;
  return n;
};
/** Times per battle for 0, 1, 2 and 3 copies. */
export const FOUR = [0, 1, 2, 4] as const;
const left = (p: Piece, k: string, max: number): boolean => max > 0 && (p.u[k] ?? 0) < max;
/** Is this piece next to one of its own side's pieces of this type that has this upgrade? */
export const beside = (s: State, p: Piece, t: PT, k: string): boolean => s.ps.some((o) => o.t === t && o.side === p.side && o !== p && up(o, k) && near(s, o.sq, p.sq));
export const fwd = (side: Side): number => (side === 0 ? 1 : -1);
/** Row counted from that side's own back rank. */
export const relY = (s: State, side: Side, sq: number): number => {
  const y = (sq / s.N) | 0;
  return side === 0 ? y : s.N - 1 - y;
};
export const byId = (s: State, id: number): Piece | undefined => {
  for (const p of s.ps) if (p.id === id) return p;
  return undefined;
};
export const kings = (s: State, side: Side): Piece[] => s.ps.filter((p) => p.side === side && p.t === 'k');
export const isWall = (s: State, sq: number): boolean => s.walls.length > 0 && s.walls.includes(sq);

export function marriageOn(s: State, side: Side): boolean {
  if (!has(s, side, 'x48') || spent(s, side, 'x48') >= 5) return false;
  return s.ps.some((k) => k.side === side && k.t === 'k' && !k.fake &&
    s.ps.some((q) => q.side === side && q.t === 'q' && near(s, k.sq, q.sq)));
}

export function near(s: State, a: number, b: number): boolean {
  const N = s.N;
  const dx = Math.abs((a % N) - (b % N));
  const dy = Math.abs(((a / N) | 0) - ((b / N) | 0));
  return dx <= 1 && dy <= 1 && a !== b;
}
export function dist(s: State, a: number, b: number): number {
  const N = s.N;
  return Math.max(Math.abs((a % N) - (b % N)), Math.abs(((a / N) | 0) - ((b / N) | 0)));
}

/** How many of its own pieces this slider may pass: [any piece, pawns only]. */
function passes(s: State, p: Piece): number {
  if (p.t === 'r') {
    if (has(s, p.side, 'x10')) return 2;
    if (up(p, 'rolling')) return 1;
  }
  if (p.t === 'b') {
    if (has(s, p.side, 'x11')) return 2;
    if (up(p, 'slip')) return 1;
  }
  return 0;
}

function lineClear(s: State, p: Piece, sq: number, dx: number, dy: number): boolean {
  const step = dy * s.N + dx;
  let pass = passes(s, p);
  for (let q = p.sq + step; q !== sq; q += step) {
    if (s.walls.length && isWall(s, q)) return false;
    const o = s.b[q];
    if (!o) continue;
    if (pass && o.side === p.side && (pass === 2 || o.t === 'p')) {
      pass = 0;
      continue;
    }
    return false;
  }
  return true;
}

/** Does p attack this square with its permanent movement? Shields are not considered. */
export function attacks(s: State, p: Piece, sq: number): boolean {
  const N = s.N;
  const dx = (sq % N) - (p.sq % N);
  const dy = ((sq / N) | 0) - ((p.sq / N) | 0);
  if (dx === 0 && dy === 0) return false;
  const ax = dx < 0 ? -dx : dx;
  const ay = dy < 0 ? -dy : dy;
  switch (p.t) {
    case 'p':
      if (dy !== fwd(p.side)) return false;
      return ax === 1 || (ax === 0 && (has(s, p.side, 'm19') || lv(p, 'lunge') >= 3));
    case 'n':
      if (ax + ay === 3 && ax && ay) return true;
      if (ax + ay === 4 && (ax === 1 || ay === 1) && up(p, 'longlegs')) return true;
      return ax + ay === 1 && up(p, 'steady');
    case 'k':
      if (ax <= 1 && ay <= 1) return true;
      if (has(s, p.side, 'x17') && ax <= 2 && ay <= 2 && ax !== 1 && ay !== 1) {
        const mid = p.sq + (dy / 2) * N + dx / 2;
        return !s.b[mid] && !isWall(s, mid);
      }
      return false;
    case 'b':
      if (ax === ay) return lineClear(s, p, sq, dx / ax, dy / ay);
      if (ay === 0 && ax === 1) return up(p, 'heart') || has(s, p.side, 'x43');
      if (ax === 0 && ay === 1) return up(p, 'pilgrim');
      return ax + ay === 3 && !!p.u.arch;
    case 'r':
      if (ax === 0 || ay === 0) return lineClear(s, p, sq, Math.sign(dx), Math.sign(dy));
      if (ax === 1 && ay === 1) return up(p, 'sidedoor');
      return ax + ay === 3 && !!p.u.arch;
    case 'q':
      if (ax === ay || ax === 0 || ay === 0) return lineClear(s, p, sq, Math.sign(dx), Math.sign(dy));
      return false;
  }
}

export function attackedBy(s: State, sq: number, side: Side): boolean {
  for (const p of s.ps) if (p.side === side && !p.fake && attacks(s, p, sq)) return true;
  return false;
}
export function attackersOf(s: State, sq: number, side: Side): Piece[] {
  return s.ps.filter((p) => p.side === side && !p.fake && attacks(s, p, sq));
}

/** Is any real king of this side in check? */
export function inCheck(s: State, side: Side): boolean {
  let any = false;
  const foe = other(side);
  for (const k of s.ps) {
    if (k.side === side && k.t === 'k' && !k.fake && attackedBy(s, k.sq, foe)) {
      any = true;
      break;
    }
  }
  return any && !marriageOn(s, side);
}

/** May this attacker capture this target right now? */
export function canCapture(s: State, a: Piece, t: Piece): boolean {
  if (t.t === 'k' || t.side === a.side) return false;
  const d = t.side;
  const N = s.N;
  const foeTurns = s.tn[a.side];
  if (t.slip) return false;
  if (t.u.brave && foeTurns < 5) return false;
  if (has(s, d, 'e38') && foeTurns < 3 && relY(s, d, t.sq) === 0) return false;
  if (t.t === 'r') {
    if (t.n === 0 && has(s, d, 'b4')) return false;
    if (a.t === 'n' && up(t, 'walls')) return false;
  }
  if (t.t === 'b' && foeTurns < 6 && foeTurns < [0, 3, 4, 6][lv(t, 'sanctuary')]!) return false;
  if (t.t === 'q' && a.t === 'n' && up(t, 'outreach')) return false;
  if (t.t === 'n') {
    if (a.t === 'p' && up(t, 'thickhide')) return false;
    if (a.t === 'p' && has(s, d, 'e31')) {
      const x = t.sq % N;
      const y = (t.sq / N) | 0;
      if (x === 0 || y === 0 || x === N - 1 || y === N - 1) return false;
    }
    if (a.t === 'b' && has(s, d, 'm12') && pawnGuards(s, t)) return false;
  }
  if (t.t === 'p') {
    if (a.t === 'n' || a.t === 'b') {
      if (up(t, 'loyal') && s.ps.some((k) => k.side === d && k.t === 'k' && near(s, k.sq, t.sq))) return false;
    }
    if (a.t === 'q' && up(t, 'shoulder') && s.ps.some((o) => o.side === d && o.t === 'p' && o !== t && near(s, o.sq, t.sq))) return false;
    if ((a.t === 'p' || a.t === 'n' || a.t === 'b') && beside(s, t, 'q', 'wing')) return false;
    if (a.t === 'p' && has(s, d, 'x27')) return false;
    if (a.t === 'n' && has(s, d, 'm16') && pawnGuards(s, t)) return false;
    if (a.t === 'k' && has(s, d, 'e37')) {
      const x = t.sq % N;
      const l = x > 0 ? s.b[t.sq - 1] : null;
      const r = x < N - 1 ? s.b[t.sq + 1] : null;
      if ((l && l.side === d && l.t === 'p') || (r && r.side === d && r.t === 'p')) return false;
    }
  }
  if (a.t === 'p' && s.ps.some((g) => g.side === d && ((g.t === 'b' && up(g, 'guardian')) || (g.t === 'k' && up(g, 'shelter'))) && near(s, g.sq, t.sq)))
    return false;
  if (t.t === 'q' && marriageOn(s, d) && kings(s, d).some((k) => near(s, k.sq, t.sq))) return false;
  return true;
}

function pawnGuards(s: State, t: Piece): boolean {
  return s.ps.some((p) => p.side === t.side && p.t === 'p' && p !== t && attacks(s, p, t.sq));
}

/** Squares nobody on this side may land on. */
function blocked(s: State, side: Side, sq: number): boolean {
  if (s.walls.length && isWall(s, sq)) return true;
  if (s.paint.length && s.tn[side] < 3) for (const w of s.paint) if (w.sq === sq && w.side !== side) return true;
  return false;
}

export function promoRow(s: State, p: Piece): number {
  let early = 0;
  if (up(p, 'ambitious') || has(s, p.side, 'x8')) early = 1;
  if (p.side === 1 && s.trait.includes('beggar')) early = 2;
  return s.N - 1 - early;
}

export function isPassed(s: State, p: Piece): boolean {
  const N = s.N;
  const x = p.sq % N;
  const y = relY(s, p.side, p.sq);
  return !s.ps.some((o) => o.side !== p.side && o.t === 'p' && Math.abs((o.sq % N) - x) <= 1 && relY(s, p.side, o.sq) > y);
}

/**
 * Every move a piece could try, before checking whether it leaves its own king in check.
 * `full` adds the extra promotion choices, for the player.
 */
export function gen(s: State, p: Piece, out: Move[], full = false, inChk?: boolean): void {
  const N = s.N;
  const x = p.sq % N;
  const y = (p.sq / N) | 0;
  const side = p.side;
  const from = p.sq;
  const id = p.id;

  const add = (to: number, use?: string, us?: 'p' | 's', dbl?: number, cap?: number): void => {
    const c = cap ?? (s.b[to] ? to : -1);
    const m: Move = { k: 'm', id, from, to, cap: c };
    if (use) {
      m.use = use;
      m.us = us ?? 's';
    }
    if (dbl !== undefined) m.dbl = dbl;
    if (p.t === 'p' && relY(s, side, to) >= promoRow(s, p)) {
      out.push({ ...m, promo: 'q' }, { ...m, promo: 'n' });
      if (full) out.push({ ...m, promo: 'r' }, { ...m, promo: 'b' });
    } else out.push(m);
  };
  /** Step or jump to an offset: empty square or legal capture. */
  const hop = (dx: number, dy: number, use?: string, us?: 'p' | 's', empty = false): void => {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= N || ny >= N) return;
    const to = ny * N + nx;
    if (blocked(s, side, to)) return;
    const o = s.b[to];
    if (o && (empty || !canCapture(s, p, o))) return;
    add(to, use, us);
  };
  const slide = (dirs: readonly (readonly [number, number])[]): void => {
    const pass0 = passes(s, p);
    const lift = p.t === 'r' && has(s, side, 'm50') && !p.u.m50;
    const frog = p.t === 'b' && left(p, 'leapfrog', FOUR[lv(p, 'leapfrog')]!);
    for (const [dx, dy] of dirs) {
      let pass = pass0;
      let lifted: 'm50' | 'leapfrog' | undefined;
      for (let nx = x + dx, ny = y + dy; nx >= 0 && ny >= 0 && nx < N && ny < N; nx += dx, ny += dy) {
        const to = ny * N + nx;
        if (isWall(s, to)) break;
        const o = s.b[to];
        if (o) {
          if (o.side === side) {
            if (pass && (pass === 2 || o.t === 'p')) {
              pass = 0;
              continue;
            }
            if (lift && o.t === 'p') {
              lifted = 'm50';
              continue;
            }
            break;
          }
          if (canCapture(s, p, o) && !blocked(s, side, to)) add(to, lifted, 'p');
          if (frog && !lifted && o.t === 'p') {
            lifted = 'leapfrog';
            continue;
          }
          break;
        }
        if (!blocked(s, side, to)) add(to, lifted, 'p');
      }
    }
  };
  /** Ricochet: off the left or right side of the board once, then on. */
  const bounce = (): void => {
    const got = new Set<number>();
    for (const m of out) if (m.k === 'm' && m.id === id) got.add(m.to);
    for (const [dx, dy] of DIAG) {
      let d: number = dx;
      let turned = false;
      for (let nx = x + d, ny = y + dy; ny >= 0 && ny < N; nx += d, ny += dy) {
        if (nx < 0 || nx >= N) {
          if (turned) break;
          turned = true;
          d = -d;
          nx += 2 * d;
        }
        const to = ny * N + nx;
        if (isWall(s, to) || to === from) break;
        const o = s.b[to];
        if (turned && !got.has(to) && !blocked(s, side, to) && (!o || canCapture(s, p, o))) {
          got.add(to);
          add(to, 'ricochet', 'p');
        }
        if (o) break;
      }
    }
  };
  /** Cannon: over exactly one piece to capture the next one. */
  const cannon = (): void => {
    for (const [dx, dy] of ORTHO) {
      let over = false;
      for (let nx = x + dx, ny = y + dy; nx >= 0 && ny >= 0 && nx < N && ny < N; nx += dx, ny += dy) {
        const to = ny * N + nx;
        if (isWall(s, to)) break;
        const o = s.b[to];
        if (!o) continue;
        if (!over) {
          over = true;
          continue;
        }
        if (!blocked(s, side, to) && canCapture(s, p, o) && !out.some((m) => m.k === 'm' && m.id === id && m.to === to)) add(to, 'cannon', 'p');
        break;
      }
    }
  };

  switch (p.t) {
    case 'p': {
      if (s.ps.some((q) => q.side !== side && q.t === 'q' && up(q, 'regal') && near(s, q.sq, from))) return;
      const f = fwd(side);
      const ry = relY(s, side, from);
      const free = (sq: number): boolean => !s.b[sq] && !isWall(s, sq);
      const one = from + f * N;
      const okY = (d: number): boolean => y + d >= 0 && y + d < N;
      if (okY(f)) {
        if (free(one)) {
          if (!blocked(s, side, one)) add(one);
          const two = one + f * N;
          if (okY(2 * f) && free(two)) {
            const first = p.n === 0 && ry <= 2;
            const dbl =
              (first && !has(s, other(side), 'e16')) ||
              (up(p, 'quickfeet') && (p.n < 1 + lv(p, 'quickfeet') || lv(p, 'quickfeet') >= 3)) ||
              beside(s, p, 'k', 'forward') ||
              ((has(s, side, 'm21') || has(s, side, 'b21')) && ry < N / 2) ||
              (has(s, side, 'x37') && isPassed(s, p));
            if (dbl && !blocked(s, side, two)) add(two, undefined, undefined, one);
            const three = two + f * N;
            if (p.n === 0 && canUse(s, side, 'e35') && okY(3 * f) && free(three) && !blocked(s, side, three))
              add(three, 'e35', 's');
          }
        } else {
          const o = s.b[one];
          const n = lv(p, 'lunge');
          const always = has(s, side, 'm19') || n >= 3;
          if (o && (always || left(p, 'lunge', n)) && canCapture(s, p, o) && !blocked(s, side, one)) add(one, always ? undefined : 'lunge', 'p');
        }
        for (const dx of [-1, 1]) {
          const nx = x + dx;
          if (nx < 0 || nx >= N) continue;
          const to = one + dx;
          const o = s.b[to];
          if (blocked(s, side, to)) continue;
          if (o) {
            if (canCapture(s, p, o)) add(to);
            continue;
          }
          const by = s.b[from + dx];
          const passed = by && by.side !== side && by.id === s.last[other(side)];
          if (passed && (s.ep === to || has(s, side, 'm20')) && canCapture(s, p, by)) {
            add(to, undefined, undefined, undefined, from + dx);
          } else if (canUse(s, side, 'e36')) add(to, 'e36', 's');
        }
      }
      if (ry > 0) {
        if (left(p, 'stepback', FOUR[lv(p, 'stepback')]!)) hop(0, -f, 'stepback', 'p', true);
        else if (has(s, side, 'e1') && !p.u.e1) hop(0, -f, 'e1', 'p', true);
      }
      let sidewaysKey = '';
      let sidewaysUs: 'p' | 's' = 'p';
      if (left(p, 'wide', [0, 1, 2, 999][lv(p, 'wide')]!)) sidewaysKey = 'wide';
      else if (has(s, side, 'm17') && !p.u.m17) sidewaysKey = 'm17';
      else if (canUse(s, side, 'e26') && kings(s, side).some((k) => near(s, k.sq, from)) && (inChk ?? inCheck(s, side))) {
        sidewaysKey = 'e26';
        sidewaysUs = 's';
      }
      if (sidewaysKey) {
        hop(1, 0, sidewaysKey, sidewaysUs, true);
        hop(-1, 0, sidewaysKey, sidewaysUs, true);
      }
      return;
    }
    case 'n':
      for (const [dx, dy] of JUMPS) hop(dx, dy);
      if (up(p, 'longlegs')) for (const [dx, dy] of LONGJ) hop(dx, dy);
      if (up(p, 'steady')) for (const [dx, dy] of ORTHO) hop(dx, dy);
      else if (canUse(s, side, 'e32')) for (const [dx, dy] of ORTHO) hop(dx, dy, 'e32', 's');
      return;
    case 'b':
      slide(DIAG);
      if (up(p, 'heart') || has(s, side, 'x43')) {
        hop(1, 0);
        hop(-1, 0);
      }
      if (up(p, 'pilgrim')) {
        hop(0, 1);
        hop(0, -1);
      } else if (canUse(s, side, 'e33')) {
        hop(0, 1, 'e33', 's');
        hop(0, -1, 'e33', 's');
      }
      if (p.u.arch) for (const [dx, dy] of JUMPS) hop(dx, dy);
      if (up(p, 'ricochet') && !p.u.ricochet) bounce();
      return;
    case 'r':
      slide(ORTHO);
      if (up(p, 'sidedoor')) for (const [dx, dy] of DIAG) hop(dx, dy);
      else if (canUse(s, side, 'e34')) for (const [dx, dy] of DIAG) hop(dx, dy, 'e34', 's');
      if (p.u.arch) for (const [dx, dy] of JUMPS) hop(dx, dy);
      if (up(p, 'cannon') && !p.u.cannon) cannon();
      return;
    case 'q':
      slide(ALL8);
      if (left(p, 'dancer', FOUR[lv(p, 'dancer')]!)) for (const [dx, dy] of JUMPS) hop(dx, dy, 'dancer', 'p');
      return;
    case 'k': {
      for (const [dx, dy] of ALL8) hop(dx, dy);
      if (p.fake) return;
      const chk = inChk ?? inCheck(s, side);
      const foe = other(side);
      const far = (use: string | undefined, us: 'p' | 's', needSafe: boolean): void => {
        for (const [dx, dy] of ALL8) {
          const mx = x + dx;
          const my = y + dy;
          if (mx < 0 || my < 0 || mx >= N || my >= N) continue;
          const mid = my * N + mx;
          if (s.b[mid] || isWall(s, mid) || (needSafe && attackedBy(s, mid, foe))) continue;
          hop(2 * dx, 2 * dy, use, us);
        }
      };
      if (has(s, side, 'x17')) far(undefined, 's', true);
      else if (left(p, 'lightfeet', FOUR[lv(p, 'lightfeet')]!)) far('lightfeet', 'p', false);
      else if (chk && canUse(s, side, 'e27')) far('e27', 's', false);
      if (canUse(s, side, 'm26'))
        for (const [dx, dy] of ALL8) {
          const mx = x + dx;
          const my = y + dy;
          if (mx < 0 || my < 0 || mx >= N || my >= N) continue;
          const o = s.b[my * N + mx];
          if (o && o.side === side) hop(2 * dx, 2 * dy, 'm26', 's');
        }
      if (chk && up(p, 'escape') && !p.u.escape) for (const [dx, dy] of JUMPS) hop(dx, dy, 'escape', 'p');
      else if (canUse(s, side, 'b25')) for (const [dx, dy] of JUMPS) hop(dx, dy, 'b25', 's');
      castles(s, p, chk, out);
      return;
    }
  }
}

function castles(s: State, k: Piece, chk: boolean, out: Move[]): void {
  const side = k.side;
  const foe = other(side);
  if (has(s, foe, 'e42')) return;
  const anyTime = has(s, side, 'b22');
  const fire = anyTime || has(s, side, 'm23');
  if (chk && !fire) return;
  const moved = anyTime || has(s, side, 'm22');
  if (k.n > 0 && !moved) return;
  const N = s.N;
  const row = (k.sq / N) | 0;
  for (const r of s.ps) {
    if (r.side !== side || r.t !== 'r' || ((r.sq / N) | 0) !== row) continue;
    if (r.n > 0 && !moved && !up(r, 'escort')) continue;
    if (r.fr > 0) continue;
    const d = Math.sign(r.sq - k.sq);
    if (Math.abs(r.sq - k.sq) < 2) continue;
    let clear = true;
    for (let q = k.sq + d; q !== r.sq; q += d) if (s.b[q] || isWall(s, q)) clear = false;
    if (!clear) continue;
    const to = k.sq + 2 * d;
    const mid = k.sq + d;
    if (blocked(s, side, to) || blocked(s, side, mid)) continue;
    if (!fire && attackedBy(s, mid, foe)) continue;
    out.push({ k: 'm', id: k.id, from: k.sq, to, cap: -1, castle: r.id, rookTo: mid });
  }
}

/** Swaps and other actions that use up the turn but are not ordinary moves. */
export function genActions(s: State, side: Side, out: Move[], full: boolean, chk: boolean): void {
  if (s.bonus) return;
  if (canUse(s, side, 'm27') && !chk)
    for (const k of kings(s, side))
      for (const p of s.ps)
        if (p.side === side && p.t === 'p' && !p.fr && !k.fr && relY(s, side, k.sq) < promoRow(s, p))
          out.push({ k: 'swap', id: k.id, id2: p.id, use: 'm27' });
  if (canUse(s, side, 'x1'))
    for (const k of kings(s, side))
      for (const p of s.ps)
        if (p.side === side && p.t === 'r' && !p.fr && !k.fr) out.push({ k: 'swap', id: k.id, id2: p.id, use: 'x1' });
  if (!chk)
    for (const q of s.ps)
      if (q.side === side && q.t === 'q' && up(q, 'tradeplaces') && !q.u.tradeplaces && !q.fr)
        for (const k of kings(s, side)) if (!k.fr) out.push({ k: 'swap', id: k.id, id2: q.id, use: 'tradeplaces' });
  if (full && canUse(s, side, 'e30')) {
    const mine = s.ps.filter((p) => p.side === side && p.t !== 'k' && !p.fr);
    for (let i = 0; i < mine.length; i++)
      for (let j = i + 1; j < mine.length; j++) {
        const a = mine[i]!;
        const b = mine[j]!;
        if (a.t === b.t && a.ups.length === 0 && b.ups.length === 0) continue;
        if (a.t === 'p' && relY(s, side, b.sq) >= promoRow(s, a)) continue;
        if (b.t === 'p' && relY(s, side, a.sq) >= promoRow(s, b)) continue;
        out.push({ k: 'swap', id: a.id, id2: b.id, use: 'e30' });
      }
  }
  if (canUse(s, side, 'x20') && bestDead(s, side)) out.push({ k: 'raise' });
  if (canUse(s, side, 'x25')) for (const q of s.ps) if (q.side === side && q.t === 'q') out.push({ k: 'gambit', id: q.id });
}

export function bestDead(s: State, side: Side): Piece | undefined {
  let best: Piece | undefined;
  for (const d of s.dead) if (d.side === side && (!best || VAL[d.base] > VAL[best.base])) best = d;
  return best;
}

/** Nobody moves twice, or makes the other side skip a turn, on their own first turn. */
export const firstTurn = (s: State, side: Side): boolean => s.tn[side] === 0;

/** Abilities you switch on before moving. They don't use up the turn. */
export function genArms(s: State, side: Side): Move[] {
  const out = firstTurn(s, side) ? [] : doubles(s, side);
  if (s.bonus || s.moved.length) return out;
  if (canUse(s, side, 'x29') && !s.zug)
    for (const p of s.ps) if (p.side !== side && !p.fake) out.push({ k: 'zug', id: p.id });
  return out;
}

/** The ones that give two moves in a row, whether or not it is too early for them. */
export function doubles(s: State, side: Side): Move[] {
  const out: Move[] = [];
  if (s.bonus || s.moved.length) return out;
  const mine = s.ps.filter((p) => p.side === side);
  if (canUse(s, side, 'm18') && mine.filter((p) => p.t === 'p').length >= 2) out.push({ k: 'arm', use: 'm18' });
  if (mine.some((p) => canDoubleJump(s, p))) out.push({ k: 'arm', use: 'jump' });
  if (canUse(s, side, 'x18')) out.push({ k: 'arm', use: 'x18' });
  if (canUse(s, side, 'x47')) out.push({ k: 'arm', use: 'x47' });
  return out;
}

export function canDoubleJump(s: State, p: Piece): boolean {
  return p.t === 'n' && !p.fr && ((up(p, 'djump') && !p.u.djump) || (has(s, p.side, 'x9') && !p.u.x9));
}
