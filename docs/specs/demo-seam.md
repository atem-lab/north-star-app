# One data path everywhere: a backend port with two adapters (REFACTOR-PLAN D15)

_Status: accepted 2026-12-15 (D-494), every choice in §5 taken; step 1 built. The user: no repeated code or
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

**Port 1, the backend** (`src/data/backend/`): today every data file imports `firebase/firestore` and the rest directly
(about 40 files, ~35 names). They import the port instead: the same names, the same types (taken from the SDK), each
forwarding to the adapter the page's entry set at start (`useBackend(firebase)` in main.tsx, `useBackend(memory)` in the
gallery's, the demo's and the stage's entries). So one dev server serves every page each on its own adapter (no build
aliases, the stub deleted); production's app never contains the memory adapter and production's demo never contains
Firebase (check:bundle holds both); tsc checks that both adapters give every name of the port.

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

1. **The backend port**, the firebase adapter, every data file moved onto it (the same names: a mechanical change);
   check:bundle and measure:loads before and after (the port must not move Firestore into the first load).
2. **The memory adapter** moved to `src/memory/` from the stage's, its faults a decorator on the stage only; the stage
   on the port instead of aliases (check:situations).
3. **One world**: `plant`, one cast; the stage's seed rewritten as a world.
4. **The gallery and the demo on memory**: their entries set it; lists, glances (by the server's steps, port 2),
   threads and who you are planted, not faked; the made-up paths deleted; every gallery state shot before and after.
5. **Workspaces opened the real way** in Stage and Mount, `set(change)` as writes; check:scenes and check:gallery:live
   frame by frame against before.
6. **Flows on memory**, `flowSeed` and its emulators gone; the stub deleted; production's demo measured; check:kit's
   new rules; CLAUDE.md, situations.md, gallery.md, onboarding.md and loads.md updated.

## 5. To decide

1. **The port in code** (one dev server, the page's entry picks), rather than build aliases and two servers.
2. **Production's demo ships the memory adapter** (a few KB in the demo's own files, measured; never in the app's).
3. **Writes kept in memory** in the demo and the gallery, so flows that write leave the emulators.
4. **Workspaces opened the real way in the demo and the gallery** (step 5): the biggest step, and the one that removes
   the most made-up code; the lessons' scenes are checked frame by frame against before.
