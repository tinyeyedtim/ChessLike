import type { PT } from '../engine/types';

/** Upgrades by piece. A piece can hold up to MAX_UPS of them. */
export const MAX_UPS = 3;
export interface Upgrade {
  id: string;
  name: string;
  text: string;
}
const u = (id: string, name: string, text: string): Upgrade => ({ id, name, text });

export const UPGRADES: Record<PT, Upgrade[]> = {
  p: [
    u('quickfeet', 'Quick Feet', 'Can move 2 squares on its first two moves.'),
    u('spear', 'Sharp Spear', 'Its checks deal 1 extra damage.'),
    u('stoneskin', 'Stone Skin', 'Survives the first capture against it each battle, and the attacker bounces back.'),
    u('wide', 'Wide Reach', 'Can move one square sideways, once per battle.'),
    u('ambitious', 'Ambitious', 'Promotes one row early.'),
    u('martyr', 'Martyr', 'When it is captured, your king heals 1.'),
  ],
  n: [
    u('djump', 'Double Jump', 'Can jump twice in one turn, once per battle.'),
    u('longlegs', 'Long Legs', 'Can also jump 3 squares by 1.'),
    u('hooves', 'Heavy Hooves', 'Its checks deal 1 extra damage.'),
    u('slippery', 'Slippery', "Can't be captured on the turn after it captures."),
    u('steady', 'Steady Step', 'Can also move one square in a straight line.'),
    u('forkh', 'Fork Hunter', 'After it attacks two or more pieces at once, its next check deals 1 extra damage.'),
  ],
  b: [
    u('heart', 'Change of Heart', 'Can step one square sideways to switch color.'),
    u('gaze', 'Piercing Gaze', 'Sees through the first piece in its path in the fog.'),
    u('sniper', 'Sniper', 'Checks from 4 or more squares away deal 1 extra damage.'),
    u('slip', 'Slip Past', 'Can pass through one of your own pawns.'),
    u('blessing', 'Blessing', 'Your king heals 1 the first time it gives check each battle.'),
    u('guardian', 'Guardian', "Your pieces next to it can't be captured by pawns."),
  ],
  r: [
    u('ram', 'Battering Ram', 'Its checks deal 1 extra damage.'),
    u('sidedoor', 'Side Door', 'Can also step one square diagonally.'),
    u('watch', 'Watchtower', 'Sees its whole column in the fog, whatever is in the way.'),
    u('escort', 'Royal Escort', 'Your king can castle with it even if it has moved.'),
    u('walls', 'Strong Walls', "Can't be captured by knights."),
    u('breakthrough', 'Breakthrough', 'Can move again after capturing a pawn, once per battle.'),
  ],
  q: [
    u('fury', 'Fury', 'Her checks deal 1 extra damage.'),
    u('dancer', 'Dancer', 'Can make one knight move per battle.'),
    u('regal', 'Regal Presence', "Enemy pawns next to her can't move."),
    u('vanish', 'Vanish', 'Survives the first capture against her each battle and returns to your back row.'),
    u('commander', 'Commander', 'Your other pieces deal 1 extra damage with their checks while she is on the board.'),
  ],
  k: [
    u('stout', 'Stout Heart', 'Maximum health goes up by 1, and he heals 1.'),
    u('lightfeet', 'Light Feet', 'Can move 2 squares, once per battle.'),
    u('brave', 'Brave Face', 'The first check against him each battle deals 1 less damage.'),
    u('handson', 'Hands-On', 'His own captures deal 1 damage to the enemy king.'),
    u('rest', 'Good Rest', 'Heals 1 more after each special boss.'),
  ],
};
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
