/**
 * Looks back at a battle: what ended it, and the move where it turned.
 * It judges the player's moves by what the player could see then, so it never gives away what fog hid.
 */
import { think, type Level } from './ai';
import { known, play } from './play';
import { Rng } from './rng';
import type { Move, PT, State } from './types';

/** A battle from its first position. Playing the moves again gives every position back. */
export interface Tale {
  s: State;
  ms: Move[];
}
export interface Told {
  k: 'm' | 'swap' | 'other';
  t: PT;
  from: number;
  to: number;
  /** The visible piece it takes. */
  takes: PT | null;
  promo: PT | null;
  castle: boolean;
}
export interface Turn {
  /** How many moves had been played before this one. */
  at: number;
  turn: number;
  /** False if the battle was already going badly, so this is only the costliest move. */
  sharp: boolean;
  did: Told;
  better: Told;
  /** The better move wins on the spot. */
  wins: boolean;
  /** How many moves had been played when the player could act again, or the battle ended. */
  next: number;
  /** What it cost, up to then. */
  lost: PT[];
  hurt: number;
  ended: boolean;
}
export interface Review {
  /** Health lost to checks, sudden death, stalemate and everything else. */
  hurt: { check: number; sudden: number; stale: number; other: number };
  turn: Turn | null;
}

/** Honest scores for every move, not only the good ones. */
const LEVEL: Level = { depth: 3, noise: 0, blunder: 1, slip: 5000, ms: 500 };
/** A fair chance to win, from -1 to 1. Losing a pawn matters more in an even fight than in a lost one. */
const hope = (v: number): number => Math.tanh(v / 5);
/** Smaller drops than this are not worth calling a turning point. */
const BIG = 0.16;
/** In a fight that is already going badly: the fewest pawns a move must cost to be worth showing. */
const COSTLY = 1.5;

export function positions(t: Tale): State[] {
  const out = [t.s];
  for (const m of t.ms) out.push(play(out[out.length - 1]!, m));
  return out;
}
function tell(s: State, m: Move): Told {
  const k = known(s, 0);
  const p = 'id' in m ? s.ps.find((x) => x.id === m.id) : undefined;
  const none: Told = { k: 'other', t: p?.t ?? 'k', from: p?.sq ?? -1, to: -1, takes: null, promo: null, castle: false };
  if (m.k === 'swap') return { ...none, k: 'swap', to: s.ps.find((x) => x.id === m.id2)?.sq ?? -1 };
  if (m.k !== 'm') return none;
  return { ...none, k: 'm', from: m.from, to: m.to, takes: (m.cap >= 0 && k.b[m.cap]?.t) || null, promo: m.promo ?? null, castle: !!m.castle };
}

export function review(t: Tale, level: Level = { ...LEVEL, ms: Math.min(LEVEL.ms, 6000 / (t.ms.length / 2 + 1)) }, nodes?: number): Review {
  const all = positions(t);
  const hurt = { check: 0, sudden: 0, stale: 0, other: 0 };
  for (const s of all.slice(1))
    for (const e of s.ev ?? [])
      if (e.e === 'dmg' && e.side === 0) hurt[e.why.includes('sudden') ? 'sudden' : e.why.includes('stale') ? 'stale' : (s.ev ?? []).some((x) => x.e === 'check' && x.side === 0) ? 'check' : 'other'] += e.amt;
  type Slip = { at: number; drop: number; best: Move; wins: boolean };
  let sharp: Slip | null = null;
  let dear: Slip | null = null;
  t.ms.forEach((m, i) => {
    const s = all[i]!;
    if (s.turn !== 0 || s.over || m.k === 'arm' || m.k === 'zug') return;
    const list = think(s, level, new Rng(s.rng), nodes);
    const mine = list.find((x) => JSON.stringify(x.m) === JSON.stringify(m));
    if (!mine || !list[0]) return;
    // A checkmate on the board gives every other move a score of 0, which is not a real score.
    const drop = hope(list[0].v) - hope(mine.v);
    const raw = list[0].v - mine.v;
    const slip = { at: i, best: list[0].m, wins: list[0].v > 990 };
    if (drop > (sharp?.drop ?? BIG)) sharp = { ...slip, drop };
    if (raw > (dear?.drop ?? COSTLY)) dear = { ...slip, drop: raw };
  });
  const found = (sharp ?? dear) as Slip | null;
  if (!found) return { hurt, turn: null };
  const { at, best, wins } = found;
  let next = at + 1;
  while (next < all.length - 1 && all[next]!.turn !== 0) next++;
  const span = all.slice(at + 1, next + 1);
  const mine = (id: number): PT | undefined => all[at]!.ps.find((p) => p.id === id && p.side === 0)?.t;
  return {
    hurt,
    turn: {
      at, turn: all[at]!.tn[0] + 1, sharp: !!sharp, did: tell(all[at]!, t.ms[at]!), better: tell(all[at]!, best), wins, next,
      lost: span.flatMap((s) => (s.ev ?? []).flatMap((e) => (e.e === 'cap' ? mine(e.id) ?? [] : []))),
      hurt: span.reduce((n, s) => n + (s.ev ?? []).reduce((a, e) => a + (e.e === 'dmg' && e.side === 0 ? e.amt : 0), 0), 0),
      ended: !!all[next]!.over,
    },
  };
}
