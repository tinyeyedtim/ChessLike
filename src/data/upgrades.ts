import type { PT } from '../engine/types';

/** Upgrades by piece. How many a piece can hold depends on the run: see `upLimit` in tuning.ts. */
export type Rarity = 'common' | 'rare' | 'royal';
export interface Upgrade {
  id: string;
  name: string;
  text: string;
  tier: Rarity;
  /** What 2 and 3 copies do. Without this, a piece can only have it once. */
  more?: readonly [string, string];
  /** False if it would do nothing for an enemy, or would not be fair on one. */
  foe: boolean;
  /** Only useful in fog, so it is offered less often. */
  fog: boolean;
}
const make = (tier: Rarity) => (id: string, name: string, text: string, more?: readonly [string, string], o: { foe?: false; fog?: true } = {}): Upgrade => ({
  id, name, text, tier, ...(more ? { more } : {}), foe: o.foe ?? true, fog: !!o.fog,
});
const c = make('common');
const r = make('rare');
const y = make('royal');
/** The most copies of one upgrade on a piece. */
export const MAX_COPIES = 3;

export const UPGRADES: Record<PT, Upgrade[]> = {
  p: [
    c('quickfeet', 'Quick Feet', 'Can move 2 squares on its first two moves.', ['Can move 2 squares on its first three moves.', 'Can always move 2 squares.']),
    c('spear', 'Sharp Spear', 'Its checks deal 1 extra damage.', ['Its first check each battle deals 2 extra damage, the others 1.', 'Its checks deal 2 extra damage.']),
    c('wide', 'Wide Reach', 'Can move one square sideways, once per battle.', ['Can move one square sideways, twice per battle.', 'Can move one square sideways whenever it likes.']),
    c('martyr', 'Martyr', 'When it is captured, your king heals 1.', ['When it is captured, your king heals 2.', 'When it is captured, your king heals 2 and the enemy king takes 1 damage.']),
    c('lunge', 'Lunge', 'Can capture straight ahead, once per battle.', ['Can capture straight ahead, twice per battle.', 'Can always capture straight ahead, and give check that way.']),
    c('grudge', 'Grudge', "When it is captured, the piece that took it can't move on its next turn. Kings are safe from this."),
    c('loyal', 'Loyal', "Can't be captured by knights or bishops while next to your king."),
    c('stepback', 'Step Back', 'Can move one square backwards, once per battle.', ['Can move one square backwards, twice per battle.', 'Can move one square backwards, 4 times per battle.']),
    c('shoulder', 'Shoulder to Shoulder', "Can't be captured by queens while next to another of your pawns."),
    c('pickpocket', 'Pickpocket', 'Earns $1 for each piece it captures, if you win.', ['Earns $2 for each piece it captures, if you win.', 'Earns $3 for each piece it captures, if you win.'], { foe: false }),
    r('entrance', 'Grand Entrance', 'When it promotes, the enemy king takes 1 damage.', ['When it promotes, the enemy king takes 2 damage.', 'When it promotes, the enemy king takes 3 damage.']),
    r('ambitious', 'Ambitious', 'Promotes one row early.'),
    y('stoneskin', 'Stone Skin', 'Survives the first capture against it each battle, and the attacker bounces back.'),
  ],
  n: [
    c('hooves', 'Heavy Hooves', 'Its checks deal 1 extra damage.', ['Its first check each battle deals 2 extra damage, the others 1.', 'Its checks deal 2 extra damage.']),
    c('slippery', 'Slippery', "Can't be captured on the turn after it captures."),
    c('steady', 'Steady Step', 'Can also move one square in a straight line.'),
    c('forkh', 'Fork Hunter', 'After it attacks two or more pieces at once, its next check deals 1 extra damage.', ['After it attacks two or more pieces at once, its next check deals 2 extra damage.', 'After it attacks two or more pieces at once, its next check deals 3 extra damage.']),
    c('thickhide', 'Thick Hide', "Can't be captured by pawns."),
    c('nighteyes', 'Night Eyes', 'In fog, sees every square within 2.', ['In fog, sees every square within 3.', 'In fog, sees every square within 4.'], { foe: false, fog: true }),
    c('thunder', 'Thunder', "When it captures, enemy pawns next to it can't move on their next turn."),
    c('pair', 'Riding Together', 'Its checks deal 1 extra damage while another of your knights is on the board.'),
    r('longlegs', 'Long Legs', 'Can also jump 3 squares by 1.'),
    r('trample', 'Trample', 'Can jump again after capturing a pawn, once per battle.', ['Can jump again after capturing a pawn, twice per battle.', 'Can jump again after capturing anything, twice per battle.']),
    r('ambush', 'Ambush', 'Its first capture each battle deals 1 damage to the enemy king.', ['Its first two captures each battle deal 1 damage to the enemy king.', 'Its first three captures each battle deal 1 damage to the enemy king.']),
    y('djump', 'Double Jump', 'Can jump twice in one turn, once per battle.'),
    y('dismount', 'Dismount', 'When it is captured, a pawn joins your back rows for the rest of the battle.'),
  ],
  b: [
    c('heart', 'Change of Heart', 'Can step one square sideways to switch color.'),
    c('pilgrim', 'Pilgrim', 'Can step one square straight forward or back.'),
    c('gaze', 'Piercing Gaze', 'Sees through the first piece in its path in the fog.', undefined, { fog: true }),
    c('sniper', 'Sniper', 'Checks from 4 or more squares away deal 1 extra damage.', ['Checks from 4 or more squares away deal 1 extra damage, and its first one each battle deals 2.', 'Checks from 4 or more squares away deal 2 extra damage.']),
    c('slip', 'Slip Past', 'Can pass through one of your own pawns.'),
    c('blessing', 'Blessing', 'Your king heals 1 the first time it gives check each battle.', ['Your king heals 1 the first two times it gives check each battle.', 'Your king heals 1 the first four times it gives check each battle.']),
    c('sanctuary', 'Sanctuary', "Can't be captured on the enemy's first 3 turns.", ["Can't be captured on the enemy's first 4 turns.", "Can't be captured on the enemy's first 6 turns."]),
    c('rites', 'Last Rites', 'When it is captured, your king heals 1.', ['When it is captured, your king heals 2.', "When it is captured, your king heals 2 and the piece that took it can't move on its next turn. Kings are safe from this."]),
    c('tithe', 'Tithe', 'Earns $1 after every won battle it survives.', ['Earns $2 after every won battle it survives.', 'Earns $3 after every won battle it survives.'], { foe: false }),
    r('guardian', 'Guardian', "Your pieces next to it can't be captured by pawns."),
    r('crossfire', 'Crossfire', 'Deals 2 extra damage when it gives check together with another piece.'),
    r('leapfrog', 'Leapfrog', 'Can pass through one enemy pawn, once per battle.', ['Can pass through one enemy pawn, twice per battle.', 'Can pass through one enemy pawn, 4 times per battle.']),
    y('ricochet', 'Ricochet', 'Can bounce off the side of the board and keep going, once per battle.'),
  ],
  r: [
    c('ram', 'Battering Ram', 'Its checks deal 1 extra damage.', ['Its first check each battle deals 2 extra damage, the others 1.', 'Its checks deal 2 extra damage.']),
    c('watch', 'Watchtower', 'Sees its whole column in the fog, whatever is in the way.', undefined, { fog: true }),
    c('escort', 'Royal Escort', 'Your king can castle with it even if it has moved.'),
    c('walls', 'Strong Walls', "Can't be captured by knights."),
    c('rolling', 'Rolling Tower', 'Can pass through one of your own pawns.'),
    c('siege', 'Siege', "Checks from the enemy's first two rows deal 1 extra damage.", ["Checks from the enemy's first two rows deal 1 extra damage, and its first one each battle deals 2.", "Checks from the enemy's first two rows deal 2 extra damage."]),
    c('buttress', 'Buttress', 'While it is next to your king, the first check against him each battle deals 1 less damage.', ['While it is next to your king, the first two checks against him each battle deal 1 less damage.', 'While it is next to your king, the first four checks against him each battle deal 1 less damage.']),
    c('homecoming', 'Homecoming', 'When your king castles with it, he heals 2.'),
    c('plunder', 'Plunder', "Earns $2 if it ends a won battle in the enemy's half.", ["Earns $3 if it ends a won battle in the enemy's half.", "Earns $5 if it ends a won battle in the enemy's half."], { foe: false }),
    r('sidedoor', 'Side Door', 'Can also step one square diagonally.'),
    r('lone', 'Lone Tower', 'Its checks deal 2 extra damage while it is your only rook.'),
    y('breakthrough', 'Breakthrough', 'Can move again after capturing a pawn, once per battle.'),
    y('cannon', 'Cannon', 'Can jump over one piece to capture the next one behind it, once per battle.'),
  ],
  q: [
    c('outreach', 'Out of Reach', "Can't be captured by knights."),
    c('grace', 'Grace', 'Your king heals 1 the first time she captures each battle.', ['Your king heals 1 the first two times she captures each battle.', 'Your king heals 1 the first four times she captures each battle.']),
    c('allseeing', 'All-Seeing', 'In fog, sees through the first piece in her path.', undefined, { foe: false, fog: true }),
    c('wing', 'Under Her Wing', "Your pawns next to her can't be captured by pawns, knights or bishops."),
    c('dancer', 'Dancer', 'Can make one knight move per battle.', ['Can make two knight moves per battle.', 'Can make four knight moves per battle.']),
    c('tradeplaces', 'Trade Places', 'Can swap places with your king once per battle, if he is not in check. It uses your turn.'),
    r('fury', 'Fury', 'Her checks deal 1 extra damage.', ['Her first check each battle deals 2 extra damage, the others 1.', 'Her checks deal 2 extra damage.']),
    r('regal', 'Regal Presence', "Enemy pawns next to her can't move."),
    r('commander', 'Commander', 'Your other pieces deal 1 extra damage with their checks while she is on the board.'),
    r('decree', 'Royal Decree', "The first time she gives check each battle, the enemy's strongest piece can't move on his next turn."),
    r('vengeance', 'Vengeance', 'When she is captured, the enemy king takes 2 damage.'),
    y('vanish', 'Vanish', 'Survives the first capture against her each battle and returns to your back row.'),
    y('encore', 'Encore', "Can move again after capturing a knight, bishop, rook or queen, once per battle. The second move can't give a new check."),
  ],
  k: [
    c('stout', 'Stout Heart', 'Maximum health goes up by 1, and he heals 1.', ['Maximum health is 2 higher, and he heals 1.', 'Maximum health is 4 higher, and he heals 2.']),
    c('lightfeet', 'Light Feet', 'Can move 2 squares, once per battle.', ['Can move 2 squares, twice per battle.', 'Can move 2 squares, 4 times per battle.']),
    c('brave', 'Brave Face', 'The first check against him each battle deals 1 less damage.', ['The first two checks against him each battle deal 1 less damage.', 'The first four checks against him each battle deal 1 less damage.']),
    c('rest', 'Good Rest', 'Heals 1 more after each underboss.', ['Heals 2 more after each underboss.', 'Heals 4 more after each underboss.']),
    c('nerves', 'Steady Nerves', 'The first sudden death hit each battle does him no damage.', ['The first two sudden death hits each battle do him no damage.', 'The first four sudden death hits each battle do him no damage.']),
    c('forward', 'Forward March', 'Your pawns next to him can move 2 squares.'),
    c('royalpurse', 'Royal Purse', 'Earns $1 after every won battle.', ['Earns $2 after every won battle.', 'Earns $3 after every won battle.']),
    r('handson', 'Hands-On', 'His own captures deal 1 damage to the enemy king.', ['His own captures deal 2 damage to the enemy king.', 'His own captures deal 3 damage to the enemy king.']),
    r('spoils', 'Spoils', 'Heals 1 the first time your side captures a knight, bishop, rook or queen each battle.', ['Heals 1 the first two times your side captures a knight, bishop, rook or queen each battle.', 'Heals 1 the first four times your side captures a knight, bishop, rook or queen each battle.']),
    r('shelter', 'Shelter', "Your pieces next to him can't be captured by pawns."),
    y('battlecry', 'Battle Cry', 'The first check you give while he has 3 health or less deals 2 extra damage, once per battle.'),
    y('escape', 'Narrow Escape', 'Can make one knight move to get out of check, once per battle.'),
  ],
};
/** How many copies of an upgrade a piece has. */
export const copies = (ups: readonly string[], id: string): number => ups.reduce((n, x) => n + (x === id ? 1 : 0), 0);
/** What an upgrade does with this many copies. */
export const upText = (id: string, n = 1): string => (n > 1 && UP[id]!.more?.[Math.min(n, MAX_COPIES) - 2]) || UP[id]!.text;
export const upName = (id: string, n = 1): string => UP[id]!.name + (n > 1 ? ` ×${n}` : '');
/** A piece's upgrades with copies counted together, in the order it got them. */
export const stacks = (ups: readonly string[]): [string, number][] => [...new Set(ups)].map((id) => [id, copies(ups, id)]);
/** Could this piece take one more of this upgrade? Says nothing about how much room it has. */
export const canLearn = (ups: readonly string[], x: Upgrade): boolean => copies(ups, x.id) < (x.more ? MAX_COPIES : 1);
export const RARITY: Record<Rarity, string> = { common: 'Common', rare: 'Rare', royal: 'Royal' };
export const UP: Readonly<Record<string, Upgrade>> = Object.fromEntries(Object.values(UPGRADES).flat().map((x) => [x.id, x]));

export const PIECE_NAME: Record<PT, string> = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' };
export const PIECE_NOTE: Record<PT, string> = {
  p: 'Cheap, stubborn, and a queen in waiting.',
  n: 'Jumps over everything and loves a crowd.',
  b: 'Sees a long way, and lights up the fog.',
  r: 'A slow starter that rules open lines.',
  q: 'Rare and late, and worth the wait.',
  k: 'If he falls, the run is over.',
};
