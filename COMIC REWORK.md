# Comic book rework: where it stands (2026-12-27, not finished, not published)

The owner approved the full comic book look: "1-4 and 11-13 is exactly what we want". Later: "Wait what's penciled? We are going for the full comic book rework" (so no pencil anywhere) and "keep our music" (music stays as it is). No difficulty changes. The owner asked to publish when it is done, to test.

Done: all new art is drawn into public/art (pieces, armies, faces, cards, merchant, scenes, boss shadow scenes, masks). Generators are in tools/art. The game loads the new files.

Left:
1. src/ui/board.ts: comic board (cream and blue, halftone dots, thick black lines, black frame), black ink smoke for fog, yellow diamonds for moves, bursts, rubble and KRAK words. Remove the unused ink sprites here and in paint.ts.
2. Fonts Anton, Sedgwick Ave Display and Comic Neue are installed but not used yet. Restyle style.css and all screens: comic cover instead of the book, panels, yellow captions, map, shop, cards, rewards, pop-ups. Remove the gray filter on easy cards. Change words such as "Close the book".
3. Portraits (public/art/faces) in the battle panels, map and collection. An unknown boss uses faces/unknown.
4. New src/ui/comic.ts: splash page before underbosses and bosses, eyes strip on big hits, speech bubbles, last page. Short, tappable away, calm with calm effects, never shows what fog hides.
5. App icon, index.html and vite.config.ts descriptions and colors.
6. Checks: tsc, vitest, build, all browser tools, phone and computer sizes, every boss, offline and update, download size.
7. Notes, then sh tools/publish.sh and node tools/live.mjs, then pictures for the owner.
