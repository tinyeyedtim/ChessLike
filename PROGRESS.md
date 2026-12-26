# Progress

Last updated: 2026-12-26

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

## On the web

Play: https://tinyeyedtim.github.io/ChessLike/. Upload a new version with `sh tools/publish.sh`, only when the owner asks. Check it with `node tools/live.mjs`.

## Next

"Next: fair armies and upgrades to run 10" in PLAN.md. The owner is still discussing it: **don't start until they say so.**

## Measured difficulty (simple computer player on King, 2026-12-24)

- Run 1: 12.3% won of 341. On Squire 23.2% of 289. Skill now climbs every battle and every run.
- Measured before the last skill change: run 2 8.4% of 178. Run 4: 5.3% of 114. Run 7: 3.4% of 58. Run 10: 0 of 20.
- A test player that thinks harder won 2 of 11 at run 7. Few games, so these late numbers are rough.

## Known problems

- Late runs are not measured fairly. The old numbers for runs 7 to 10 used a made-up army. Armies built by real play end up as only queens and rooks with 3 upgrades each by run 6, and the enemy never has more than 2 queens. The next plan fixes this.
- Real phone: the owner plays and tests on theirs and says it plays well (2026-12-26). Don't bring it up again unless they do.
- Money and card strength were not measured card by card.

## Browser checks (start `node tools/serve.mjs quiet` first)

`tools/play.mjs`, `popups.mjs`, `colors.mjs`, `lesson.mjs`, `offline.mjs`, `update.mjs` (a new version opens by itself, saves untouched), `mobiledata.mjs`, `reload.mjs`, `slow.mjs`, `icons.mjs`, `hold.mjs` (the game still answers after holding a piece), `foe.mjs` (tapping enemy pieces, his page and yours), `lost.mjs` (loses on purpose and looks back).

## How to continue

1. Read `S:\Chesslike\CLAUDE.md`, then DECISIONS.md and PLAN.md.
2. Pick up at "Next" above.
