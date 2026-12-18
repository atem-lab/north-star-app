# Flows: what to check, step by step (D-455)

`npm run check:flows` runs `tests/flows/*.flow.mjs` in headless Chrome on the demo realm's stages
(`src/demo/flowStages.ts`, opened as `demo.html#flow=<id>`). The keys and clicks are real, the clock moves only by
`f.tick(ms)`, and `f.state()` reads the route, the canvas's view, the docked columns and the sheet. This page lists the
flows to write, most valuable first. Each one: the steps, what must be true at the end, and what it needs.

**Needs**, in short:
- **ready**: the stage and the helpers as they are today.
- **stage**: a new stage in flowStages.ts (another fixture or view) or a new reading in `f.state()`.
- **agent**: the agent mounted on the stage (§3); today it isn't.
- **writes**: the demo refuses every write (`setReadOnly`), so whatever makes, moves or deletes something can't be
  checked yet (§3).

A flow is written failing first when it comes from a fault found by hand. ✅ marks the built ones: tests/flows/
focus-escape, escape-chain (§1), panels (§2, §5) agent-corner (2.10, 2.11), remaining (the rest of §1, §2 and §5), undo and writes (§4). 1.8 takes three Escapes: the dock's
`linked` drawer, opened last, closes first. 2.8 runs in the app (on the situations' stage, §3): the demo's stage doesn't keep the
address; 2.4 runs on a stage and in the app (CardPanel reads the router's address, D-455). With only a left column open the sheet's right side is its gap
(8 px), not 0: panels' 2.6 compares with that.

## 1. Escape: what opened last closes first, the next one goes on down

Escape is shared by the most layers (useEscapeLayer's stack, CanvasView's own chain, threads, setups, the finder), and
a fault in one of them takes keys from the rest without a sign. The order in a focus: a selected card → a setup → a
document beside → a piece beside → the focus itself.

| # | Flow | Steps | At the end | Needs |
|---|------|-------|------------|-------|
| 1.1 | ✅ Escape leaves focus | focus, Esc | not in focus, no column, sheet 0 | built |
| 1.2 | ✅ A card's panel, then focus | click card, Esc, (wait / don't), Esc | panel gone, out of focus | built |
| 1.3 | ✅ Two cards in a row | click card A, click card B, Esc, Esc | one panel the whole time (B's), then gone, then out of focus | built |
| 1.4 | ✅ Selection of several | shift-click two cards, Esc, Esc | `2 selected` panel, then none, then out of focus | built |
| 1.5 | ✅ A selected link | click a link's chip, Esc, Esc | link let go (still in focus), then out of focus | built |
| 1.6 | ✅ A text selected | click a label in the plane, Esc, Esc | label let go, then out of focus | built (remaining) |
| 1.7 | ✅ A setup open | in a matrix's or table's focus, open `[setup]`, Esc, Esc | setup closes (focus stays), then out of focus | built (remaining) |
| 1.8 | ✅ A piece beside | open `[⇆ table]` from the focus dock, Esc, Esc | the pane beside closes, then out of focus | built (remaining) |
| 1.9 | ✅ Documents beside a list | in a documents list's focus open two readers, Esc ×3 | the last reader closes, then the other, then out | built (remaining) |
| 1.10 | ✅ The finder over focus | ⌘F, Esc, Esc | finder closes, focus stays; then out of focus | built |
| 1.11 | ✅ A menu over a panel | open a card's panel, open a picker in it, Esc, Esc, Esc | picker, panel, focus, in that order | built |
| 1.12 | ✅ Escape in a field | open a card's panel, type in its notes, Esc | the field keeps its Escape (left, text kept); the panel stays; the next Esc closes the panel | built |
| 1.13 | ✅ A thread over focus | right-click a card → comment, Esc, Esc | thread closes, focus stays; then out | built |
| 1.14 | ✅ On the canvas | select a plane, Esc | let go; Esc again does nothing harmful | built (remaining) |
| 1.15 | ✅ The hazard confirm | edit mode, Delete on a plane, Esc | confirm gone, nothing deleted, the plane still selected | built (remaining) |

## 2. Panels, columns and the sheet

The sheet (the main screen drawing back from a docked column) is shared by every column. A column that stays, or a
sheet that never comes back, breaks the layout everywhere after it.

| # | Flow | Steps | At the end | Needs |
|---|------|-------|------------|-------|
| 2.1 | ✅ Panel open and closed by `×` | click card, click the panel's `×` | column gone, sheet 0, card let go | built |
| 2.2 | ✅ Closed by a click on the plane | click card, click empty plane | as 2.1 | built |
| 2.3 | ✅ Open, close, open fast | click card, Esc, click it again within 100 ms | one column, not leaving, sheet open | built |
| 2.4 | ✅ The card stays whole beside its panel | click a card at the right edge | the card's box inside what's seen of the plane; closed, the view back where it was | built (remaining) |
| 2.5 | ✅ Talk, Tasks, Docs open and closed | each place's HUD button, then its close | one left column at a time, sheet back to 0 after | built |
| 2.6 | ✅ A place and the card's panel together | open Tasks, click a card | both columns, the sheet drawn back from both; close each, sheet 0 | built |
| 2.7 | ✅ A place as the page | open Docs, `full`, then back | the page, then the canvas again with focus kept | built |
| 2.13 | ✅ A place's edge dragged | Docs' edge let go before and past the middle of the window, then the page's own edge dragged back | a wider column; the page; beside the canvas again | built |
| 2.15 | ✅ One page to another | Talk as the page, then Tasks | Tasks as the page, nothing left travelling | built |
| 2.14 | ✅ Escape while a place travels | Docs' `full`, Escape at once, Escape again | beside the canvas, then closed, focus kept; the keyboard goes with the arrows | built |
| 2.8 | ✅ Place in the address | open Talk, read the route | `?place=talk`; back closes it | built (remaining) |
| 2.9 | ✅ Leaving focus with a panel open | click card, `[unfocus]` | panel gone with the focus, sheet 0 | built |
| 2.10 | ✅ The orb back in its corner | a card's panel opened, closed by Esc or `×` | the orb stepped left of the panel, then back where it was | built (agent-corner) |
| 2.11 | ✅ The agent's box beside a card's panel | ⌘J, a message (the dev stub: `query: 'agentStub=1'`), click card, another card, close both | the box stays and takes no place in the right column; a tab a card; the orb back in its corner | built (agent-corner) |
| 2.12 | ✅ The agent's box moved | its head dragged to the right edge, double-clicked; space held; the whole window, Escape twice | follows the pointer, sticks along the edge clear of the orb, goes home; see-through while held; back to the box, then closed | built (agent-corner) |

## 3. Making the stage able to do more

These widen what flows can reach. Each is a small change, done once.

- ✅ **The agent on the stage.** The app mounts it in `WorkspaceLayout` (which loads from Firestore), the demo only
  `WorkspaceScreen`; a stage's `agent: true` mounts `<Agent />` beside it, its code loaded only then (views.tsx). Stage
  `plane-focus-agent`. It opens with the demo's made-up person and no Firebase; sending a message is not tried.
- ✅ **Writes, on the situations' stage** (D-494, 2026-12-16; on the emulators from 2026-12-03 until then): a flow with
  `seed` (a bundle's collections, as an export's workspace.json; tests/flows/seeds/) runs in the real app with Firebase
  in memory (`npm run situations`' server, signed in as its owner), on a workspace of its own made by the app's import
  (src/data/flowSeed.ts through `window.__flow`, dev only), opened at `open(ids)` in the same page (`f.go` moves the
  router: memory lives in the page, a reload would empty it; `holdRest` in that address holds the second tier back
  first); `f.ids` maps the import's new ids back by piece name and card title; real time, `f.until(what, ok)` waits for
  a write to land. No emulators: the rules are checked where they are, by test:rules. The demo's stages stay for what
  doesn't write: faster, the same every run.
- **More readings in `f.state()`:** the left column's name, the finder open, the hazard confirm open, the selected plane
  and label, the orb's box, the thread open.

## 4. What writes (on the situations' stage, §3)

| # | Flow | Steps | At the end |
|---|------|-------|------------|
| 4.1 | ✅ Undo a delete | select a card, Delete, ⌘Z, ⇧⌘Z | back, then gone again (undo.flow.mjs; 4.2–4.6 writes.flow.mjs, seeds lunch and deck) |
| 4.2 | ✅ Make and name a card | `+` → problem, type, Enter | one card, named, still selected (Enter shuts its panel, D-250), one undo step that ⌘Z takes away |
| 4.3 | ✅ Escape while naming | `+` → problem, Esc | no card left behind |
| 4.4 | ✅ Drag then undo | drag a card, ⌘Z | where it was |
| 4.5 | ✅ Delete a plane, confirm | edit, Delete, confirm | gone; ⌘Z brings it back with its cards |
| 4.6 | ✅ A task across columns | drag a task in a deck to the next column | moved, one undo step |

## 5. Other keys

| # | Flow | Steps | At the end | Needs |
|---|------|-------|------------|-------|
| 5.1 | ✅ `0` fits | on the canvas, pan away, `0` | every plane in view | built (remaining) |
| 5.2 | ✅ `t` opens Tasks | press `t` on the canvas and in focus | Tasks open; not when typing in a field | built |
| 5.3 | ✅ Keys in a field are the field's | type `t`, `0`, `c` in a card's notes | nothing opens, nothing moves | built |
| 5.4 | ✅ A docked panel takes its keys | Delete while pointing in a card's panel | the card stays | built |
| 5.5 | ✅ ⌥2 another canvas | a stage with two canvases, ⌥2 | the second canvas shown, the camera its own | built (remaining) |
