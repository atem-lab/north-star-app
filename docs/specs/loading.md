# What loads when (D-451)

Code and data each have a moment they are needed. Nothing is fetched before its moment, and nothing a screen needs
is left for the screen to wait on. The rule is held by a check (`npm run check:bundle`), not by this page.

Status: L1 (the rule, the check, the landing's first load) built 2026-12-02. Of L2, Settings' agent page is built
(2026-12-03); the rest of L2 and L3 below are not started.

---

## 1. The three moments

| Moment | When it is fetched | What belongs there |
|---|---|---|
| **1. First** | before the first screen shows; it holds the page | the landing, the session check (Firebase's app and Auth), the backdrop and the curtain, React and the router |
| **2. Right after** | once the screen shows, or beside the session check for someone who was signed in last time; nobody waits for it | the workspaces page and Firestore and the Realtime Database with it; from there, a workspace's code while the page is idle |
| **3. When opened** | when someone opens it (hovering or focusing it may ask ahead) | settings, the agent and its model clients, the document editor, the PDF reader, importing and exporting, the backoffice, the coach |

Three things follow from it:

- **A screen asks for the next one ahead.** The app starts the workspaces page's code as it boots when someone was
  signed in here last time (`fetchSignedInAhead`, a mark in local storage that says only that someone was), and the
  workspaces page asks for a workspace's code while idle (`fetchWorkspaceAhead`). A lazy part with no such call is a
  wait the person sees.
- **Data never holds a frame it isn't drawn in.** A page shows with its own data (one query) and fills in what hangs
  off it as it comes: the workspaces page holds the curtain for the list of workspaces only; each row's picture,
  "since you left", new tasks and who is here arrive after (glance.ts).
- **A new dependency starts at moment 3.** Bringing something to moment 1 or 2 needs a reason, written where it is
  imported.

## 2. How it is held: `npm run check:bundle`

`scripts/check-bundle.mjs`, against `scripts/bundle-baseline.json` (which only shrinks; `-- --write` lowers it):

- **reach**: what `src/main.tsx` reaches by static imports is the first load. The script's `KEPT_OUT` list names what
  belongs to a later moment (`src/views/workspaces/`, `src/views/workspace/`, `src/ops/`, `src/agent/`, `src/io/`,
  `firebase/firestore`, `firebase/database`, `firebase/storage`, `firebase/functions`, the editor's and the PDF
  reader's packages, …). One of them reached is refused with the chain of imports that brings it. `import type`,
  `import()` and `lazy(() => import())` are not followed: they are how something is kept for later.
- **size**: the files `dist/index.html` asks for at once, gzipped, against the budget (`firstLoadKb`). Needs a build.

CI runs the reach before the build and both after it. `-- --list` prints every module and file of the first load.

To add something to a later moment: declare it as a part (D-458, docs/specs/loads.md §2.1; `src/state/part.ts`)
in a `*.parts.ts` file beside what uses it, then `part.load()` in a handler, or `<PartView>` to draw it with what
stands there while it comes. A new folder or package that belongs to a later moment goes into
`KEPT_OUT`.

## 3. What L1 did

Measured on the production build, gzipped (the check's own numbers):

| | Before | After |
|---|---|---|
| The landing (first load) | 515 KB | 179 KB |
| The workspaces page, in all | 515 KB | 422 KB |
| Modules the first load reaches | 152 | 27 |

- The workspaces page is a lazy route (App.tsx, `loadWorkspaces` in chunks.ts), asked for ahead as above.
- `src/data/firebase.ts` is the app and the sign-in; Firestore and the Realtime Database are made in
  `src/data/store.ts` (`db()`, `realtime`), which only a signed-in page's modules import. `auth.ts` brings presence
  only when signing out.
- vite.config.ts splits Firebase by moment: `firebase` (app, auth, what they stand on), `firebase-data` (Firestore,
  the Realtime Database), `firebase-storage`, `firebase-functions`. Two traps, both in its comments: a `firebase/x`
  door is a re-export and must sit in its own group, and a group takes what its modules import, so the shared base
  needs the highest priority.
- The writers that keep a workspace's visit and picture (`useMarkVisits`, `useSummaryWriter`) moved from glance.ts
  to `src/data/glanceWriters.ts`: they read the workspace's data, and with them in glance.ts the workspaces page
  brought the whole editing layer (`src/ops`).
- Importing a workspace fetches its code (`importWorkspace`, `io/bundle`, fflate) on the click.

Checked: the unit tests, the rule checks, the build; and in Chrome on the emulators' build: the landing fetches seven
scripts and none of Firestore's, signing in as a test user shows the workspaces page, a reload asks for its code 40 ms
after the app's own, a workspace is made and opens, its picture shows on the page, signing out returns to the landing
and takes the mark away. Not checked: production's sign-in with Google, a phone, a slow connection.

## 4. Not done yet

- **L2, the signed-in pages: Settings' agent page done 2026-12-03, the rest not.** The agent's page of Settings
  (the keys, the models, the provider's client) is fetched the first time that page is opened (`AgentPage` in
  Settings.tsx): soft lines until it is there, then it comes into focus; opened again it is simply there; a fetch
  that failed stays and says so. Settings' own window, account and display stay with the workspaces page (they are
  its HUD). Measured on the build, gzipped: the workspaces page in all 419 → 409 KB. The 31 KB once written here was
  the whole Settings file; 16 KB of it is the window and the kit's parts the page needs anyway. It is not fetched
  ahead (the future task below), so its first opening waits for about 4 KB and what it brings. The motion
  library's `motion` component (about 40 KB gzipped of the React file: drag, layout) left the first load 2026-12-19: only
  the curtain's line used it, which is CSS and a short fade now. What stays is `AnimatePresence` and `usePresence`;
  importing `motion` or `m` anywhere the first load reaches brings it all back, and the budget refuses it.
- **A future task (the user, 2026-12-03): fetching ahead as one rule for every "when opened" part.** A part opened
  later (settings' agent page, the agent, the editor, the PDF reader, importing, the backoffice) could be fetched
  before it is opened: while the page is idle, or when the pointer or the keyboard comes near what opens it. Today
  only the workspaces page and a workspace's code are asked for ahead, each by hand in `chunks.ts`. It is not to be
  added part by part (it was begun for Settings alone and taken out the same day): it needs one plan first, with one
  shared way to say "fetch this ahead", which parts get it and on what sign (idle, near, both), what it costs on a
  slow or paid connection, and what each part shows if it is opened before its code is there.
- **Docs, 2026-12-19.** Docs' list, its page and its tree are a part (`docs`, documents.parts.ts), fetched the first time
  Docs is opened and asked for as its button is pointed at. Its head and what makes things there (DocMakers.tsx) stay
  with the workspace: they are there at once, the list soft under them. A workspace 957.9 → 952.2 KB.
- **L3, a workspace's data.** Opening a workspace starts 20 listeners (every canvas, card, task, thread, document
  summary, matrix cell) and the curtain holds for all of them (workspaceData.ts): so nothing pops in after the canvas
  shows, and a delete in its first moments sees what hangs off a card. Showing the canvas on what it draws and
  letting the rest follow would change that decision; it needs the user's word and a measurement of how long each
  listener takes on a real workspace.
  **Measured 2026-12-03** (the real server from the dev app, in Chrome, each figure three runs; read only). The
  biggest workspace: 39 pieces, 116 cards, 71 texts, 75 places; 3,415 matrix cells (750 KB), 1,104 comparisons
  (208 KB), 237 links, 207 competitor features, 135 evidence. What the canvas draws (canvases, piece spots, pieces,
  the six card collections, text, places) asked for alone answers in 170–280 ms. All 19 collections asked for
  together, as the app does, answer at one moment, 1.15–1.7 s in: the listeners' first answers arrive as one batch,
  so the canvas's own data waits for the cells. The cells alone take about 1.2 s, the comparisons 0.4 s. A
  middle-sized workspace (27 pieces, 591 cells): all of it in 0.35–0.5 s. So the wait grows with the matrices, not
  with the canvas. Not measured: an opening answered from the browser's cache (the tab used had none: no listener
  ever answered from the cache there, probably because another tab held it), a phone, a slow connection.
- **A first screen without JavaScript.** The landing still shows only once React has run; drawing it at build time
  would end the blank moment. A bigger change than L1–L3.
