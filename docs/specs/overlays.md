# Windows and menus: one look, fewer parts (D-482)

The user, 2026-12-15: every window and menu should look the same and there should be no part without a reason. Picked
from three rounds of looks (`.demo/overlays/`, not in git): **paper head** (the head of a window or menu is paper, the
body dark), its entrance the kit's `Appear` (no new animation), and **signal red** for deleting instead of the neon
magenta. No terminal look in what's redone: no `>` line, no `# SECTION` heads, no mono glyph columns.

## 1. The colour for deleting

- `--danger` (dark `#ff4b55`, light `#c9202c`, 5.1:1 on the light page), `--wash-danger` for its hover, `--on-danger`
  for words on its fill (black in dark, white in light). A failure is the same red: `--ended-ill` is `var(--danger)`.
- It is used for deleting, leaving, removing: Button's `danger` and `hazard`, a menu's delete row, the hazard confirm,
  a chip's `×`, the agent's proposed deletes. The magenta stays for what it means elsewhere: the problem card, a lead
  number, something new, the `+`, the light's run of colours.

## 2. A window

Every window is the one `Window` (src/ui/patterns/Window.tsx), and its anatomy is Window's own:

- **head** (`title`, with `context` over it: the small caps line naming what it's about, `Pazar`, `Matrix`):
  paper (`--paper`, words `--on-paper`), the close `×` in it at the right. `tone="danger"`: the head is
  `--danger`, its line too. Or down the left side (`head="side"`, D-491): the paper a column the window's height, the
  title on top and what the window moves between under it (`nav`), the close in the body's top right; below 640 px
  it goes back on top with its nav as a row.
- **body**: the page's black, the reading font.
- **foot** (`foot`, and `aside` on its left): the answers on the right, the go last.
- its entrance the kit's `Appear` (cell by cell), its line `--line-hover`, square (D-479).

What was its own window before, now on that anatomy:

| Was | Now | Why it stays a name of its own |
|---|---|---|
| `Dialog` | `Window` with `title` and `foot` | none: deleted 2026-12-15, its last caller (the workspaces page's naming window) a `Window` |
| `HazardConfirm` | `Window tone="danger"` + its answers | the question's rules: cancel focused, a press on the dark does nothing, `alertdialog`, it breaks apart on leaving. No tape |
| `WizardShell` | `Window` with `title` (the thing made) and `foot` (back · cancel next make) | steps, Enter steps on, the preview |
| `Settings` | `Window` with `head="side"`, `title` `Settings`, its pages the `nav` (D-491) | its side list and pages |
| `DocReader` | `Window` with `title` (the document) | its reading column |
| a document's "Share it with everyone?" | `Window` with `title` and `foot` | none: a plain small window |
| onboarding's `Pages` | stays `look="bare"`: its own shape (D-316) | a lesson isn't a window about a thing |
| the finder, the guide (PromptOverlay until D-495) | the finder the Window bare with a paper head, the guide a book with the side head; PromptOverlay gone (D-495) | |

## 3. A menu (step 2, after the windows)

One shape for every menu that holds actions (the `⋯`, a right-click, the `+`):

- **head**: what it's about, paper: a card's badge and name with its state, a workspace's colour and name.
- **side by side**: what you do most, as squares (icon over a word).
- **rows**: the rest, each with a short line under it when the word alone doesn't say it, and a value at its right.
- **deleting apart** at the foot, under a line, in `--danger`.

A menu that picks a value (`Select`) keeps rows only: a head with its name, the picked one ticked, a line under each
when it helps. The finder: a search field in the head, results grouped by kind, `Here / Everywhere` a switch in it.
`InPlaceMenu` goes into the one panel; one positioner (`Popover`) for every menu.

## 4. Steps

1. `--danger` and its uses (§1). **Done.**
2. Window's anatomy and every window on it (§2); Dialog's last caller with the workspaces page's session. **Done**
   (2026-12-15): the naming window a `Window` with its title and foot, `Dialog` deleted.
3. The menus (§3): the action menus' new shape, Select, the finder; the prompt line goes. **Built (2026-12-15)** in
   the one panel (`PromptPanel`): `MenuHead` on paper, `quick` squares, icon rows with `sub`, deleting at the foot, a
   field to find in only for a long list (`FIND_FROM`), a short one holding the keys and its Escape; on it the canvas's
   right-click (a card, text, a link, a piece, a selection, the plane, a document) and the workspaces page's `⋯`.
   Then every other menu on it: the `+` (pieces and cards as squares, text as rows), a setup's start over, people here,
   every deck, the canvases' switch (its new and rename too), move-to and where it is, bringing a card; the finder and
   the guide get the magnifier and the new rows. Each thing's small picture drawn (`glyphs.tsx`, now the icon catalog's `src/ui/icons/kinds.tsx`, D-528: text's kinds, a card,
   a package), no font's box glyphs left in a menu.
4. One positioner; hand-made portals onto it; check:kit refuses a window head or a menu frame by hand. **Built
   (2026-12-15):** `Popover` is the one door for what floats (floating.ts' `useFloating` with a `Place`: below, above
   or beside an anchor, lined up with its end, or at a point inside a space, the canvas's seen part between the docked
   columns), fixed to the viewport in a portal in the menus' layer, placed again as it grows. On it: `Menu` (its own
   placing and its HUD-only portal gone; every trigger's menu now over a docked column), `ContextMenu` (`at` in client
   px, `within` its space), `Select`, the timeline's card picker. Gone with it: the canvases' switch's, move-to's and
   the workspaces page's own layers and portals. check:kit's `paperHead` (`background: var(--paper)` outside the kit)
   and `menuFrame` (PromptFrame composed by hand) refuse new ones; today's five (the workspaces page's right cards'
   head, the agent's `/` list, the matrix's two pickers, Talk's `@` list) wait in the baseline. `InPlaceMenu` stays
   apart: it is laid in the page, not floating.
