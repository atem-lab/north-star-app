# A piece's spine (D-500)

What a piece on the canvas wears around its contents: one coloured column on its left edge, the **piece spine**,
holding its kind, its name and its tools. It replaces the name in the top edge with its kind's tab, the 2 px band
and the console pill under the piece. Picked by the user over three rounds of demos (2026-12-17):

- `.demo/piece-look/` (five directions), `.demo/piece-spine/` (the spine's six variants: "Araçlı sırt" picked),
  `.demo/spine-tools/` (links, tools that don't fit, edit mode), `.demo/spine-final/` (the final look, served at
  http://127.0.0.1:5471/.demo/spine-final/). The final one is the reference: when this text and it disagree, ask.
- Picked: **L0** (links as today; replaced by the seam, D-503), **O2** (tools that don't fit go into `⋯`), **E3** (edit: the spine turns black),
  **the flag** (small on the screen, the spine thins to a line and the name becomes a flag).

Not to be confused with the workspace's spine (D-496, `Spine.tsx`, the HUD's paper column). In code this one is
`PieceSpine`.

## 1. The look, state by state

**At rest.** A column 28 screen px wide down the piece's left edge, graphite (`--piece-card`), the kind's colour
(`--kind`, `PIECE_TONE`) only in a 3 px strip along its outer edge (`--piece-spine-strip`) and in its glyph; the name
and tools in the page's ink (D-513, replacing the column in the kind's colour with dark ink). From the top: the kind's icon, then the name written up the spine (bottom to top,
Mona Sans caps, `nameNum` dimmer). The contents start right of it. No band on top, no name in the top edge, nothing
outside the piece.

**Pointed at** (or tapped once on touch, or the keyboard in it). The spine widens to 40 px over the contents (the
contents don't move) and shows its tools as a column of icon buttons under the kind's icon (the kit's ButtonGroup
`cells`), the one pointed at or reached by the keyboard saying its short word on a tag on a menu's frame beside
the spine (D-513). Order, first to last: `focus`, `edit`, `link to…` and, once stuck, `unlink` (lenses),
`frame`/`unframe`, `comments`, `where`, then the kind's own (a table's pager, a timeline's weeks, the documents'
tools). What doesn't fit goes into `⋯` (O2), which opens the kit's menu panel (D-482) beside the spine; it and the
piece's right-click are one menu of its tools as squares (`spineEntries`, D-503), the right-click adding comment and
the canvases' moves. `link to…` is a square there that turns the menu into the planes it can stick to, nearest first,
the one it's on marked (picked again, nothing written), a field to find in from nine (the kit's `opens`); Escape goes
back to the squares.

**The keyboard.** A piece's glyph (or its flag when small) is one Tab stop: focused, the spine opens; Enter goes into
its tools, Tab on through them; the menu key or ⇧F10 there opens its right-click (on a flag Enter does too).

**The name comes first.** Before tools are laid out, room for the whole name is kept; the tools get what's left,
one slot always (`focus`, or `done` in edit) plus `⋯`. Only a very long name on a short piece is still cut with `…`,
its whole name on hover.

**Linked: the seam (D-503, replacing L0's `⇆ 01` on the spine, picked from `.demo/piece-polish/`).** A stuck lens sits
against its plane, no gap. Along the edge they share, a graphite band with a 2 px line in the plane's colour down its
middle (D-513), 4 screen px, 6 while either is pointed at, with `unlink` in its middle for an editor (its word names
the plane); apart, a line in the plane's colour, and pointing at it (an unseen wider stroke holds the pointer) or at
either piece puts `unlink` in the line's middle (D-513). `unlink` is a spine's cell: graphite, its glyph in the plane's
colour. A lens stuck before D-503 sits a grid step out, the seam filling the step, until its plane next moves. The
spine's `link to…` and `unlink` link and unlink; nothing about the plane on the spine or the flag.

**Polish (D-503).** The icons are one outline set ("Çizgi"): the kinds' and the tools' on a 20 grid, a 1.6 stroke,
square ends. The glyph and each tool sit in a cell a little taller than a control (34 px) at 18 px; a hairline over
the tools. Every tool alike, at rest and in edit (D-505, its look D-513): a menu's square, a soft wash (`--wash-2`)
with the glyph dim; pointed at, focused or its menu open, the glyph in the strongest ink; its word on a tag on a menu's
frame beside the spine; only deleting keeps its red (glyph red, a red wash when pointed at). It opens at once. Pieces have no corner L's: a peer's selection and a drag's landing are a line round it,
edit's corner handles small squares inside, its line inside the edge drawn over the contents.

**Edit (E3).** Nothing is added outside the piece, its size, place, spine width and contents stay exactly as when
done (the user's rule: what you see while moving and sizing is what you get). The spine turns black, its icon,
name in the kind's colour, its tools as at rest (D-513; black in both themes, so it reads dark's colours,
`data-ground`); a 1.5 px line in the kind's colour inside the piece's edge; the resize handles inside the edge in the
kind's colour, on every corner and edge, the spine's side too (D-513). Tools: `done`, `frame`/`unframe`,
`move to…`, `also on…`, `delete` (its glyph red, a red block when pointed at), the rest into `⋯` as above. The name is typed where it reads, on the spine
(Enter or Escape ends edit, as `done`). No `>` and no `17/80`: the limit stays (`PIECE_NAME_MAX`). `delete` still
asks in the hazard confirm.

**Small on the screen: the flag.** When a piece is narrower than 240 or shorter than 110 screen px, its spine thins
to a 6 px line in its colour and the name becomes a flag: a graphite block with the strip on its edge (D-513) across
the top-left, inside the piece, starting where the line starts (a Γ). The flag is as wide as the name, never wider than the piece, two lines
at most (Mona Sans 12 px caps; 10 px under 150 px wide, 9 under 100, where the kind's icon drops out). Decided per piece from the shown zoom, so a big plane
may still wear its spine while a short timeline beside it flies a flag. No tools while flagged: a double-click
focuses, a drag on the flag moves (as the spine does). This replaces the name growing down onto the piece (D-372)
and the kind tab going wordless under 50 % (D-370).

**Selected, others' selections, carried.** `Marks` as today (D-265, D-272), tone the kind; a carried piece's
landing L's as today.

**Unframed (`open`).** See §4: not settled.

**Light theme.** The spine's strip and glyph are the piece's `--kind-*` set (D-498), which already has light values;
the graphite is light's `--piece-card`. E3's black spine stays black in light, in dark's colours.

**Reduced motion.** The 40 px widening and the `⋯` panel appear without the slide.

## 2. Where it goes in the code (from a read of the code, 2026-12-17)

Today almost all of a piece's chrome is `PieceBoxOf` in `src/views/workspace/canvas/CanvasView.tsx` (≈ L1487–1784)
with `CanvasView.module.css` (≈ L36–508): `KindTab`, the name (`.name`, `useNameFills`, `nameSize`, `data-wordless`),
the band (`.piece::after`), `PlaneConsole` (≈ L1887–2024) on the kit's `Console`, `NameField` (≈ L1789), `Marks`,
the bonds (≈ L1328–1379), the unframed morph (`ghostWindow`).

- New `src/views/workspace/canvas/PieceSpine.tsx` (+ `.module.css`, `.gallery.tsx`): the spine in all its states,
  the flag, the tools from one ordered list. It takes over what `PlaneConsole` decides (who may do what, viewers'
  `linkAt`, the comment count, `⧉ n`), which moves to a hook (`usePieceTools`) both read while they coexist.
- `PieceBoxOf` lays the contents right of the spine (the spine's width in world px is its screen width ÷ the shown
  zoom, as the name is sized today) and drops `KindTab`, `.name`, the band and `PlaneConsole` for framed pieces.
- The kit grows first (D-326): a name typed up a column (`Field` with a vertical look, or `CommitField`'s), icon
  buttons at the spine's slot size (`Button icon`), `Marks` with handles inside the edge (`inside`). Each with its
  gallery.
- Sizes are tokens (`--piece-spine` 28, `--piece-spine-open` 40, `--piece-spine-thin` 6, `--piece-spine-slot` 32,
  `--piece-flag-*`); the flag's thresholds (240, 110) and the name's room per character go to
  `src/ui/foundation/feel.ts`. No mono (D-495).
- What the flag reads is the shown zoom (`useShownZoom`, D-278); a pan draws nothing (D-279); the spine is
  screen-sized chrome (`data-screen-sized`, hidden while zooming as the console is).

## 3. Steps (each one checked and committed apart)

1. *(Done 2026-12-17.)* **The kit's parts:** the vertical name field, `Marks` inside, any Button size the slot needs; tokens; galleries.
2. *(Done.)* **`PieceSpine` alone** in the gallery: rest, pointed at, linked, edit, flag, long name, a short piece, light
   theme, reduced motion; nothing in the app yet. The user looks at it there before step 3.
3. *(Done, with 4 and 5: b3fa2777.)* **Framed pieces wear it:** `PieceBoxOf` switches; `PlaneConsole`'s tools move to `usePieceTools`; edit (E3) with
   the name typed on the spine; the band, `KindTab`, `NameField`'s look and the console pill go for framed pieces.
4. **Links (L0):** `⇆ 01` on the lens's spine, unlink from its tool; the bonds unchanged. *(Replaced by the seam, D-503.)*
5. **The flag**, per piece on the shown zoom; D-370's wordless tab and D-372's grow-down go.
6. *(Done: bc268848; the old console deleted, a workspace's budget 922 KB, the user's call.)* **Unframed and touch** once §4 is answered; the kind's own tools when unframed.
7. *(Done: the welcome v5 and piece-made v3, a release `2026-12-17-piece-edge`, the glossary's console; flows
   tests/flows/piece-spine.flow.mjs; situations pieceSpine.situation.ts; DESIGN.md, consistency.md, surfaces.md.)*
   **Lessons and checks:** the console, edit, unframe, stick and done lessons rewritten with a version bump and a
   `releases.ts` line (D-315); their scenes (`console-appear`, `edit-move-resize`, `edit-done`, `unframe`, `stick`,
   `canvases-share`); flows (`writes.flow.mjs` 4.5, `remaining.flow.mjs` 1.8, 1.14, 1.15, 5.1) moved to the spine,
   new ones: `⋯` opens and runs a tool, a flag drags the piece, edit keeps the piece's box; situations: a piece flagged,
   a piece in edit; DESIGN.md §Pieces, consistency.md (Surface, Console, Names), surfaces.md (Consoles) brought in line.
   `check:kit`, `check:tokens`, `check:gallery(:live)`, `check:scenes`, `check:flows`, `check:situations`,
   `check:bundle`, `npm run build`.
8. **The user sees it in the real app** (dark and light, a console at 25 % and 400 %, touch) before it's pushed.

## 4. To ask the user before step 6

- **Unframed pieces:** today an unframed piece is ink on the page, its name a heading line (`04 ── RIVALS`, D-267).
  Recommendation: it keeps no spine at rest (its heading line stays) and shows the spine only while pointed at,
  selected or in edit, so ink stays ink.
- **Touch:** a first tap shows the spine's tools as the console's did, a second focuses (D-264's rule kept).
- **Comment chips** (`ThreadChip`, bottom right) stay where they are.
