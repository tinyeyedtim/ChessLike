/**
 * All 150 cards, and 3 legendary ones. Change names, wording, how long they last and what they need here.
 * What each one does is in src/engine (battle effects) and src/run (money, health and shop effects).
 *
 * last: number of battles, 'run' for the whole run, 'use' for one use.
 * boss: may bosses and underbosses (or later normal enemies, for easy cards) have it?
 * need: pieces you must own for it to do anything. The shop won't offer it otherwise.
 * kind 'now': happens at once and never takes a slot.
 * pick: what the player chooses during setup.
 */
export type Tier = 'easy' | 'medium' | 'elite' | 'legendary';
export type CardType = 'Pawn' | 'Pieces' | 'Money' | 'Health' | 'Damage' | 'Trick' | 'Board' | 'Defense' | 'King' | 'Movement' | 'Capture';
export interface Card {
  id: string;
  tier: Tier;
  name: string;
  type: CardType;
  text: string;
  last: number | 'run' | 'use';
  boss: boolean;
  need?: string;
  kind?: 'now';
  pick?: 'pawn' | 'square' | 'mine' | 'first';
  /** The numbers this card uses, where they are likely to change. */
  n?: number;
}
type Opt = Partial<Pick<Card, 'need' | 'kind' | 'pick' | 'n'>>;

const list: Card[] = [];
let tier: Tier = 'easy';
let prefix = 'e';
let i = 0;
const c = (name: string, type: CardType, text: string, last: Card['last'], boss: 0 | 1, o: Opt = {}): void => {
  i++;
  list.push({ id: prefix + i, tier, name, type, text, last, boss: boss === 1, ...o });
};

// ---------------------------------------------------------------- Easy
c('Rookie Mistake', 'Pawn', 'Each of your pawns can move one square backward, once per battle.', 'run', 1, { need: 'p' });
c('Spare Pawn', 'Pieces', 'Add one pawn.', 1, 1);
c('Two for One', 'Pieces', 'One of your knights sits out. You field 2 extra pawns.', 1, 1, { need: 'n' });
c('Holy Trade', 'Pieces', 'One of your bishops sits out. You field 2 extra pawns.', 1, 1, { need: 'b' });
c('Pawn Shop', 'Money', 'Sell one of your pawns for $9.', 'use', 0, { need: 'pp', kind: 'now', n: 9 });
c('Hand-Me-Down', 'Money', 'Sell another card you hold for its full price, plus $2.', 'use', 0, { need: 'card', kind: 'now', n: 2 });
c('Healing Prayer', 'Health', 'Your king heals 1 the next time one of your bishops gives check.', 'use', 0, { need: 'b' });
c('Bandage', 'Health', 'Heal 1 health after each of your next 2 wins.', 2, 0, { n: 1 });
c('Pep Talk', 'Damage', 'Your first check this battle deals 1 extra damage.', 1, 1);
c('Sharp Hooves', 'Damage', 'Your first knight check each battle deals 1 extra damage.', 3, 1, { need: 'n' });
c('Sharp Mitre', 'Damage', 'Your first bishop check each battle deals 1 extra damage.', 3, 1, { need: 'b' });
c('Sharp Tower', 'Damage', 'Your first rook check each battle deals 1 extra damage.', 3, 1, { need: 'r' });
c('Sharp Pawn', 'Damage', 'Your first pawn check each battle deals 1 extra damage.', 3, 1, { need: 'p' });
c('Head Start', 'Pawn', 'One of your pawns may start one row further up.', 1, 1, { need: 'p' });
c('First Move', 'Trick', 'You choose who moves first.', 1, 0, { pick: 'first' });
c('Sleepy Pawns', 'Trick', "Enemy pawns can't move 2 squares on their first move.", 1, 1);
c('Wet Paint', 'Board', 'Pick one square. No enemy can land there for their first 3 turns.', 1, 1, { pick: 'square' });
c('Early Bird', 'Money', 'Earn $8 if you win in under 15 moves.', 1, 0, { n: 8 });
c('Tip Jar', 'Money', 'Earn $2 extra for each win.', 3, 0, { n: 2 });
c('Loose Change', 'Money', 'When you win, earn $2 for each pawn still on the board, up to $8.', 1, 0, { need: 'p', n: 2 });
c('Coupon', 'Money', 'Your next shop purchase costs $7 less.', 'use', 0, { kind: 'now', n: 7 });
c('Window Shopping', 'Money', 'Refresh the shop 3 times for free.', 'use', 0, { kind: 'now', n: 3 });
c('Lucky Dip', 'Trick', 'Get a random Easy or Medium card.', 'use', 0, { kind: 'now' });
c('Name Your Pawn', 'Pawn', 'Choose one pawn. If it is still on the board when you win, earn $8.', 1, 0, { need: 'p', pick: 'pawn', n: 8 });
c('Brave Pawn', 'Pawn', "Choose one pawn. It can't be captured on the enemy's first 5 turns.", 1, 1, { need: 'p', pick: 'pawn' });
c('Bodyguard', 'Defense', 'When your king is in check, a pawn next to him can move one square sideways to block, once.', 1, 1, { need: 'p' });
c('Nervous King', 'King', 'If your king is in check, he can move 2 squares to escape, once.', 1, 1);
c('Padded Crown', 'King', 'The next check against you deals 1 less damage.', 'use', 1);
c('Tucked In', 'King', 'Your king and a rook start already castled in a corner, and the first damage against him is blocked.', 1, 1, { need: 'r' });
c('Swap Seats', 'Board', 'Swap two of your pieces during the battle, once. Not your king. It uses your turn.', 1, 1);
c('Edge Knight', 'Defense', "Your knights on the edge of the board can't be captured by pawns.", 2, 1, { need: 'n' });
c('Pony Step', 'Movement', 'One of your knights can move one square in a straight line, once per battle.', 2, 1, { need: 'n' });
c('Side Chapel', 'Movement', 'One of your bishops can step one square forward or back, once per battle.', 2, 1, { need: 'b' });
c('Loose Brick', 'Movement', 'One of your rooks can step one square diagonally, once per battle.', 2, 1, { need: 'r' });
c('Long Stride', 'Pawn', 'One of your pawns can move 3 squares on its first move.', 1, 1, { need: 'p' });
c('Diagonal Dash', 'Pawn', 'One of your pawns can move diagonally forward without capturing, once per battle.', 2, 1, { need: 'p' });
c('Pawn Buddies', 'Defense', "Two of your pawns side by side can't be captured by the enemy king.", 3, 1, { need: 'pp' });
c('Rear Guard', 'Defense', "Pieces on your back row can't be captured on the enemy's first 3 turns.", 1, 1);
c('Slow Start', 'Trick', "The enemy queen can't move for their first 4 turns.", 1, 1, { need: 'late' });
c('Stubborn Mule', 'Trick', "One enemy knight can't move for their first 4 turns.", 1, 1);
c('Closed Church', 'Trick', "One enemy bishop can't move for their first 4 turns.", 1, 1);
c('Jammed Gate', 'Trick', "The enemy can't castle.", 1, 1);
c('Peek', 'Trick', "See the enemy's army during setup.", 1, 0);
c('Hint', 'Trick', 'The game suggests one good move, once.', 'use', 0);
c('Butterfingers', 'Trick', 'Take back your last move, once.', 'use', 0);
c('Participation Trophy', 'Money', 'Earn $7 for the next piece you lose for good.', 'use', 0, { kind: 'now', n: 7 });
c('Knight School', 'Money', 'Your next knight in the shop costs $7 less.', 'use', 0, { kind: 'now', n: 7 });
c('Sunday Service', 'Money', 'Your next bishop in the shop costs $7 less.', 'use', 0, { kind: 'now', n: 7 });
c('Consolation Prize', 'Health', 'Heal 1 health when you lose a knight, bishop, rook or queen, once per battle.', 2, 1, { need: 'o' });
c('Small Promotion', 'Pawn', 'Your next pawn to promote also heals 1 health.', 'use', 1, { need: 'p' });

// ---------------------------------------------------------------- Medium
tier = 'medium';
prefix = 'm';
i = 0;
c('Double Pawns', 'Pieces', 'Double your pawns and keep the rest of your army.', 1, 1, { need: 'p' });
c('Heavy Pawns', 'Damage', 'Your pawn checks deal double damage.', 3, 1, { need: 'p' });
c('Close Quarters', 'Damage', 'Your captures next to the enemy king deal 1 damage to him.', 'run', 1);
c('Fog of War', 'Board', "The enemy can't see your pieces on your half of the board until one of theirs could reach them, or they find your king.", 2, 1);
c('Extra Knight', 'Pieces', 'Field one more knight than you own.', 2, 1);
c('Extra Bishop', 'Pieces', 'Field one more bishop than you own.', 2, 1);
c('Borrowed Rook', 'Pieces', 'Field one more rook than you own.', 1, 1);
c('Trade Up', 'Pieces', 'Give up 2 pawns for a knight or a bishop. You must still have enough pawns left.', 'use', 0, { need: 'pp', kind: 'now' });
c('Tower Trade', 'Pieces', 'Give up a knight and a bishop for a rook.', 'use', 0, { need: 'nb', kind: 'now' });
c('Horse Trader', 'Pieces', 'Turn all your bishops into knights, or all your knights into bishops, up to 6 knights or 4 bishops. Each keeps its number of upgrades, picked again at random.', 'use', 0, { need: 'minor', kind: 'now' });
c('Bishop Pair', 'Damage', 'While you have two bishops on the board, your bishop checks deal 1 extra damage.', 'run', 1, { need: 'bb' });
c('Knight Outpost', 'Defense', "Your knights protected by a pawn can't be captured by bishops.", 'run', 1, { need: 'n' });
c('Open File', 'Damage', 'Your rook checks up or down a column with no pawns deal 1 extra damage.', 'run', 1, { need: 'r' });
c('Seventh Heaven', 'Damage', "A check from your rook on the enemy's second row deals double damage.", 'run', 1, { need: 'r' });
c('Long Diagonal', 'Damage', 'Your bishop checks along a corner-to-corner diagonal deal 1 extra damage.', 'run', 1, { need: 'b' });
c('Pawn Chain', 'Defense', "Your pawns protected by another pawn can't be captured by knights.", 3, 1, { need: 'pp' });
c('Sidestep', 'Pawn', 'Each of your pawns can move one square sideways, once per battle.', 3, 1, { need: 'p' });
c('Marching Orders', 'Pawn', 'Move two different pawns in one turn, once per battle.', 'run', 1, { need: 'pp' });
c('Straight Shooter', 'Pawn', 'Your pawns can also capture straight ahead.', 2, 1, { need: 'p' });
c('En Passant Plus', 'Pawn', 'If an enemy piece moves right next to your pawn, that pawn can capture it on the next turn by moving diagonally behind it.', 'run', 1, { need: 'p' });
c('Second Wind', 'Pawn', 'Your pawns can move 2 squares from any row in your half.', 3, 1, { need: 'p' });
c('Quick Castle', 'King', 'You can castle even if your king or rook has already moved.', 'run', 1, { need: 'r' });
c('Castle Through Fire', 'King', 'You can castle out of or through check.', 'run', 1, { need: 'r' });
c('Panic Room', 'King', 'Castling heals 2 health.', 'run', 1, { need: 'r' });
c('Thick Crown', 'King', 'The first check against you each battle deals no damage.', 'run', 1);
c('Escape Route', 'King', 'Once per battle, your king can jump over one of your own pieces.', 'run', 1);
c('Body Double', 'King', "Swap your king with one of your pawns, once per battle, if he isn't in check. It uses your turn.", 'run', 1, { need: 'p' });
c('Counterpunch', 'Damage', 'If you block a check by moving a piece in the way, the enemy king takes 1 damage.', 'run', 1);
c('Revenge', 'Damage', 'After you lose a piece, your next check deals 2 extra damage.', 'run', 1);
c('Sacrifice Play', 'Damage', 'Losing a knight, bishop, rook or queen makes your next check deal double damage.', 3, 1, { need: 'o' });
c('Field Medic', 'Health', 'Heal 1 health each time you win without losing a piece.', 'run', 0, { n: 1 });
c('Royal Feast', 'Health', 'Heal 3 health after each underboss.', 'run', 0, { n: 3 });
c('Triage', 'Health', 'Your med kits heal 1 extra health.', 'run', 0, { n: 1 });
c('Tougher King', 'Health', "Raise your king's maximum health by 3.", 'run', 0, { n: 3 });
c('Loan Shark', 'Money', 'Get $30 now. Pay back $4 after each of your next 4 wins.', 'use', 0, { kind: 'now', n: 30 });
c('Bounty Hunter', 'Money', 'Earn $2 for each knight, bishop, rook or queen you capture.', 3, 0, { n: 2 });
c('Savings Account', 'Money', 'Earn $1 for every $5 you hold after a battle, up to $5.', 'run', 0, { n: 5 });
c('Bulk Buyer', 'Money', 'Pieces cost $3 less in the shop.', 'run', 0, { n: 3 });
c('Extra Shelf', 'Money', 'The shop shows one more card.', 'run', 0);
c('Quicksand', 'Board', 'Pick one square. The first enemy piece to land there is stuck for 2 turns. Kings are safe.', 3, 1, { pick: 'square' });
c('Center Stage', 'Damage', 'While you hold 2 of the 4 center squares, your checks deal 1 extra damage.', 'run', 1);
c('Roadblock', 'Board', 'Place a wall on one empty square that no piece can enter.', 3, 1, { pick: 'square' });
c('Minefield', 'Board', 'Hide a mine on your half. The first enemy pawn to land on it is removed.', 3, 1, { pick: 'mine' });
c('Forward Camp', 'Board', 'Your pawns start one row further up.', 3, 1, { need: 'p' });
c('Scout Report', 'Trick', "See the enemy's army and modifiers during setup.", 'run', 0);
c('Free Setup', 'Board', 'Place any piece on any of your first three rows during setup.', 'run', 1);
c('Take It Back', 'Trick', 'Take back your last move, once per battle.', 3, 0);
c('Mind Reader', 'Trick', 'See which piece the enemy would like to move next.', 3, 0);
c('Skewer', 'Damage', 'When your check forces the king to move and you capture the piece behind him, deal 2 damage.', 'run', 1, { need: 'line' });
c('Rook Lift', 'Movement', "Each of your rooks can move once per battle as if your own pawns weren't there.", 3, 1, { need: 'r' });

// ---------------------------------------------------------------- Elite
tier = 'elite';
prefix = 'x';
i = 0;
c('Castle Anywhere', 'King', 'Your king can swap places with any of your rooks, once per battle. It uses your turn.', 'run', 1, { need: 'r' });
c('Chain Capture', 'Capture', 'When a pawn captures a piece, that pawn can move again right away. Once per turn.', 'run', 1, { need: 'p' });
c('Bishop Trio', 'Pieces', 'Field 3 bishops, even if you own fewer.', 3, 1);
c('Cavalry Charge', 'Pieces', 'Field 3 knights, even if you own fewer.', 3, 1);
c('Pawn Storm', 'Pieces', 'Double your pawns, but every other piece except the king sits out.', 3, 1, { need: 'pp' });
c('Bloodlust', 'Damage', 'Each capture you make deals 1 damage to the enemy king, up to 4 per battle.', 'run', 1);
c('Crown for Hire', 'Pieces', "Field a queen, even if you don't own one.", 1, 1);
c('Early Coronation', 'Pawn', 'Your pawns promote one row early.', 'run', 1, { need: 'p' });
c('Knightmare', 'Movement', 'Each of your knights can make two jumps in one turn, once per battle.', 'run', 1, { need: 'n' });
c('Phantom Rook', 'Movement', 'Your rooks can pass through one of your own pieces.', 'run', 1, { need: 'r' });
c('Ghost Bishop', 'Movement', 'Your bishops can pass through one of your own pieces.', 'run', 1, { need: 'b' });
c('Second Life', 'King', 'The first time you are checkmated, your king moves to a safe square with 1 health left.', 'use', 0);
c('Double Trouble', 'Damage', 'A double check deals triple damage.', 'run', 1, { need: 'o' });
c('Royal Guard', 'King', 'While 2 or more of your pieces stand next to your king, checks against him deal no damage.', 'run', 1);
c('Archbishop', 'Movement', 'One of your bishops can also move like a knight.', 'run', 1, { need: 'b' });
c('Chancellor', 'Movement', 'One of your rooks can also move like a knight.', 'run', 1, { need: 'r' });
c('Warrior King', 'King', 'Your king can move up to 2 squares in a straight line, but never through or into check.', 'run', 1);
c('Tempo Thief', 'Trick', "Take two turns in a row, once per battle. The second can't give check.", 'run', 1);
c('Turncoat', 'Trick', 'The first enemy pawn you capture each battle comes back as your pawn on your back row.', 'run', 1);
c('Back From the Dead', 'Pieces', 'Bring back your strongest captured piece near your back row, once per battle. It uses your turn.', 'run', 1, { need: 'any' });
c('Smothered Mate', 'Damage', 'Your knight checks deal double damage if the enemy king has 2 or fewer squares to move to.', 'run', 1, { need: 'n' });
c('Long Range', 'Damage', 'Checks from 5 or more squares away deal 2 extra damage.', 'run', 1, { need: 'line' });
c('Discovered Fury', 'Damage', 'A discovered check deals double damage.', 'run', 1, { need: 'line' });
c('Underdog', 'Damage', 'While you have fewer pieces than the enemy, your checks deal 1 extra damage.', 'run', 0);
c("Queen's Gambit", 'Damage', 'Give up your queen for the battle to deal 5 damage to the enemy king. It uses your turn, and she counts as captured.', 'use', 0, { need: 'q' });
c('Twin Queens', 'Pieces', 'If you own a queen, field a second one.', 2, 1, { need: 'q' });
c('Iron Wall', 'Defense', "Your pawns can't be captured by pawns.", 3, 1, { need: 'p' });
c('Hydra', 'Pawn', 'When one of your pawns is captured, it returns to its starting square if that is empty. Twice per battle.', 'run', 1, { need: 'p' });
c('Zugzwang', 'Trick', 'Once per battle, choose an enemy piece. They must move it next turn if it has a legal move.', 'run', 1);
c('Pinned Down', 'Trick', 'Pinning a piece to the enemy king takes 1 health off him each turn it stays pinned, up to 4 per battle.', 'run', 1, { need: 'line' });
c('Poisoned Pawn', 'Trick', 'Any piece that captures one of your pawns is removed too, except a king.', 3, 1, { need: 'p' });
c('Fork Master', 'Trick', 'When your knight moves and attacks two or more pieces, the most valuable one is frozen next turn. Kings are safe.', 'run', 1, { need: 'n' });
c('Royal Fork', 'Damage', 'A check that also attacks the enemy queen deals 3 extra damage.', 'run', 1, { need: 'late' });
c('Heavy Artillery', 'Damage', 'A check along a row or column with two rooks, or a rook and queen, lined up on it deals double damage.', 'run', 1, { need: 'rr' });
c('Battery', 'Damage', 'A check along a diagonal with your bishop and queen lined up on it deals double damage.', 'run', 1, { need: 'bq' });
c('Vampire Queen', 'Health', 'Your king heals 1 each time your queen captures.', 'run', 1, { need: 'q' });
c('Passed and Dangerous', 'Pawn', 'Your passed pawns can move 2 squares every turn.', 'run', 1, { need: 'p' });
c('All Hands', 'Pawn', 'A pawn that promotes can move again at once.', 'run', 1, { need: 'p' });
c('Rally the Troops', 'Pieces', 'When the enemy king drops below half health, every piece you lost comes back, as far as there is room.', 'use', 1, { need: 'any' });
c('Checkmate Bounty', 'Money', 'Winning by checkmate pays double.', 'run', 0);
c('Copycat', 'Trick', 'Copies the last lasting card you bought or won.', 'run', 0, { need: 'copy' });
c('Boss Trophy', 'Trick', 'When you beat the next underboss, this turns into one of his modifiers for the rest of the run.', 'run', 0);
c('Color Blind', 'Movement', 'Your bishops can step one square sideways to change color.', 'run', 1, { need: 'b' });
c('Deep Strike', 'Board', "Place one knight or bishop on any square in your half before the battle starts, as long as it doesn't give check.", 'run', 1, { need: 'minor' });
c('Shield Bearer', 'Defense', 'Your most valuable piece survives the first capture against it each battle, and the attacker bounces back.', 'run', 1, { need: 'any' });
c('Perpetual Pressure', 'Damage', 'Each check in a row deals 1 more damage than the last.', 'run', 1);
c('Freeze the Clock', 'Trick', 'The enemy skips a turn, once per battle, unless they are in check.', 'run', 1);
c('Royal Marriage', 'King', 'While your king and queen are next to each other, neither can be captured or put in check. Lasts up to 5 turns per battle.', 2, 1, { need: 'q' });
c('Minor Uprising', 'Damage', 'Your knight and bishop checks deal double damage.', 3, 1, { need: 'minor' });
c('Full House', 'Damage', 'If you start a battle with at least one of every piece, all your checks deal 1 extra damage.', 'run', 0, { need: 'pnbrq' });

// ---------------------------------------------------------------- Legendary. Very rare, never in shops, never for enemies.
tier = 'legendary';
prefix = 'l';
i = 0;
c('Sister Queens', 'Pieces', 'Two queens join you for the rest of this run. They take no room in your army. If one is captured, she is gone for good.', 'use', 0, { kind: 'now' });
c('Living Wall', 'Pawn', 'In every battle, pawns fill all the empty squares around your king at the start.', 'run', 0);
c('Second Dawn', 'King', 'The next time you would lose a battle, your king rises with full health and fights it again.', 'use', 0);

export const CARDS: readonly Card[] = list;
export const CARD: Readonly<Record<string, Card>> = Object.fromEntries(list.map((x) => [x.id, x]));
export const PRICE: Record<Tier, number> = { easy: 5, medium: 10, elite: 15, legendary: 30 };

/** Cards that work especially well together. They glow when seen side by side. */
export const COMBOS: readonly (readonly [string, string])[] = [
  ['m1', 'm2'], ['m1', 'x2'], ['m1', 'x8'], ['m1', 'e20'], ['m2', 'e13'], ['m2', 'm19'], ['m2', 'x5'], ['x5', 'x8'], ['x5', 'x28'],
  ['x5', 'x31'], ['x8', 'x37'], ['x8', 'x38'], ['x37', 'x38'], ['x2', 'x8'], ['e50', 'x8'], ['m44', 'x8'], ['m44', 'x37'],
  ['m11', 'x3'], ['m11', 'm6'], ['m15', 'm11'], ['e11', 'x49'], ['e10', 'x49'], ['x3', 'x49'], ['x4', 'x49'], ['x9', 'x21'],
  ['x4', 'x9'], ['x4', 'x32'], ['x15', 'x22'], ['x43', 'x3'], ['x11', 'x22'], ['x11', 'x35'], ['x10', 'x34'], ['x10', 'x16'],
  ['m13', 'm14'], ['m13', 'x22'], ['m14', 'x34'], ['m7', 'x34'], ['m22', 'm24'], ['m23', 'm24'], ['m22', 'm23'], ['m29', 'm30'],
  ['m30', 'x25'], ['m29', 'x31'], ['m30', 'x20'], ['x13', 'x23'], ['x18', 'x47'], ['x46', 'x22'], ['x26', 'x36'], ['x7', 'x36'],
  ['x26', 'x48'], ['x35', 'x26'], ['m3', 'x6'], ['m36', 'x6'], ['m37', 'm35'], ['m33', 'm34'], ['x24', 'x31'], ['x45', 'x7'],
  ['x30', 'x11'], ['x33', 'x4'], ['x1', 'm22'], ['x14', 'x12'], ['m41', 'x46'], ['x40', 'x21'], ['m38', 'm37'], ['m40', 'x29'],
];
