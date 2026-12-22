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
