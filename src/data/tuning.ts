/** Every price, reward, chance and size in the game. Safe to edit. */
import type { PT } from '../engine/types';
import type { Tier } from './cards';
import type { Rarity } from './upgrades';

export const T = {
  // Health
  playerHealth: 10,
  /** By fifth of the route. Normal battles are meant to be quick. */
  normalHealth: [4, 5, 5, 6, 7],
  underbossHealth: [7, 7, 8, 8],
  bossHealth: 12,
  /** Enemy kings gain 1 health every this many runs. */
  runsPerHealth: 3,
  /** Healing after each underboss. */
  bossHeal: 4,
  /** Healing after each normal battle. */
  winHeal: 2,

  // Money
  pay: { normal: 7, underboss: 14, boss: 10 },
  /** The most money that carries over after a won run. */
  carryMoney: 10,
  piecePrice: { p: 3, n: 8, b: 8, r: 13, q: 25, k: 0 } as Record<PT, number>,
  savePawn: { small: 3, boss: 8 },
  saveOther: { small: 4, boss: 8 },
  kits: { full: 15, patch: 5, gamble: 2 },
  refresh: 2,

  // Limits
  /** Cards in total, in use or not. */
  hand: 7,
  handCollector: 10,
  /** What you get for selling a card, as a share of its price. */
  sellShare: 0.5,
  slots: 5,
  slotsShowman: 6,
  /** The most pieces a side can ever have. Each run starts with room for `keep`, and every underboss adds one. */
  armyMax: 16,
  armyStart: 5,
  /** The most of each piece, for both sides. */
  most: { q: 3, r: 4, b: 4, n: 6 },
  /** [army size from, fewest pawns], for both sides. A pawn at the limit can't be lost for good. */
  fewestPawns: [[14, 4], [10, 3], [0, 2]] as const,
  pawnsMatterFrom: 10,
  lastBattle: 10,
  underbosses: [4, 7] as readonly number[],
  /** Runs in the whole game. The Last King waits at the end of the last one. */
  runs: 10,
  /** Normal battles use the 6 by 6 board until the army is this big. */
  smallBoardUntil: 8,
  /** The first run that can use the 10 by 10 board, and how big the army must be. */
  bigBoardFrom: 8,
  bigBoardArmy: 10,
  /** Chance that a card keeps the final boss unknown. */
  unknownBoss: 5,
  /** What makes each normal battle different, and how often. Never the same twice in a row. */
  twists: { walls: 22, riders: 18, fog: 18, rich: 12, cards: 30 } as Record<string, number>,
  /** The most knights a riders battle has. */
  maxRiders: 4,
  /** In run 1, fog can first appear at this battle. */
  fogFrom: 5,
  /** Enemy cards in a normal battle: [last battle, fewest, most]. */
  foeCards: [[1, 0, 0], [4, 1, 1], [6, 1, 2], [9, 2, 3]] as const,
  /** One more enemy card every this many runs. */
  runsPerCard: 5,
  /** Enemy cards in normal battles: [last battle, easy, medium, elite]. */
  foeTiers: [[3, 100, 0, 0], [6, 60, 40, 0], [9, 30, 60, 10]] as const,
  /** Enemy piece upgrades as a share of the player's, in run 1 and in run 10: Squire, King. */
  foeUps: [[0.4, 0.8], [0.6, 1]] as const,
  /** The first battle of run 1 in which the enemy has upgrades: Squire, King. */
  foeUpsFrom: [6, 4],
  /** Runs 1 to 3 start gently: enemy points compared with the player's. King gets half of the discount. */
  ease: { normal: [0.85, 0.92, 1], underboss: [0.75, 0.82, 0.95], boss: [0.7, 0.8, 0.9] },
  /** Chance that the player moves first against a boss or underboss in those runs: Squire, King. */
  easeFirst: [1, 0.75],
  /** At most 1 card in normal battles up to this run: Squire, King. */
  lightCards: [2, 1],
  /** Chance of a stacked enemy, and how much stronger he is. He pays double. */
  stacked: 0.001,
  stackedBy: 1.4,
  /** What it costs to recruit a captured enemy piece. Each of its upgrades adds $1. */
  recruit: { p: 2, n: 5, b: 5, r: 8, q: 14, k: 0 } as Record<PT, number>,

  // Matching the enemy to your army
  /** One fewer, the same, one more (S1). */
  sizeOdds: [25, 60, 15],
  /** What each of your upgrades adds to the enemy's points. 0, because enemy pieces have upgrades of their own. */
  upgradePoints: 0,
  gapSmall: 1,
  gapBig: 2,
  gapSwitch: 10,
  /** Starting layouts the enemy tries, to find one where nobody loses a piece for free. */
  fairTries: 80,
  /** How much a possible check on the first move counts against a layout, in points. */
  openingCheck: 0.9,

  // Modifiers for bosses and underbosses
  modOdds: [25, 50, 25],
  modCap: [1, 1, 1, 2, 3],
  /** The cap goes up by 1 every this many runs. */
  runsPerMod: 5,
  /** Chance that each extra modifier is elite, by fifth of the route. */
  bossElite: [0, 10, 20, 30, 60],
  beggarRows: 2,
  beggarExtraHealth: 5,

  // Shop
  cardSlots: 5,
  cardSlotsMax: 6,
  pieceSlots: 2,
  /** [last battle this applies to, easy, medium, elite] */
  shopTiers: [[2, 75, 22, 3], [4, 55, 35, 10], [6, 40, 42, 18], [8, 28, 45, 27], [9, 20, 45, 35]] as const,
  freeTiers: [[3, 75, 25, 0], [6, 30, 62, 8], [10, 0, 80, 20]] as const,
  /** Free cards to choose from after battle 1, and in each shop. */
  freeChoices: 4,
  freeInShop: 3,
  /** Chance in 100 that a free card choice includes a legendary card. */
  legendary: 5,
  neverSeen: 3,
  seenThisRun: 0.5,
  eliteGuarantee: 2,
  /** [last battle, pawn, knight, bishop, rook, queen] */
  shopPieces: [[2, 45, 27, 28, 0, 0], [6, 30, 27, 27, 16, 0], [9, 22, 23, 23, 20, 12]] as const,
  gambleOdds: [62, 20, 8, 3, 2, 1, 1, 1, 1, 1],

  // Upgrades
  /** The most a piece can hold, by run. */
  upLimit: [2, 2, 3, 3, 3, 4, 4, 5, 5, 5],
  /** Upgrades a final boss gives. */
  bossPicks: 2,
  /** Upgrades the whole army should have after each run. If it has fewer, a final boss gives up to this many more: Squire, King. */
  upGoal: [9, 18, 27, 36, 45, 54, 64, 74, 80, 80],
  catchUp: [3, 0],
  /** Pieces that learn something from the Veteran Army buff. */
  veterans: 2,
  /** Offers after a win, with Quick Learner, and after a final boss. */
  offers: 3,
  offersMore: 5,
  offersBoss: 5,
  /** Chance that one of the offers is a copy of something a piece already has. */
  copyOffer: 0.6,
  /** [last run this applies to, common, rare, royal]. Final bosses use the odds of `bossAhead` runs later. */
  rarity: [[2, 80, 19, 1], [4, 68, 28, 4], [6, 56, 35, 9], [8, 45, 41, 14], [10, 36, 44, 20], [99, 26, 46, 28]] as const,
  bossAhead: 3,
  /** What it costs to see other offers. $1 more each time. */
  otherOffers: 2,
  upSlots: 2,
  upPrice: { common: 5, rare: 8, royal: 12 } as Record<Rarity, number>,
  buffChoices: 3,

  /** Enemies play one step better every this many runs. */
  runsPerLevel: 6,
  /** Squire enemies gain this share of a King enemy's extra moves ahead, so they get better too, only slower. */
  squireDepth: 0.6,
  /** The most a Squire enemy's slip may cost, in pawns. Below 3, so it never misses a free piece. */
  squireSlip: 2.6,
  /** How far ahead the enemy thinks, and how often it slips. Run 1 goes from the first line to the fifth, a little every battle. */
  ai: [
    { depth: 1, noise: 1.1, blunder: 0.4, ms: 250 },
    { depth: 1.1, noise: 1, blunder: 0.35, ms: 450 },
    { depth: 1.2, noise: 0.8, blunder: 0.3, ms: 600 },
    { depth: 1.35, noise: 0.6, blunder: 0.25, ms: 700 },
    { depth: 1.5, noise: 0.4, blunder: 0.2, ms: 900 },
    { depth: 2.5, noise: 0.25, blunder: 0.1, ms: 1100 },
    { depth: 3, noise: 0.1, blunder: 0.02, ms: 1400 },
  ],
};

export type BattleKind = 'normal' | 'underboss' | 'boss';
export const kindOf = (battle: number): BattleKind => (battle === T.lastBattle ? 'boss' : T.underbosses.includes(battle) ? 'underboss' : 'normal');
/** Which fifth of the route, 0 to 4. */
export const partOf = (battle: number): number => Math.min(4, Math.floor((battle - 1) / 2));
export const row = <R extends readonly number[]>(table: readonly R[], battle: number): R =>
  table.find((r) => battle <= r[0]!) ?? table[table.length - 1]!;
/** Shop look, 0 (blanket) to 4 (treasury). */
export const shopStage = (battle: number, run: number): number => (battle <= 3 ? (run % 2 ? 0 : 1) : battle <= 6 ? 2 : run % 2 ? 3 : 4);
/** What a win brings. One thing after every battle, never two. */
export type Gift = 'card' | 'up' | 'shop' | 'piece' | 'boss';
export const GIFTS: readonly Gift[] = ['card', 'up', 'shop', 'piece', 'up', 'shop', 'piece', 'up', 'shop', 'boss'];
export const giftAt = (battle: number): Gift => GIFTS[battle - 1]!;
export const upLimit = (run: number): number => T.upLimit[Math.min(T.upLimit.length, Math.max(1, run)) - 1]!;
export const TIERS: readonly Tier[] = ['easy', 'medium', 'elite'];

export const ARMIES: readonly { id: string; name: string; pieces: PT[]; how: string }[] = [
  { id: 'start', name: 'The First Five', pieces: ['k', 'p', 'p', 'p', 'r'], how: 'Yours from the start' },
  { id: 'bishop', name: 'The Pilgrims', pieces: ['k', 'p', 'p', 'b', 'n'], how: 'Beat your first underboss' },
  { id: 'knights', name: 'The Riders', pieces: ['k', 'p', 'n', 'n'], how: 'Win a battle by checkmate in under 10 moves' },
  { id: 'bishops', name: 'The Choir', pieces: ['k', 'p', 'b', 'b'], how: 'Win a battle by health alone' },
  { id: 'rook', name: 'The Watch', pieces: ['k', 'p', 'r', 'n'], how: 'Beat a final boss' },
  { id: 'pawns', name: 'The Levy', pieces: ['k', 'p', 'p', 'p', 'p', 'p', 'p'], how: 'Win two runs in a row' },
];
/** How well the enemy plays in a battle (1 to 10) of a run (`leg`, 1 to 10). Better every battle, and better every run. Squire enemies slip more. */
export function aiLevel(battle: number, leg: number, diff: number): { depth: number; noise: number; blunder: number; ms: number; slip?: number } {
  // Every battle and every run moves a little further along the table, so nothing is a sudden jump.
  const at = Math.min(T.ai.length - 1, ((battle - 1) / (T.lastBattle - 1)) * 4 + (leg - 1) / T.runsPerLevel);
  const a = T.ai[Math.floor(at)]!;
  const b = T.ai[Math.ceil(at)]!;
  const mid = (k: 'depth' | 'noise' | 'blunder' | 'ms'): number => a[k] + (b[k] - a[k]) * (at % 1);
  const l = { depth: mid('depth'), noise: mid('noise'), blunder: mid('blunder'), ms: mid('ms') };
  return diff === 0 ? { ...l, depth: 1 + (l.depth - 1) * T.squireDepth, noise: l.noise * 1.5 + 0.2, blunder: l.blunder + 0.3, slip: T.squireSlip } : l;
}
