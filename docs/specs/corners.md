# Corners: one scale, picked by size (D-456)

> **Since D-477 (2026-12-14) buttons are square** (atem-lab.com's "Çizgi", docs/specs/controls.md): the control step
> below holds for fields, rows and chips, no longer for a button, a tab, a trigger or an option.

Status: built 2026-12-03, not committed; the user chose "soft" for the controls and asked for every corner to be gone
through. Before and after, on the real components: [button-preview/corners.html](button-preview/corners.html).

## Why

A thing's corner used to come from what kind it was. Every control was a full pill whatever its size (D-384), so a
16 px chip, a 24 px button, a 32 px field and the notice were all "fully round"; surfaces had 14, 16 or 24 px. Nothing
lined up with the menu or the window it sat in, and the pill was the only fully round family beside cards, menus and
windows that all had a corner.

## The rule

**A corner comes from how big the thing is, on one ladder. A thing inside another is a step or two smaller, so their
corners run side by side. Only what is a dot is a circle.**

| Token | px | For | Before |
|---|---|---|---|
| `--radius-chip` | 4 | up to a line of small text tall: chips (tag, kind, soft), a card's type badge, a card named in a message, a competitor's feature rows, `+ N inside`, people here's name tip; tags on canvas cards | pill; square on the canvas |
| `--radius-control` | 8 | a control or a row, 24 to 36 px tall: a field, a picked row in a menu, the side list's row, Docs' tree rows, a thread's glyph and tools, a piece's console (× its zoom) | pill, 6 or 14 |
| a button | height × `--control-round` (⅓) | Button and what composes it (tabs, tick rows, triggers, options): 8, 10, 12 px at `sm`, `md`, `lg`, and right when a console grows with the zoom | pill |
| `--radius-box` | 12 | several lines: a textarea, a message, the composer, an option card, a tip, the notice, a thread's row; the top corners of the foot's dock, a setup, the agent's box | pill, 12, 14 or 16 |
| `--radius-menu` | 16 | what floats: a menu, a popover, several notices at once; a card on the canvas (`--w-card-radius`, world px) | 16 |
| `--radius-window` | 24 | a modal, the hazard box, the main screen as a sheet | 24 |
| `--radius-full` | circle | only a dot: lamps, marks, counts, people (and the pill that hugs a person's circle), a slider's knob, thin bars | circle |

Nesting: a chip (4) in a row (8) 4 px in; a row (8) in a menu (16) 8 px in; a box (12) in a window (24); a menu (16)
over a window (24). `--radius-well` is gone (it is the box).

## Not changed, and why

- **Pieces, sections, text and sticky notes on the canvas are square.** The canvas is the paper: what is drawn on it
  is square, what is held or floats (cards, controls, surfaces) is round. Rounding pieces would touch their band, the
  name cut into the top edge, the marks and the focus's ink; it is its own round of previews if wanted.
- **A count (`CountBadge`) is a circle**: it is the dot with a number in it.
- **Cards** keep 16 (8 a line tall), squircle.

## To see in the real app

A console at 25 % and 400 % zoom; the HUD's tools' shade (a 10 px box now, not a circle); touch.
