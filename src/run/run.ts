/** A whole run: army, money, health, cards, rewards, shop. Plus what is kept for good. */
import { CARD, CARDS, COMBOS, PRICE, type Card, type Tier } from '../data/cards';
import { BOSSES, BUFFS, UNDERBOSSES } from '../data/foes';
import { ARMIES, T, TIERS, kindOf, row, shopAfter, type BattleKind } from '../data/tuning';
import { LESSONS } from '../data/lessons';
import { MAX_UPS, UPGRADES } from '../data/upgrades';
import { make, sq } from '../engine/make';
import { VAL } from '../engine/moves';
import { Rng } from '../engine/rng';
import type { PT, State } from '../engine/types';
import type { Tale } from '../engine/review';
import { currentMods, meets, planFoe, startBattle, type FoePlan, type Placement } from './battle';

export interface Unit {
  id: number;
  t: PT;
  ups: readonly string[];
  /** Here for this run only, on top of the army limit. */
  guest?: boolean;
}
export interface ActiveCard {
  id: string;
  /** Battles left, or null for whole-run and one-use cards. */
  left: number | null;
  sq?: number;
  unit?: number;
  /** For Copycat: the card it is copying. */
  copy?: string;
}
export type Phase = 'map' | 'setup' | 'battle' | 'captured' | 'bosspiece' | 'upgrade' | 'card' | 'shop' | 'won' | 'over';

export interface Reward {
  battle: number;
  kind: BattleKind;
  money: [string, number][];
  heals: [string, number][];
  /** Unit ids at stake. */
  captured: number[];
  /** How many of them must be lost or paid for. */
  stake: number;
  lost: number[];
  saved: number[];
  unlocked: string[];
  pieceChoices: PT[];
  /** Upgrades each of those pieces keeps. */
  pieceUps: string[][];
  /** Captured enemy pieces that can be recruited in place of an upgrade. */
  recruits: { t: PT; ups: string[]; cost: number }[];
  /** Upgrade choices for each unit, rolled once. */
  offers: Record<number, string[]>;
  /** Set when the upgrade must go to this new piece. */
  mustUpgrade?: number;
  freeCards: string[];
  how: string;
}
export interface Shop {
  battle: number;
  cards: { id: string; sold: boolean }[];
  units: { t: PT; sold: boolean }[];
  gambleSold: boolean;
  refreshes: number;
  freePawn: boolean;
  said: number;
}
export interface Stats {
  moves: number;
  checks: number;
  damage: number;
  taken: number;
  captures: number;
  beaten: string[];
  best: string;
  bestDamage: number;
  earned: number;
}

export class Run {
  v = 3;
  rng = 1;
  seed = 1;
  diff = 0;
  /** Which run of the game this is, 1 to 10. */
  leg = 1;
  /** One more for each final boss beaten in a row. */
  buffs: string[] = [];
  army: Unit[] = [];
  /** How many pieces the army has room for right now, counting the king. Underbosses add one. */
  room = 4;
  nid = 1;
  hp = 10;
  money = 0;
  hand: string[] = [];
  active: ActiveCard[] = [];
  /** Waiting money cards: coupon, refreshes, trophies, cheaper pieces. */
  token: Record<string, number> = {};
  loan = 0;
  battle = 1;
  N = 8;
  /** The final boss, and whether the player knows who he is. */
  boss = '';
  bossKnown = true;
  /** What makes a normal battle different: walls, riders, fog, rich or cards, by battle number. */
  twist: Record<number, string> = {};
  unders: string[] = [];
  seen: string[] = [];
  noElite = 0;
  /** Shops in a row without a card that works with the player's own. */
  noFit = 0;
  lastElite = '';
  lastCard = '';
  unbreakableUsed = false;
  phase: Phase = 'map';
  foe: FoePlan | null = null;
  place: Placement | null = null;
  state: State | null = null;
  undo: State | null = null;
  /** This battle move by move, to look back at after a loss. */
  tale: Tale | null = null;
  reward: Reward | null = null;
  shop: Shop | null = null;
  practice = false;
  /** Which part of the lesson for new players this is, from 1. 0 for real play. */
  lesson = 0;
  stats: Stats = { moves: 0, checks: 0, damage: 0, taken: 0, captures: 0, beaten: [], best: '', bestDamage: 0, earned: 0 };

  static load(o: object): Run {
    return Object.assign(new Run(), o);
  }
}

/** Everything kept between runs. */
export interface Meta {
  v: number;
  /** Chess sets won from final bosses. */
  sets: string[];
  armies: string[];
  /** Difficulties on which the Last King has been beaten. */
  crowns: number[];
  /** The final bosses of this journey, in order, ending with the Last King. */
  order: string[];
  /** Underbosses still to come before any repeats. */
  unders: string[];
  cards: string[];
  foes: string[];
  streak: number;
  bestStreak: number;
  runs: number;
  wins: number;
  /** What a winner may carry forward. */
  carry: { army: Unit[]; hand: string[]; money: number; buffs: string[]; diff: number } | null;
  history: History[];
  tutorial: boolean;
}
export interface History {
  date: string;
  won: boolean;
  battle: number;
  diff: number;
  streak: number;
  army: PT[];
  beaten: string[];
  best: string;
  by: string;
  buffs: string[];
}
export const newMeta = (): Meta => ({
  v: 1, sets: [], armies: ['start'], crowns: [], order: [], unders: [], cards: [], foes: [], streak: 0, bestStreak: 0,
  runs: 0, wins: 0, carry: null, history: [], tutorial: false,
});

/** Card effects in play. Copycat counts as the card it copies. */
export const activeIds = (run: Run): string[] => run.active.map((a) => a.copy ?? a.id);
export const isOn = (run: Run, id: string): boolean => activeIds(run).includes(id);
export const hasBuff = (run: Run, id: string): boolean => run.buffs.includes(id);
export function maxHp(run: Run): number {
  let m = T.playerHealth;
  if (hasBuff(run, 'b6')) m += 3;
  if (isOn(run, 'm34')) m += CARD.m34!.n!;
  if (run.army.find((u) => u.t === 'k')?.ups.includes('stout')) m += 1;
  return m;
}
/** Cards the player may own in total, in use or not. */
export const handLimit = (run: Run): number => (hasBuff(run, 'b11') ? T.handCollector : T.hand);
export const slotLimit = (run: Run): number => (hasBuff(run, 'b12') ? T.slotsShowman : T.slots);
export const cardCount = (run: Run): number => run.hand.length + run.active.length;
export const cardsFull = (run: Run): boolean => cardCount(run) >= handLimit(run);
export const armyLimit = (run: Run): number => run.room;
/** Pieces that take up room. */
export const armySize = (run: Run): number => run.army.filter((u) => !u.guest).length;
export const armyFull = (run: Run): boolean => armySize(run) >= run.room;

function healRun(run: Run, n: number, why: string, list?: [string, number][]): number {
  const got = Math.max(0, Math.min(n, maxHp(run) - run.hp));
  run.hp += got;
  if (got && list) list.push([why, got]);
  return got;
}

// ---------------------------------------------------------------- Starting

export interface StartOptions {
  diff: number;
  army: string;
  keep?: number[];
  /** The new buff earned by the last win. */
  buff: string | null;
  seed: number;
}

/** Pieces the winner may bring along, counting the king. */
export const keepLimit = (meta: Meta): number => T.keep[Math.min(T.keep.length, Math.max(1, meta.streak)) - 1]!;
/** Is there a buff still to choose before the next run? */
export const buffDue = (meta: Meta): boolean => !!meta.carry && meta.carry.buffs.length < Math.min(meta.streak, BUFFS.length);
export function buffOffer(meta: Meta, r: Rng): string[] {
  if (!buffDue(meta)) return [];
  return r.shuffle(BUFFS.map((b) => b.id).filter((b) => !meta.carry!.buffs.includes(b))).slice(0, T.buffChoices);
}

/** The board grows with the army. Bosses and underbosses never use the small one. */
export function boardFor(run: Run): number {
  if (run.leg >= T.bigBoardFrom && run.army.length >= T.bigBoardArmy) return 10;
  return kindOf(run.battle) === 'normal' && run.army.length < T.smallBoardUntil ? 6 : 8;
}

export function newRun(meta: Meta, o: StartOptions): Run {
  const run = new Run();
  const r = new Rng(o.seed);
  run.seed = o.seed;
  run.diff = o.diff;
  const c = meta.carry;
  if (c && meta.streak > 0) {
    run.leg = meta.streak + 1;
    run.buffs = c.buffs.slice();
    if (o.buff && run.buffs.length < meta.streak && !hasBuff(run, o.buff)) run.buffs.push(o.buff);
    // Squire: the choice stands if the run has to be started again.
    c.buffs = run.buffs.slice();
    const kept = c.army.filter((u) => u.t === 'k' || o.keep?.includes(u.id)).sort((a, b) => +(b.t === 'k') - +(a.t === 'k')).slice(0, keepLimit(meta));
    run.army = kept.map((u) => ({ ...u, id: run.nid++ }));
    run.hand = c.hand.slice();
    run.money = c.money;
  } else {
    meta.streak = 0;
    meta.carry = null;
    meta.order = [...r.shuffle(BOSSES.filter((b) => b.id !== 'mirror').map((b) => b.id)), 'mirror'];
    const list = (ARMIES.find((a) => a.id === o.army) ?? ARMIES[0]!).pieces;
    run.army = list.map((t) => ({ id: run.nid++, t, ups: [] }));
  }
  run.room = Math.min(T.armyMax, Math.max(run.army.length, T.armyStart + (run.leg - 1) * T.underbosses.length));
  run.N = boardFor(run);
  if (hasBuff(run, 'b8')) run.money += 15;
  if (hasBuff(run, 'b14'))
    run.army = run.army.map((u) => {
      const free = UPGRADES[u.t].filter((x) => !u.ups.includes(x.id));
      return free.length && u.ups.length < MAX_UPS ? { ...u, ups: [...u.ups, r.pick(free).id] } : u;
    });
  run.boss = meta.order[run.leg - 1] ?? 'mirror';
  run.bossKnown = r.f() * 100 >= T.unknownBoss;
  if (meta.unders.length < 2) meta.unders = r.shuffle(UNDERBOSSES.map((u) => u.id));
  run.unders = meta.unders.splice(0, 2);
  let was = '';
  for (let b = 2; b < T.lastBattle; b++) {
    if (kindOf(b) !== 'normal') continue;
    const names = Object.keys(T.twists).filter((k) => k !== was && (k !== 'fog' || run.leg > 1 || b >= T.fogFrom));
    was = names[r.weigh(names.map((k) => T.twists[k]!))]!;
    run.twist[b] = was;
  }
  run.rng = r.s;
  run.hp = maxHp(run);
  if (hasBuff(run, 'b24'))
    for (let i = 0; i < 2; i++) {
      const id = rollCard(run, meta, 'medium', run.hand);
      if (id && !cardsFull(run)) run.hand.push(id);
    }
  return run;
}

// ---------------------------------------------------------------- Cards

const types = (run: Run): PT[] => run.army.map((u) => u.t);
/** Could this card do anything for this player? */
export function useful(run: Run, card: Card): boolean {
  if (card.id === 'e6') return run.hand.some((h) => h !== 'e6');
  if (card.id === 'x41') return copyTarget(run) !== '';
  if (card.id === 'e39') return run.battle >= 4;
  if (card.id === 'm10') return meets('minor', types(run), true);
  if (card.last === 'run' && (isOn(run, card.id) || run.active.some((a) => a.id === card.id))) return false;
  if (card.last === 'run' && run.hand.includes(card.id)) return false;
  // Card supplies pieces only if there is something to supply.
  if (card.id === 'x3' && types(run).filter((t) => t === 'b').length >= 3) return false;
  if (card.id === 'x4' && types(run).filter((t) => t === 'n').length >= 3) return false;
  if (card.id === 'e29' && run.army.length < 3) return false;
  if (card.id === 'x42' || card.id === 'm32') return run.battle < T.underbosses[1]!;
  return meets(card.need, types(run), run.battle >= 4);
}
export function copyTarget(run: Run): string {
  const id = run.lastCard;
  if (!id) return '';
  const c = CARD[id]!;
  return c.kind === 'now' || c.tier === 'legendary' || id === 'x41' || id === 'x42' || c.last === 'use' || isOn(run, id) ? '' : id;
}

export function rollCard(run: Run, meta: Meta, tier: Tier, not: readonly string[]): string | null {
  const r = new Rng(run.rng);
  let pool = CARDS.filter((c) => c.tier === tier && !not.includes(c.id) && useful(run, c));
  if (!pool.length) pool = CARDS.filter((c) => c.tier === tier && !not.includes(c.id));
  const w = pool.map((c) => (meta.cards.includes(c.id) ? 1 : T.neverSeen) * (run.seen.includes(c.id) ? T.seenThisRun : 1));
  const id = pool[r.weigh(w)]?.id ?? null;
  run.rng = r.s;
  return id;
}
function rollTier(run: Run, odds: readonly [number, number, number, number]): Tier {
  const r = new Rng(run.rng);
  const t = TIERS[r.weigh([odds[1], odds[2], odds[3]])]!;
  run.rng = r.s;
  return t;
}
function noteSeen(run: Run, meta: Meta, ids: readonly string[]): void {
  for (const id of ids) {
    if (!run.seen.includes(id)) run.seen.push(id);
    if (!meta.cards.includes(id)) meta.cards.push(id);
  }
}
export function gainCard(run: Run, id: string): boolean {
  if (cardsFull(run)) return false;
  run.hand.push(id);
  if (CARD[id]!.kind !== 'now' && CARD[id]!.last !== 'use' && id !== 'x41' && id !== 'x42') run.lastCard = id;
  return true;
}
export function dropCard(run: Run, i: number): void {
  run.hand.splice(i, 1);
}

export interface PlayChoice {
  /** Units to give up or change, card to sell, new type. */
  units?: number[];
  card?: number;
  to?: PT;
}
/** Why a card can't be played right now, or '' if it can. */
export function whyNot(run: Run, i: number, where: 'setup' | 'shop'): string {
  const c = CARD[run.hand[i]!];
  if (!c) return 'No such card';
  if (c.kind === 'now') {
    if (c.id === 'e6') return run.hand.length > 1 ? '' : 'You have no other card to sell';
    if (c.id === 'e5') return run.army.filter((u) => u.t !== 'k').length > 1 && types(run).includes('p') ? '' : 'You need a pawn to spare';
    if (c.id === 'm8') return meets('ppp', types(run), true) ? '' : 'You need 3 pawns';
    if (c.id === 'm9') return meets('nb', types(run), true) ? '' : 'You need a knight and a bishop';
    if (c.id === 'm10') return meets('minor', types(run), true) ? '' : 'You need a knight or a bishop';
    return '';
  }
  if (where === 'shop') return c.type === 'Money' ? slotReason(run, c) : 'Play this one before a battle';
  return slotReason(run, c);
}
function slotReason(run: Run, c: Card): string {
  if (run.active.length >= slotLimit(run)) return 'All your card slots are full';
  if (isOn(run, c.id)) return 'This card is already active';
  if (c.id === 'x41') return copyTarget(run) ? '' : 'There is no card to copy yet';
  if (!meets(c.need, types(run), true)) return "You don't have the pieces for this card";
  return '';
}

/** Plays a card from the hand. Returns a short message about what happened. */
export function playCard(run: Run, meta: Meta, i: number, ch: PlayChoice = {}): string {
  const id = run.hand[i]!;
  const c = CARD[id]!;
  run.hand.splice(i, 1);
  if (c.tier === 'elite') run.lastElite = id;
  if (c.kind !== 'now') {
    const a: ActiveCard = { id, left: typeof c.last === 'number' ? c.last : null };
    if (id === 'x41') {
      a.copy = copyTarget(run);
      const k = CARD[a.copy]!;
      if (typeof k.last === 'number') a.left = k.last;
    }
    run.active.push(a);
    run.hp = Math.min(run.hp, maxHp(run));
    return a.copy ? `Copies ${CARD[a.copy]!.name}` : '';
  }
  const lose = (n: number, t: PT): void => {
    const picked = (ch.units ?? []).filter((u) => run.army.some((x) => x.id === u && x.t === t)).slice(0, n);
    const spare = run.army.filter((u) => u.t === t && !picked.includes(u.id)).sort((a, b) => a.ups.length - b.ups.length);
    while (picked.length < n && spare.length) picked.push(spare.shift()!.id);
    run.army = run.army.filter((u) => !picked.includes(u.id));
  };
  switch (id) {
    case 'l1':
      for (let q = 0; q < 2; q++) run.army.push({ id: run.nid++, t: 'q', ups: [], guest: true });
      return 'Two queens join you';
    case 'e5':
      lose(1, 'p');
      earn(run, c.n!);
      return `Sold a pawn for $${c.n}`;
    case 'e6': {
      let k = ch.card ?? -1;
      if (k > i) k--;
      if (k < 0 || k >= run.hand.length) k = run.hand.reduce((b, h, j) => (PRICE[CARD[h]!.tier] > PRICE[CARD[run.hand[b]!]!.tier] ? j : b), 0);
      const sold = CARD[run.hand[k]!]!;
      run.hand.splice(k, 1);
      const gain = PRICE[sold.tier] + c.n!;
      earn(run, gain);
      return `Sold ${sold.name} for $${gain}`;
    }
    case 'e21': case 'e46': case 'e47': case 'e48':
      run.token[id] = (run.token[id] ?? 0) + 1;
      return 'Ready and waiting';
    case 'e22':
      run.token.e22 = (run.token.e22 ?? 0) + c.n!;
      return `${c.n} free refreshes`;
    case 'e23': {
      const got = rollCard(run, meta, rollTier(run, [0, 1, 1, 0]), [...run.hand, 'e23']);
      if (!got) return 'Nothing in the bag';
      gainCard(run, got);
      noteSeen(run, meta, [got]);
      return `You found ${CARD[got]!.name}`;
    }
    case 'm8': {
      lose(3, 'p');
      const t = ch.to === 'b' ? 'b' : 'n';
      run.army.push({ id: run.nid++, t, ups: [] });
      return t === 'b' ? 'A bishop joins you' : 'A knight joins you';
    }
    case 'm9':
      lose(1, 'n');
      lose(1, 'b');
      run.army.push({ id: run.nid++, t: 'r', ups: [] });
      return 'A rook joins you';
    case 'm10': {
      const count = (t: PT): number => types(run).filter((x) => x === t).length;
      const to: PT = ch.to === 'b' || ch.to === 'n' ? ch.to : count('b') ? 'n' : 'b';
      const from: PT = to === 'n' ? 'b' : 'n';
      const r = new Rng(run.rng);
      run.army = run.army.map((u) => (u.t === from ? { id: u.id, t: to, ups: r.shuffle(UPGRADES[to].map((x) => x.id)).slice(0, u.ups.length) } : u));
      run.rng = r.s;
      return to === 'n' ? 'Your bishops are now knights' : 'Your knights are now bishops';
    }
    case 'm35':
      earn(run, c.n!);
      run.loan += 4;
      return `$${c.n} now. He will be back for it.`;
  }
  return '';
}
export function removeActive(run: Run, i: number): void {
  run.active.splice(i, 1);
  run.hp = Math.min(run.hp, maxHp(run));
}
const earn = (run: Run, n: number): void => {
  run.money += n;
  run.stats.earned += n;
};

// ---------------------------------------------------------------- Battle

export function openSetup(run: Run): void {
  if (!run.foe || run.foe.battle !== run.battle) {
    run.N = boardFor(run);
    run.foe = planFoe(run);
  }
  run.phase = 'setup';
}
/** Boss modifiers depend on the cards the player has active, so they are settled here. */
export function beginBattle(run: Run, place?: Placement): void {
  const plan = run.foe!;
  plan.mods = currentMods(run, plan);
  const { state, place: used } = startBattle(run, plan, place);
  run.place = used;
  run.state = state;
  run.tale = { s: { ...state, ev: null }, ms: [] };
  run.undo = null;
  run.phase = 'battle';
}

export function endBattle(run: Run, meta: Meta): void {
  const s = run.state!;
  const plan = run.foe!;
  const won = s.over?.win === 0;
  run.hp = Math.max(0, Math.min(s.hp[0], maxHp(run)));
  run.stats.moves += s.tn[0];
  run.stats.checks += s.u[0].checks ?? 0;
  run.undo = null;
  if (s.u[0].b20) run.unbreakableUsed = true;
  if (run.practice) {
    run.phase = 'over';
    return;
  }
  if (!won) {
    const dawn = run.active.findIndex((a) => a.id === 'l3');
    if (dawn >= 0 && s.over?.how !== 'resign') {
      // The same battle again, from the setup page.
      run.active.splice(dawn, 1);
      run.hp = maxHp(run);
      run.state = null;
      run.phase = 'setup';
      return;
    }
    loseRun(run, meta);
    return;
  }
  const kind = plan.kind;
  if (plan.who) {
    run.stats.beaten.push(plan.who);
    if (!meta.foes.includes(plan.who)) meta.foes.push(plan.who);
  }
  const rw: Reward = {
    battle: run.battle, kind, money: [], heals: [], captured: [], stake: 0, lost: [], saved: [], unlocked: [], pieceChoices: [], pieceUps: [], recruits: [],
    offers: {}, freeCards: [], how: s.over!.how,
  };
  const pay = (why: string, n: number): void => {
    if (n > 0) {
      rw.money.push([why, n]);
      earn(run, n);
    }
  };
  // 1. Money
  const base = T.pay[kind];
  pay('Victory', base);
  if (plan.rich) pay(plan.stacked ? 'Beat the odds' : 'Rich enemy', base);
  if (isOn(run, 'x40') && rw.how === 'checkmate') pay(CARD.x40!.name, base);
  if (hasBuff(run, 'b9')) pay('Golden Crown', 2);
  if (isOn(run, 'e19')) pay(CARD.e19!.name, CARD.e19!.n!);
  if (isOn(run, 'e18') && s.tn[0] < 15) pay(CARD.e18!.name, CARD.e18!.n!);
  const mine = s.ps.filter((p) => p.side === 0);
  if (isOn(run, 'e20')) pay(CARD.e20!.name, Math.min(8, CARD.e20!.n! * mine.filter((p) => p.base === 'p').length));
  if (isOn(run, 'e24') && mine.some((p) => p.u.named)) pay(CARD.e24!.name, CARD.e24!.n!);
  if (isOn(run, 'm36')) pay(CARD.m36!.name, CARD.m36!.n! * (s.u[0].m36 ?? 0));
  if (isOn(run, 'm37')) pay(CARD.m37!.name, Math.min(CARD.m37!.n!, Math.floor(run.money / 5)));
  if (run.loan > 0) {
    run.loan--;
    const due = Math.min(4, run.money);
    run.money -= due;
    rw.money.push([CARD.m35!.name, -due]);
  }
  // 2. Captured pieces
  const taken = s.dead.filter((p) => p.side === 1 && p.base !== 'k' && !p.lent).sort((a, b) => VAL[b.base] + b.ups.length - VAL[a.base] - a.ups.length);
  const kinds = new Set<string>();
  const won4 = taken.filter((p) => {
    const k = p.base + p.ups.join();
    return !kinds.has(k) && kinds.add(k);
  }).slice(0, 4).map((p) => ({ t: p.base, ups: p.ups.slice(), cost: T.recruit[p.base] + p.ups.length }));
  if (kind === 'normal' && run.battle >= T.recruitFrom) rw.recruits = won4;
  const dead = s.dead.filter((p) => p.side === 0 && p.own && !s.ps.some((q) => q.own === p.own && q.side === 0));
  const guests = run.army.filter((u) => u.guest).map((u) => u.id);
  run.army = run.army.filter((u) => !u.guest || !dead.some((p) => p.own === u.id));
  rw.captured = [...new Set(dead.map((p) => p.own))].filter((id) => !guests.includes(id) && run.army.some((u) => u.id === id));
  rw.stake = rw.captured.length === 0 ? 0 : 1;
  // 3. Healing
  if (hasBuff(run, 'b7')) healRun(run, 1, "Healer's Touch", rw.heals);
  if (isOn(run, 'e8')) healRun(run, CARD.e8!.n!, CARD.e8!.name, rw.heals);
  if (isOn(run, 'm31') && !s.dead.some((p) => p.side === 0)) healRun(run, CARD.m31!.n!, CARD.m31!.name, rw.heals);
  if (kind === 'normal') healRun(run, T.winHeal, 'A night’s rest', rw.heals);
  if (kind === 'underboss') {
    healRun(run, T.bossHeal, 'Beating an underboss', rw.heals);
    if (isOn(run, 'm32')) healRun(run, CARD.m32!.n!, CARD.m32!.name, rw.heals);
    if (run.army.find((u) => u.t === 'k')?.ups.includes('rest')) healRun(run, 1, 'Good Rest', rw.heals);
  }
  // 4. Cards wear out
  const usedUp = (id: string): boolean => (s.u[0][id] ?? 0) > 0;
  let trophy: string | null = null;
  if (kind === 'underboss' && plan.mods.length) {
    const r = new Rng(run.rng);
    const pool = plan.mods.filter((m) => !isOn(run, m));
    if (pool.length) trophy = r.pick(pool);
    run.rng = r.s;
  }
  run.active = run.active.flatMap((a) => {
    const c = CARD[a.copy ?? a.id]!;
    if (a.id === 'x42' && trophy) {
      const t = trophy;
      trophy = null;
      return [{ id: t, left: null }];
    }
    if (a.left !== null) {
      const left = a.left - 1;
      return left > 0 ? [{ ...a, left, sq: undefined, unit: undefined }] : [];
    }
    if (c.last === 'use' && usedUp(c.id)) return [];
    return [a];
  });
  run.hp = Math.min(run.hp, maxHp(run));

  // 5. Unlocks
  if (kind === 'boss' && !meta.sets.includes(plan.who)) {
    meta.sets.push(plan.who);
    rw.unlocked.push('set:' + plan.who);
  }
  if (kind === 'underboss') {
    const r = new Rng(run.rng);
    run.room = Math.min(T.armyMax, run.room + 1);
    const early = run.battle < T.underbosses[1]!;
    const base: PT = early ? (r.chance(0.5) ? 'n' : 'b') : 'r';
    rw.pieceChoices = hasBuff(run, 'b23') ? (early ? ['n', 'b', 'p'] : ['r', 'n', 'b']) : [base];
    rw.pieceUps = rw.pieceChoices.map(() => []);
    // His captured pieces can join for nothing.
    for (const x of won4) {
      rw.pieceChoices.push(x.t);
      rw.pieceUps.push(x.ups);
    }
    run.rng = r.s;
    unlockArmy(meta, rw, 'bishop');
  }
  if (rw.how === 'checkmate' && s.tn[0] < 10) unlockArmy(meta, rw, 'knights');
  if (rw.how === 'health') unlockArmy(meta, rw, 'bishops');
  run.reward = rw;
  run.state = null;
  run.phase = rw.stake > 0 ? 'captured' : afterCaptured(run);
  if (run.phase === 'upgrade') rollOffers(run);
}
function unlockArmy(meta: Meta, rw: Reward | null, id: string): void {
  if (meta.armies.includes(id)) return;
  meta.armies.push(id);
  rw?.unlocked.push('army:' + id);
}

export const saveCost = (run: Run, unit: number): number => {
  const u = run.army.find((x) => x.id === unit);
  const k = run.reward!.kind !== 'normal' ? 'boss' : 'small';
  return u?.t === 'p' ? T.savePawn[k] : T.saveOther[k];
};
/** Give up or pay for one captured piece. */
export function settleCaptured(run: Run, unit: number, pay: boolean): boolean {
  const rw = run.reward!;
  if (!rw.captured.includes(unit) || rw.lost.includes(unit) || rw.saved.includes(unit)) return false;
  if (pay) {
    const cost = saveCost(run, unit);
    if (run.money < cost) return false;
    run.money -= cost;
    rw.saved.push(unit);
  } else {
    const others = run.army.filter((u) => u.t !== 'k' && u.id !== unit);
    if (others.length === 0) rw.saved.push(unit);
    else {
      rw.lost.push(unit);
      run.army = run.army.filter((u) => u.id !== unit);
      if (run.token.e46) {
        run.token.e46--;
        const n = CARD.e46!.n!;
        earn(run, n);
        rw.money.push([CARD.e46!.name, n]);
      }
    }
  }
  if (rw.lost.length + rw.saved.length >= rw.stake) {
    run.phase = afterCaptured(run);
    if (run.phase === 'upgrade') rollOffers(run);
  }
  return true;
}
const afterCaptured = (run: Run): Phase => (run.reward!.kind === 'underboss' ? 'bosspiece' : 'upgrade');

/** Take the piece an underboss leaves behind. Give up `release` if the army is full. */
export function takeBossPiece(run: Run, pick: number | null, release?: number): boolean {
  const rw = run.reward!;
  const t = pick === null ? null : rw.pieceChoices[pick];
  if (t) {
    if (armyFull(run)) {
      const out = run.army.find((u) => u.id === release && u.t !== 'k' && !u.guest);
      if (!out) return false;
      run.army = run.army.filter((u) => u !== out);
    }
    const id = run.nid++;
    const ups = rw.pieceUps[pick!] ?? [];
    run.army.push({ id, t, ups });
    if (ups.length < MAX_UPS) rw.mustUpgrade = id;
  }
  run.phase = 'upgrade';
  rollOffers(run);
  return true;
}

function rollOffers(run: Run): void {
  const rw = run.reward!;
  const r = new Rng(run.rng);
  const n = hasBuff(run, 'b15') ? 5 : r.f() * 100 < T.fourUpgrades ? 4 : 3;
  for (const u of run.army) {
    if (rw.mustUpgrade !== undefined && u.id !== rw.mustUpgrade) continue;
    if (u.ups.length >= MAX_UPS) continue;
    const free = UPGRADES[u.t].filter((x) => !u.ups.includes(x.id)).map((x) => x.id);
    if (free.length) rw.offers[u.id] = r.shuffle(free).slice(0, n);
  }
  run.rng = r.s;
}
export function takeUpgrade(run: Run, meta: Meta, unit: number | null, up: string | null): boolean {
  const rw = run.reward!;
  if (unit !== null && up) {
    if (!rw.offers[unit]?.includes(up)) return false;
    run.army = run.army.map((u) => (u.id === unit ? { ...u, ups: [...u.ups, up] } : u));
    if (up === 'stout') healRun(run, 1, 'Stout Heart', rw.heals);
  }
  nextAfterUpgrade(run, meta);
  return true;
}
/** Pay for a captured enemy piece in place of an upgrade. It keeps its own. */
export function takeRecruit(run: Run, meta: Meta, i: number, release?: number): boolean {
  const x = run.reward!.recruits[i];
  if (!x || run.money < x.cost) return false;
  if (armyFull(run)) {
    const out = run.army.find((u) => u.id === release && u.t !== 'k' && !u.guest);
    if (!out) return false;
    run.army = run.army.filter((u) => u !== out);
  }
  run.money -= x.cost;
  run.army.push({ id: run.nid++, t: x.t, ups: x.ups });
  nextAfterUpgrade(run, meta);
  return true;
}
function nextAfterUpgrade(run: Run, meta: Meta): void {
  {
    const got: string[] = [];
    const odds = row(T.freeTiers, run.battle);
    for (let i = 0; i < T.freeChoices; i++) {
      const id = rollCard(run, meta, rollTier(run, odds), got);
      if (id) got.push(id);
    }
    const r = new Rng(run.rng);
    if (got.length && r.f() * 100 < T.legendary) {
      const rare = CARDS.filter((c) => c.tier === 'legendary' && useful(run, c) && !run.hand.includes(c.id) && !run.seen.includes(c.id));
      if (rare.length) got[r.int(got.length)] = r.pick(rare).id;
    }
    run.rng = r.s;
    noteSeen(run, meta, got);
    run.reward!.freeCards = got;
    run.phase = 'card';
  }
}
export function takeFreeCard(run: Run, meta: Meta, id: string | null): boolean {
  if (id && !run.reward!.freeCards.includes(id)) return false;
  if (id && !gainCard(run, id)) return false;
  if (shopAfter(run.battle)) {
    run.shop = openShop(run, meta);
    run.phase = 'shop';
  } else advance(run, meta);
  return true;
}
export function advance(run: Run, meta: Meta): void {
  run.reward = null;
  run.shop = null;
  run.foe = null;
  run.place = null;
  if (run.battle >= T.lastBattle) {
    winRun(run, meta);
    return;
  }
  run.battle++;
  run.phase = 'map';
}

// ---------------------------------------------------------------- Shop

function openShop(run: Run, meta: Meta): Shop {
  const shop: Shop = {
    battle: run.battle, cards: [], units: [], gambleSold: false, refreshes: 0, freePawn: hasBuff(run, 'b13'), said: 0,
  };
  stock(run, meta, shop, true);
  return shop;
}
function stock(run: Run, meta: Meta, shop: Shop, opening: boolean): void {
  let n: number = T.cardSlots;
  if (isOn(run, 'm39')) n++;
  n = Math.min(n, T.cardSlotsMax);
  const odds = row(T.shopTiers, shop.battle);
  const tiers = Array.from({ length: n }, () => rollTier(run, odds));
  if (opening) {
    if (run.noElite >= T.eliteGuarantee && !tiers.includes('elite')) tiers[0] = 'elite';
    run.noElite = tiers.includes('elite') ? 0 : run.noElite + 1;
  }
  const got: string[] = [];
  for (const t of tiers) {
    const id = rollCard(run, meta, t, got);
    if (id) got.push(id);
  }
  // Never two shops in a row with nothing that works with the player's own cards.
  const own = [...run.hand, ...activeIds(run)];
  const mates = COMBOS.flatMap(([a, b]) => (own.includes(a) ? [b] : own.includes(b) ? [a] : [])).filter((x) => !own.includes(x));
  if (opening && mates.length) {
    if (got.some((x) => mates.includes(x))) run.noFit = 0;
    else if (run.noFit > 0) {
      const ok = mates.filter((x) => useful(run, CARD[x]!));
      if (ok.length) {
        const q = new Rng(run.rng);
        got[got.length - 1] = q.pick(ok);
        run.rng = q.s;
        run.noFit = 0;
      }
    } else run.noFit++;
  }
  noteSeen(run, meta, got);
  shop.cards = got.map((id) => ({ id, sold: false }));
  const r = new Rng(run.rng);
  const po = row(T.shopPieces, shop.battle).slice(1);
  shop.units = Array.from({ length: T.pieceSlots }, () => ({ t: (['p', 'n', 'b', 'r', 'q'] as PT[])[r.weigh(po)]!, sold: false }));
  run.rng = r.s;
}
const adjust = (run: Run, n: number): number => n - (hasBuff(run, 'b10') ? 1 : 0);
const coupon = (run: Run, n: number): number => Math.max(0, n - (run.token.e21 ? CARD.e21!.n! : 0));
export const cardPrice = (run: Run, id: string): number => coupon(run, Math.max(1, adjust(run, PRICE[CARD[id]!.tier])));
export function piecePrice(run: Run, t: PT): number {
  let n = adjust(run, T.piecePrice[t]);
  if (isOn(run, 'm38')) n -= CARD.m38!.n!;
  if (t === 'n' && run.token.e47) n -= CARD.e47!.n!;
  if (t === 'b' && run.token.e48) n -= CARD.e48!.n!;
  return coupon(run, Math.max(1, n));
}
export type Kit = keyof typeof T.kits;
export const kitPrice = (run: Run, k: Kit): number => coupon(run, Math.max(1, adjust(run, T.kits[k])));
export const refreshPrice = (run: Run): number =>
  run.token.e22 ? 0 : Math.max(1, T.refresh + run.shop!.refreshes - (hasBuff(run, 'b10') ? 1 : 0));

function spend(run: Run, n: number, useCoupon = true): boolean {
  if (run.money < n) return false;
  run.money -= n;
  if (useCoupon && run.token.e21) run.token.e21--;
  return true;
}
export function buyCard(run: Run, i: number): boolean {
  const c = run.shop!.cards[i];
  if (!c || c.sold || cardsFull(run) || !spend(run, cardPrice(run, c.id))) return false;
  c.sold = true;
  return gainCard(run, c.id);
}
/** Half price for a card nobody has used up yet. A card that has begun to run out is worth $1. */
export function sellValue(run: Run, from: 'hand' | 'active', i: number): number {
  const a = from === 'active' ? run.active[i] : undefined;
  const id = from === 'active' ? a?.id : run.hand[i];
  if (!id) return 0;
  const c = CARD[id]!;
  return a && a.left !== null && a.left < +c.last ? 1 : Math.floor(PRICE[c.tier] * T.sellShare);
}
/** Sells a card, or throws it away for nothing. */
export function sellCard(run: Run, from: 'hand' | 'active', i: number, forNothing = false): number {
  const n = forNothing ? 0 : sellValue(run, from, i);
  if (from === 'active') removeActive(run, i);
  else dropCard(run, i);
  if (n) earn(run, n);
  return n;
}
/** Trades one of your cards in toward a card in the shop. */
export function tradeCard(run: Run, shopAt: number, from: 'hand' | 'active', i: number): boolean {
  const c = run.shop!.cards[shopAt];
  const mine = from === 'active' ? run.active[i] : run.hand[i];
  if (!c || c.sold || !mine || run.money + sellValue(run, from, i) < cardPrice(run, c.id)) return false;
  sellCard(run, from, i);
  return buyCard(run, shopAt);
}
/** Buying fills an empty place in the army. If it is full, `release` makes room. */
export function buyPiece(run: Run, i: number, release?: number): boolean {
  const u = run.shop!.units[i];
  if (!u || u.sold || run.money < piecePrice(run, u.t)) return false;
  if (armyFull(run)) {
    const out = run.army.find((x) => x.id === release && x.t !== 'k' && !x.guest);
    if (!out) return false;
    run.army = run.army.filter((x) => x !== out);
  }
  if (!spend(run, piecePrice(run, u.t))) return false;
  if (u.t === 'n' && run.token.e47) run.token.e47--;
  if (u.t === 'b' && run.token.e48) run.token.e48--;
  u.sold = true;
  run.army.push({ id: run.nid++, t: u.t, ups: [] });
  return true;
}
export function takeFreePawn(run: Run): boolean {
  if (!run.shop!.freePawn || armyFull(run)) return false;
  run.shop!.freePawn = false;
  run.army.push({ id: run.nid++, t: 'p', ups: [] });
  return true;
}
/** Returns how much was healed, or -1 if it couldn't be bought. */
export function buyKit(run: Run, k: Kit): number {
  if (run.hp >= maxHp(run) || (k === 'gamble' && run.shop!.gambleSold)) return -1;
  if (!spend(run, kitPrice(run, k))) return -1;
  const r = new Rng(run.rng);
  let n = k === 'full' ? 99 : k === 'patch' ? (r.chance(0.5) ? 2 : 3) : 1 + r.weigh(T.gambleOdds);
  run.rng = r.s;
  if (k === 'gamble') run.shop!.gambleSold = true;
  if (isOn(run, 'm33')) n += CARD.m33!.n!;
  return healRun(run, n, k);
}
export function refreshShop(run: Run, meta: Meta): boolean {
  const n = refreshPrice(run);
  if (run.money < n) return false;
  if (run.token.e22) run.token.e22--;
  else {
    run.money -= n;
    run.shop!.refreshes++;
  }
  stock(run, meta, run.shop!, false);
  return true;
}

// ---------------------------------------------------------------- The end

function winRun(run: Run, meta: Meta): void {
  run.phase = 'won';
  meta.wins++;
  meta.runs++;
  unlockArmy(meta, null, 'rook');
  if (run.leg >= 2) unlockArmy(meta, null, 'pawns');
  meta.bestStreak = Math.max(meta.bestStreak, run.leg);
  record(run, meta, true, '');
  if (run.leg >= T.runs) {
    // The Last King has fallen. The next game starts from the beginning.
    if (!meta.crowns.includes(run.diff)) meta.crowns.push(run.diff);
    meta.streak = 0;
    meta.carry = null;
    return;
  }
  meta.streak = run.leg;
  // Whole-run cards end with the run. Cards that were never played come along.
  meta.carry = { army: run.army.filter((u) => !u.guest).map((u) => ({ ...u })), hand: run.hand.slice(), money: Math.min(T.carryMoney, run.money), buffs: run.buffs.slice(), diff: run.diff };
}
export function loseRun(run: Run, meta: Meta): void {
  run.phase = 'over';
  meta.runs++;
  record(run, meta, false, run.foe?.who ?? '');
  // A Squire starts the same run again. A King goes back to the first.
  if (run.diff === 0 && run.leg > 1) return;
  meta.streak = 0;
  meta.carry = null;
}
function record(run: Run, meta: Meta, won: boolean, by: string): void {
  meta.history.unshift({
    date: new Date().toISOString().slice(0, 10), won, battle: run.battle, diff: run.diff, streak: run.leg,
    army: run.army.map((u) => u.t).sort((a, b) => VAL[b] - VAL[a]), beaten: run.stats.beaten.slice(), best: run.stats.best, by, buffs: run.buffs.slice(),
  });
  meta.history.length = Math.min(meta.history.length, 60);
}

/** A 10 by 10 battle with two full armies and no rewards. */
export function practiceRun(seed: number, N = 10): Run {
  const run = new Run();
  const r = new Rng(seed);
  run.practice = true;
  run.diff = 1;
  run.seed = seed;
  run.N = N;
  const list: PT[] = ['k', 'q', 'r', 'r', 'b', 'b', 'n', 'n', ...new Array<PT>(8).fill('p')];
  run.army = list.map((t) => ({ id: run.nid++, t, ups: [] }));
  run.room = T.armyMax;
  run.battle = 6;
  run.hp = maxHp(run);
  run.rng = r.s;
  run.foe = {
    battle: 6, kind: 'normal', who: '', units: list.slice(1), mods: [], queue: [], roll: 0, cap: 0, trait: [], fog: false, hp: 10, reserve: 0,
    first: r.chance(0.5) ? 0 : 1, seed: r.int(2 ** 31), ups: [], walls: 0, rich: false, stacked: false,
  };
  run.phase = 'setup';
  return run;
}
/** One part of the lesson for new players: a small set position, no rewards. */
export function lessonRun(n: number): Run {
  const l = LESSONS[n - 1]!;
  const run = practiceRun(n * 97, 6);
  run.lesson = n;
  run.battle = 1;
  run.hp = maxHp(run);
  run.foe = { ...run.foe!, battle: 1, hp: l.hp, fog: !!l.fog, first: 0 };
  const put = (list: typeof l.mine, side: 0 | 1) => list.map(([t, q]) => ({ t, side, sq: sq(q, 6) }));
  run.state = make({ N: 6, put: [...put(l.mine, 0), ...put(l.his, 1)], first: 0, hp: [run.hp, l.hp], max: [run.hp, l.hp], fog: [false, !!l.fog], seed: n * 31 });
  run.phase = 'battle';
  return run;
}
export { kindOf };
