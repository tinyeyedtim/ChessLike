/** Every price, reward, chance and size in the game. Safe to edit. */
import type { PT } from '../engine/types';
import type { Tier } from './cards';

export const T = {
  // Health
  playerHealth: 10,
  thinSkinHealth: 8,
  normalHealth: 10,
  underbossHealth: 12,
  bossHealth: 15,
  hardCrownsHealth: 3,
  /** Healing after each special boss (S3). */
  bossHeal: 3,

  // Money
  pay: { normal: 5, underboss: 5, boss: 10 },
  /** The most money that carries over after a won run. */
  carryMoney: 10,
  piecePrice: { p: 3, n: 8, b: 8, r: 13, q: 25, k: 0 } as Record<PT, number>,
  savePawn: { small: 3, boss: 8 },
  saveOther: { small: 4, boss: 8 },
  kits: { full: 15, patch: 5, gamble: 2 },
  refresh: 2,

  // Limits
  hand: 8,
  handCollector: 12,
  slots: 5,
  slotsShowman: 6,
  armyByBoard: { 8: 16, 10: 20, 12: 24 } as Record<number, number>,
  /** Pieces kept after 1, 2, 3... wins in a row, counting the king. */
  keep: [6, 8, 10, 12, 14, 16],
  lastBattle: 25,

  // Matching the enemy to your army
  /** One fewer, the same, one more (S1). */
  sizeOdds: [40, 45, 15],
  /** What each of your upgrades adds to the enemy's points (S2). */
  upgradePoints: 0.5,
  gapSmall: 2,
  gapBig: 3,
  gapSwitch: 10,

  // Modifiers for bosses and underbosses
  modOdds: [25, 50, 25],
  modCap: [1, 2, 3, 4, 5],
  /** Chance that each modifier of the 1st to 5th special boss is elite, after the first one. */
  bossElite: [30, 40, 50, 60, 70],
  /** Chance that a normal enemy later in the run has one easy card. */
  normalEasyFrom: 11,
  normalEasyChance: 35,
  beggarRows: 2,
  beggarExtraHealth: 5,

  // Shop
  cardSlots: 3,
  cardSlotsLate: 4,
  cardSlotsLateFrom: 11,
  cardSlotsMax: 5,
  pieceSlots: 2,
  /** [last battle this applies to, easy, medium, elite] */
  shopTiers: [[4, 75, 22, 3], [10, 55, 35, 10], [14, 40, 42, 18], [20, 28, 45, 27], [24, 20, 45, 35]] as const,
  freeTiers: [[11, 90, 10, 0], [25, 0, 85, 15]] as const,
  freeChoices: 3,
  neverSeen: 3,
  seenThisRun: 0.5,
  eliteGuarantee: 3,
  /** [last battle, pawn, knight, bishop, rook, queen] */
  shopPieces: [[4, 50, 25, 25, 0, 0], [14, 35, 25, 25, 15, 0], [24, 25, 23, 23, 19, 10]] as const,
  gambleOdds: [62, 20, 8, 3, 2, 1, 1, 1, 1, 1],
  fourUpgrades: 40,
  buffChoices: 3,
  freshBuff: 2,

  /** How far ahead the enemy thinks, and how often it slips, by part of the route. */
  ai: [
    { depth: 1, noise: 1.1, blunder: 0.22, ms: 250 },
    { depth: 2, noise: 0.6, blunder: 0.12, ms: 450 },
    { depth: 2, noise: 0.35, blunder: 0.06, ms: 700 },
    { depth: 3, noise: 0.2, blunder: 0.03, ms: 1000 },
    { depth: 3, noise: 0.08, blunder: 0, ms: 1400 },
  ],
};

export type BattleKind = 'normal' | 'underboss' | 'boss';
export const kindOf = (battle: number): BattleKind => (battle % 5 === 0 ? 'boss' : battle % 5 === 2 || battle % 5 === 4 ? 'underboss' : 'normal');
/** Which fifth of the route, 0 to 4. */
export const partOf = (battle: number): number => Math.min(4, Math.floor((battle - 1) / 5));
export const row = <R extends readonly number[]>(table: readonly R[], battle: number): R =>
  table.find((r) => battle <= r[0]!) ?? table[table.length - 1]!;
/** Shop look, 0 (blanket) to 4 (treasury). */
export const shopStage = (battle: number): number => (battle <= 4 ? 0 : battle <= 10 ? 1 : battle <= 14 ? 2 : battle <= 20 ? 3 : 4);
export const TIERS: readonly Tier[] = ['easy', 'medium', 'elite'];

export const ARMIES: readonly { id: string; name: string; pieces: PT[]; how: string }[] = [
  { id: 'start', name: 'The First Four', pieces: ['k', 'p', 'p', 'n'], how: 'Yours from the start' },
  { id: 'bishop', name: 'The Pilgrims', pieces: ['k', 'p', 'p', 'b'], how: 'Beat your first special boss' },
  { id: 'knights', name: 'The Riders', pieces: ['k', 'p', 'n', 'n'], how: 'Win a battle by checkmate in under 10 moves' },
  { id: 'bishops', name: 'The Choir', pieces: ['k', 'p', 'b', 'b'], how: 'Win a battle by health alone' },
  { id: 'rook', name: 'The Watch', pieces: ['k', 'p', 'p', 'r'], how: 'Win a full run' },
  { id: 'pawns', name: 'The Levy', pieces: ['k', 'p', 'p', 'p', 'p', 'p'], how: 'Win two runs in a row' },
];
export const BARE_ARMY: PT[] = ['k', 'p', 'p'];
