# The island and things opened beside the canvas (D-534)

Picked by the user on 2026-12-22 from `.demo/console/` (port 5471): **R3** (what you open shares the screen with the
canvas, a line between them), **I** (the console a floating island), and the piece's spine **as it is today** (it
widens over the contents while pointed at).

Why: testing media in the real app (media.md, part 2), the focus of a site showed a band at the foot in the site's own
colour (often blue) with the console in its middle, the band taking room for nothing; the console's look had long
been one the user wanted to redo; and a site or a document had to take the whole window to be read or used.

## 1. The island (I)

- Every focus dock (FocusDock: a piece in focus, a pane beside a plane, Tasks' and Docs' docks) is an island: a small
  bar floating over what's open at the foot's middle, with nothing behind it across the foot (no band, no ground
  strip); what's open goes from edge to edge under it.
- Its cells are glyphs from the icon catalog (D-528), each saying its word when pointed at (D-508); its kind's glyph
  first in the kind's colour; what's made of words today (`filter 2`, `linked · 2`) keeps its count on its glyph; go
  last (`unfocus`, `close`, ⤢).
- It steps back while you work: after the pointer has moved over the content, away from the foot, for 1.6 s it fades
  and sinks 12 px, and takes no presses. It comes back when the pointer rests, comes within 120 px of the foot, or
  the keyboard reaches it; it stays while a drawer or setup of it is open, while it is pointed at, and on touch until
  the content is tapped (a tap on the content brings it back too). Reduced motion: it fades only.
- A drawer (filter, linked, lanes, view) opens over it, its upper floor, as today.
- The bars under a selection (a heading's, a link's, a matrix cell's) take the same cells and look, at the selection,
  never stepping back (they are the selection's).

## 2. Opened beside the canvas (R3)

- A media piece (a link, a picture, a video, a recording, a document) opened (`focus`, a double-click, `use it here`
  when it is too small to use where it is) opens beside the canvas in the right column, not as the page.
- The canvas stays level: not lifted, no shadow, a line between the two. The line drags (the column from 25 % to 75 %
  of the window, kept in this browser; half to start).
- The island's ⤢ makes it the whole window (today's focus) and back; Escape closes it.
- One at a time: something else opened there lets it go (D-527). Planes, matrices, tables, decks and timelines keep
  their focus as today: they are places of their own.

## 3. The spine

Unchanged (the user's pick): it widens over the contents while pointed at.

## 4. Steps

1. The island: FocusDock and every dock on it; glyphs for the dock's actions (catalog first, new ones drawn there);
   stepping back; gallery, flows, situations, the `dock` lesson and a what's-new line.
2. The selection bars on the island's cells.
3. A media piece opened beside the canvas (R3): the right column holding it, its edge, the level canvas, ⤢; flows,
   situations, the media lessons.
4. Found in testing (media.md part 2): a picture, a PDF or slides in their piece leave a band on the left or top and
   are cut on the right or bottom: found and fixed, a failing flow first.
