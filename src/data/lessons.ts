/** The short lesson for new players: health, checkmate, fog and sudden death. Basic chess isn't taught here. */
import type { PT } from '../engine/types';

export interface Lesson {
  title: string;
  /** Shown while playing. */
  say: string;
  /** Shown after winning. */
  done: string;
  hp: number;
  fog?: boolean;
  /** [piece, square] on a 6 by 6 board. */
  mine: readonly (readonly [PT, string])[];
  his: readonly (readonly [PT, string])[];
}
export const LESSONS: readonly Lesson[] = [
  {
    title: 'Every check hurts', hp: 2,
    say: 'Move your rook so it attacks his king. Every check takes 1 health.',
    done: 'His health ran out, so you won without a checkmate. Yours works the same way, and it stays with you from battle to battle.',
    mine: [['k', 'c1'], ['r', 'f1']], his: [['k', 'd6']],
  },
  {
    title: 'Checkmate still wins', hp: 9,
    say: 'He has too much health to wear down. But he is one move from checkmate. Find it.',
    done: 'Checkmate wins at once, however much health he has left. He can do the same to you.',
    mine: [['k', 'c1'], ['r', 'a5'], ['r', 'b1']], his: [['k', 'e6']],
  },
  {
    title: 'Fog', hp: 2, fog: true,
    say: 'Fog hides his half. Your pieces light up the squares they can reach. Find his king and check him.',
    done: 'Finding his king lifts the fog. One last thing: if 5 turns pass with no damage from a check, no capture and no pawn move, both kings lose 1 health every turn. So don’t wait around.',
    mine: [['k', 'e1'], ['r', 'c1'], ['p', 'e2']], his: [['k', 'b6'], ['p', 'e5']],
  },
];
