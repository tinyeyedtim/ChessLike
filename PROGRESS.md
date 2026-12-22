# Progress

Last updated: 2026-12-22

## Done

- Tools: portable Node in `.tools/node`, TypeScript, Vite, PixiJS, Vitest, Playwright with three browsers, ffmpeg. Git is set up.
- Music copied, evened out and converted into `public/music`.
- Rules engine, computer opponent, all 150 cards, upgrades, 12 underbosses, 10 special bosses, buffs, difficulties, shop and full-run logic (`src/engine`, `src/data`, `src/run`).
- Tests: chess move counts, every card alone, 34 rule tests. Every pair of battle cards was tried in 18,632 computer-played battles with no errors. Instant cards and Copycat are not in that pair test.
- Art tools in `tools/art`. First drafts of the pieces and all 25 scenes, shown in `.tools/art-preview/LOOK.html`.

- New structure in the rules: 10 runs of 25 battles, underbosses at 5/10/15/20, one final boss, stacking buffs, Squire and King, 7 cards, selling and trading in. 191 tests pass.
- **First playable version** in `src/ui`: book, menu, new game, map, setup, battle, rewards, shop, end pages, collection, chess sets, history, settings, save files. Tried in Chromium, Firefox and WebKit at computer and phone sizes with a test player.
- Double-click starters and test guides for computer and phone.

## Next

1. The owner's first test (COMPUTER TEST.txt, PHONE TEST.txt). Fix what they find.
2. Color picker for chess sets (cloth, trim, body, outline when too close to the enemy).
3. Remaining art: merchant in 5 stages (`public/art/merchant/0-4.webp`, the shop already looks for them), pictures for 150 cards (`public/art/cards/<id>.webp`), margin creatures, more desk clutter.
4. Tutorial, offline play and an update notice (the service worker is built but not registered), STYLE_GUIDE.md.
5. Balance to the win targets in DECISIONS.md. Stronger computer player for later runs.
6. Browser tests kept in the project, finish checks, final report.

## Known problems

- Balance: a simple computer player wins 0.7% of runs on King (673 runs, before the fair-start and piece-limit fixes). It dies most at battles 10, 15 and 20.
- Cards show a symbol where their picture will go. The merchant has words but no portrait.
- Not tested on a real phone yet. Loading time on a slow connection isn't measured.
- Offline play isn't switched on yet.
- Instant cards and Copycat still need run-level pair tests.
- The music files don't name their performer or license. See DECISIONS.md.

## How to continue

1. Read `S:\Chesslike\CLAUDE.md`, then DECISIONS.md and PLAN.md.
2. Pick up at the first unticked box in PLAN.md.
