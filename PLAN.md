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
- [ ] Project tools, installed inside `game/` where possible
- [ ] Git, tests, CREDITS.md, run commands in CLAUDE.md
- [ ] STYLE_GUIDE.md: colors, lettering, lighting, shapes, textures, pieces, cards, motion
- [ ] Copy music, even out volume, make web-sized files, build the music player and cues
- [ ] "Tap to open" book, main menu, settings with music, sound and mute
- [ ] First look at pieces and board on desktop and phone
- [ ] Double-click computer test and home Wi-Fi phone test, working from this step on

## Step 2: One battle
- [ ] Legal moves, check, checkmate, castling, en passant, promotion
- [ ] Health, damage order, stalemate, sudden death with countdown
- [ ] Simple AI in the background
- [ ] Detailed grayscale battle page, piece motion, sound effects
- [ ] Tap to move, hold to read, danger view, damage preview

## Step 3: A full run
- [ ] 25-battle route map, enemy army matching
- [ ] Money, losing or saving a piece, upgrades shown on pieces
- [ ] Setup screen, run over screen
- [ ] Saving after every move, with random rolls

## Step 4: The shop
- [ ] Five shop stages, merchant and his lines
- [ ] Med kits, pieces, refresh, card odds
- [ ] Free cards, and the first 10 to 15 cards
- [ ] Three card styles: ink, color, gold leaf

## Step 5: Fog and underbosses
- [ ] Fog rules both ways, unpainted page look, color flood
- [ ] Tests that nothing leaks through fog
- [ ] 12 underbosses, each with a look and one strong color

## Step 6: Special bosses
- [ ] 10 traits, 10 kings, 10 painted living scenes
- [ ] King reveal with silence, then music
- [ ] Beggar King reserves, Twin Kings, Puppet King and Moth King special cases

## Step 7: The rest of the 150 cards
- [ ] Easy, medium and elite cards in small groups, each card tested alone
- [ ] Bosses using cards
- [ ] Card combo glow

## Step 8: Between runs
- [ ] Winning, carrying pieces, streaks, crowns
- [ ] 25 character buffs, starting armies, 10 difficulties
- [ ] 10 by 10 and 12 by 12 boards with zoom, practice battle
- [ ] Collection, run history pages, tutorial, save file download and load

## Step 9: Balance and polish
- [ ] Every pair of the 150 cards tested, then thousands of random sets of 5 with upgrades, buffs, bosses and difficulties
- [ ] Thousands of computer-played runs. Tune S1, S2 and S3 together
- [ ] Check for endless money, endless turns, illegal boards, useless or automatic-win cards
- [ ] Stronger AI, speed on laptop and phone, low effects mode
- [ ] Offline play, home screen icon, full screen
- [ ] Every screen checked at phone, tablet, laptop and ultrawide sizes

## Finish checks
- [ ] All tests pass, and full runs played start to finish in the real game
- [ ] Every card, boss, underboss, buff, upgrade and difficulty works and appears
- [ ] Save, close and reload works mid-run
- [ ] Checked in Chrome, Edge, Firefox and Safari's engine. Say plainly what was not tested on real devices
- [ ] Website build ready to upload
- [ ] COMPUTER_TEST and PHONE_TEST guides for the owner: how to start, what to try, what to report
- [ ] Honest report: what isn't finished, what couldn't be tested, which decisions to look at
