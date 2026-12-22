# Progress

Last updated: 2026-12-22

## Done

- Tools: portable Node in `.tools/node`, TypeScript, Vite, PixiJS, Vitest, Playwright with three browsers, ffmpeg. Git is set up.
- Music copied, evened out and converted into `public/music`.
- Rules engine, computer opponent, all 150 cards, upgrades, 12 underbosses, 10 special bosses, buffs, difficulties, shop and full-run logic (`src/engine`, `src/data`, `src/run`). No screens yet.
- Tests: chess move counts, every card alone, 34 rule tests. Every pair of battle cards was tried in 18,632 computer-played battles with no errors. Instant cards and Copycat are not in that pair test.
- Art tools in `tools/art`. First drafts of the pieces and all 25 scenes, shown in `.tools/art-preview/LOOK.html`. Final files are not written yet.

## Next

1. Change the rules code to the new structure at the end of DECISIONS.md: route, 10-run journey, losing, added-up buffs, two difficulties, 7-card limit with half-price selling, trading in, boards, choices, chess set unlocks, card wording. Update the tests.
2. Playable screens in `src/ui`. Page, saving, sound and living background are written but untested. Still to write: board, battle, menus, color picker.
3. Computer test and phone test.
4. Remaining art: merchant, margin creatures, card frames and pictures, icons, more desk clutter.

## Known problems

- Balance: the computer player won 0 of 601 runs, mostly dying around battles 7 to 12. Needs tuning (step 9).
- Instant cards and Copycat still need run-level pair tests.
- The music files don't name their performer or license. See DECISIONS.md.

## How to continue

1. Read `S:\Chesslike\CLAUDE.md`, then DECISIONS.md and PLAN.md.
2. Pick up at the first unticked box in PLAN.md.
