/** Underbosses, special bosses, character buffs and difficulties. */

export interface Underboss {
  id: string;
  name: string;
  card: string;
  fog: boolean;
  note: string;
  /** His one strong color. Never bright red. */
  color: string;
}
const ub = (id: string, name: string, card: string, fog: boolean, note: string, color: string): Underboss => ({ id, name, card, fog, note, color });
export const UNDERBOSSES: readonly Underboss[] = [
  ub('gatekeeper', 'The Gatekeeper', 'm25', false, 'A patient guard who shrugs off your first check.', '#c9952b'),
  ub('sergeant', 'The Sergeant', 'm44', false, 'His pawns are in your face from move one.', '#5f7a2e'),
  ub('horselord', 'The Horse Lord', 'm12', true, "Knights dug in where bishops can't touch them.", '#b06a2c'),
  ub('deacon', 'The Deacon', 'm11', true, 'Two bishops working the long lines out of the dark.', '#6b4a9c'),
  ub('mason', 'The Mason', 'm16', true, 'Builds walls of pawns that protect each other.', '#4f8a8b'),
  ub('avenger', 'The Avenger', 'm29', false, 'Take a piece and the next check really hurts.', '#d0762a'),
  ub('trapper', 'The Trapper', 'm43', true, 'Somewhere in the fog there is a mine.', '#3f8f56'),
  ub('pikeman', 'The Pikeman', 'm2', false, 'Even his smallest pieces hit hard.', '#3d6fae'),
  ub('tower', 'The Tower Captain', 'm13', false, 'Rooks that punish every empty column.', '#2f7fc0'),
  ub('runaway', 'The Runaway', 'm26', true, 'Always has one more way out.', '#c86d9a'),
  ub('squatter', 'The Squatter', 'm41', false, 'Takes the middle and dares you to move him.', '#8a6a1f'),
  ub('gambler', 'The Gambler', 'm30', false, 'Throws pieces away to hit you harder.', '#a3479b'),
];

export interface Boss {
  id: string;
  name: string;
  fog: boolean;
  trait: string;
  text: string;
  looks: string;
  tip: string;
  /** Main colors for his painted scene. */
  colors: readonly [string, string, string];
}
export const BOSSES: readonly Boss[] = [
  { id: 'blind', name: 'The Blind King', fog: true, trait: 'Listening', text: "If you move the same piece two turns in a row, it can't move on your next turn. Your king is never affected.", looks: 'Tall and thin, with his crown pulled down over his eyes.', tip: 'Keep switching which piece you move.', colors: ['#6d5bb0', '#d9b45a', '#2b2350'] },
  { id: 'tide', name: 'The Drowned King', fog: true, trait: 'High Tide', text: 'From turn 8, the two outside columns are flooded. Any piece that lands there misses its next turn, his included. Kings are safe.', looks: 'Green glass, dripping, with coral for a crown.', tip: 'Fight in the middle and strike before the tide.', colors: ['#1f8f86', '#f08a5d', '#0d3f56'] },
  { id: 'twins', name: 'The Twin Kings', fog: false, trait: 'Two Heads', text: 'Two kings share one health bar. Checking either one does damage, checking both at once deals 2, and checkmating either one wins.', looks: 'Two half-height kings, one black and one white, sharing a broken crown.', tip: 'Look for a check that hits both.', colors: ['#d8a437', '#3f63b5', '#efe3c4'] },
  { id: 'clockwork', name: 'The Clockwork King', fog: false, trait: 'Wound Up', text: "Every fifth turn he moves twice. The second move can't give check.", looks: 'Brass gears, a winding key in his back, and a ticking crown.', tip: 'Play safe on his fourth turn.', colors: ['#c48a2c', '#2f8c86', '#5a3417'] },
  { id: 'moth', name: 'The Moth King', fog: true, trait: 'Flutter', text: 'The first time he is checked, he takes the damage, then flies to a safe empty square on his back row.', looks: 'Folded gray wings for a robe and two feathery antennae for a crown.', tip: 'Find him early, with enough pieces ready to chase.', colors: ['#8d7bb8', '#f0c15c', '#3b3159'] },
  { id: 'beggar', name: 'The Beggar King', fog: false, trait: 'Nothing to Lose', text: 'His army is all pawns, and they promote two rows early. More of them may step in from the edge of the page.', looks: 'Patched wood, with a crown of bent spoons.', tip: 'Stop the pawns first and worry about him later.', colors: ['#7d8f3a', '#d9a441', '#5b3d22'] },
  { id: 'butcher', name: 'The Butcher King', fog: false, trait: 'Fresh Cuts', text: 'Each time he captures one of your pieces, your king takes 1 damage, up to 5 per battle.', looks: 'Wide, in dried-blood brown and black, with a cleaver for a crown.', tip: 'Protect everything and trade as little as you can.', colors: ['#5a2a22', '#c79a5b', '#1d1514'] },
  { id: 'winter', name: 'The Winter King', fog: true, trait: 'Deep Freeze', text: 'Every fourth turn he freezes one of your pieces for a turn. You see which one a turn ahead. Never your king.', looks: 'Carved from ice, cracked down one side.', tip: "Don't build a plan around a single piece.", colors: ['#6fb7dd', '#e9f4fb', '#27467d'] },
  { id: 'puppet', name: 'The Puppet King', fog: true, trait: 'Decoy', text: "Two kings hide in the fog and one is fake. Checking the fake does no damage and doesn't lift the fog, but it does destroy him.", looks: 'A painted king on strings, with a smile that is slightly too wide.', tip: 'Watch which one his army protects.', colors: ['#d9679b', '#3aa6a0', '#f2c14e'] },
  { id: 'mirror', name: 'The Last King', fog: true, trait: 'Mirror', text: 'He copies the last elite card you played this run. At half health, he brings back his two most valuable captured pieces.', looks: 'Your own king, in black, with a cracked crown.', tip: "Think about what you'd hate to have used against you.", colors: ['#3a4fa3', '#e6b84c', '#16132b'] },
];

/** What they say in the comic panels: before the fight, at half health, and when they fall. */
export interface Lines { hello: string; hurt: string; end: string }
const li = (hello: string, hurt: string, end: string): Lines => ({ hello, hurt, end });
export const LINES: Readonly<Record<string, Lines>> = {
  unknown: li('Closer. Come closer.', 'You can’t hit what you can’t see.', 'So. Now you know.'),
  dark: li('Burn it. Burn all of it.', 'Is that all?', 'There are more of us.'),
  gatekeeper: li('Nobody gets through.', 'The gate still stands.', 'It’s open. Go.'),
  sergeant: li('Front line, forward!', 'Hold the line!', 'Company, dismissed.'),
  horselord: li('Hear the hooves?', 'Ride them down!', 'Look after my horses.'),
  deacon: li('Kneel, or fall.', 'Blasphemy!', 'Say a word for me.'),
  mason: li('I’ll bury you in brick.', 'Walls can be rebuilt.', 'Good stone. Bad luck.'),
  avenger: li('For every one you took.', 'Now I’m angry.', 'It never brought them back.'),
  trapper: li('Watch your step.', 'You missed one.', 'Caught in my own snare.'),
  pikeman: li('Mind the sharp end.', 'I’ve had worse.', 'You had the longer reach.'),
  tower: li('I own these streets.', 'The tower holds!', 'Timber.'),
  runaway: li('Catch me first.', 'Not that way!', 'No more doors.'),
  squatter: li('This is my spot.', 'I’m not moving.', 'Fine. Keep it.'),
  gambler: li('Double or nothing.', 'All in!', 'The house wins.'),
  blind: li('I hear your heart.', 'Louder. Hit me louder.', 'At last. Silence.'),
  tide: li('The water is rising.', 'You can’t stab the sea.', 'Back to the deep.'),
  twins: li('Which of us first?', 'You hurt my brother!', 'Together, then.'),
  clockwork: li('Tick. Tock. Dead.', 'A gear slipped.', 'Tick. Tick. Ti…'),
  moth: li('Your light looks warm.', 'The dark is mine!', 'Dust. Only dust.'),
  beggar: li('Spare a crown?', 'I’ve lost more than this.', 'Nothing left to take.'),
  butcher: li('Fresh meat.', 'Cut deeper, boy.', 'The knife slipped.'),
  winter: li('Feel that? It’s your blood freezing.', 'I don’t bleed. I crack.', 'Spring. Damn it.'),
  puppet: li('Who pulls your strings?', 'You cut a string!', 'Curtain.'),
  mirror: li('I was you, once.', 'You fight like I did.', 'Now you wear it.'),
};

export interface Buff {
  id: string;
  name: string;
  text: string;
}
const bf = (n: number, name: string, text: string): Buff => ({ id: 'b' + n, name, text });
export const BUFFS: readonly Buff[] = [
  bf(1, 'Burning Pawns', 'Any piece that captures one of your pawns burns up after its next move, except a king.'),
  bf(2, 'Frozen Knights', "An enemy piece attacked by your knight can't move two turns in a row."),
  bf(3, 'Storm Bishops', "Your bishops' first check each battle deals double damage."),
  bf(4, 'Iron Rooks', "Your rooks can't be captured until they have moved."),
  bf(5, 'Shadow Queen', 'Any queen you field is hidden from the enemy until she moves.'),
  bf(6, 'Giant King', 'Your king has 3 more maximum health.'),
  bf(7, "Healer's Touch", 'Heal 1 health after every win.'),
  bf(8, 'Deep Pockets', 'Start the run with $15.'),
  bf(9, 'Golden Crown', 'Earn $2 extra for every win.'),
  bf(10, 'Merchant Prince', 'Everything in the shop costs $1 less.'),
  bf(11, 'Collector', 'Hold up to 3 more cards.'),
  bf(12, 'Showman', 'Have up to 6 cards active at once.'),
  bf(13, 'Recruiter', 'One free pawn in every shop.'),
  bf(14, 'Veteran Army', 'At the start of each run, 2 of your pieces learn a random upgrade.'),
  bf(15, 'Quick Learner', 'Choose from 5 upgrades after a win instead of 3.'),
  bf(16, 'Lantern Bearer', 'Fog covers one row less.'),
  bf(17, 'Bloodhound', 'In fog, you are told which side of the board the king is on.'),
  bf(18, 'First Strike', 'Your first check each battle deals 1 extra damage.'),
  bf(19, 'Last Stand', 'At 3 health or less, your checks deal double damage.'),
  bf(20, 'Unbreakable', 'Once per run, survive losing your last health with 1 left.'),
  bf(21, 'Marching Band', 'Your pawns can always move 2 squares while in your half.'),
  bf(22, 'Open Gates', 'You can castle at any time, even through check.'),
  bf(23, 'Trophy Hunter', 'Underbosses give you a choice of 3 pieces.'),
  bf(24, 'Card Shark', 'Start the run with 2 random medium cards.'),
  bf(25, 'Royal Blood', 'Your king can move like a knight, once per battle.'),
];
export const BUFF: Readonly<Record<string, Buff>> = Object.fromEntries(BUFFS.map((x) => [x.id, x]));

export interface Difficulty {
  name: string;
  text: string;
}
export const DIFFICULTIES: readonly Difficulty[] = [
  { name: 'Squire', text: 'The enemy makes more mistakes. If you lose, you start the same run again with what you brought into it.' },
  { name: 'King', text: 'The real game. Lose once and you go back to the first run. Only here can you win the gold crown.' },
];
