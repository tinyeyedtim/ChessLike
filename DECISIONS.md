# Decisions

This file beats every other file. Newest decisions win over older ones. Add new ones at the bottom with a date and reason.

Order if files disagree: DECISIONS.md, PLAN.md, `S:\Chesslike\PROMPT.md`, other design files. The PROMPT.md inside the design folder is ignored.

Everything down to "Decisions made while building" was decided by the owner, or recommended by Claude and approved by the owner, on 2026-12-22.

## Platform

- A **2D website game**, replacing Godot, Windows and 3D. TypeScript with PixiJS or similar, unless there is a strong reason not to. Keep it easy to package for Steam and phone app stores later.
- 60 frames a second on an ordinary laptop and a recent phone. Low effects setting. Enemy AI runs in the background so the game never freezes.
- Current Chrome, Edge, Firefox and Safari, on computers, tablets and phones. Mouse, keyboard and touch. English only. No controller for now.
- Real phone layouts for portrait and landscape. Tap a piece, tap a square to move, hold a card or piece to read it. Zoom for bigger boards.
- Can be added to the home screen with its own icon, and opened full screen.
- **Offline:** the first screen loads fast, then the rest downloads quietly in the background, with a small "Ready to play offline" note. Ask first on mobile data where the browser can tell us (iPhones generally can't). Boss art and music load when needed if not yet downloaded. Reason: fits both fast loading and offline play.
- Opens with a closed book saying "Tap to open". That tap starts the menu music, because browsers block sound before it.
- Automatic saving in the browser, plus download and load of a backup save file.
- Finish with a build ready to upload, a simple way to open it on the owner's computer, and steps to test on a phone over home Wi-Fi. **Do not put it online.**
- **The owner needs both a computer test and a phone test**, each easy to start and with a short plain checklist. Work until complete or until the owner must test.

## Look

- A medieval illuminated manuscript that comes **alive**: parchment, ink, gold leaf, odd creatures in the margins. Alive means kings breathe and blink, cloaks and banners move, candles flicker, margin creatures react. It should look like ink and paint, not a photo. Never dull or lifeless.
- 2D with depth: hand-painted-looking ink cutouts in classic chess shapes, soft shadows, candlelight. Pieces lift, tilt and land with weight. Readable at a glance even on 12 by 12. Player and enemy differ by light and dark, not only color.
- **Normal battles are grayscale but full of detail:** a real-feeling page and desk, with ink spots, jars, quills, swords, stains and more to look at. "Details, details, details." A little more color comes in as the run goes on.
- **Bright red is only for checks, damage and health.** Blood stains are therefore dark, dried and near-gray.
- **Underbosses** each bring one strong color. **Special bosses** get a vibrant, richly painted scene.
- **With fog:** fogged squares look like unpainted page, with a torn paper edge and faint sketch lines. The scene stays unpainted until the king is found; then color floods the board and he pops up out of the page.
- **Without fog:** the color is on the board from the start, shown off like a magical painting coming to life.
- **Both the scene and the pieces gain color** (robes, trim, gold). Light side stays light, dark side stays dark.
- Shop in five stages: after battles 2-4 a blanket with one candle, 6-10 a wooden cart, 12-14 a market tent with lanterns, 16-20 a rich merchant's hall, 22-24 a royal treasury. The same merchant runs it and gets richer. He is dry, greedy and secretly fond of the player, and speaks in short lines.
- Easy cards are plain ink, medium cards have color, elite cards have gold leaf. Upgrades show on the piece.
- The owner's pictures are for mood, color and lighting only. Armored figures only for boss kings. The Butcher King is dark dried-blood brown and black. Leafy and space scenes are for bosses.
- **Art method:** ink-style artwork drawn in code, plus textures, lighting and museum scans marked CC0 or public domain **by the museum itself**. Each picture gets its own file so an artist can replace it. Reason: Claude cannot paint or generate pictures.

## Music

- **Use the owner's own tracks.** They are not selling the game. This replaces the earlier plan to swap unconfirmed tracks.
- Performer, source and license are unknown for all of them. Say so in CREDITS.md. **Check them before the site goes public, or onto Steam or app stores, even for free.** Keep music in its own folder so it is easy to swap.
- Skip the 432 Hz Moonlight Sonata. Add more Goldberg variations from an openly licensed recording. Make the two short victory sounds.
- Keep the music cues from PROMPT.md.

## Answers to questions

- Name: "Chesslike" for now, easy to change.
- Audience: casual players who know the rules. Early enemies make mistakes, late ones play solidly.
- Difficulty target: an experienced player finishes about 1 in 6 Normal runs.
- After a won run, up to $10 carries over. Kept pieces and the king keep their upgrades.
- An active card can be removed during setup to free a slot, but is gone for good. Instant cards use no slot.
- The enemy's army is hidden during setup unless a card shows it. Underboss modifiers are shown.
- Enemy pieces have no upgrades. They match strength with pieces.
- "Boss" on cards such as Royal Feast means special bosses only.
- A short, skippable tutorial covers health, checks and fog, not basic chess.
- Captures earn no money.

## Rule fixes

- **P1 Beggar King:** at most 2 rows of pawns. Leftover points become extra health, up to 5. Any still left become reserve pawns, which step onto empty squares in his back two rows, one every 2 turns.
- **P2:** armies that overflow use the next row forward. No battle may start in check.
- **P3:** if both kings reach 0 together the player wins and survives with 1 health.
- **P4:** after several failed tries at matching an army, use the closest match.
- **P5:** if the Last King would copy a card bosses can't use, he gets a random elite.
- **P6:** seeing the king lifts the fog, but only a real check does damage. **Except the Puppet King:** only a check counts as finding a king, so seeing one never gives away the fake.
- **P7:** boss modifiers are capped at 1, 2, 3, 4 and 5 in the five parts of the route. Below the cap they match the player's number, give or take one. Loaded Dice can go one over the cap.
- **P8:** special bosses come every 5 battles, as in the route table.
- **P10:** Swap Seats swaps two of your pieces mid-battle, once. Free Setup lets pieces start on your first three rows. Tucked In also blocks the first damage.
- **P11:** money cards pay enough that good use earns a small profit. No card or set of cards may make endless money.
- **P12:** Bloodlust counts only its owner's captures, up to 4 damage per battle.
- **P13:** the Butcher King's trait does at most 5 damage per battle.
- **P14:** Royal Marriage works for at most 5 turns per battle.
- **P15 damage order:** start at 1, add bonuses, apply the single highest multiplier, cap at 5, then subtract reductions. Never below 0.
- **P16:** one turn deals check damage once. Kings are never captured. The only exception is P18.
- **P17 castling:** the king moves two squares toward an unmoved rook in his row, and the rook hops over him.
- **P18 Twin Kings:** one move that checks both deals 2 damage.
- **P19 Moth King:** he flies away even if his first check is checkmate. If he has no safe square, the checkmate counts.

## Approved suggestions

- **S1** Enemy army size on Normal: one fewer 40%, same 45%, one more 15%. **S2** Each upgrade counts half a point. **S3** Heal 3 after each special boss. These are starting points: tune all three together to hit the 1 in 6 target.
- **S4** Hold a key (or a button on touch) to see squares the visible enemy attacks. **S5** Preview damage before moving, with the reason.
- **Nothing may give away what fog hides:** not the danger view, damage preview, move highlights, sounds or combo glows. Say "Unknown" on fogged squares. The Puppet King's fake looks the same as the real one until checked.
- **S6** Countdown for the last 10 turns before sudden death. **S7** Cards that work together glow in the shop and setup. **S8** Margin creatures react to events. **S9** Each run is recorded as a manuscript page.
- **S10** Fast animation option, saving after every move, quick restart. Random rolls are saved too, so reloading never changes a result. Quick restart starts a new run and never replays a lost battle.
- **S11** Symbols alongside color, larger text, screen shake switch.
- **S12** A 10 by 10 practice battle after the first full win, with no rewards.
- Claude also creates the settings screen, merchant, margin creatures, underboss looks and sound effects in this style.

## Decisions made while building

Add each as: date, decision, reason.

- **2026-12-22, owner:** the sea background with fish and coral is removed completely. The Drowned King now fights in a castle torture chamber in the same drawing style. Claude kept shallow water on its floor because the owner liked the water and it fits his High Tide power. No fish or coral trees in any background.
- **2026-12-22, owner:** the Winter King's ground is now an old frozen battlefield with skulls, bones, swords, shields and torn banners. The trees and ice crystals are gone.
- **2026-12-22, owner:** the Last King's space scene has no floating mirror squares and no candles.
- **2026-12-22, owner:** every special boss and underboss has his own matching chess set. The Blind King's scene was repainted with detailed pyramids.

## The new game structure (owner, 2026-12-22)

This replaces the old route, the 10 difficulties, the old difficulty target, the old card limits and the old bigger-board rule wherever they differ.

- **The whole game is 10 runs of 25 battles.** Each run ends with one final boss at battle 25. Underbosses are at battles 5, 10, 15 and 20. The other 20 are normal battles.
- **The nine other bosses come in a random order. The Last King is always the tenth,** and can only be reached by winning ten runs in a row. No shortcuts: the owner wants a real end game.
- **You see the final boss from battle 1.** Each run has a 5% chance that a card keeps him unknown until battle 25.
- **Losing (King difficulty) sends you back to boss 1.** You lose pieces, cards, money and added-up buffs. You keep the chess sets you have won.
- **After a win you keep** your king and favorite pieces with their upgrades (6 pieces, then 8, 10, 12, 14 and 16, counting the king), your cards, up to $10, and your buffs. Buffs add up: one more for each final boss beaten.
- **Beating a final boss wins his chess set** to use in later runs. Looks only, no power. A color picker sets cloth, trim and body colors. If the colors are too close to the enemy's, the game adds a bright outline.
- **Boards:** 8 by 8 in runs 1 to 7, 10 by 10 in runs 8 to 10. Never more than 16 pieces a side. No 12 by 12. Reason: small squares on phones and slow battles.
- **Cards:** at most 7 in total, in use or not, with up to 5 in play. When full you can sell one for half price, throw it away, or trade it in toward a new one.
- **Fair armies:** the enemy has the same number of pieces, or one more or fewer. Total strength stays within 2 or 3 points, with a different mix.
- **Normal battles should be quick,** with less enemy health early on. From run 2 some of them have fog or one enemy card.
- **Final bosses feel strong but not overpowered.** Healing, bonus money and new pieces now come from underbosses. "Special boss" on cards must be changed to match.
- **Skill over luck:** 4 free cards to choose from, 5 cards in every shop, the next few enemies shown on the map, no unwinnable armies, and no two shops in a row with nothing useful. Later enemies think further ahead and never cheat.
- **Two difficulties replace the ten.** *Squire:* the enemy makes more mistakes, and losing restarts the same run with what you started it with. *King:* the real game, with the true ending and a gold crown.
- **Targets for winning one run on King:** new player about 1 in 10, experienced about 5 in 10, master about 8 in 10. Early runs a little easier, late runs harder. On Squire an experienced player wins about 7 in 10. Tune with computer runs first, then the owner's own testing.


## While building the screens (2026-12-22)

- **No enemy starts more than two pieces ahead**, cards included. A card that would add more than one piece is never given to an enemy. The Beggar King keeps his extra pawns at the edge of the page, and they step in only while he isn't already two ahead. Reason: the owner's "never more than one or two difference". Before this he could field 23 pieces against 9.
- **Fair starts:** the enemy tries many layouts and takes the one where the least can be captured for free on the first move. Reason: skill over luck.
- **Unknown final boss:** name, colors, scene, chess set and ability all stay hidden until his king is found. A boss without fog is shown when the battle starts.
- Before a battle the enemy's pieces are "Unknown" unless Peek or Scout Report is in play. The map shows underbosses, fog and enemy cards up to four battles ahead.
- Permanent extra moves (upgrades, whole-run cards) can capture and give check. Once-per-battle moves can capture but never count as check.
- Numbers use the font Grenze, because a 1 looks like an I in the manuscript fonts.
- Painted boards are kept in memory and reused. Throwing them away while on screen made the board vanish.
- After a loss as King, chess sets stay. "Practice on the big board" is open from the start for now, to make testing easier.

## Changes after the owner's first test (2026-12-22). This beats everything above.

The owner beat 5 battles on the first try, but normal battles "felt slow and the same". Measured: a typical early battle took 18 turns. On 6x6 with a rook it takes 10.

- **15 battles per run**, underbosses at 5 and 10, final boss at 15. 10 runs, 150 battles in all.
- **Start with a king, two pawns and a rook.**
- **Board size:** normal battles are 6x6 until you have 8 pieces, then 8x8. Bosses and underbosses are at least 8x8. Runs 8 to 10 use 10x10 once you have 10 pieces.
- **Every normal battle from battle 2 has something different**, shown on the map: walls, riders (many knights), fog (from battle 6 in run 1), a rich enemy who pays double, or only cards.
- **Enemy cards scale:** none in battle 1, then 1, later 2 to 3, a little more in later runs. Never more than one above the player's own cards and buffs. What the computer can have is about what the player can have.
- **Enemy pieces have upgrades**, about as many in total as the player's pieces.
- **Recruiting:** after a win, upgrade a piece OR pay for one enemy piece you captured. It keeps its upgrades. After an underboss it is free.
- **Fair:** no pawn walls or stacked lineups. Same count (plus or minus one) and points as before. About 1 battle in 1,000 is stacked on purpose; it is labeled and pays double.
- **Found while testing the change:** the first move of a battle can never be checkmate (before, 22 of 400 test setups allowed it). The Avenger, Gambler and Tower Captain no longer hide in fog, because hard hits you can't see coming caused over half of the underboss defeats. Riders bring at most 4 knights. You heal 1 after each normal win. An underboss gives a card and a shop visit. Runs saved before this version can't be continued; chess sets and collection stay.
- **Owner's second test (2026-12-22):** no recruiting after battle 1. It starts after battle 2. The owner asked how often new pieces should come; a set rhythm was suggested and waits for their answer.

## 10 battles, slower armies, legendary cards (2026-12-22). This beats everything above.

Agreed with the owner:
- **10 battles per run**, underbosses at 4 and 7, final boss at 10. 10 runs, 100 battles.
- **Only underbosses make the army bigger**, one piece each, two per run. Army at the start of runs 1 to 7: 4, 6, 8, 10, 12, 14, 16. Full from the end of run 6. The final boss gives his chess set and a buff, no piece.
- **Recruiting and the shop only replace or swap.** They fill a spot left by a lost piece, or swap one piece for another. They never go over the limit for that point in the run. No recruiting after battle 1.
- A free card after every win, a shop after every second battle.
- **3 legendary cards**, very rare, good for the whole run.
- The owner wants the full build finished before the next test.

Chosen by Claude, the owner may change them:
- Legendary: 2% each time free cards are offered (about 1 run in 6). Never in shops, never for enemies. The enemy's army does not grow to match them.
- Sister Queens (two queens join, gone for good if captured), Living Wall (a square of pawns around your king every battle), Second Dawn (once per run, get back up when you would lose).

## Faster battles and a real chess opponent (2026-12-24). This beats everything above.

Asked for by the owner on 2026-12-23:
- **Sudden death after 5 quiet turns**, was 20. It hurts both kings, and the countdown always shows. If both run out together the player wins with 1 health.
- **The enemy plays chess from battle 1.** It always takes an open checkmate or a free piece, chases the king when it is ahead, and acts before sudden death if it has less health. It never uses what fog hides.

Chosen by Claude while building:
- **Slips are small mistakes, not random moves.** A slip costs at most 1.7 pawns on King and 2.6 on Squire, always less than a free knight.
- **In-between thinking depths.** 1.5 means half the turns look 1 move ahead and half look 2. Reason: going from 1 to 2 for all turns was the jump in difficulty around the middle of a run.
- **Measured, run 1, computer test player:** King 8.4% of 296 runs (was 8.2%), 10.6 turns a battle (was 13.0). Squire 28.7% of 491 runs (was 34.7%), 10.0 turns (was 11.1). Squire is a little harder than before; the owner's own test decides.

## Art, lesson, offline and later runs (2026-12-24)

Chosen by Claude while building, the owner may change them:
- **Card pictures:** 153 scenes drawn in code from the game's own pieces and props, one per card. No downloads.
- **Your colors:** cloth, trim and body can be changed on any chess set. If your colors are too close to the enemy's, your pieces get a gold outline. Against an unknown boss the game compares with the dark set, so the outline gives nothing away.
- **The lesson** is three tiny battles: every check hurts, checkmate still wins, fog. Sudden death is explained at the end. It is offered once at the first New game, can be skipped at any time, and stays in the menu.
- **Offline play:** the game downloads everything (about 90 MB) quietly after it opens. On mobile data it waits for a yes in Settings, where the browser can tell. iPhones can't tell. A new version opens by itself (see 2026-12-25).
- **Later runs get harder in small steps.** The enemy's skill moves one step along its table every 6 runs, a little each run. Before, it jumped at runs 5 and 9.

## Music (2026-12-24)

- **The owner says the music is free, open source orchestra music and is fine to use.** This settles the earlier note to check the tracks first. It is the owner's statement; the recordings' sources were not looked up.

## Skill climbs every battle and every run (2026-12-24). Replaces the earlier skill steps.

- **Asked for by the owner:** the enemy must get better as battles and runs go on, on Squire too, never at random.
- Before, skill changed only every second battle, and a Squire enemy never looked further ahead in run 1. Now both levels improve every battle and every run. A test checks all 100 battles on both levels.
- A new run starts easier than the last battle of the run before, but harder than the same battle of that run.
- **Measured on skill alone** (equal armies, one fixed opponent, 71 games each), enemy wins. Run 1 battles 1, 5, 10: Squire 1, 8, 15%, King 8, 27, 48%. Battle 10 of runs 4, 7, 10: Squire 18, 25, 38%, King 59, 76, 77%.
- **Run 1, computer test player:** King 12.3% of 341 runs, Squire 23.2% of 289. Rerun the skill check with `SIM=skill SECS=60 npx vitest run --maxWorkers=3` (adds to `.tools/tmp/skill.jsonl`).

## The game is on the web (2026-12-24). Replaces every "do not put it online" note.

- **Asked for by the owner:** the code is at https://github.com/tinyeyedtim/ChessLike (public) and the game can be played at https://tinyeyedtim.github.io/ChessLike/.
- The website is the finished build on the branch `gh-pages`. `sh tools/publish.sh` builds and uploads it. Upload the code or the website only when the owner asks.
- `node tools/live.mjs` checks the real website in three browser engines.

## Seeing what the enemy can do (2026-12-24)

- **Asked for by the owner:** a surprise move from an upgraded enemy knight was not fair, because nothing said it could do that.
- **Tap an enemy piece** to see where it could go. Purple marks are normal chess, gold stars are moves it only has through an upgrade or a card. Thin corners show where a pawn could capture. The message line names the upgrade.
- **"His upgrades"** opens a page with his power, his cards in full and his upgraded pieces. It is there in setup too, but his pieces stay Unknown until the fight, as decided before.
- Everything comes from `known()`, so fog hides as much as ever (`src/engine/look.ts`, `tests/look.test.ts`).
- A one-time tip explains the gold symbols the first time the player meets one.
- **Freeze fixed:** if the browser never reported that a finger lifted, every later tap counted as half of a pinch. The first finger down now clears old ones. Also, lifting the finger no longer closes the page that holding opened. Check: `tools/hold.mjs`.

## Updates by itself (2026-12-25)

- **Asked for by the owner:** all their games should update without asking, and never harm a save. The "A new version is ready" notice is gone.
- When the game is opened it looks for a new version before the book shows. If there is one it switches and loads once more, before anything is read or saved. It never reloads in the middle of play: a version found then opens next time.
- Without internet, on a slow connection (2.5 seconds to look, 12 to fetch) or after a broken upload, the version already on the device opens.
- Pictures and music stay stored, so an update is about 2 MB.
- **No install button:** the owner feels it would scare players. Installing is left to the browser's menu.
- Check: `node tools/update.mjs chess <folder of the version before> dist`. The same tool checks Grow Empire with `grow`.

## Your upgrades (2026-12-26)

- **Asked for by the owner:** a "Your upgrades" button like "His upgrades", so players can check their own army.
- It sits on the player's own side, by their health, in setup and in the fight. It was first under "His upgrades"; the owner asked to move it the same day.
- The page shows upgraded or changed pieces (frozen, on fire, named and so on), pieces lent by a card, cards in play with the battles left, and buffs in full. "Show me" selects the piece on the board.
- Code: `myPage` in `src/ui/foe.ts`, `sortArmy` and `pieceNotes` in `src/ui/words.ts`. Checks: `tests/army.test.ts`, `tools/foe.mjs`.

## Why did I lose (2026-12-26)

- **Asked for by the owner:** they want to know why they lost and when it turned.
- The battle is saved as its first position and its moves (`run.tale`). After a loss the computer plays it again and looks for the move that lowered your chances most. If the fight was already going badly, it names the costliest move instead.
- It judges each move by what the player could see then, so fog gives nothing away (`src/engine/review.ts`, `tests/review.test.ts`).
- Not after a win or in the lesson. Leaving the page ends the run as before.

## Fixed: two pieces on one square (2026-12-26)

- Seen once in about 5,000 test runs: a queen with Vanish, taken in passing through a card, came back on the square the pawn was landing on. Nothing can appear on a landing square now (`tests/landing.test.ts`).

## Fixed: a battle that never ended (2026-12-26)

- Royal Guard (`x14`) took all the damage out of every check, and each harmless check still reset the sudden death countdown, so checking could go on forever.
- **Only a check that does damage resets the countdown now.** The help texts say so. Check: `tests/endless.test.ts`.

## New armies, rewards and upgrades (2026-12-26, agreed with the owner)

- **Start:** king, 3 pawns, rook. The winner's whole army comes along to the next run.
- **Limits, both sides:** 3 queens, 4 rooks, 4 bishops, 6 knights. At least 2 pawns, 3 from 10 pieces, 4 from 14. A pawn at the minimum can't be swapped, traded, sold or lost for good. Armies that start with 1 pawn keep it. The Beggar King's army is free of the pawn rule. Old saves over a limit keep what they have.
- **One thing after every win:** 1 card, 2 upgrade, 3 shop, 4 new piece with an upgrade, 5 upgrade, 6 shop, 7 new piece with an upgrade, 8 upgrade, 9 shop, 10 chess set and upgrades. A symbol on the map shows it. Losing a captured piece is a cost, not a reward, and comes first.
- **Offers:** 3 in total, each for one piece, 5 after a final boss. Other offers cost $2, then $1 more each time. 6 in 10 times one is a copy of something a piece has.
- **Shops:** one free card (1 of 3) and 2 upgrades: $5 Common, $8 Rare, $12 Royal. New stock never brings more than 2 upgrades per visit.
- **Stacking:** every copy helps, the third most. 3 copies at most. Royals never stack.
- **Per piece:** 2 upgrades in runs 1 and 2, 3 in 3 to 5, 4 in 6 and 7, 5 from run 8. A full piece forgets one to learn another.
- **When an army can be full:** the owner wants it possible between run 9 battle 1 and run 10 battle 2, not guaranteed. Final bosses give 2 upgrades. **On Squire** they give up to 3 more if you are behind. **On King** they don't (owner's idea).
- **Enemy upgrades** compared with yours, run 1 to 10: Squire 40% to 80%, King 60% to 100%. None before battle 6 (Squire) or 4 (King) of run 1. Money and most fog upgrades are never his.
- **Runs 1 to 3 are eased** with fewer enemy points (King half as much), the player first against bosses (King 3 in 4), and at most 1 card in normal battles in runs 1 and 2 (King run 1). He thinks as well as before.
- **Changed texts:** Trade Up takes 2 pawns. Horse Trader stops at the limits. Veteran Army teaches 2 pieces, not all, or armies would be full too early. Quick Learner shows 5 offers.
- Only a pawn that moves forward resets sudden death. Otherwise Step Back could put it off forever.

## First turn: one move (2026-12-26, the owner's idea)

- Nobody moves twice on their own first turn: Double Jump, Trample, Breakthrough, Encore, Chain Capture, All Hands, Marching Orders, Knightmare, Tempo Thief. Freeze the Clock waits too, because skipping the enemy's turn is also two moves in a row.
- The power is not used up. The button is gray and says "from turn 2". Same for the enemy.
- This replaces looking for two-move checkmates in the check for fair starts. That check still looks at single moves.

## Fixed (2026-12-26)

- **Checkmate on turn 1:** the check for fair starts didn't look at turns with two moves (Double Jump and others). First turns are now one move (`tests/journey.test.ts`, `tests/rules.test.ts`).
- An underboss could offer a piece the pawn rule then refused, if you had just lost one. Who may join is now decided after that (`tests/rewards.test.ts`).

## The comic book look (2026-12-27)

The owner saw 13 example pictures and approved 1 to 4 and 11 to 13: "exactly what we want. Let's do a full rework of the games art style with this direction, from cards, to the menus to the pieces to the normal battles and the boss battles. We need more comic book moments for the boss battles." This replaces everything under "Look" about manuscripts, parchment, gray battles and no armored figures.

- **Bold and bright like a comic book.** Saturated color, heavy black shadow with a feathered edge, light from the left, halftone dots, thick outlines, white-edged panels. Never cute, candy or childish. Characters are our own.
- **Faces.** Every enemy and the player have a portrait. A boss stays unknown until he is found, with a black shape in his place.
- **Comic moments** (`src/ui/comic.ts`): a splash page before underbosses and bosses, impact words, a strip with only the eyes on big hits, speech bubbles, a last page for checkmate. They never tell what fog hides, never change the rules, are short, can be tapped away, and are quieter with calm effects.
- **Pieces:** the player has a white outline and white and blue armor, the enemy a red outline and dark steel, on every board, so sides never depend on color alone.
- **No gameplay changes.**
- Still true: easy cards look simplest and legendary cards richest, upgrades show on the piece, each picture has its own file, owner's pictures are for mood only.

## No pencil (2026-12-27)

The owner: "Wait what's penciled? We are going for the full comic book rework" and "keep our music". Every mention of pencil in the comic book section above is replaced: hidden places are black ink smoke or deep shadow. The music stays as it is.

## A comic book being made (2026-12-28, beats the two sections above)

The owner: "we want dark and grey and black with minimal colors like blood for the normal matchs, and we want full cartoons for the underbosses and bosses, we can use some pencil sketch inspirations for parts but we are going for a comic book being created, so only if fit aids in that look."

- **Normal battles are the inked page:** black, gray and white, with blood red as the only color. Only the yellow of move marks and upgrade badges is added, so the board stays easy to read. A captured piece leaves a blood stain that stays for the fight.
- **Underbosses and bosses are the finished page:** full cartoon color.
- **A boss who hides in fog starts as an inked page.** When his king is found, color floods over the board, pieces and place. It keeps the owner's older idea of color flooding in.
- **Pencil** appears only as the blue guide lines that flash behind a portrait on the opening page before the color washes in.
- **Menus, map, shop and cards are in full color,** so dark battles feel darker. My choice; told to the owner on 2026-12-28.
- **Fog is black ink smoke.** The sound word for a capture by an unseen piece is always "SNATCH!", so it doesn't tell which piece did it.
- **The cover is minimal.** The owner: "the cover should be more of just the name of the game, the dark king faded and the heart of the menu we already have just branded. This is still a minimal game if possible." So: the name, the faded king, the menu's burning city, nothing else. Keep new screens just as plain.
- **Colored board squares have a middle brightness** (`middle()` in board.ts), so dark enemies and white players both stand out.
- **Comic lettering is Comic Neue in capitals.** Sedgwick Ave Display was tried and was hard to read on a phone.
- The music and the difficulty did not change.
