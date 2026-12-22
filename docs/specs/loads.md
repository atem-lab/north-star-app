# Loads: one system for everything that loads (D-458)

Status: **agreed 2026-12-03 (D-458). Step 1 of §4 (measuring) is built; steps 2–5 are not.** It grows D-451
(docs/specs/loading.md: what loads when) from a rule about the first screen's code into a system for all code and
all data, the way the gallery (D-324) is a system for the UI. Until its steps are built, loading.md says how things
load today.

## 1. Why

Today's loading works, and is made by hand in every place. Read from the code on 2026-12-03:

- **Code.** 25 places load code later, in 9 different hand-written ways. What shows while it comes, what happens
  when it fails and whether it is fetched ahead differ in each, and some have none of the three. `check:bundle`
  sees only the first screen: nothing notices that the coach brings Matrix, Table, Kanban and Documents with it
  (onboarding/busy.ts imports them; a shared file of 127 KB gzipped), or that export and the agent come with every
  workspace.
- **Data.** About 60 places read from the server (21 listeners when a workspace opens, 38 hook calls, 36 one-time
  reads, 13 Realtime Database listeners). Nothing is shared: the members are listened to in six places, a
  document's text in five. A component says "not here yet" in 12 different ways. Most callers ignore a failed read:
  a workspace listener that fails gives an empty list and the canvas opens without that collection, saying nothing.
- **Writes trust what is loaded.** Every delete, merge, undo and agent change decides what to write from the lists
  in memory (ops/firestore.ts `apply`, ops/cards.ts `cardCascade`, ops/lens.ts `had`). So loading part of a
  workspace later is not only a drawing question: a cell written before its collection is here counts as new, and
  its undo would delete a cell that existed. This is why the workspace waits for all 21 listeners today.
- **Nothing is measured.** No timing exists in the code. Every number in loading.md was taken by hand.
- **Measured by hand** (the real server, the biggest workspace): what the canvas draws answers in 0.25 s; asked
  for together with 3,415 matrix cells it answers in 1.2–1.7 s, because listeners started together answer together.

## 2. The idea

A **load** is anything fetched: a file of code, or data read from a server. Every load is **declared once**, in one
of two lists, and used only through that list's one door. The declaration says the same few things for every load:

| It says | Values |
|---|---|
| its **moment** | `first` · `after` (right after the first screen) · `workspace` (a workspace opens) · `opened` (someone opens it) |
| what **waits** for it | the curtain · its own place (`Soft`, then into focus) · nothing |
| whether it is asked for **ahead** | no · `idle` · `near` (the pointer or keyboard comes to what opens it) |
| what a **failure** shows | always: it stays and says why (D-453); a new version reloads once |

Because every load goes through one door, the door also **measures** it. Measuring is not added later by hand.

### 2.1 Code: parts (`src/app/parts.ts`)

`part(name, () => import(…), { moment, waits, ahead })` gives the one way to use later code: a component to draw
(the wait and the failure drawn the same everywhere), `load()` for a handler, and the fetch ahead. The 9 hand-made
ways become this one. Fetching ahead (loading.md's future task) is an option of a part, not code per place.

### 2.2 Data: sources (`src/data/sources.ts`)

`source(name, { moment, read, waits })` declares each read: a workspace's collection, a document's text, the
members, a thread's messages. Components read with one hook, which gives one shape back (`waiting`, `here`,
`failed` with its reason, and whether the answer is the cache's or the server's). Two components asking for the
same source share one listener. A failed read is always said somewhere.

### 2.3 A workspace in tiers, and the rule that keeps writes safe

Each workspace collection declares a tier:

- **frame**: the canvas cannot be drawn without it (pieces, canvases, spots, the cards, text, places, links, tasks,
  threads, document summaries). The curtain waits for these only.
- **fill**: drawn on the canvas but may fill in a moment later (matrix cells, evidence, competitor features,
  comparisons). Started when the frame has answered; where they show stands `Soft` until they come.
- **asked**: only one place reads it (folders: the Docs place). Started when that place opens.

And one rule that never bends: **reading may be partial, writing never is.** Every write (`apply`, `tracked`, the
agent, the export, the summary writer) first waits until the whole workspace is here. In the first second a button
keeps its word and shows it is working (D-453). No delete, merge or undo ever runs on half a workspace, and no
operation has to say what it needs.

## 3. Seeing and holding it

**The board** (`loads.html`, dev only, never built, like the gallery): every part and source by moment, with what
waits for it, its size or time as last measured, and its budget. The place to look before adding a load.

**`npm run measure:loads`**: headless Chrome on the emulators (it measures Firestore itself, so it stays there when check:flows moved to Firebase in memory, D-494), on seeded workspaces of fixed sizes (small; big:
about 40 pieces and 3,500 cells), on a fast and a slow connection, cold and from the cache. It plays the moments
(the landing, the workspaces page, opening a workspace, opening each part) and writes one report: for each moment
the code downloaded, the listeners started, the documents read, and the time until the screen shows.

**The checks** (each with a baseline that only shrinks, as check:kit and check:bundle do):

- `check:loads`: a raw `import()`/`lazy()` outside parts.ts, or a raw `onSnapshot`/`getDoc`/`onValue` outside the
  sources, is refused; every declared load has its moment, its wait and its failure.
- `check:bundle`, grown: from the build's own list of files, a budget for every moment (not only the first) and
  every part; a part reached by static imports from an earlier moment is refused with the chain.
- In CI the report's **counts** are held (KB per moment, listeners and documents read before the screen shows on
  the seeded workspace): they are the same on every run. Its **times** are printed and compared, never failed on:
  CI machines differ too much.

## 4. Order of work

Each step ends with the measure's numbers before and after.

1. **Measure first.** Timing in today's hooks, chunks and curtain; `measure:loads`, the seeds, the first report as
   the baseline. Nothing else changes. From here every step is judged by numbers.
2. **Parts.** parts.ts; the 25 places moved onto it; `check:loads` for code; check:bundle by moment and by part.
   Then what the numbers show is misplaced, one at a time (the coach's reach into the views, export, the agent).
3. **Sources.** sources.ts under today's hooks; shared listeners; one waiting shape; failures said; `check:loads`
   for data.
4. **Tiers.** The write rule first, alone, with tests (a write waits for the whole workspace). Then frame, fill and
   asked, with `Soft` where fill shows.
5. **The board**, and the rest the report points at (the workspaces page's listeners per card, a first screen
   without JavaScript).

## 5. Settled with the user (2026-12-03)

- A write waits for the whole workspace, not only for what it reads: simple, and it cannot be got wrong.
- Tasks and threads are in the frame: small, and drawn in the HUD.
- No timings are kept from real use: the seeded measure, and the list in dev, are enough.

## 6. What is built, and what it showed

**Step 1, measuring (2026-12-03).** `src/state/loads.ts` keeps a list of what loaded (`window.__loads`), on only in
dev and in the measure's own build (`VITE_LOADS=1`); the app people use has none of it. The query hooks write a
listener's first answer there (how many documents, the cache's or the server's), the curtain each hold and the
moment it let the page show. `npm run measure:loads` builds the app for the emulators, makes a new test person with
a small and a big workspace (scripts/loads-seeds.mjs: the big one 126 cards, 3,398 cells, 1,100 comparisons, as the
biggest real one), and opens each moment in headless Chrome: cold and warm, local and on a slow phone connection.
The counts are held by scripts/loads-baseline.json; the times are printed.

The first run (local times are the app's own work: the emulators are beside it, there is no network):

| Moment | Code, KB gzipped | Listeners | Documents | Ready, cold | Warm | Slow, cold | Slow, warm |
|---|---|---|---|---|---|---|---|
| The landing | 182 | 0 | 0 | 0.13 s | 0.06 s | 2.1 s | 0.9 s |
| The workspaces page | 897 | 9 | 2 | 0.42 s | 0.39 s | 5.3 s | 1.2 s |
| A small workspace | 900 | 23 | 138 | 0.66 s | 0.49 s | 6.6 s | 1.6 s |
| A big workspace | 900 | 23 | 5,310 | 4.9 s | 1.1 s | 23.8 s | 2.3 s |

What it says:

- **The big workspace waits for what the canvas doesn't need.** Its canvas data (10 collections, 186 documents)
  answers 0.24 s after it is asked. The curtain then waits 4.5 s more for the cells, the evidence, the competitor
  features and the comparisons. Step 4 is for this.
- **The workspaces page fetches 897 KB**, the landing's 182 and its own, and then the whole workspace's code ahead
  (WorkspaceLayout 217 KB, the coach's shared file 112 KB, the documents' 56 KB). Asking ahead is meant; the size of
  what a workspace needs to start is step 2's.
- **Every lazy page holds the curtain for almost exactly 300 ms** (`workspaces-code`, `workspace-code`), cold or
  warm, however fast its code comes. Not yet looked into; step 2.
- **The curtain had a floor of 0.9 s at the start** (taken away by D-466), so "ready" above is when
  the last thing holding it let go, not when the page showed.

What the list does not see yet: the 8 listeners written outside the hooks, the Realtime Database, one-time reads.
They come with sources (step 3). The measure is not in CI yet.

**Step 2, parts (2026-12-03; its first half).** `src/state/part.ts`: `part(name, moment, () => import(…))` gives
`load()` (fetched once; a failed fetch asked for anew next time, one reload when a new version took the old files
away), `now()` (the part if it is here already) and `ahead()`. Parts are declared in `*.parts.ts` files beside what
uses them, nine of them, 19 parts; no other file may write `import()` or `lazy()` (check:kit's `laterCode`, which
found none left but the demo's own stage). A part's declaration also says what it shows: while it comes
(`waits`: the curtain, soft lines, a line, nothing, or its caller's own) and when its fetch fails (`fails`: it says
so, the page's error screen, nothing, or its caller's own). `PartView` (src/ui/patterns) draws a part from that, with
the coming into focus. **The gallery lists every part with both** (PartView's example, "every part": made from the
parts files themselves, so a new part shows up there by itself), which is where to look at what a person sees while
code comes; it also shows the gaps (signing out says nothing when presence's code can't be fetched). The three pages, the coach, the editor and Settings' agent page are on it;
`Suspense` and `lazy` are gone from the app. A part that is only for dev is declared only in dev, so the app's
build has no file of it (a test holds that for the agent's stub).

What the measure said, before → after:

| Moment | Ready, cold | Warm | Slow, cold |
|---|---|---|---|
| The workspaces page | 0.42 → 0.11 s | 0.39 → 0.11 s | 5.3 → 3.4 s |
| A small workspace | 0.66 → 0.36 s | 0.49 → 0.21 s | 6.6 → 6.6 s |
| A big workspace | 4.9 → 4.4 s | 1.1 → 0.85 s | 23.8 → 23.3 s |

- **The 300 ms was React's.** A `Suspense` keeps its fallback for about 300 ms even when the code is there at
  once; every page paid it on every opening, from the cache too. `PartView` uses no Suspense, and a part already
  here is drawn in the same frame.
- **Asking ahead too early costs on a slow line.** The workspace's code was asked for as soon as someone was signed
  in, while the workspaces page's own code was still coming, and the two shared the connection. It is asked for once
  the page shows now (chunks.ts): 5.3 → 3.4 s on the slow connection (one run each).
- The code grew by 1.5 KB gzipped at every moment (the parts' own code); the baseline was raised by hand for it.

**check:bundle by moment and by part (2026-12-03).** After a build it reads every part's declaration back from
the built files (a part's name and its `import()` stay side by side there, with the files Vite fetches along) and
holds, in scripts/bundle-baseline.json, a budget for each later moment and each part: right after the first screen
643 KB gzipped in all (of 650), a workspace 897 KB (of 900), and for a part that comes when opened what it adds to
an open workspace (the editor 193 KB, pdf.js 129, Claude's client 77, Storage 11, the backoffice 9, Settings' agent
page 4…). A part with no budget, or one the check can't find in the build, is refused. `-- --list` prints each
moment's files. Not counted: pdf.js's worker (378 KB, fetched by the worker itself).

What that list shows is misplaced, each still to do:

- **The workspaces page fetches about 200 KB it does not use**: the coach's file (125 KB, and 18 KB of styles) and
  the documents' (56 KB). The coach's busy watch (onboarding/busy.ts) reads the views' small stores, and those live
  in the views' own files (`useMatrixUi` in Matrix.tsx, `useTableUi`, `useKanbanUi`, `useDocUi`, the finder's), so
  the views come along. The way out is for those stores to have files of their own; it touches the views, so it is
  done when no other session is in them.
- Export's reader (7 KB) and the agent's models (6 KB) come with every workspace.
- Which parts are asked for ahead, and on what sign: to be chosen with the user, with these numbers.

**Step 3, sources (2026-12-03; its first half).** `src/data/live.ts`: a source is something read live, known by
its key. Whoever reads the same key shares one listener and one answer; one that comes while it is answered has it
at once, with no wait drawn; the last to leave stops it. `useQuery` and `useDoc` (data/hooks.ts) are built on it,
so every one of their callers got this without changing: a document's text read in five places, a thread's messages
in two, the summary per card. A read that isn't asked for (no query) gives one still answer, not a new one each time.
Leaner than §2.2 planned: no list of declared sources; the key is the name, and the measure holds the counts.

- **A workspace never opens on part of itself.** One of its listeners failing used to give an empty list and the
  canvas opened without that collection, saying nothing, with every write deciding from what was loaded. It says so
  now and offers the way back (WorkspaceLayout's `Loaded`).
- **check:kit's `rawRead`** refuses a read written by hand outside the hooks (`onSnapshot`, `getDoc(s)`, `onValue`,
  …). Today's are in its baseline, which only shrinks: 57 in 18 files (workspaces.ts 16, threads.ts 6,
  agentServer.ts 5, liveTransport.ts 4, exportWorkspace.ts 4…). They are the rest of this step: the 8 listeners and
  13 Realtime Database listeners that are not shared or measured yet, `usePaged` (the members, listened to in six
  places), and the one-time reads.
- The measure holds listeners and documents only now; the code's size is check:bundle's alone.

**Step 4, the write rule and tiers (2026-12-03).** A workspace opens in two tiers (workspaceData.ts): the frame
(pieces, canvases, spots, the cards, text, places, links, tasks, threads, document summaries), which the curtain
waits for; and the fill (matrix cells, evidence, competitors' features, comparisons, folders), asked for when the
frame has answered. `whole` is both. **Nothing writes before the workspace is whole** (state/whole.ts): the layout
locks every tracked write, undo and redo with history.ts' own lock (the one a viewer and the agent's preview use)
and the reason ("The rest of this workspace is still coming. Try again in a moment."); the agent waits for it
before a turn; the lock lifts by itself. When the rest takes longer than 0.7 s the foot says "Opening the rest of
<name>" until it is here. Simpler than §2.3 planned: a write is refused with its reason, not held back and run
later (it is a moment, and nothing can go wrong in it).

What the measure said, before → after (the big seeded workspace):

| | Ready, cold | Warm | Slow, cold | Documents the curtain waited for |
|---|---|---|---|---|
| A big workspace | 4.2 → 0.56 s | 0.76 → 0.40 s | 23.0 → 8.0 s | 5,310 → 467 |
| A small workspace | 0.33 → 0.32 s | 0.20 → 0.21 s | 6.7 → 6.4 s | 138 → 54 |

Held by a flow (tests/flows/whole.flow.mjs, 5.1): with the rest kept back (`?holdRest` on the address, dev only),
a delete is refused and says why, the card stays; the rest let in, the delete goes through.

Not done, and seen in the pictures: **what the fill draws stands empty until it comes.** A matrix shows its rows
and columns with empty squares, then fills; a card's evidence count and a competitor's feature strip appear a
moment later; a table sorted by a cell's value may change its order. The foot's line says more is coming, but the
pieces themselves should say it (`Soft` in their cells): a design step in the views, to look at with the user.
`?holdRest` on a workspace's address in dev shows that moment for as long as wanted.

**Step 3, the rest: no read written by hand is left (2026-12-03).** `src/data/reads.ts` is the home of a read
outside the React hooks: `fetchDoc`, `fetchDocs` and `fetchDocCached` for one time, `watchDoc` and `watchQuery` for a
live one, `watchValue`, `watchAdded` and `watchRemoved` for the Realtime Database. Each is written to the loads
list, and a live one must be given what a failure does. All 57 reads by hand in 18 files moved onto it; check:kit's
`rawRead` and `laterCode` baselines are at 0, so a new one anywhere is refused at once. The measure now sees what it
never did (a workspace opens 28 listeners, not 23: the changes, the members, who read what, the onboarding's seen
state, the Realtime Database's copy of who may read) and counts one-time reads; its first opening of a workspace is
not counted (the only one that writes the person into it), so the counts are the same on every run.
Six listeners still say nothing when they fail (`quiet` in reads.ts, each named where it is used): the
connection's own state in presence, and an agent's run on the server, whose failure would look like a run going on.
Not shared yet: `usePaged` (the members, in six places) and these listeners outside the hooks, each of which has
one caller.

**Every other request too (2026-12-04; the user: "her türlü fetch requesti").** What was still outside:
- A server function is called only through `callFunction` (data/firebase.ts), which counts it by its name; the two
  places that went round it (the access copy, deleting an account) use it now.
- A file's bytes come through `fetchFile` (data/reads.ts), counted by its folder, never by its name.
- A request made with `fetch` goes through `request(what)` (`src/state/net.ts`): the agent's calls to OpenAI and
  to Claude, and the font it draws pictures with. Counted by the name given and how long the answer's head took;
  never the address, the headers or the body, which carry a person's key and words.
check:kit's `rawRead` now refuses `httpsCallable`, `getBlob`, `getBytes` and `getDownloadURL` by hand too, and its
new `rawFetch` a bare `fetch(`; both at 0. The measure counts these as `calls` (a workspace's opening makes one on
the emulators: the ask for the access copy, which the server keeps by itself where functions run).

**Writes too (2026-12-04; the user: "yazmalara da çeki düzen versek olmaz mı?").** The workspace's own content was
already written through one door, `tracked` (history.ts: its undo step, refused while the workspace is not whole or
read only). What had none was everything else: 62 writes by hand in 16 files (who is in a workspace, invites, a
thread's messages, what someone has read, documents, presence, files). `src/data/writes.ts` is their home now:
`putDoc`, `patchDoc`, `dropDoc`, `addOne`, `newBatch` (counted when committed), `sendFile`, and for the Realtime
Database `rtSet`, `rtUpdate`, `rtRemove`, `rtPush`, `rtTransact`, `whenGone`. Each is counted in the loads list by
where it went and how many times, one line per place (a cursor is written ten times a second), never by what was
written. check:kit's `rawWrite` refuses one anywhere else (for the Realtime Database, whose writers are called
`set` and `update`, it is the import that is refused); at 0. The measure counts the places a moment writes to:
opening a workspace writes one thing on the emulators, when you were last there.
Not changed: what any write does, when it happens, or what its failure shows; several still say nothing when they
fail (`.catch(() => {})`: the change log's entry, the summary, presence). And the measure in CI: its own job
(`loads`), not yet run there.

**The second tier held the page still: read in stretches now (2026-12-04; the user: "ikinci kısım yüklemesi
workspace'i kastırıp donduruyor … ben bu iki aşamalı yüklemeyi neden yapayım ki").** Measured, which it had not
been: after the big workspace showed, the page could not answer the person for 1.5 s in all, 0.44 s at its worst. A
profile said where: 2.1 of 2.6 s inside the Firestore client itself (its sorted maps: `insert`, `remove`,
`comparator`), about a seventh of a millisecond a document, each answer taken in one go; our code and React were
0.2 s. So a big collection is read as many small listeners now (`useRanged`, data/hooks.ts), each over a stretch of
document ids, about 300 documents: every answer is a short piece of work and the page answers in between. How many
stretches comes from how many documents the collection holds, counted by the server first (`fetchCount`: three small
reads and one for each matrix or table); a small collection is one stretch as before. A cell's id begins with its
matrix's, so cells are cut inside each matrix. What lies before, between and after the cuts is always asked for, so
no document is left out whatever the cuts are.

| The big workspace, after it showed | Before | Now |
|---|---|---|
| The page could not answer, in all | 1.5 s | 0.6 s |
| Its longest stretch | 0.44 s | 0.10 s |
| The same, opened again (from the cache) | 0.82 s, 0.43 s | 0 |
| Listeners | 28 | 47 |
| Until the whole workspace is here | 4.4 s | 5.1 s |

The small workspace is as it was (28 listeners), with four counts more. The cost: the whole workspace is here a
little later (more listeners, each with its own round trip), so writing is locked a little longer. The measure now
says how long the page could not answer after it showed (tasks over 50 ms), for every moment.
What would shorten the wait itself, not only spread it: fewer documents. A matrix's cells as one document a row
would be thirty times fewer; a change of the data's shape and of the rules, with what is live moved over. Not done.

**The workspace's budget, without raising it.** At 901 KB of 900 the export's code (reading the whole workspace
again, fflate) became a part that comes on the click: 894 KB. What is big in a workspace's code, from its source:
the agent is 23 % (about 80 KB gzipped of the 900), fetched by everyone who opens a workspace whether they open the
agent or not; the ops 11 %, the onboarding 7 %. The agent as a part (its orb staying) is the one large thing left
to take out; it waits for the agent's own redesign.

**Failures nobody waits for are said (2026-12-04; the user: "yazmaları düzeltsene").** The writes a person waits
for already hand their failure to whoever asked. The ones that vanished were the background ones: your presence, the
mark of when you were last here, the workspace's picture, the change log, your name in the people list, the agent's
run on the server, and the listeners that had been named `quiet`. Each is handed to `noted(what)` now
(state/loads.ts): said once per place in the console, in the app people use too, with the server's own reason and
never what was being written; in the measure a line of its own kind (`noted`, never counted as a write), which
`npm run measure:loads` prints as "failed, nobody waiting". Nothing covers the screen for them; a rule that refuses one is no longer invisible.
check:kit's `silentFail` refuses `.catch(() => {})` in the data layer; at 0. Signing out no longer waits on
presence: if taking it away fails, or its code can't be fetched, signing out still happens (the server takes the
presence away when the tab goes).

**The first load, without raising its budget.** At 184.6 KB of 185 the app's pages no longer bring the kit's waits
with them: they wait behind the curtain through a page-only half (`PagePart` in App.tsx, `usePart` in
ui/foundation), and `PartView` with its soft lines comes with the first signed-in page. 182.1 KB.
Then raised on purpose to 193 KB for carve as the backdrop (D-465, 2026-12-08: it brings obsidian and the ASCII
backdrop with it, +7.2 KB); the first load 192.0 KB.

## 7. Open, to look at with the user (noted 2026-12-03: "sonra bakarız")

Things seen on the way that are a choice of look or of words, left as they are:

- *Settled by D-466 (2026-12-10), the next four as one set: the fill soft at once, a part shaped like its page, every
  failure the red lamp, the curtain without a floor; docs/specs/waiting.md §3.*
- **What the fill draws while it comes.** A matrix stands with empty squares until its cells are here; a card's
  evidence count and a competitor's feature strip appear a moment later; a table sorted by a cell may change its
  order. The pieces themselves should say more is coming (`Soft` in their cells). `?holdRest=1` on a workspace's
  address in dev holds that moment.
- **The loading screens as a whole**, now that the gallery shows them side by side (PartView's examples): the
  curtain's line and its words per page; the page's error screen ("A new version is out. Reload to get it."); the
  editor's nine soft lines; Settings' agent page; the foot's line for an import. Each was kept as it was or given
  the nearest kit part; none was designed as a set.
- **The curtain never shows for under 0.9 s at the start** (Curtain.tsx `MIN_BOOT_MS`), and for 0.4 s later. A
  workspace's data is there in about 0.3 s now, so the curtain is the longer wait on a fast connection.
- **"Part of this workspace couldn't be read"** (a collection's listener failed): one line and the way back. Not
  seen with a real failure.
- **A write refused before the workspace is whole** says "The rest of this workspace is still coming. Try again in
  a moment." at the foot. A press that simply waited and then went through might feel better; it was kept a refusal
  because nothing can go wrong in it.
- **A gap the list of parts shows**: a task's "show on…" does nothing when the places' store can't be fetched.
- **An agent's run on the server whose listeners fail** looks as if it went on (said in the console only).
- **The agent's code is a quarter of a workspace's** (about 80 KB gzipped) and comes whether the agent is opened or
  not: as a part, its orb staying, with the agent's redesign.
- **A matrix's cells as one document a row**: thirty times fewer documents, so the wait itself shorter and not only
  spread; a change of the data's shape and the rules.
- **Which parts are asked for ahead**, and on what sign (idle, the pointer near): today only the two pages. The
  numbers are in §6 (the editor adds 193 KB, pdf.js 129, Settings' agent page 4).
- **The workspaces page's 200 KB it doesn't use** (the onboarding's busy watch reads stores that live in the
  views' files): to do when no other session is in the views.
- **The board** (`loads.html`) and **the measure in CI**: not built.


**2026-12-23 (D-535):** a workspace opens with one listener more, your own newest agent chats (at most 20 summaries): the
eyes on cards and what the agent wrote while you were away are seen with nothing opened.
