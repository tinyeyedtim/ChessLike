# Progress

**2026-12-28: the comic book rework is done and published.** Normal battles are black, gray and blood red. Underbosses and bosses are full color. Read "A comic book being made" in DECISIONS.md. The owner tests next.

How the look works: art comes from `tools/art` (`node tools/art/render.mjs <group>`, groups pieces, sets, masks, faces, scenes, cards, merchant, icons). `-ink` files are the black and gray versions. `src/ui/comic.ts` holds the opening page, eyes strip, slammed words and last panel. Their lines are `LINES` in `src/data/foes.ts`. `node tools/comic.mjs <a|b|c|d> <phone|pc>` photographs them for every boss and underboss.

Idea for later, not asked for yet: a short comic page between battles that tells the story of the run.

Last updated: 2026-12-28

## Done

- Tools: portable Node in `.tools/node`, TypeScript, Vite, PixiJS, Vitest, Playwright with three browsers, ffmpeg. Git is set up.
- Music copied, evened out and converted into `public/music`.
- Rules engine, computer opponent, all 150 cards, upgrades, 12 underbosses, 10 special bosses, buffs, difficulties, shop and full-run logic (`src/engine`, `src/data`, `src/run`).
- Tests: chess move counts, every card alone, 34 rule tests. Every pair of battle cards was tried in 18,632 computer-played battles with no errors.
- Art tools in `tools/art`. First drafts of the pieces and all 25 scenes, shown in `.tools/art-preview/LOOK.html`.

- New structure in the rules: 10 runs (now 15 battles each, see below), one final boss, stacking buffs, Squire and King, 7 cards, selling and trading in. 191 tests pass.
- **First playable version** in `src/ui`: book, menu, new game, map, setup, battle, rewards, shop, end pages, collection, chess sets, history, settings, save files. Tried in Chromium, Firefox and WebKit at computer and phone sizes with a test player.
- **Changes after the owner's first test:** 15 battles, start with a rook, 6x6 early board, something different in every normal battle, enemy cards and piece upgrades, recruiting (not after battle 1). 197 tests pass.
- **10-battle runs:** underbosses at 4 and 7, only they make the army bigger, recruiting and shops swap or replace, a card after every win, 3 legendary cards. 204 tests pass. The test player wins 7% of run 1 on King, 34% on Squire, 4% of run 4, 0 of 33 at run 8 (before the enemy was slowed a little).
- Double-click starters and test guides for computer and phone.

- **The agreed plan to finish (2026-12-24), all six steps:** the enemy plays real chess and sudden death comes after 5 quiet turns; 153 card pictures, the merchant in 5 stages, your own colors; a playable lesson, offline play with an update notice; tests for every pair of instant cards and for Copycat with every card it can copy; style guide. 357 tests pass.
- Checked in Chromium, Firefox and WebKit (Safari's engine) at phone and computer sizes, a tablet and a very wide screen. Reload in the middle of a fight gives the same position back. On a slow connection (1.6 Mbit) the book shows after 3 seconds and the first move after 7.

- **Seeing what the enemy can do (2026-12-24):** tap an enemy piece to see its moves, a "His upgrades" page, and the freeze after holding a finger on a piece is fixed. 366 tests pass.

- **Updates by itself (2026-12-25):** a new version opens the next time the game is opened, with no question, and saves stay as they are.

- **"Your upgrades" (2026-12-26):** a button by your own health with your own upgraded pieces, cards in play and buffs. 369 tests pass.

- **Why did I lose (2026-12-26):** the defeat page says what took your health and on which turn it went wrong. "Show me" shows that move, a better one, what followed and the end. 377 tests pass.
- **New armies, rewards and upgrades (2026-12-26):** 77 upgrades with rarity and stacking, piece limits, one reward per win, 3 shops, eased first runs. 451 tests pass.
- **First turn is one move (2026-12-26):** powers that move twice work from turn 2, for both sides. 453 tests pass. `tools/firstturn.mjs` checks the gray button.
- **Comic book rework (2026-12-28):** every piece, face, place, card, shop and menu redrawn, comic moments for every underboss and boss, and a minimal cover (name, faded dark king, burning city). Music and difficulty unchanged. 454 tests pass. Checked in Chromium, Firefox and WebKit, offline, and on the live site.

## On the web

Play: https://tinyeyedtim.github.io/ChessLike/. Upload a new version with `sh tools/publish.sh` when work is finished and tested (the owner's rule, so they can test on their phone). Check it with `node tools/live.mjs`.

## Next

1. Ask the owner about the new look: do blood stains make the board hard to read, and are the dark matches dark enough? (Stains, fog and board colors are in `src/ui/board.ts`.)
2. Then PLAN.md, "Next time": how the rules play, above all Squire runs 2 and 3. The owner said on 2026-12-27 that they want no difficulty changes for now, so ask before changing any.

## Measured difficulty (simple computer player, new rules, 2026-12-26)

| | Runs won | Win % per battle, 1 to 10 |
|---|---|---|
| Squire run 1 (207 runs) | 46% | 100 98 99 94 94 93 89 92 89 74 |
| Squire run 2 (124, before the last easing) | 34% | 98 94 97 90 92 89 83 87 89 76 |
| Squire run 3 (80) | 13% | 93 89 88 81 87 85 80 82 78 56 |
| Squire run 5 (33) | 6% | 97 91 97 79 82 100 72 77 80 25 |
| King run 1 (285) | 13% | 92 96 93 82 82 89 72 78 84 51 |

Runs 7 to 10 on Squire: about 6 to 13%, from 27 to 53 runs each, so rough. The test player buys one upgrade per shop and has about $3 left. `tools/pace.pace.ts` (SIM=pace) measures when armies are full, `tools/rewards.mjs` takes pictures of all reward pages.

## Known problems

- Squire gets steep from run 3, mostly because of the final boss. Waiting for what the owner finds.
- Real phone: the owner plays and tests on theirs and says it plays well (2026-12-26). Don't bring it up again unless they do.
- Money and card strength were not measured card by card.

## Browser checks (start `node tools/serve.mjs quiet` first)

`tools/play.mjs`, `popups.mjs`, `colors.mjs`, `lesson.mjs`, `offline.mjs`, `update.mjs` (a new version opens by itself, saves untouched), `mobiledata.mjs`, `reload.mjs`, `slow.mjs`, `icons.mjs`, `hold.mjs` (the game still answers after holding a piece), `foe.mjs` (tapping enemy pieces, his page and yours), `lost.mjs` (loses on purpose and looks back).

## How to continue

1. Read `S:\Chesslike\CLAUDE.md`, then DECISIONS.md and PLAN.md.
2. Pick up at "Next" above.
