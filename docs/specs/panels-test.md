# Testing the side panels, their pages and the agent's box

Status: written 2026-12-20, nothing here tested by the user yet. What is tested: D-516 (panels, pages, the agent's
box), D-520 (the chat cleaned), D-524 (every tool in the spine), and the D-459 and D-458 follow-ups (Docs' dragging, `move`, the
list's width, Docs' code when opened). How each should look and act: [panels.md](panels.md), [shell.md](shell.md). All
of it is live since 392cad78.

Not tested here: the agent's inner screen (Q-044, parked), the rest of the phone view (to plan with the user), card types,
media.

## Where to test
| Place | Address | For |
|---|---|---|
| The stage, Firebase in memory | `http://localhost:5290/workspaces/pazar` (`npm run situations` if it isn't running) | Anything that writes, deletes or fails. A reload starts it afresh |
| The stage with a scripted agent | the same with `?agentStub=1&agent=open` | Parts 6 and 7, no key and no cost |
| The real app | https://north-star.atem-lab.com/ in a new workspace made for the test | Real data, a phone, a tablet, a real model |

The stage's settings go in the address: `theme=light`, `motion=reduced`, `person=viewer`, `size=`, `place=docs|talk|tasks`,
`page=docs|talk|tasks`, `focus=p-lunch` (a plane), `focus=m-cover` (a matrix), `focus=t-features` (a table).

Each step gets one mark: `ok`, `fault` (what was done, what was seen, theme, window size) or `taste` (it works but the
user wants it otherwise). Held = a flow or situation already checks it, so look mainly at how it feels.

## Part 0 · The automatic checks (the agent alone, first)
Heavy ones one after another: `npm run build`, `check:bundle`, `npm test`, `check:flows`, `check:situations`,
`check:gallery:live`, `check:scenes`. Look at the two gallery examples of 99c9dc8d (DocumentPiece, `share it? …`): they were
only type-checked. A red one is settled before the user starts.

## Part 1 · The canvas between columns
1. Open Docs on the left, then a card's panel on the right: the canvas stays raised but flat, no gap, no round corner, its
   shadow on the columns, nothing shrinks or darkens.
2. The lines in a column run end to end, up to the canvas's edge.
3. Close them in either order: no jump, no flash.
4. With both open, Fit (`0`) and the finder (⌘F) land in the middle of what is seen of the canvas.

## Part 2 · What you open comes to the middle (held: panels 2.1–2.3, 2.2b)
1. In a plane's focus press a card: it glides to the middle; it and what it's tied to stay lit, the rest dims.
2. Open a second card, then a third: each takes the last one's place on the right, no tabs (D-527); `×` closes it, and so does Escape.
3. Closed, the view is where it was.
4. On the biggest real workspace: does dimming or gliding stutter?

## Part 3 · A card's and a task's panel (held: panels 5.2–5.4)
1. One card of each type (customer, problem, competitor, idea, feature), a package and a made type's card: only the sections
   that hold something, in plain words, no numbers.
2. Every row of `Add` (evidence, link, tag, notes, task…): adds it, and its section appears.
3. Empty a section again: it goes back into `Add`. ⌘Z brings back what was there.
4. A task's panel: given to, when, priority, labels, steps, notes.
5. Compare with the table in panels.md step 3: is anything missed that used to be there?

## Part 4 · A place beside the canvas, its tools in the spine (held: places 5, panels 2.5, 2.6)
1. Docs, Talk and Tasks in turn: their tools stand under the canvas's, under the place's name; the canvas's don't move.
2. Try each tool. Docs: new folder, write, upload, record. Talk: new channel, find. Tasks: new task, days.
3. Folded, point at each glyph and reach it by Tab: its word on a tag beside the spine. Opened: the word itself, no tag.
4. A low window (about 700 px high): nothing overlaps, every tool can be reached.
5. The places' heads: only the name, what's shown, the arrows and `×`.

## Part 5 · A place as the page (held: places 1–6, panels 2.7, 2.13–2.15)
1. To the page in three ways: the arrows, the edge dragged past the middle, the address (`page=docs`). Back: the arrows,
   the page's right edge dragged, Escape.
2. The list stays where it is while the edge pushes the canvas off; the heads are on one line; the workspace's name is in
   the middle of the folded spine.
3. The line between the list and what's open: dragged, double-clicked, the same on all three pages, kept after a reload.
4. From one page straight to another, and quickly back and forth.
5. Docs: write, read, find; a document and a folder dragged into a folder; Escape mid-drag; rename in the tree; `move` on a
   row; ⌘Z after each.
6. Talk: a channel made, messages, a `#card`, the list and what it's about.
7. Tasks: a deck chosen, a task made, dragged, its days opened and closed, the line between them dragged.
8. Known and left: on Docs opened straight from its address, a press in the very moment its code arrives may be lost.

## Part 6 · The agent's box and orb (held: agent-corner, agentBox)
1. Open and close by the orb, ⌘J and `/`; the orb stays in its corner and never goes under the box or on a button.
2. The box opens in the middle of what's seen, also with one or two columns open; a long talk stops at about half the
   window and scrolls.
3. A press on the canvas leaves it open; space held sees through it, but types a space while writing.
4. Dragged to the left and right edge it sticks, the place shown first; let go near the foot's middle or its head
   double-clicked, home; where it was kept after a reload.
5. `full`: it grows from where it stands, the chats on the left; Escape back to the box.

## Part 7 · The agent's chat (held: agentChat)
1. On the scripted agent: no mono, no `01 CHANGES`, no short ids (`c12`, `p1`); tokens and the model under the steps line.
2. A big job: the plan once, as a checklist. Its changes: the arrows go to each one, in the box and from `full`.
3. While it works with the box closed, the orb says what it does.
4. On a real model, with the user's key and their yes (it costs): one long job. Is the plan written twice? This was never
   measured.

## Part 8 · Light, motion, size
Parts 1, 4, 5 and 6 again, quickly, with `theme=light`, then `motion=reduced`, then the interface at 75 % and 150 %
(Settings → display), then windows of 720, 1100 and 2000 px. Text readable, nothing cut or overlapping.

## Part 9 · Roles, others, no network
1. A viewer (`person=viewer`): reads everything, makes nothing but their own documents; no dead buttons.
2. Two people in the real app: the other one's changes arrive with a panel and a page open; following someone into Tasks.
3. Refused and offline (`fault=write:folders:refused`, `fault=code:docs:offline`): it says why, nothing is lost.

## Part 10 · Phone and tablet, on real devices
1. Phone: one thing at a time over the bar; a place's tools on the bar; the agent's box over it; the keyboard doesn't
   cover what is typed. Only what D-516 built; other faults go on the phone pass's list.
2. Tablet: the box and a place's edge dragged by a finger; nothing unseen is pressed; a row moved by `move`.

## Part 11 · Teaching it
The lessons for Docs and the side view (`?` is the book) and the newest what's-new entry (`2026-12-20-left-edge` in
src/onboarding/releases.ts) say what the app does now.

## Results
| Part | Date | Where | Mark | What was seen | Fixed in |
|---|---|---|---|---|---|
| 0 | 2026-12-20 | A clean copy of 4659d5e1 | ok | Build, bundle (a workspace 956.9 of 958 KB), 1901 unit tests, gallery live, 95 scenes: green. Flows and situations: each passed, but not all in one run; on a busy machine one flow and a few other situations fell each time, all of them green when run again on their own | Chrome not starting no longer ends a whole check (scripts/headless.mjs) |
| 0 | 2026-12-20 | Gallery, dark and light | fault | The two `share it?` examples asked nothing: the made-up document was Lena's, and an unshared one is seen by its author alone. The app itself was right | DocumentPiece.gallery.tsx |
| 1 | 2026-12-20 | Stage, 1440 × 900, dark and light (the agent alone) | fault | Step 4: with a place or a card’s panel open, ⌘F opened the finder under the columns, its field and list mostly hidden | 1bfd3c42, held by finder.situation.ts |
| 1 | 2026-12-20 | Stage (the user) | ok | Steps 1–4: the canvas flat between the columns, lines end to end, Fit and the finder in the middle, both closing orders back where they began |  |
| 1 | 2026-12-20 | Stage (the user) | fault | A card pressed with no panel open went the wrong way first (up to 150 px) and only reached the middle once the panel had docked; with the panel already open it was right. The view's glide and the canvas drawing back ran on two clocks and curves; now the glide keeps to the canvas's own transition frame by frame. Closing a card's panel with Docs open no longer overshoots either | this commit, held by openedMiddle.situation.ts |
| 1 | 2026-12-20 | Stage (the user) | taste | ⌘F with nothing typed: a page's preview (Talk) is its icon drawn huge. Four shown at `.demo/panels-icons/`; the user picked B: what's newest in the page, as its rows | this commit |
| 1 | 2026-12-20 | Stage (the user) | taste | The spine's and the finder's icons to follow the new outline set the pieces use (D-503 "Çizgi"). Shown at `.demo/panels-icons/`, the user: "simgeler olur", and every icon from one place: the icon catalog (D-528) | this commit |
| 1 | 2026-12-20 | Stage (the user) | taste | The right column holds up to three cards as tabs: only the card opened should be there. The user's call, so no options: done (D-527) | this commit |
| 2 | 2026-12-21 | Stage (the user) | fault | A card pressed with no panel open still came to the middle by a step the wrong way and back, as the canvas drew back for the panel: a288f3b3's fix held only in what the page's script measures. What the screen paints (the compositor's frames) showed it (232 → 200 → 254 → 303 → 282 → 266 → 434 on a slow machine): the canvas's CSS transition runs on while the page is busy, the view's glide waits. Now the glide takes the canvas's ride: its transition stops, the canvas held by its `translate` and let go in the glide's own frames, one curve, so the two never part | this commit, held by openedMiddle.situation.ts (now read from the painted frames, on a computer 4 × slower) |
| 2 | 2026-12-21 | Stage (the user) | open | After a947fba4 still not one move on the user's screen (a reload asked for; in headless, painted frames at 1440 and at 1728 × 2 px, 1 to 6 × slower, every card one way). Left as it is, the user's call: "önemli değil". To look at again only if it comes back |  |
| 3 | 2026-12-21 | Stage (the agent, then the user) | ok | Steps 1–5: a customer's, a problem's, an idea's, a feature's, a competitor's and a made type's (Grocer) panel hold only what has something, the rest in `Add`; adding and emptying a section, a task's panel, nothing missed. Pazar has no package, not seen |  |
| 4 | 2026-12-21 | Stage (the agent, then the user) | ok | Steps 1–5: a place's tools under the canvas's, which stay put (Docs' four lift them by what is missing, as D-524 says), Talk's find only once something is said (Pazar has none), Tasks' `Days` with a deck shown; folded tags, a 700 px window with nothing overlapping |  |
| 5 | 2026-12-21 | Stage (the agent, then the user) | ok | Steps 1–7: to the page and back each way, Escape back beside first, heads on one line, the line between list and what's open, Docs', Talk's and Tasks' work as the page |  |
| 6 | 2026-12-21 | Stage (the agent, then the user) | ok | Steps 1–5: the box in the middle of what's seen (with Docs and a card's panel both open it stands 42 px left, beside the orb, as boxPlace.ts means), the orb in its corner, sticking to an edge, `full` and back |  |
| 7 | 2026-12-21 | Stage, the scripted agent (the agent, then the user) | ok | Steps 1–3: no mono, no `01 CHANGES`, no short ids, the plan once as its checklist, the arrows to each change, the orb saying what it does with the box closed. Step 4 (a real model) not run: the user, "şimdilik gerek yok" |  |
| 8 | 2026-12-22 | Stage, 1100 px and 150 % (the agent) | fault | Docs and a card's panel open, too little canvas between them for the box beside the orb: the box stood "over" the orb by the window's foot alone, but the orb is lifted over the plane's dock, so it lay 60 px over the box's prompt | 78f70754, held by agentBox.situation.ts |
| 8 | 2026-12-22 | Stage, 720 px (the agent) | taste | Docs and a card's panel together at 720 px left no canvas at all: the box over the panel, the orb in Docs. Three ways shown; the user picked A, "dar pencerede ilk sütun kapansın" (D-533) | d6ed91e3, held by narrowColumns.situation.ts |
| 8 | 2026-12-22 | Stage (the user) | ok | Parts 1, 4, 5, 6 in light, reduced motion, 75 % and 150 %, 720 / 1100 / 2000 px |  |
| 9 | 2026-12-22 | Stage (the agent, then the user) | ok | A viewer: no `Add` nor `New folder`, their own documents and a channel (members may talk); a folder refused says why; Docs' code offline says why with `try again`; two people in the real app (the user) |  |
| 10 | 2026-12-22 | The real app, a phone and a tablet (the user); headless at 390 × 844 (the agent) | ok | One thing at a time over the bar, a place's tools on it, the box over it, the keyboard clear; on a tablet the box and a place's edge by a finger, `move` |  |
| 11 | 2026-12-22 | Stage (the agent, then the user) | ok | The lessons for Docs, the side view and a card's panel, and `2026-12-20-left-edge`, say what the app does now; their 7 scenes play to their end |  |
