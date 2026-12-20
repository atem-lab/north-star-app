# The app's shell (D-412, answers Q-036)

Picked 2026-11-19 on the talk preview's port (scratch, 5193) after many rounds: "tamam güzel implemente et".
North Star is the canvas first, and also a place to talk (threads, channels), to run tasks (decks and their days) and
to keep documents; the agent beside all of it. This is where each opens.

## The rule

- **The canvas is home.** With nothing docked it fills the window, square (D-387's sheet closed). It lifts and floats
  as a sheet only while something is docked beside it.
- **Places:** Talk, Tasks, Docs. Each opens first **beside the canvas**, as a column on the left, on the ground under
  the sheet (EdgeColumn, D-387, D-395), exactly as a right panel lies on the right. `full` turns it into **the page**:
  the whole window, as the canvas is (D-457, below); `beside the canvas` or Escape puts it back; the column's `×`
  closes it. One place open at a time.
- **The right is one column** (D-435): the thing selected (a card's, a task's panel, D-219) and **the agent** (D-312, its
  orb in the corner while closed, D-407, D-408) share it by tabs, what came last in front. Its column has `full` too (D-424): the agent as the page, its chats
  beside the conversation, the canvas still beside it; it works alongside a place, never as one.
- **The HUD is the spine (D-496):** what follows stands in one paper column on the left (DESIGN.md §HUD): the page's
  actions in its middle, the places at its foot as rows with words (no `Canvas` row: the canvas is the cover on top;
  from a page, back by its own `beside the canvas` or Escape). Where the lines below say bare buttons on the ground, or no
  canvas button, this holds.
- **The HUD on the left edge, bare buttons on the ground, nothing round them:**
  - the **open page's actions** at the middle of the left edge: the canvas's side nav (`+`, fit, the compass, `?`);
    a page's own while it's the page (Docs: write, upload, the compass; Talk and Tasks: the compass);
  - the **places** at the foot, over who's here, you and the gear: Talk (its count of mentions or a dot for new),
    Tasks (its count of tasks given to you), Docs. Lit while open beside the canvas or as the page. There is no
    canvas button: closing a place goes back to it.

- **The canvas between columns** (D-435): moved, with the sheet's time and ease, by half of what the two sides take, so
  its middle is the sheet's; never zoomed; exactly back as they close. Fit, go to, following, what's made, a pane beside
  a plane, a document read beside its list and the docks all work in what's seen of it (`canvasArea`).

## What each place shows

- **Talk** (D-435): beside the canvas the list, two lines a row; a conversation opens in the column with the list as a
  rail of glyphs on its left. As the page: the list, the conversation at a reading width, and what it's about.
- **Tasks:** tabs for the canvas's decks, `mine`, `all · days`. Beside the canvas: the deck's board (KanbanView),
  mine as rows, all · days as the timeline. As the page: the board and its days side by side, the line between them
  dragged. A plane's linked deck (`⇆ deck` in a plane's dock) opens in Tasks too, linked to it (D-422); the side
  nav's decks button and `t` open the Tasks place.
- **Docs:** every document the workspace keeps (D-232), the ones you may see. Beside the canvas a list; a document
  opens in the list's place. As the page: the list on the left, the document read on the rest.

## Steps

1. **The places and the HUD** (built 2026-11-19): `places/placeStore.ts`, the pages at the HUD's foot (`PlacesTools`),
   the side nav's decks button gone, Talk's conversation in the list's place, Tasks and Docs as columns, `full` as the
   page in the main sheet, the page's actions in the middle.
2. Talk's page in lines; its look on touch and narrow windows.
3. **Folders and files** for Docs (D-415, built 2026-11-19): `folders/` (a name, the folder it's in), a document's
   `folderId`, rules (content shapes), export/import; Docs' path, folder rows, the page's tree, a new folder, a
   document's folder as a dropdown. Pushed only once the rules are deployed (the user's yes first).
4. **Channels** for Talk (D-416, built 2026-11-19): a thread `on: 'channel'` named by its `targetId`; CHANNELS on top
   of Talk's list, `+ channel`, the first message makes it; no resolve, no chip. Its rules go live with D-415's.
5. **The side view (D-300) folded into Tasks** (D-422, built 2026-11-19; planned the same day; the user picked: a plane's linked deck opens in the
   Tasks column on the left, and following follows into Tasks). One commit each:
   1. Tasks' state in one store (tab, days, `linked`) and one opener `openTasks({ deck, days, linked })`.
   2. The `linked` strip in Tasks (`⇆ linked to 01 Pazar · its cards only  [all decks]`): a task picked glides the
      focused plane to its card, a card picked there lights its tasks; opened from a plane the column starts wider.
   3. The callers: a plane's `⇆ deck` / `⇆ timeline`, a deck's `⇆ days` (its days only while it's in focus), the task
      panel's `show on board|days`; the task panel on the right as the thing selected (no `full`).
   4. The agent (`src/agent/ui.ts`: `showBesideNow`, `currentView`) on Tasks; its tests and `job demo` on the stub.
   5. Following: presence `tasks` carries the Tasks place's tab (same field and format, no rules change).
   6. Deleted: `TasksSide`, its gallery, `sideState.ts`, CanvasView's split, Escape and shade code for it, the
      cursors' `sideOpen`, busy.ts and realm.ts entries; `Days`, `Mine`, `BoardAndDays` move to Tasks' file.
   7. A decision (D-300's side view gone), the side-view lesson's next version, a release line, DESIGN.md.

## Consistency (D-419, 2026-11-19)

After a design review of every place (a subagent judging screenshots against the three):
- **One head for every place**, beside the canvas and as the page (`PlaceHead`): its name big, what it shows beside it
  (Talk's scope, Tasks' tabs: one row, no second bar), its tools, `full` / `beside the canvas`, `×`.
- **An item opened in the column keeps the place's head**; under it one back row (`‹ threads`, `‹ Research`) and the
  item's own actions. The conversation has no `×` of its own there.
- **One find field** under the head in Talk and Docs (`PlaceFind`); Docs' finds cross folders, each with its path.
- **Workspace-wide places:** Tasks shows every deck in the workspace (this canvas's first), a tab saying the plane it's
  linked to or the canvas it's on; Docs marks a document shown on the canvas; Talk's channels stand in every scope.
- **The breadcrumb on a page:** `workspaces / <name> / <place>`, the name going back to the canvas; the canvases'
  switch is the canvas's only.
- **The page grows out of its column** as `full` is pressed (D-457: with focus's ink).
- **Docs as the page:** columns name · by · changed · size, sorted by their heads, while nothing is read beside it.
- A deck's tab shows one number (its own).
- Talk's page has `new channel` in the HUD's middle, as Docs has write and upload.
- Then (the small ones): a find in Tasks too (a deck's board through its filter's `text`, mine's rows); Docs' list keeps
  name · by · changed beside a document read; a channel's head the same three lines as a thing's (kind, name, how
  long) without a face; the days pane's scale one dropdown, so its dock stays one row.
- Touch (2026-11-20, a tablet and a phone): columns never wider than the window, the agent's orb and the kind guide
  step aside on a phone, two fingers zoom, a wrapped console hangs under its piece.

## The page is the whole window (D-457, 2026-12-03)

_Since D-516 (docs/specs/panels.md, step 5) the page comes by its column's edge pushing the canvas off, not by focus's
ink; the column's list stays at its left with what's open beside it, their heads on one line; its actions are in the
spine, not on a row on top; Tasks' decks are that list. Where this section and the next say otherwise, that holds._

- **It looks as a piece in focus does:** the window's black, the breadcrumb alone on top ending with the place's name
  (`workspaces / Pazar / Tasks`), the HUD's buttons on the left, a dock on the foot where what's shown has one. No head
  band and no name of its own (this replaces "one head" above for the page; beside the canvas the head stays).
- **What the place shows and its tools** (Tasks' tabs, Talk's scope, find and new channel, Docs' tools) stand on the
  breadcrumb's row, at the right, `beside the canvas` last. No `×`: Escape and that button go back beside the canvas,
  where the column's `×` closes the place.
- **The way in** is focus's ink (`ui/foundation/ink.ts`): the page spreads from its column's box, cell by cell on the
  9 px grid, in 820 ms, while the sheet covers the column; its colour turns from the ground's to black; its row of
  tools comes once the ink is most of the way. **The way back** runs it backwards in 700 ms while the sheet uncovers
  the column. The canvas under it is hidden only while the page covers it. Reduced motion: no ink.
- **With a column on the right** (the agent, a card's panel) the main screen is a lifted sheet and the page is in it,
  as the canvas would be: the ground paints round it, what's in it keeps inside the sheet's edges.
- Not yet: the agent as the page.

## Inside each page (D-459, 2026-12-03)

Where this differs from "What each place shows" and "Consistency" above, this holds for the page; beside the canvas
nothing changed.
- **Docs is a file explorer.** The tree of folders always on the left, bare on the page: All files, every folder under
  the one it's in, an arrow folds it, the one you're in a filled row, counts at the right. Beside it the path
  (`All files / Pilot / Receipts`, each part a link up) with the find at its end; under it the list: folders first as
  rows, then documents, heads that sort (name · by · changed · size). A document read takes the list's place at a
  reading width: the path ends with its name, `‹ back to <folder>` under it, the tree names its folder's documents with
  the one read marked. The foot dock: `list / shelf` and the kind; for a document read its folder, share, edit, place,
  download, delete, close. `edit` writes it there (D-460): its title a field, its text the editor, the dock only
  `done`, Escape back to reading first; a document made on the page opens written the same way. The rail's middle makes things (folder, write, upload). Narrow: the tree goes, the path stays.
- **Talk.** The conversation is the page: one reading column in the middle (head, lines, prompt one width), the list in
  its left margin, what it's about in its right, no lines between. The prompt is a tab on the foot and the lines stand
  on it; what scrolls under the head fades. Under the head a line in the thing's colour. The aside: a card's real
  neighbours on its plane, the thing ringed (a press shows it on the canvas); a channel's name and facts; who is in
  it. Nothing picked: what's new, `open it`, `new channel`. A new channel is named in the conversation's place. Find
  opens on top of the list. Narrow: the aside goes (faces in the head), then one column.
- **Tasks.** A deck's board alone in the middle, fitted (0.7–1), its days a floor under it, the line between dragged
  (two whole rows to start, more scrolled); `days` in the dock closes them. One foot dock: `filter lanes setup days`,
  the scale, `‹ today ›`; linked to a plane, its name says so (`all decks` first). Tabs and the find (a glass that
  opens a small field) on the breadcrumb's row; past four decks `decks N ▾`. `SOON` only while the days are closed.
  `mine` a reading column; `all · days` a timeline as in focus; no deck: words and `+ deck…`.
- What a person does on each is held by tests/flows/places.flow.mjs (2026-12-19): making, reading and sending there, and
  Escape back step by step. Enter in a document's title goes on to its text.
- **Moved and named in the tree (2026-12-19).** A document (its line, its sheet, its name in the tree) or a folder is
  dragged into a folder in the tree, in the list or in the path, All files for the top: the one that would take it is
  lit, a folded one opens after a moment, Escape puts it back, one undo step (`folderDrag.ts`). A folder never goes into
  itself or what's in it. Only who may move it can hold it (a viewer their own documents). A folder's pencil renames it
  where it stands in the tree; a new folder is named there while a document or what was found has the list's place.
- **Under a finger (2026-12-19)** a row's rename and delete are always there, the row ending before them: they only showed
  to a pointer that hovers, so a tap on a row's end pressed a delete nobody saw.
- **Moved without dragging (2026-12-19).** A row's end has `move` between rename and delete, beside the canvas, on the page
  and on a phone: a menu of the folders it may go into, for a finger and the keyboard.
- **The tree's width (2026-12-20).** The line between a page's list and what's open is dragged, 240 to 640 px and never over
  half the page: one width for Talk, Tasks and Docs, kept in this browser; a double-click puts it back.

## The address (D-423, 2026-11-20)

The place open and what's open in it are in the address, so a reload brings them back and a link opens the same place
for whoever it's sent to (`places/placeAddress.ts`):
- `?place=talk|tasks|docs` beside the canvas, `?page=…` as the page;
- Talk `&thread=<id>`; Tasks `&deck=<tab>` (a deck's id, `mine`, `all`; only once one is picked), `&days`,
  `&linked=<plane>`; Docs `&doc=<id>`, `&folder=<id>`.
- Read once, on arriving at a workspace (no place named: every place closed); after that the stores lead and the
  address follows, always in place: opening or closing a place is never a step back. A focus or another canvas
  writing the address keeps the place's keys.

## Not yet

- Talk's draft (a conversation being started) and a place's find are not in the address.
