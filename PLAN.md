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
- [ ] Check for endless money, endless turns, illegal boards, useless or automatic-win cards (illegal boards and endless battles are tested; money and card strength are not measured)
- [ ] Stronger AI, speed on laptop and phone, low effects mode (only the real phone speed is left, the owner tests it)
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
