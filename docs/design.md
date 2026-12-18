# Hopscotch: design

Owned by the designer. How Hopscotch looks, so later features stay consistent. All values live as custom properties at the top of [src/style.css](../src/style.css).

## Direction

A game-show ladder: bold colour on plain paper, chunky Rubik letters, tiles with a hard 3px "lift" shadow that reads as pressable. The chain is a ladder: each word is a rung of tiles and each pair is joined by two short rails. Rails are broken stubs until both neighbours are known, then they snap together in green.

## Colour

Three palettes, picked with the Colours select at the bottom of How to play (`src/palette.ts` sets `data-palette` on `<html>` and keeps the choice in `rungs:palette`). Pop is the default and lives on `:root`; Classic and Sherbet override it. One meaning per token:

| token | meaning | Pop (Wada 340) | Classic (Wada 313) | Sherbet (Wada 256) |
|---|---|---|---|---|
| `--bg` | page | `#f4f5f6` Neutral Gray 15% | `#fffde0` Yellow 12% | `#fdf3ef` Vinaceous Cinnamon 14% |
| `--paper` | open tiles, keys, buttons | `#ffffff` | same | same |
| `--ink` | text, borders, end words, primary action | `#111314` Black | same | same |
| `--muted` | inactive text, lost lives | `#6c6d6e` | `#707066` | `#6f6d6c` (all Black 60% on `--bg`) |
| `--line` | unreachable, unconnected, disabled | `#b0b1b2` | `#b8b5a3` | `#b6b0ad` (all Black 30% on `--bg`) |
| `--clue` | a letter the game showed you | `#dadfe0` Neutral Gray 50% | `#fffa99` Yellow 40% | `#f7d7cb` Vinaceous Cinnamon 45% |
| `--given` | a word the game gave you | `#b6bfc1` Neutral Gray | `#fff200` Yellow | `#eea78c` Vinaceous Cinnamon |
| `--green` | solved tiles, connected rails | `#00b49b` Sea Green | `#1a7444` Diamine Green | `#009465` Dull Viridian Green |
| `--green-text` | ✓ marks, win headline | `#067c6c` Sea Green 65% on Black | `--green` | `#037a55` Dull Viridian Green 80% on Black |
| `--on-green` | letters on green | `--ink` | `--paper` | `--ink` |
| `--red` | cost, wrong, unsolved, lost | `#b94829` Peach Red 75% on Black | `#cc1236` Carmine | `#af571c` Orange 70% on Black |
| `--life` | hearts | `#f15a30` Peach Red | `--red` | `#f37420` Orange |
| `--red-tint` | wrong-guess flash | `#fde6e0` Peach Red 15% | `#f9e3e7` Carmine 12% | `#fdeade` Orange 15% |

Contrast. Pop: ink on bg 17.1:1, muted on bg 4.7:1, ink on green 7.1:1, green-text on paper 5.1:1 and on bg 4.7:1, red on paper 5.2:1, white on red 5.2:1, ink on given 9.9:1. Classic: as before (ink on bg 18.1:1, white on green 5.8:1, red on white 5.7:1). Sherbet: ink on bg 17.1:1, muted on bg 4.7:1, ink on green 4.8:1, green-text on paper 5.4:1, red on paper 5.0:1, ink on given 9.4:1; its orange hearts are only 2.6:1 on bg, carried by the empty-outline cue when lost. `--line` is only used for things that can't be acted on.

No dark theme in the MVP.

## Type

Rubik (weights 600 to 900) from Google Fonts, falling back to system-ui. Weights 800 to 900 for tiles, keys and the title; the title is uppercase with 0.04em tracking. Tile letters are 55% of the tile size.

## Sizing

Mobile-first; fits 375×667 with no scroll. The column is at most 500px wide and 760px tall, centred. `--tile` scales with both width and height (34px at 375×667, capped at 44px). Rails are 14px tall. Keys are 46px tall.

## The chain

| rung state | look | non-colour cue |
|---|---|---|
| `end` | ink tiles, light letters | the anchors at both ends |
| `hidden` | dashed `--line` tiles, muted first letter | dashed |
| `active` | paper tiles, ink border, lift shadow, clue letter in `--clue` | hollow ▷ marker left in `--muted`; rises 2px on hover |
| `focused` | as active plus 3px border, lift shadow, raised 2px | ▶ marker left, blinking underline caret in the next blank |
| `solved` | green tiles, white letters | ✓ right |
| `given` | yellow tiles | "HINT" right |
| `unsolved` | paper tiles, dashed red border, red letters | ✕ right |

Tile states: `revealed` in an open rung uses `--clue`; `typed` and `empty` are paper. Rails (`.link`): `data-connected="false"` shows grey stubs with a gap, `true` shows solid green rails.

Every playable rung looks pressable at rest, so a player stuck at one end can see the other end is open too. Status markers sit outside the tiles (`.tiles::before` and `::after`), so they never change a word's width.

## Header

`.header` is a `1fr auto 1fr` grid: help (`?`) at `justify-self: start`, `HOPSCOTCH` centred, stats at `end`. The puzzle number (`.number`, e.g. `#2`) hangs off the title's right edge (absolutely positioned, 0.64em of the title, `--muted`), so the title never nudges sideways when the number arrives; the title is `clamp(20px, 6vw, 28px)` so the side columns leave room for it up to `#365` down to a 320px screen.

- `.header-button`: 36px round paper buttons with a 2px ink border and the lift, the same object as the panels' × (one rule styles both). 6px below them so the lift clears the header rule.
- Help is a 20px/900 `?`. Stats is a three-bar chart drawn in CSS (`--bars`, an SVG mask filled with `--ink`, 18px).
- The stats button stays live in every `data-puzzle` state. After a finished game it reopens the result card (with Share) rather than the bare stats overlay.

## Loading, no puzzle, error

`.game[data-puzzle]` drives these.

- `loading`: the skeleton is 7 `hidden` rungs of 5 empty dashed tiles with unconnected rails, at the real tile size, so the rows don't move when the puzzle arrives (only rung widths change, and rungs are centred). A slow wave runs down the ladder: each rung's tiles fade to 35% and back over 1.6s, 120ms apart. Lives show as full.
- `missing` and `error`: the chain is replaced by `.notice`, centred in the chain area: a small drawing in the chain's own language, then one line of 18px/800 ink text (max 22ch, balanced).
  - Missing: three ink anchor tiles with a dashed, unjoined rung dangling beneath on grey stubs, swaying gently (±3°, 3.2s) as if still on the anvil.
  - Error: the same rung in red, snapped and hanging crooked (9°), with one shake when it appears. Retry sits below: an ink pill (the primary action, like Enter), 42px tall, press drops 3px.
  - Lives are `visibility: hidden` (there is no game to lose), keeping their space so nothing jumps on Retry.
- The keyboard is faded and inert, and Reveal disabled, whenever `data-puzzle` isn't `ready`.
- The drawings are SVG data URIs in `--anchor`, `--unforged` and `--snapped`, with the palette hexes inlined; update them if the palette changes.

## Controls

- Keys and the Reveal button share one style: paper, 2px ink border, lift shadow; pressing drops them 3px.
- Enter is ink-filled (the primary action).
- Reveal letter is a pill with a "costs a ♥" tag (`.cost`: a `--bg` pill, 13px, with the header's heart drawn in `--life` by `.cost-heart`, muted when disabled), so the cost is part of the control and reads as a price, not an error. The heart has `role="img"` and `aria-label="heart"`.
- When the game ends, the keyboard fades to 40% and stops taking clicks, and Reveal shows as disabled.
- Focus ring: one rule for everything, 3px ink outline, 2px offset, on `:focus-visible`, plus `z-index: 1` so a key's ring sits above its neighbours. Header buttons, Reveal, keys, Retry, ×, Share and Next all use it. Rungs don't get the ring: the focused-rung style (3px border, lift, ▶) is the indicator and DOM focus always follows it, so a ring would only double it up while typing.

## Motion

Animations hang off the `just-*` classes main.ts adds and removes on `animationend`. `pulse()` only reacts to the element's own animation, so every `just-*` class must animate the element itself (a `hold` keyframe is fine when only children move).

- Right guess: tiles pop to green left to right (45ms stagger), rails snap shut with an overshoot 120ms later, the next rung hops.
- Wrong guess: rung shakes (360ms), blanks flash red, the new clue letter pops in `--given`, a heart falls off.
- Not enough letters: small nudge. Focus switch: small hop.
- Win: `.game.just-won` lasts 1.2s; every rung bounces and every rail pulses top to bottom (110ms stagger, done by ~1s). Show the result card after it ends.
- Loss: `.game.just-lost` lasts 1.2s; unsolved rungs flip in and sink into place top to bottom.
- `prefers-reduced-motion`: every animation runs at 1ms with no delay and once only, so the classes still clear and the loading wave and the sway stand still.

## Panels

All three dialogs are `dialog.panel` and share one look, written on `.panel`:

- Paper, 2px ink border, 12px radius, a deeper 6px ink drop (`0 6px 0`) so it reads as the top piece of the stack. Width `min(100% - 24px, 380px)`, centred by the UA. Contents are one centred column, 14px apart (`--stack`). Each fits 375×667 with no scroll.
- Backdrop: `--bg` at 85%.
- Close: the 36px round × (same rule as the header buttons), top right. Closes by ×, Esc, or a click on the backdrop (`closedby="any"`; browsers without it still have × and Esc).
- `.panel-title` (help and stats): 24px/900, sitting level with the × (negative top margin cancels the empty `form` row), 40px side margins so it never runs under it.

### How to play

`dialog.panel.help`. Opens by itself on the first visit.

- `.rules`: three left-aligned rules, 16px/600, 1.35 line height. Each is numbered in a 26px ink tile with light figures, a small cousin of the end-word anchors.
- `.example`: the real ladder in miniature. Each `.example-word` holds one `span` per letter (26px tiles, 3px apart, 15px/800): SUN and POT are ink anchors, FLOWER is green with a ✓, and the pairs are joined by short solid green rails (14px wide, 10px tall, 3px rails).
- The moment: 500ms after the panel opens, FLOWER's tiles pop from paper to green left to right (45ms apart), the rails snap shut (grey and squashed to green, with an overshoot) and the ✓ pops in. It is the same beat as a right guess, so the first thing a new player sees is what winning a rung feels like.
- `.example-caption`: 15px/800 `--muted`, "SUNFLOWER and FLOWERPOT", naming the two compounds the picture shows.

### Stats overlay

`dialog.panel.stats-panel`: the title, then `.stats-empty` (only when nothing has been played), then the `.stats` block with zeros.

- `.stats-empty`: 16px/800 ink in a dashed `--line` box, 7px radius. Dashed means "not yet", as with hidden rungs and the waiting Next button.

### Result card

`dialog.panel.result[data-outcome]`, opened with `showModal()` after `.game.just-won` / `.game.just-lost` ends. About 550px tall.

- Headline: 30px/900, green on a win, red on a loss (the words differ too). Detail: 16px/700 `--muted`. Loss copy is "Out of hearts. Close this to see the answers." so the way back to the chain is named.
- Squares: the share row's emoji as-is at 28px, 4px apart. They aren't redrawn in the palette on purpose: in the game yellow means "the game gave you this word", in the share text 🟨 means "solved after a mistake", so the card shows exactly what gets shared rather than reusing tile colours with a different meaning.
- Share: ink pill, 48px tall, up to 260px wide (the primary action, like Enter and Retry).
- Toast ("Copied"): a green pill exactly the size of Share laid over it (negative top margin of one row plus the gap), with a ✓, so the button itself appears to turn into the confirmation. No layout shift.
- Failed toast (`.toast[data-failed]`, "Couldn't copy"): the same pill in red with a ✕, and it shakes like a wrong guess instead of popping. White on red 5.7:1.
- Next: 42px pill. While counting down it is disabled: dashed `--line` border, `--muted` tabular figures (dashed means "not yet", as with hidden rungs). When the puzzle is ready it becomes a paper button with the lift.

#### Card moments

- Win: backdrop fades in (240ms); the card springs up from 40px below at 85% scale with an overshoot (480ms); the squares pop in one by one (70ms apart from 260ms), like the tiles did.
- Loss: card and backdrop wait 700ms, then settle in over 600ms (fade, 16px rise, no bounce), so the revealed answers stay on screen for a beat first. This also plays when a finished loss is reloaded.
- Reduced motion: the global rule makes all of it instant.

## Stats block

`.stats` stands on its own (the result card and F4's stats overlay both use it).

- Numbers: a 4-column grid, value 28px/900 tabular above the label (12px/800 uppercase, 0.04em tracking, `--muted`). The `dt` comes first in the markup and is flipped visually with `column-reverse`.
- "Mistakes" title in the same label style.
- Distribution: rows of a 20px label column and a bar. Bars are `--muted` with white right-aligned counts (5.0:1), 4px radius, at least 28px wide so a 0 still shows; width is `--fraction` of the row. The lost row's label is a red ✕.
- Today's bucket (`.bar[data-today]`, set by `showResult`) is green on a win or red on a loss, plus a 2px ink drop so it isn't marked by colour alone. The stats overlay doesn't set it.

Contrast on paper: ink 18.6:1, muted 5.0:1, green 5.8:1, red 5.7:1; white on muted bars 5.0:1, on green 5.8:1, on red 5.7:1.
