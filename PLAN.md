# Build plan: Chesslike, a 2D website game

Finish and test each step before the next, and keep the game playable after each one. Style, sound, music and phone layout are part of every step. After each step: run tests, look at screenshots on desktop and phone sizes, update the notes, commit.

## How it is built

- **Rules engine:** plain TypeScript with no graphics, so the game, the AI and the tests all share it. Saved random seed, so results repeat exactly.
- **Effects system:** cards, upgrades, buffs and traits hook into named moments (setup, move list, move, capture, check, damage, turn end, battle end). Clash rules live in one place: trait beats card, card beats upgrade, upgrade beats RULES.md, RULES.md beats chess.
- **Data files:** cards, pieces, upgrades, bosses, prices, odds, route, buffs, difficulties.
- **AI:** in a background worker. It receives only what its side may see.
- **Screens:** PixiJS for the board and scenes. Text-heavy menus may use normal web page elements in the same style.
- **Tests:** automatic rules tests, computer-played runs, and real browser tests.

## Step 1: Setup
- [x] Project tools, installed inside `game/` where possible
- [x] Git, tests, CREDITS.md, run commands in CLAUDE.md
- [x] STYLE_GUIDE.md: colors, lettering, lighting, shapes, textures, pieces, cards, motion
- [x] Copy music, even out volume, make web-sized files, build the music player and cues
- [x] "Tap to open" book, main menu, settings with music, sound and mute
- [x] First look at pieces and board on desktop and phone
- [x] Double-click computer test and home Wi-Fi phone test, working from this step on

## Step 2: One battle
- [x] Legal moves, check, checkmate, castling, en passant, promotion
- [x] Health, damage order, stalemate, sudden death with countdown
- [x] Simple AI in the background
- [x] Detailed grayscale battle page, piece motion, sound effects
- [x] Tap to move, hold to read, danger view, damage preview

## Step 3: A full run
- [x] 10-battle route map, enemy army matching
- [x] Money, losing or saving a piece, upgrades shown on pieces
- [x] Setup screen, run over screen
- [x] Saving after every move, with random rolls

## Step 4: The shop
- [x] Five shop stages, merchant and his lines
- [x] Med kits, pieces, refresh, card odds
- [x] Free cards, and the first 10 to 15 cards
- [x] Three card styles: ink, color, gold leaf

## Step 5: Fog and underbosses
- [x] Fog rules both ways, unpainted page look, color flood
- [x] Tests that nothing leaks through fog
- [x] 12 underbosses, each with a look and one strong color

## Step 6: Special bosses
- [x] 10 traits, 10 kings, 10 painted living scenes
- [x] King reveal with silence, then music
- [x] Beggar King reserves, Twin Kings, Puppet King and Moth King special cases

## Step 7: The rest of the 150 cards
- [x] Easy, medium and elite cards in small groups, each card tested alone
- [x] Bosses using cards
- [x] Card combo glow

## Step 8: Between runs
- [x] Winning, carrying pieces, streaks, crowns
- [x] 25 character buffs, starting armies, Squire and King
- [x] 10 by 10 and 12 by 12 boards with zoom, practice battle
- [x] Collection, run history pages, tutorial, save file download and load

## Step 9: Balance and polish
- [x] Every pair of the 150 cards tested, then thousands of random sets of 5 with upgrades, buffs, bosses and difficulties
- [x] Thousands of computer-played runs. Tune S1, S2 and S3 together
- [x] Check for endless turns and illegal boards (one endless battle found and fixed 2026-12-26). Money and card strength move to step 8 of the next plan, because the new rules change both
- [x] Stronger AI, speed on laptop and phone, low effects mode (the owner tests on their phone and says it plays well)
- [x] Offline play, home screen icon, full screen
- [x] Every screen checked at phone, tablet, laptop and ultrawide sizes

## Finish checks
- [x] All tests pass, and full runs played start to finish in the real game
- [x] Every card, boss, underboss, buff, upgrade and difficulty works and appears
- [x] Save, close and reload works mid-run
- [x] Checked in Chrome, Edge, Firefox and Safari's engine. Say plainly what was not tested on real devices
- [x] Website build ready to upload
- [x] COMPUTER_TEST and PHONE_TEST guides for the owner: how to start, what to try, what to report
- [x] Honest report: what isn't finished, what couldn't be tested, which decisions to look at

# Next: fair armies and upgrades to run 10 (discussed 2026-12-26, not started)

**Wait for the owner to say start.** They want most players to reach runs 2 and 3 with ease and fun competition, then a steady climb. The enemy must stay as smart and as aggressive as now.

## Rules agreed with the owner
- Start with a king, 3 pawns and a rook. Enemy armies are matched more closely (gapSmall 1, gapBig 2, sizeOdds 25/60/15).
- Most of each piece, for both sides: 3 queens, 4 rooks, 4 bishops, 6 knights.
- A full army needs at least 4 pawns. Never below 2 pawns, or the starting number.
- Up to 5 upgrades per piece, for both sides, spaced out so there is something to gain until about the last 5 battles of run 10.
- The same rules on Squire and King. King stays harder, and losing still goes back to run 1.

## Details suggested, not yet confirmed
- Fewest pawns: 2, then 3 from 10 pieces, then 4 from 14. Armies that start with 1 pawn keep at least that 1. At the minimum a pawn can't be swapped, traded or lost for good.
- Promoted pawns and pieces from cards don't count. Special boss armies are free of the pawn rule. The card that trades 3 pawns (m8) and Horse Trader (m10) need new wording.
- About 8 upgrades per run: none after battles 4 and 7. Most per piece: 2 in runs 1 to 2, 3 in runs 3 to 5, 4 in runs 6 to 7, 5 in runs 8 to 10.
- Enemy upgrades compared with the player's, run 1 to run 10: Squire 40% to 80%, King 60% to 100%.

## Steps
- [ ] 1. About 15 new upgrades, so each piece has about 8. **The owner approves the list first.**
- [ ] 2. Piece limits and the pawn rule, in rewards, shop, swaps and cards. Saves over a limit keep what they have.
- [ ] 3. Space out upgrades.
- [ ] 4. Scale enemy upgrades.
- [ ] 5. Ease runs 1 to 3: the player starts against bosses, enemy armies a little smaller, fewer extras. Squire in full, King about half.
- [ ] 6. Make 5 upgrades readable on a small phone.
- [ ] 7. Test runs 1 to 10 on both difficulties with armies built by real play (`tools/career.car.ts`, `tools/career.mjs`, `tools/compare.mjs`), then tune.
- [ ] 8. Measure money and card strength in the same runs.
- [ ] 9. Show the owner the results before it goes live.

## Measured on 2026-12-26 (simple computer player, 3-pawn start with closer matching)
- Goals: Squire run 1, battles 1 to 5 nearly 100% and the rest about 85%, so about half of runs won. King run 1 about 15 to 20%.
- Win % per battle, 1 to 10. Squire: 98 98 98 89 92 92 78 87 86 56. King: 96 95 94 83 83 83 67 76 73 47.
- With step 5 in full, runs won: Squire run 1 24% to 51%, run 2 24% to 37%, run 3 17% to 32%. King run 1 9% to 24%.
- Used for step 5: enemy points compared with the player's in runs 1, 2, 3: normal 0.9, 0.95, 1; underboss 0.8, 0.85, 0.95; boss 0.75, 0.8, 0.9. At most 1 card in normal battles in runs 1 and 2. No enemy upgrades before battle 6 of run 1.
- More healing (3) or health (12), and other starting armies, made little difference. Going first at the last boss matters: King 58% against 36%.
