# Style guide

A medieval illuminated manuscript that comes alive: parchment, ink, gold leaf, candlelight.

- **Colors:** ink #241812, parchment #ecdfc1, gold #c8932c and #f0ca66, night #17100d. Bright red #c21a12 is only for checks, damage and health. Old blood is dark and nearly gray.
- **Color has meaning:** normal battles are gray ink. An underboss brings one strong color. Final bosses are fully painted. With fog, color comes when the king is found.
- **Lettering:** IM Fell English for text, Almendra for headings and buttons, Uncial Antiqua for large titles, Grenze for numbers. "Easy-to-read font" in Settings uses Atkinson Hyperlegible.
- **Pieces:** classic chess shapes with dark ink outlines, cloth, trim and body. Light and dark must be clear without color. Upgrades show as gold seals.
- **Cards:** Easy is ink, Medium has color, Elite has gold leaf. Pictures are 480 by 236 and show what the card does.
- **Icons:** one 24 by 24 line drawing, 2 thick, round ends (`src/ui/icons.ts`).
- **Light:** warm, from candles, with soft shadows below things.
- **Motion:** pieces lift, tilt and land with weight. Short and quick. "Calm effects" in Settings and the device's reduced motion setting turn most of it off.
- **Touch:** every button is at least 44 pixels high.

Each picture is its own file in `public/art`, so an artist can replace it. Redraw one with `node tools/art/render.mjs <group> [name]`, and look at a whole folder with `node tools/art/look.mjs`.
