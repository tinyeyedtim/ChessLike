/** Turning a run into a battle: enemy armies, cards that change armies, placing pieces and starting. */
import { CARD, CARDS } from '../data/cards';
import { BOSSES, UNDERBOSSES } from '../data/foes';
import { T, kindOf, partOf, row, upLimit, type BattleKind } from '../data/tuning';
import { make, type Put } from '../engine/make';
import { canLearn, UPGRADES, type Upgrade } from '../data/upgrades';
import { attacks, genArms, has, inCheck, VAL } from '../engine/moves';
import { firstLook, legal, play, status } from '../engine/play';
import { Rng } from '../engine/rng';
import type { Piece, PT, Side, State } from '../engine/types';
import { fewestPawns, most } from './limits';
import { activeIds, maxHp, type Run, type Unit } from './run';

export interface FoePlan {
  battle: number;
  kind: BattleKind;
  /** Boss or underboss id, or '' for a normal enemy. */
  who: string;
  units: PT[];
  mods: string[];
  /** Modifiers in the order he gets them, and how many he gets compared with the player. */
  queue: string[];
  roll: number;
  cap: number;
  trait: string[];
  fog: boolean;
  hp: number;
  reserve: number;
  first: Side;
  seed: number;
  /** Upgrades of each unit, in the same order. */
  ups: string[][];
  /** Walls on the board, always an even number so both sides face the same. */
  walls: number;
  rich: boolean;
  stacked: boolean;
}

export interface FieldPiece {
  key: string;
  t: PT;
  ups: readonly string[];
  own: number;
  lent: boolean;
}
export type Placement = Record<string, number>;

export const worth = (units: readonly Unit[]): number =>
  units.reduce((n, u) => n + VAL[u.t] + (u.t === 'k' ? 0 : u.ups.length * T.upgradePoints), 0);

/** Picks enemy pieces that roughly match the player's army. */
export function matchArmy(r: Rng, army: readonly Unit[], N: number, battle: number, sizeOdds: readonly number[], by = 1): PT[] {
  const mine = army.filter((u) => u.t !== 'k' && !u.guest);
  const points = Math.max(1, Math.round(worth(mine) * by));
  const gap = points <= T.gapSwitch ? T.gapSmall : T.gapBig;
  const cap = T.armyMax - 1;
  const queens = Math.min(most('q'), Math.max(battle > 8 ? 2 : battle > 3 || points >= 12 ? 1 : 0, mine.filter((u) => u.t === 'q').length));
  const pawns = mine.filter((u) => u.t === 'p').length;
  const myMix = mine.map((u) => u.t).sort().join('');
  let best: PT[] = ['p'];
  let bestGap = Infinity;
  for (let i = 0; i < 160; i++) {
    const size = Math.min(cap, Math.max(1, mine.length + r.weigh(sizeOdds) - 1));
    // The same rules as the player: enough pawns, and never too many of one piece.
    const need = Math.min(size, size + 1 >= T.pawnsMatterFrom ? fewestPawns(size + 1) : Math.min(pawns, fewestPawns(size + 1)));
    const list: PT[] = new Array<PT>(need).fill('p');
    const n: Record<PT, number> = { p: need, n: 0, b: 0, r: 0, q: 0, k: 0 };
    let left = points - need;
    for (let k = size - need; k > 0; k--) {
      // Aim for what is left, so big armies don't need thousands of tries.
      const aim = left / k;
      const w = (['p', 'n', 'b', 'r', 'q'] as PT[]).map((t) => (n[t] >= (t === 'q' ? queens : most(t)) ? 0 : 1 / (0.6 + Math.abs(VAL[t] - aim))));
      const t = (['p', 'n', 'b', 'r', 'q'] as PT[])[r.weigh(w)]!;
      n[t]++;
      list.push(t);
      left -= VAL[t];
    }
    const g = Math.abs(left);
    const same = list.slice().sort().join('') === myMix;
    const score = g + (same ? 0.75 : 0);
    if (score < bestGap) {
      bestGap = score;
      best = list;
    }
    if (g <= gap && !same && i > 6) return list;
  }
  return best;
}

const CARD_OK = (id: string, units: readonly PT[], late: boolean): boolean => meets(CARD[id]!.need, units, late);
/** Does an army have what a card needs? */
export function meets(need: string | undefined, units: readonly PT[], late: boolean): boolean {
  if (!need) return true;
  const n = (t: PT): number => units.filter((u) => u === t).length;
  switch (need) {
    case 'late': return late;
    case 'any': return units.length > 1;
    case 'o': return n('n') + n('b') + n('r') + n('q') > 0;
    case 'minor': return n('n') + n('b') > 0;
    case 'line': return n('b') + n('r') + n('q') > 0;
    case 'rr': return n('r') >= 2 || (n('r') >= 1 && n('q') >= 1);
    case 'card':
    case 'copy': return true;
    default: {
      for (const t of ['p', 'n', 'b', 'r', 'q'] as PT[]) {
        const want = [...need].filter((c) => c === t).length;
        if (n(t) < want) return false;
      }
      return true;
    }
  }
}

/** How many of the player's cards and buffs count when bosses get their modifiers. */
export const playerMods = (run: Run): number =>
  activeIds(run).filter((id) => CARD[id]!.type !== 'Money').length + run.buffs.length;

export function planFoe(run: Run): FoePlan {
  const r = new Rng(run.rng);
  const battle = run.battle;
  const kind = kindOf(battle);
  const part = partOf(battle);
  const up = Math.floor((run.leg - 1) / T.runsPerHealth);
  const stacked = kind === 'normal' && battle > 3 && r.chance(T.stacked);
  // The first runs are a little easier: fewer points against you, not a weaker mind.
  const cut = 1 - (T.ease[kind][run.leg - 1] ?? 1);
  let units = matchArmy(r, run.army, run.N, battle, T.sizeOdds, stacked ? T.stackedBy : 1 - (run.diff === 0 ? cut : cut / 2));
  const plan: FoePlan = {
    battle, kind, who: '', units, mods: [], queue: [], roll: r.weigh(T.modOdds) - 1, cap: 0, trait: [], fog: false, reserve: 0,
    hp: (kind === 'boss' ? T.bossHealth : kind === 'underboss' ? T.underbossHealth[part]! : T.normalHealth[part]!) + up,
    first: r.chance(kind !== 'normal' && run.leg <= T.ease[kind].length ? T.easeFirst[run.diff]! : 0.5) ? 0 : 1, seed: 0, ups: [], walls: 0, rich: stacked, stacked,
  };

  if (kind === 'boss') {
    const boss = BOSSES.find((b) => b.id === run.boss)!;
    plan.who = boss.id;
    plan.fog = boss.fog;
    plan.trait = [boss.id];
    if (plan.trait.includes('beggar')) {
      const points = Math.round(units.reduce((n, t) => n + VAL[t], 0));
      // Never more than two pieces ahead of the player. The rest wait at the edge of the page.
      const pawns = Math.min(points, run.army.filter((u) => !u.guest).length + 1, T.beggarRows * run.N);
      const extra = Math.min(T.beggarExtraHealth, points - pawns);
      plan.hp += extra;
      plan.reserve = points - pawns - extra;
      units = new Array<PT>(pawns).fill('p');
    }
  } else if (kind === 'underboss') {
    const ub = UNDERBOSSES.find((b) => b.id === run.unders[T.underbosses.indexOf(battle)])!;
    plan.who = ub.id;
    plan.fog = ub.fog;
    plan.mods = [ub.card];
    // Make sure his signature card has the pieces it needs.
    units = fitNeed(CARD[ub.card]!.need, units);
  }
  units = units.slice(0, Math.max(1, 3 * run.N - 3));
  plan.units = units;

  /** How many pieces this card would add to his side. One is the most allowed, all cards together. */
  const grows = (id: string): number => {
    const all: Unit[] = [{ id: 0, t: 'k', ups: [] }, ...units.map((t, i) => ({ id: i + 1, t, ups: [] }))];
    return fieldArmy(all, [...plan.mods, id], run.N).length - all.length;
  };
  const late = battle > 4 || units.includes('q');
  const add = (tier: 'easy' | 'medium' | 'elite'): void => {
    const pool = CARDS.filter((c) => c.tier === tier && c.boss && !plan.mods.includes(c.id) && CARD_OK(c.id, ['k', ...units], late) && grows(c.id) <= (plan.trait.includes('beggar') ? 0 : 1));
    if (pool.length) plan.mods.push(r.pick(pool).id);
  };
  if (kind === 'normal') {
    const tw = run.twist[battle];
    if (tw === 'fog') plan.fog = true;
    if (tw === 'rich') plan.rich = true;
    if (tw === 'walls') plan.walls = run.N > 6 ? 4 : 2;
    if (tw === 'riders') plan.units = units = riders(units);
    const [, lo, hi] = row(T.foeCards, battle);
    plan.cap = lo + r.int(hi - lo + 1);
    if (plan.cap) plan.cap += Math.floor((run.leg - 1) / T.runsPerCard) - (run.diff === 0 && plan.cap > 1 ? 1 : 0);
    if (run.leg <= T.lightCards[run.diff]!) plan.cap = Math.min(1, plan.cap);
    // Never more than one above what the player has.
    plan.roll = 1;
    const odds = row(T.foeTiers, battle);
    while (plan.mods.length < Math.min(5, plan.cap)) {
      const before = plan.mods.length;
      add((['easy', 'medium', 'elite'] as const)[r.weigh([odds[1], odds[2], odds[3]])]!);
      if (plan.mods.length === before) break;
    }
  } else {
    // Fill the whole queue now. How much of it he uses depends on the cards the player has active.
    plan.cap = T.modCap[part]! + Math.floor((run.leg - 1) / T.runsPerMod);
    if (plan.trait.includes('mirror')) {
      const last = run.lastElite;
      if (last && CARD[last]!.boss && CARD_OK(last, ['k', ...units], true) && grows(last) <= 1) plan.mods.push(last);
    }
    if (kind === 'boss' && !plan.mods.length) add('elite');
    while (plan.mods.length < plan.cap) {
      const before = plan.mods.length;
      add(r.f() * 100 < T.bossElite[part]! ? 'elite' : 'medium');
      if (plan.mods.length === before) break;
    }
  }
  // About as many upgrades as the player's pieces have.
  const mine = run.army.reduce((n, u) => n + (u.t === 'k' || u.guest ? 0 : u.ups.length), 0);
  const [lo, hi] = T.foeUps[run.diff]!;
  const early = run.leg === 1 && battle < T.foeUpsFrom[run.diff]!;
  let give = early ? 0 : Math.max(1, Math.round(mine * (lo + ((hi - lo) * (run.leg - 1)) / (T.runs - 1))) - r.int(2));
  if (mine) give = Math.min(give, mine);
  plan.ups = plan.units.map(() => []);
  for (let i = 0; give > 0 && i < 600; i++) {
    const k = r.int(plan.units.length);
    if (plan.ups[k]!.length >= upLimit(run.leg)) continue;
    const x = pickUpgrade(r, plan.units[k]!, plan.ups[k]!, run.leg, (u) => u.foe);
    if (!x) continue;
    plan.ups[k]!.push(x.id);
    give--;
  }
  plan.queue = plan.mods;
  plan.mods = currentMods(run, plan);
  plan.seed = r.int(2 ** 31);
  run.rng = r.s;
  return plan;
}

/** Picks an upgrade this piece could learn, by the rarity odds of a run. */
export function pickUpgrade(r: Rng, t: PT, ups: readonly string[], leg: number, ok: (x: Upgrade) => boolean = () => true): Upgrade | undefined {
  const pool = UPGRADES[t].filter((x) => canLearn(ups, x) && ok(x));
  if (!pool.length) return undefined;
  const [, common, rare, royal] = row(T.rarity, leg);
  const odds = { common, rare, royal };
  const many = (k: Upgrade['tier']): number => pool.filter((x) => x.tier === k).length;
  return pool[r.weigh(pool.map((x) => (odds[x.tier] / many(x.tier)) * (x.fog ? 0.5 : 1)))];
}

/** The modifiers this enemy has right now, given the cards the player has active. */
export function currentMods(run: Run, plan: FoePlan): string[] {
  return plan.queue.slice(0, Math.min(plan.cap, Math.max(1, playerMods(run) + plan.roll)));
}

/** Bishops become knights, and knights beyond the limit become bishops. The points stay the same. */
export function riders(units: readonly PT[]): PT[] {
  let n = 0;
  const both = units.filter((t) => t === 'b' || t === 'n').length;
  const cap = Math.min(most('n'), Math.max(T.maxRiders, both - most('b')));
  return fitNeed('n', units.map((t) => (t === 'b' || t === 'n' ? (n++ < cap ? 'n' : 'b') : t)));
}
function fitNeed(need: string | undefined, units: PT[]): PT[] {
  if (!need || meets(need, units, true)) return units;
  const out = units.slice().sort((a, b) => VAL[a] - VAL[b]);
  const wants: PT[] = need === 'o' ? ['n'] : ([...need].filter((c) => 'pnbrq'.includes(c)) as PT[]);
  for (const t of new Set(wants)) {
    const want = wants.filter((w) => w === t).length;
    while (out.filter((u) => u === t).length < want) {
      // Swap the piece closest in value that isn't already needed.
      let at = -1;
      let gap = 99;
      out.forEach((u, i) => {
        // A big army keeps its pawns.
        if (u === 'p' && out.length + 1 >= T.pawnsMatterFrom && out.filter((o) => o === 'p').length <= fewestPawns(out.length + 1)) return;
        if (wants.includes(u) && out.filter((o) => o === u).length <= wants.filter((w) => w === u).length) return;
        const g = Math.abs(VAL[u] - VAL[t]);
        if (g < gap) {
          gap = g;
          at = i;
        }
      });
      if (at < 0) out.push(t);
      else out[at] = t;
    }
  }
  return out;
}

/** The pieces a side really fields once its cards are counted. */
export function fieldArmy(units: readonly Unit[], cards: readonly string[], N: number): FieldPiece[] {
  let list: FieldPiece[] = units.map((u) => ({ key: 'u' + u.id, t: u.t, ups: u.ups, own: u.id, lent: false }));
  let k = 0;
  const lend = (t: PT, n = 1): void => {
    for (let i = 0; i < n; i++) list.push({ key: 'L' + k++, t, ups: [], own: 0, lent: true });
  };
  const count = (t: PT): number => list.filter((p) => p.t === t).length;
  const sitOut = (t: PT): boolean => {
    let at = -1;
    list.forEach((p, i) => {
      if (p.t === t && (at < 0 || p.ups.length < list[at]!.ups.length)) at = i;
    });
    if (at < 0) return false;
    list.splice(at, 1);
    return true;
  };
  const on = (id: string): boolean => cards.includes(id);
  if (on('e3') && sitOut('n')) lend('p', 2);
  if (on('e4') && sitOut('b')) lend('p', 2);
  if (on('x5')) list = list.filter((p) => p.t === 'p' || p.t === 'k');
  if (on('e2')) lend('p');
  if (on('m5')) lend('n');
  if (on('m6')) lend('b');
  if (on('m7')) lend('r');
  if (on('x3')) lend('b', Math.max(0, 3 - count('b')));
  if (on('x4')) lend('n', Math.max(0, 3 - count('n')));
  if (on('x7')) lend('q');
  if (on('x26') && count('q') > 0) lend('q');
  if (on('m1')) lend('p', count('p'));
  if (on('x5')) lend('p', count('p'));
  // Never more than three rows of pieces, or two on the small board.
  const cap = N > 6 ? 3 * N : 2 * N;
  while (list.length > cap) {
    const i = list.findLastIndex((p) => p.lent);
    if (i < 0) break;
    list.splice(i, 1);
  }
  return list;
}

export interface Zone {
  pawnRows: number[];
  otherRows: number[];
  /** One pawn may go one row further. */
  headStart: boolean;
  /** One knight or bishop may go anywhere in the half. */
  deep: boolean;
}
export function zoneFor(field: readonly FieldPiece[], cards: readonly string[], N: number): Zone {
  const pawns = field.filter((p) => p.t === 'p').length;
  const others = field.length - pawns;
  const shift = cards.includes('m44') ? 1 : 0;
  const pawnRows = [1 + shift];
  const otherRows = [0];
  if (others > N) otherRows.push(1);
  if (pawns > N || others > N) pawnRows.push(2 + shift);
  if (pawns > 2 * N) pawnRows.push(shift ? 1 : 3);
  if (cards.includes('m46')) {
    for (const r of [0, 1, 2]) {
      if (!pawnRows.includes(r) && r > 0) pawnRows.push(r);
      if (!otherRows.includes(r)) otherRows.push(r);
    }
  }
  return { pawnRows: pawnRows.filter((r) => r < N / 2), otherRows, headStart: cards.includes('e14'), deep: cards.includes('x44') };
}

/** May this piece start on this square? `y` is counted from its own back row. */
export function canPlace(z: Zone, N: number, field: readonly FieldPiece[], place: Placement, p: FieldPiece, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= N || y >= N / 2) return false;
  if (p.t === 'p') {
    if (z.pawnRows.includes(y)) return true;
    if (!z.headStart || y !== Math.max(...z.pawnRows) + 1) return false;
    return !field.some((o) => o !== p && o.t === 'p' && !z.pawnRows.includes(rowOf(place[o.key], N)));
  }
  if (z.otherRows.includes(y)) return true;
  if (!z.deep || (p.t !== 'n' && p.t !== 'b')) return false;
  return !field.some((o) => o !== p && o.t !== 'p' && !z.otherRows.includes(rowOf(place[o.key], N)));
}
const rowOf = (sq: number | undefined, N: number): number => (sq === undefined ? 0 : (sq / N) | 0);

/** A sensible default layout. Squares are counted from the side's own corner. */
export function autoPlace(r: Rng, field: readonly FieldPiece[], cards: readonly string[], N: number, wild = 0): Placement {
  const z = zoneFor(field, cards, N);
  const place: Placement = {};
  const used = new Set<number>();
  const put = (p: FieldPiece, xs: readonly number[], rows: readonly number[]): boolean => {
    for (const y of rows)
      for (const x of xs) {
        const q = y * N + x;
        if (used.has(q) || !canPlace(z, N, field, place, p, x, y)) continue;
        used.add(q);
        place[p.key] = q;
        return true;
      }
    return false;
  };
  const jit = (): number => (r.f() - 0.5) * (1 + wild);
  const mid = (N - 1) / 2;
  const kingX = Math.max(1, Math.min(N - 2, Math.round(mid + (r.chance(0.5) ? 1 : -1) * r.f() * (mid - 0.6))));
  const byCloseness = (cx: number): number[] =>
    Array.from({ length: N }, (_, x) => x).sort((a, b) => Math.abs(a - cx) - Math.abs(b - cx) || a - b);
  const others = field.filter((p) => p.t !== 'p');
  const kingsF = others.filter((p) => p.t === 'k');
  kingsF.forEach((p, i) => put(p, byCloseness(i ? (kingX + (N >> 1)) % N : kingX), [0]));
  const want: Record<string, () => number> = {
    r: () => (r.chance(0.5) ? 0 : N - 1), q: () => mid + jit() * 2, b: () => mid + (r.chance(0.5) ? 1.5 : -1.5) + jit(), n: () => mid + (r.chance(0.5) ? 2 : -2) + jit(),
  };
  for (const p of others.filter((o) => o.t !== 'k').sort((a, b) => VAL[b.t] - VAL[a.t]))
    if (!put(p, byCloseness(want[p.t]!()), z.otherRows)) put(p, byCloseness(mid), [0, 1, 2, 3]);
  const pawns = field.filter((p) => p.t === 'p');
  // Cover the king first, then the middle.
  const order = byCloseness(kingX + jit() * 0.5);
  const spread = byCloseness(mid);
  pawns.forEach((p, i) => {
    if (!put(p, i < 3 ? order : spread, z.pawnRows)) put(p, spread, [1, 2, 3]);
  });
  for (const p of field)
    if (place[p.key] === undefined)
      for (let q = 0; q < (N * N) / 2; q++)
        if (!used.has(q)) {
          used.add(q);
          place[p.key] = q;
          break;
        }
  return place;
}

const flip = (sq: number, N: number): number => (N - 1 - ((sq / N) | 0)) * N + (sq % N);

/** Is this card's extra choice (a square, a pawn) allowed? */
export function pickOk(id: string, sq: number, N: number): boolean {
  const y = (sq / N) | 0;
  if (sq < 0 || sq >= N * N) return false;
  if (id === 'm43') return y >= 1 && y < N / 2;
  return y >= 2 && y < N - 2;
}

export interface Start {
  state: State;
  /** Placement really used by the player, by key. */
  place: Placement;
}

/** Builds the starting position. The enemy arranges himself so that nobody starts in check. */
export function startBattle(run: Run, plan: FoePlan, placeIn?: Placement): Start {
  const N = run.N;
  const r = new Rng(plan.seed);
  const mine = activeIds(run);
  const field = fieldArmy(run.army, mine, N);
  const place: Placement = { ...(placeIn ?? autoPlace(r, field, mine, N)) };
  for (const p of field) if (place[p.key] === undefined) Object.assign(place, autoPlace(r, field, mine, N));
  if (mine.includes('e29')) tuckIn(field, place, N);

  const foeUnits: Unit[] = [{ id: 0, t: 'k', ups: [] }, ...plan.units.map((t, i) => ({ id: i + 1, t, ups: plan.ups[i] ?? [] }))];
  const foeField = fieldArmy(foeUnits, plan.mods, N);
  if (plan.trait.includes('twins') || plan.trait.includes('puppet')) foeField.push({ key: 'K2', t: 'k', ups: [], own: 0, lent: true });

  let first = plan.first;
  const chosen = run.active.find((a) => a.id === 'e15');
  if (chosen) first = chosen.sq === 1 ? 1 : 0;

  let last: State | null = null;
  // Of the first good layouts, take the one with the fewest pieces that could be captured at once.
  let calm: State | null = null;
  let risk = Infinity;
  let good = 0;
  for (let i = 0; i < 500; i++) {
    const fp = autoPlace(r, foeField, plan.mods, N, i / 25);
    if (plan.mods.includes('e29')) tuckIn(foeField, fp, N);
    const s = assemble(run, plan, field, place, foeField, fp, first, new Rng(plan.seed + i));
    if (!s) continue;
    last = s;
    if (fine(s)) {
      let n = hanging(s);
      if (n < risk) {
        begin(s);
        n += openers(s);
      }
      if (n < risk) {
        risk = n;
        calm = s;
      }
      if (n === 0 || (++good >= T.fairTries && risk < 1000)) return { state: calm!, place };
    }
    if (calm && risk < 1000 && i > 240) return { state: calm, place };
    // Late tries also nudge the player's own pieces along their rows.
    if (i > 250) Object.assign(place, autoPlace(r, field, mine, N, 2));
  }
  if (calm) return { state: calm, place };
  // Practically unreachable. Clear the checking pieces off the lines rather than start in check.
  const s = last!;
  for (const p of s.ps.slice())
    if (p.t !== 'k' && s.ps.some((k) => k.t === 'k' && k.side !== p.side && attacks(s, p, k.sq))) {
      s.b[p.sq] = null;
      s.ps.splice(s.ps.indexOf(p), 1);
      s.dead.push(p);
    }
  return { state: begin(s), place };
}

function begin(s: State): State {
  s.ev = [];
  firstLook(s);
  status(s);
  return s;
}

function fine(s: State): boolean {
  for (const k of s.ps) if (k.t === 'k') for (const p of s.ps) if (p.side !== k.side && attacks(s, p, k.sq)) return false;
  return !inCheck(s, 0) && !inCheck(s, 1);
}

/** How dangerous the very first move is, for either side: 1000 if it could be checkmate, a little if it could be check. */
export function openers(s: State): number {
  let n = 0;
  for (const side of [0, 1] as const) {
    const t: State = { ...s, turn: side };
    let check = false;
    /** Every way this first turn could end, second moves included. True if one of them is checkmate. */
    const mates = (from: State, only?: PT): boolean => {
      for (const m of legal(from)) {
        if (only && (m.k !== 'm' || from.b[m.from]?.t !== only)) continue;
        const z = play(from, m);
        if (z.over?.win === side || (z.bonus && mates(z))) return true;
        if (inCheck(z, side === 0 ? 1 : 0)) check = true;
      }
      return false;
    };
    if (mates(t)) return 1000;
    // Two jumps or two pawn moves in one turn have to be switched on first.
    for (const a of genArms(t, side))
      if (a.k === 'arm' && (a.use === 'jump' || a.use === 'm18') && mates(play(t, a), a.use === 'jump' ? 'n' : 'p')) return 1000;
    if (check) n += T.openingCheck;
  }
  return n;
}
/** What each side could really lose to a first move, in points. A guarded piece only counts if the attacker is worth less. */
export function hanging(s: State): number {
  let n = 0;
  for (const p of s.ps) {
    if (p.t === 'k') continue;
    let cheap = Infinity;
    let guarded = false;
    for (const a of s.ps) {
      if (a === p || !attacks(s, a, p.sq)) continue;
      if (a.side === p.side) guarded = true;
      else cheap = Math.min(cheap, VAL[a.t]);
    }
    if (cheap < Infinity) n += guarded ? Math.max(0, VAL[p.t] - cheap) : VAL[p.t];
  }
  return n;
}

function tuckIn(field: readonly FieldPiece[], place: Placement, N: number): void {
  const k = field.find((p) => p.t === 'k');
  const rook = field.find((p) => p.t === 'r');
  if (!k || !rook) return;
  const move = (key: string, to: number): void => {
    const from = place[key]!;
    for (const o in place) if (place[o] === to) place[o] = from;
    place[key] = to;
  };
  move(k.key, N - 2);
  move(rook.key, N - 3);
}

/** The empty squares around the player's king. */
export function livingWall(field: readonly FieldPiece[], place: Placement, N: number): number[] {
  const k = place[field.find((p) => p.t === 'k')!.key]!;
  const used = new Set(field.map((p) => place[p.key]));
  const out: number[] = [];
  for (const dy of [-1, 0, 1])
    for (const dx of [-1, 0, 1]) {
      const x = (k % N) + dx;
      const y = ((k / N) | 0) + dy;
      const q = y * N + x;
      if (x >= 0 && x < N && y >= 0 && y < N / 2 && !used.has(q)) out.push(q);
    }
  return out;
}
function assemble(
  run: Run, plan: FoePlan, field: readonly FieldPiece[], place: Placement, foe: readonly FieldPiece[], foePlace: Placement, first: Side, r: Rng,
): State | null {
  const N = run.N;
  const mine = activeIds(run);
  const put: Put[] = [];
  const taken = new Set<number>();
  const push = (p: FieldPiece, side: Side, sq: number): void => {
    taken.add(sq);
    put.push({ t: p.t, side, sq, ups: p.ups, own: p.own, lent: p.lent });
  };
  for (const p of field) push(p, 0, place[p.key]!);
  if (mine.includes('l2')) for (const q of livingWall(field, place, N)) push({ key: '', t: 'p', ups: [], own: 0, lent: true }, 0, q);
  for (const p of foe) {
    const sq = flip(foePlace[p.key]!, N);
    if (taken.has(sq)) return null;
    push(p, 1, sq);
  }
  const fx0: Record<string, number> = {};
  const fx1: Record<string, number> = {};
  for (const id of mine) fx0[id] = 1;
  for (const b of run.buffs) if (!(b === 'b20' && run.unbreakableUsed)) fx0[b] = 1;
  for (const id of plan.mods) fx1[id] = 1;
  const kinds = new Set(field.map((p) => p.t));
  if (kinds.size < 6) delete fx0.x50;

  const s = make({
    N, put, first, hp: [run.hp, plan.hp], max: [maxHp(run), plan.hp], fx: [fx0, fx1], trait: plan.trait,
    fog: [mine.includes('m4'), plan.fog || plan.mods.includes('m4')], seed: plan.seed, reserve: plan.reserve,
  });
  if (plan.trait.includes('puppet')) {
    const ks = s.ps.filter((p) => p.side === 1 && p.t === 'k');
    if (ks.length > 1) ks[r.int(2)]!.fake = true;
  }
  for (let i = 0; i < 60 && s.walls.length < plan.walls; i++) {
    // Walls come in pairs, one for each side, so nobody has the better ground.
    const q = (Math.floor(N / 2) - 1 - (N > 6 ? r.int(2) : 0)) * N + r.int(N);
    const o = N * N - 1 - q;
    if (!s.b[q] && !s.b[o] && !s.walls.includes(q)) s.walls = [...s.walls, q, o];
  }
  for (const side of [0, 1] as const) {
    const ofType = (t: PT): Piece[] => s.ps.filter((p) => p.side === side && p.t === t);
    const top = (t: PT): Piece | undefined => ofType(t).sort((a, b) => b.ups.length - a.ups.length)[0];
    if (has(s, side, 'x15')) mark(top('b'), 'arch');
    if (has(s, side, 'x16')) mark(top('r'), 'arch');
    const foeSide: Side = side === 0 ? 1 : 0;
    const stop = (id: string, t: PT, all: boolean): void => {
      if (!has(s, side, id)) return;
      const list = s.ps.filter((p) => p.side === foeSide && p.t === t);
      for (const p of all ? list : list.slice(0, 1)) p.fr = 4;
    };
    stop('e39', 'q', true);
    stop('e40', 'n', false);
    stop('e41', 'b', false);
    if (has(s, side, 'e25')) {
      const pick = side === 0 ? pickedPawn(run, 'e25', s) : ofType('p')[r.int(Math.max(1, ofType('p').length))];
      mark(pick, 'brave');
    }
    if (side === 0 && has(s, 0, 'e24')) mark(pickedPawn(run, 'e24', s), 'named');
    // Squares
    const spot = (id: string): number => {
      const chosen = side === 0 ? run.active.find((a) => a.id === id || a.copy === id)?.sq : undefined;
      const good = (q: number): boolean => pickOk(id, side === 0 ? q : flip(q, N), N) && (id === 'm43' ? !s.b[q] || s.b[q]!.side === side : !s.b[q]) && !s.walls.includes(q);
      if (chosen !== undefined && good(chosen)) return chosen;
      const list: number[] = [];
      for (let q = 0; q < N * N; q++) if (good(q)) list.push(q);
      // Prefer the middle columns, where it is most likely to matter.
      const central = list.filter((q) => Math.abs((q % N) - (N - 1) / 2) < N / 4 + 0.5);
      const from = central.length ? central : list;
      return from.length ? from[r.int(from.length)]! : -1;
    };
    if (has(s, side, 'm42')) {
      const q = spot('m42');
      if (q >= 0) s.walls = [...s.walls, q];
    }
    if (has(s, side, 'e17')) {
      const q = spot('e17');
      if (q >= 0) s.paint = [...s.paint, { sq: q, side }];
    }
    if (has(s, side, 'm40')) {
      const q = spot('m40');
      if (q >= 0) s.sand = [...s.sand, { sq: q, side }];
    }
    if (has(s, side, 'm43')) {
      const q = spot('m43');
      if (q >= 0) s.mines = [...s.mines, { sq: q, side }];
    }
  }
  return s;
}
const mark = (p: Piece | undefined, k: string): void => {
  if (p) p.u = { ...p.u, [k]: 1 };
};
function pickedPawn(run: Run, id: string, s: State): Piece | undefined {
  const want = run.active.find((a) => a.id === id || a.copy === id)?.unit;
  const pawns = s.ps.filter((p) => p.side === 0 && p.t === 'p');
  return pawns.find((p) => p.own === want) ?? pawns[0];
}
