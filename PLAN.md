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

# Fair armies and upgrades to run 10 (built 2026-12-26)

All agreed with the owner. The numbers are in `src/data/tuning.ts`, the upgrades in `src/data/upgrades.ts`, the limits in `src/run/limits.ts`.

- [x] 77 upgrades, 13 per piece and 12 for the king, with rarity and stacking.
- [x] Piece limits and the pawn rule for both sides.
- [x] One reward per win, 3 shops, 3 offers in total.
- [x] Up to 5 upgrades per piece, spaced to run 10. Enemy upgrades grow with the player's.
- [x] Runs 1 to 3 eased.
- [x] Tested on both difficulties and in three browsers.
- [x] First turn is one move for both sides. Published.

# Next time (written 2026-12-26)

Everything agreed so far is built and live. Steps 2 to 4 are suggestions: the owner has not said yes to them yet.

1. [ ] **Ask the owner how it plays.** Mainly: how did Squire runs 2 and 3 feel? Did the upgrades surprise? Does one move on the first turn feel fair? Their answers beat the numbers below.
2. [ ] **Make Squire climb more gently after run 1.** The simple computer player wins run 1 46%, run 2 34%, run 3 13%, run 5 6%. The owner's aim: most players reach runs 2 and 3 with ease, then it gets harder.
   - First measure Squire runs 1 to 5 and King run 1 again: runs 2 and 7 to 10 are from before the last changes, and nothing was measured since the first turn became one move.
   - Then ease the final boss (battle 10) in runs 2 to 5: win rate 56% in run 3, 25% in run 5. `ease` in `src/data/tuning.ts` only covers runs 1 to 3.
   - Then battle 7, the next hardest.
   - Not by making the enemy dumber, passive or running from checks. King stays hard.
3. [ ] **Check the late runs** (7 to 10) with more battles per run. They rest on only 27 to 53 runs each.
4. [ ] **More upgrades:** 43 more would make 20 per piece. Only if the owner still wants them after playing. Show the list first, as before.

After each step: test, update the notes, commit, publish, check the live site.

# Comic book rework (started 2026-12-27, approved by the owner)

1. [ ] Drawing engine and pieces: all sets, pencil versions, color masks.
2. [ ] Portraits: player, enemy, 12 underbosses, 10 bosses.
3. [ ] Backgrounds: 3 cities, 3 underboss scenes, 10 boss scenes, menu, map, 5 shops, win, defeat.
4. [ ] Cards (153) and the merchant.
5. [ ] Fonts, menus, cards, map, shop, pop-ups as comic pages.
6. [ ] Board, marks, hits, battle panels.
7. [ ] Comic moments for underbosses and bosses.
8. [ ] All checks in three browsers, size, notes, publish.
