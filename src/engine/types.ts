/** Shared shapes for the rules engine. No graphics in here. */

export type PT = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
/** 0 is always the player (bottom of the board), 1 is always the enemy (top). */
export type Side = 0 | 1;
export type Used = Readonly<Record<string, number>>;

export interface Piece {
  id: number;
  side: Side;
  t: PT;
  sq: number;
  /** Upgrades. Never changed in place. */
  ups: readonly string[];
  /** Id of the piece in the player's run army, or 0. */
  own: number;
  /** Lent by a card: leaves after the battle and can't be lost. */
  lent: boolean;
  /** Moves made this battle. */
  n: number;
  /** Starting square. */
  start: number;
  /** Type at the start of the battle (promoted pawns turn back). */
  base: PT;
  /** Number of its owner's turns it still can't move. */
  fr: number;
  /** Can't be captured on the opponent's next turn (Slippery). */
  slip: boolean;
  /** Burns up after its next move (Burning Pawns). */
  burn: boolean;
  /** The Puppet King's fake. */
  fake: boolean;
  /** Per-battle counters and marks. Copied when changed. */
  u: Used;
}

export type Fx = Readonly<Record<string, number>>;

export type Move =
  | {
      k: 'm';
      id: number;
      from: number;
      to: number;
      /** Square of the captured piece, or -1. */
      cap: number;
      promo?: PT;
      /** A limited ability this move spends. `us` says whether the piece or the side spends it. */
      use?: string;
      us?: 'p' | 's';
      castle?: number;
      rookTo?: number;
      dbl?: number;
    }
  | { k: 'swap'; id: number; id2: number; use: string }
  | { k: 'raise' }
  | { k: 'gambit'; id: number }
  | { k: 'arm'; use: string }
  | { k: 'zug'; id: number }
  | { k: 'pass' };

export interface Bonus {
  why: string;
  /** Only this piece may move. */
  id?: number;
  /** Only pawns may move. */
  pawns?: boolean;
  /** This piece may not move. */
  not?: number;
  noCheck?: boolean;
}

export type Ev =
  | { e: 'move'; id: number; from: number; to: number; castle?: boolean }
  | { e: 'cap'; id: number; by: number; sq: number }
  | { e: 'gone'; id: number; sq: number; why: string }
  | { e: 'bounce'; id: number; by: number; sq: number; from: number }
  | { e: 'spawn'; id: number; sq: number; why: string }
  | { e: 'promo'; id: number; t: PT }
  | { e: 'check'; side: Side; by: number[]; kings: number[] }
  | { e: 'dmg'; side: Side; amt: number; why: string[] }
  | { e: 'heal'; side: Side; amt: number; why: string }
  | { e: 'freeze'; id: number; why: string }
  | { e: 'warn'; id: number; why: string }
  | { e: 'fog'; side: Side }
  | { e: 'fake'; id: number; sq: number }
  | { e: 'stale'; side: Side }
  | { e: 'skip'; side: Side; why: string }
  | { e: 'sudden' }
  | { e: 'bonus'; side: Side; why: string }
  /** A second move that would have come, but not on a first turn. */
  | { e: 'wait'; side: Side; why: string }
  | { e: 'note'; side: Side; why: string }
  | { e: 'over'; win: Side; how: How };

export type How = 'checkmate' | 'health' | 'resign';

export interface Spot {
  sq: number;
  side: Side;
}

export interface State {
  N: number;
  b: (Piece | null)[];
  ps: Piece[];
  /** Captured or removed pieces, in order. */
  dead: Piece[];
  turn: Side;
  /** Turns each side has finished. */
  tn: [number, number];
  hp: [number, number];
  max: [number, number];
  fx: [Fx, Fx];
  /** Per-battle counters and flags for each side. Copied when changed. */
  u: [Used, Used];
  trait: readonly string[];
  /** Square a pawn just jumped over, or -1. */
  ep: number;
  /** The last piece each side moved. */
  last: [number, number];
  /** How many turns in a row each side has moved that same piece. */
  same: [number, number];
  /** Pieces moved so far during this turn. */
  moved: readonly number[];
  quiet: number;
  active: boolean;
  walls: readonly number[];
  paint: readonly Spot[];
  mines: readonly Spot[];
  sand: readonly Spot[];
  bonus: Bonus | null;
  zug: number;
  /** fog[s] is true while side s's half is hidden from the other side. */
  fog: [boolean, boolean];
  /** Squares behind a king that was just skewered. */
  skewer: { side: Side; dir: number; from: number; king: number } | null;
  /** Reserve pawns waiting behind the Beggar King. */
  reserve: number;
  /** Winter King's announced target. */
  chill: number;
  over: { win: Side; how: How } | null;
  rng: number;
  nid: number;
  ev: Ev[] | null;
}
