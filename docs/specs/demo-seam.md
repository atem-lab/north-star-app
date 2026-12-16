# One data path everywhere: a backend port with two adapters (REFACTOR-PLAN D15)

_Status: accepted 2026-12-15 (D-494), every choice in §5 taken; all six steps built (2026-12-16). The user: no repeated code or
duplication, adapters if they make sense._

## 1. What is written twice today

Four kinds of page run the app's real components: the **app** (real Firebase), the **situations' stage** (Firebase in
memory, `src/situations/firebase/`), the **gallery** and the **demo realm** (`demo.html`: the lessons' demos, built into
production, and the flows' stages). The last two have no Firebase at all, so everything they show is made up by a path
of its own:

| Written twice | The real one | The made-up one |
|---|---|---|
| Firebase's surface | the SDK | the stage's memory **and** `demo/firebaseStub.ts` (every name listed a third time, throwing) |
| Reading lists, glances, threads, who you are | `src/data` hooks | `isDemo` branches, `setDemoLists`, `setDemoGlance`/`demoGlance`, `demoThreads`, auth's `DEMO` (8 files, ~30 places) |
| Opening a workspace | `useWorkspaceData` from Firestore, in tiers | `makeStore(fixture)` handed in through `WorkspaceContext` (Stage, the gallery's Mount) |
| What a write does | `tracked()` → Firestore → the listener redraws | a scene's `set(change)` changes the store by hand ("what a write would have done"): writes are refused there |
| Making the glances | `refreshGlances` reads Firestore (server) | the stage's `glanceMe` stand-in reads memory its own way; the gallery makes them in the page |
| Setting up data | — | four ways: the stage's `seed.ts` (by address), the gallery's samples (setters), scenes' and flow stages' fixtures, `flowSeed.ts` (flows that write run on the **emulators** instead, by importing a workspace) |
| The people | — | the fixtures' `PEOPLE`, the stage's `persons.ts` (checked equal by hand at start), the gallery's `ME`, auth's `DEMO` |

## 2. The structure: ports and adapters

**A port** is the one surface the app's code talks to; **an adapter** is one way to answer it. Each port is written once
and each adapter once, and everything above a port has one path.

```
 app code (views, state, ops)
        │  only through src/data (as today)
 src/data  ── one path, no isDemo ──
        │
 PORT  src/data/backend/   firestore · database · auth · functions · storage · app
        │   (the names the app uses, typed by the SDK; set once, by the page's entry)
   ┌────┴─────────────────────────┐
 ADAPTER  firebase (the SDK)    ADAPTER  memory (src/memory/: documents, tree, files, person, functions)
   the app                        the stage, the gallery, the demo realm; in tests
                                     ▲ decorated on the stage only by faults (src/situations/faults)
```

**Port 1, the backend** (`src/data/backend/`, built): one file per Firebase package (app, auth, database, firestore,
functions, storage), a plain re-export of the names the app uses (about 35) with the SDK's types; every other file
imports from it (check:kit's `rawBackend` refuses `firebase/*` anywhere else). Its list is the only one:
- **In a build** a page is one page, so the build gives the adapter: the app's build Firebase itself (the port costs
  nothing: byte for byte what importing the SDK cost), the demo's build Firebase in memory (vite.demo.config.ts's
  alias of `firebase/*`, replacing the stub that threw).
- **On the dev server** one server serves the app and the pages with no Firebase, so each port's `firebase/*` is
  answered by a switch the server makes from the port's own list (vite.config.ts' `backendSwitch`, remade when the port
  changes): the adapter the page's entry chose (`chooseBackend`, src/data/backend/choose.ts; choosing after a port was
  read throws), else the SDK. The app's entry chooses nothing.
- **Firebase in memory** (`src/memory/`) gives every name of every port, held by tsc (src/memory/index.ts). What it
  starts from, who can sign in and what the tab keeps are the page's (`memory.host`); the situations' stage gives its
  address seed, its people and the tab's session (src/situations/stage.ts, the page's first module); faults stay at
  the app's own doors, dev only. check:bundle refuses an app build holding memory.
- Unit tests (vitest's own config, no switch) see the SDK, mocked where they mock it.

**Port 2, glance sources** (functions/src/glance.ts): what a refresh reads (the workspace, read marks, changes since,
conversations since, tasks of, decks, names, asking) is an interface; the server's adapter reads Firestore with the
admin SDK, the memory's reads its documents. The refresh itself (what to read, chunks, `makeGlance`, which changed) is
written once and runs in both, so the stage and the gallery get their glances by the server's own steps.

**One cast and one world** (`src/memory/world.ts`): a world is who is signed in, the workspaces (fixtures, turned into
documents by `toDocs` as the stage does today), and whatever else is there (invites, changes, conversations, read
marks, presence, files). `plant(world)` writes it into memory. Every made-up setup becomes a world: the stage builds one
from its address, a gallery example and a lesson's scene each give one, a flow stage gives one. One cast of people
(the fixtures' `PEOPLE`), the stage's keys pointing at them.

**Opening a workspace in the demo and the gallery** goes through `useWorkspaceData` from memory, as on the stage: the
Stage and Mount plant the fixture and open it the real way; they wait until it's whole before a scene's clock starts.
A scene's `set(change)` keeps its words but writes: the store before and after are turned into documents (`toDocs`) and
what differs is written into memory as someone else's write, so the listener draws it as it would a teammate's change.
No scene is rewritten.

**Writes are kept in memory** (gone with the page): the demo can then write as the app does. So flows that write run on
the demo's stages like the rest, and `flowSeed.ts` with its emulator path goes; check:flows no longer needs emulators.
The rules stay checked where they are, by test:rules.

## 3. What goes

`isDemo`, `__northStarDemo`, `setDemoLists`, `setDemoGlance`, `demoGlance`, `DemoGlance`, `demoThreads`, auth's `DEMO`,
`demo/firebaseStub.ts`, the stage's six aliases (vite.situations.config.ts), Stage's and Mount's `makeStore` +
`registerStore` for demos, the glanceMe stand-in's own reading, `flowSeed.ts`, the persons checked equal by hand.
check:kit refuses from then on: `firebase/*` imported outside the firebase adapter; `isDemo` or a `setDemo…` in `src/`.

## 4. Steps, each its own commit with every check

1. **The backend port**, every file moved onto it (the same names: a mechanical change); check:bundle and
   measure:loads before and after. _Done 2026-12-15 (ba58d9d9): nothing loads differently._
2. **The memory adapter** moved to `src/memory/` from the stage's, its ties to the stage (address seed, people, the
   tab's session) the page's `host`; the dev switch; the stage on the port instead of aliases (check:situations).
   _Done 2026-12-15: the first load as before (202.0 KB); situations 39; tests untouched._
3. **One world**: `plant`, one cast; the stage's seed rewritten as a world. _Done 2026-12-16: `src/memory/world.ts`
   (`World`, `plant`, `seenAll`), the cast in src/demo/fixtures/cast.ts (Pazar's team and the stage's keys point at it;
   the demo still calls the cast's `you` "You", `DEMO_USER`, until step 4 decides)._
4. **The gallery and the demo on memory**: their entries set it; lists, glances (by the server's steps, port 2),
   threads and who you are planted, not faked; the made-up paths deleted; every gallery state shot before and after.
   _Built 2026-12-16: port 2 is model/glanceRefresh.ts (the server's source in functions/src/glance.ts, memory's in
   src/memory/functions.ts); both pages' entries import src/demo/inMemory.ts (chooses memory, the cast's `you` signed
   in as "You") then memoryStarted.ts (starts Firebase and sign-in, before data/store.ts loads); a gallery state says
   its `world` and Mount plants it alone (`plantAnew`); mid-example changes are `plantMore` (told only when something
   changed); Pazar's conversations through demo/fixtures/threads.ts (`threadMessages`, `setMessages`, `setSeen`); the
   demo's build aliases `firebase/*` to src/memory/; the stub deleted. Lists now come in document-id order, as
   Firestore gives them._
5. **Workspaces opened the real way** in Stage and Mount, `set(change)` as writes; check:scenes and check:gallery:live
   frame by frame against before.
   _Built 2026-12-16: OpenWorkspace.tsx is how a workspace opens (its document, its two tiers, the store, the canvas
   shown, the whole gate), for WorkspaceLayout, the lessons' Stage and the gallery's Mount alike; the Stage and Mount
   plant their fixture (with the cast, `CAST_PEOPLE`) and draw once it's whole, the Stage stepping the clock meanwhile;
   a scene's change is a write (`change(c, f)` in director.ts, world.ts' `changeWorkspace`: what differs between the
   two workspaces' documents), never a store `set()`; the demo's own canvas swap deleted. What changed in the
   pictures, each real: the workspace's members are there (GIVEN TO lists them; `deck-filter` re-aims after the list
   moves), a comment sent is written (`thread` uses it, its made-up thread gone), a table's rows in Firestore's order._
6. **Flows on memory**, `flowSeed` and its emulators gone; the stub deleted; production's demo measured; check:kit's
   new rules; CLAUDE.md, situations.md, gallery.md, onboarding.md and loads.md updated.
   _Built 2026-12-16: check:flows' flows that write run on the situations' stage (`npm run situations`' server, the
   app on memory, signed in as its owner), the workspace made by the app's import and opened in the same page (`f.go`
   moves the router; memory lives in the page); no emulators in check:flows nor in CI's flows job. `flowSeed.ts` stays
   as the one way to seed by the import: measure:loads still uses it on the emulators, which it measures. The flow
   hooks load on the stage and on the emulators only (main.tsx). check:kit's `demoPath` refuses `isDemo`, a
   `setDemo…` and `__northStarDemo` in src/. OpenWorkspace takes from its page what only the app has (the curtain's
   hold, the agent preview's canvas: `useHold`, `useShownElsewhere`), so the demo's build no longer reaches the app's
   pages and the agent. Production's demo measured (`vite build -c vite.demo.config.ts`, gzipped, what demo.html loads
   first / with everything it imports later): before D15 461.4 / 877.6 KB; after 501.8 / 931.1 KB (+40 KB: Firebase in
   memory, the cast, the real opener and its tiers). The app's own build unchanged (check:bundle). A budget for the
   demo in check:bundle not added: to plan if wanted._

## 5. To decide

1. **The port in code** (one dev server, the page's entry picks), rather than build aliases and two servers. Taken; as
   built, the choice is made by the dev server's switch, a build's by its config (§2), so the app pays nothing.
2. **Production's demo ships the memory adapter** (a few KB in the demo's own files, measured; never in the app's).
3. **Writes kept in memory** in the demo and the gallery, so flows that write leave the emulators.
4. **Workspaces opened the real way in the demo and the gallery** (step 5): the biggest step, and the one that removes
   the most made-up code; the lessons' scenes are checked frame by frame against before.
