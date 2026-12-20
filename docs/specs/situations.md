# Situations: every state the app can be in, to open, to look at and to check (D-472)

The user, 2026-12-11: "situationların her şeyi kapsamasını istiyorum ama her şeyi. Mesela bunlar conf ya da farklı
path'ler olarak define edilir ve seçilen durum ve path'e göre ne göreceğimizi, nasıl göreceğimizi anlayabiliriz."
Before that: a fix should never stay words, and a fix broken later should never go unseen; to be seen component by
component, system by system, page by page, or all of it.

Status: **steps 1–3 done** (the spec; `npm run situations:inventory`, in CI; the faults at every door; the stage:
`npm run situations`, the app on Firebase in memory); **step 4 begun**: `npm run check:situations` runs every
`*.situation.ts` on the stage (CI's own job), the first fourteen (src/app/app.situation.ts) cover 16 of 329; left of
§5: a bare key on the curtain, the ASCII effect; the flows move over with the time axis (step 6). **Step 5 done** (the
viewer, http://localhost:5290/gallery.html#view=situations); left of it: each component's page listing its
situations, the clock. Steps in §9.

---

## 1. What a situation is

A situation is **where you are** plus **what is true around you**, written as data:

- **The path:** any address the app has. A page (`/`, `/workspaces`, `/workspaces/<id>`, `/backoffice`), a canvas
  (`?canvas=`), a piece in focus (`?focus=`), a place beside or as the page (`?place=`, `?page=`, with `thread`, `deck`,
  `doc`, `folder`), the agent (`?agent=open|full`), a pane beside (`beside=`), Settings and its page.
- **The conditions:** one value on each axis (§2). Anything not said is the default: a signed-in owner, Pazar's
  workspace, a fast connection, nothing failing, dark, full motion, 100 %, a desktop window, now.
- **Steps** (may be none): what a person does after arriving, with the clock moved by the steps alone.
- **What you see:** in words, for a person reading it ("It says you're offline, with `try again`. The page behind
  doesn't reload."), and as checks a machine runs (§5).

So "what would I see if…" is always answered the same way: choose a path, choose the conditions, open it.

A situation has an address of its own, and **the address is the whole of it**. Example:

```
situations.html#/workspaces/pazar?focus=plane-k&person=viewer&net=offline&theme=light&device=phone
```

Any combination can be opened by typing its address, saved or not. A **named** situation is one worth keeping: it has
a name, its words and its checks, and it runs in CI.

## 2. The axes

Every axis is a list of named values, in one file (`src/situations/axes.ts`). A new value is added there once and is
then available to every path. The values:

| Axis | Values |
|---|---|
| **person** | signed out; new (first visit, nothing seen); owner; editor; viewer; invited by email; asking to join; a lab admin; a person whose account is being deleted |
| **others** | alone; others here (1, 4, 9: `+N`); one away; following someone; followed; another person writing in the same document; another person's selection on screen |
| **data** | none (no workspace); empty workspace; small; Pazar (the lessons' workspace); big (thousands of cards, the measure's seed); every limit at its maximum (names, lists, a 6000 px document); odd (long words, other scripts, right-to-left, emoji, a link to a deleted card); shared (one piece on several canvases, one card on several planes) |
| **fill** | whole; the frame only (the second tier still coming, D-458); one collection that failed |
| **net** | fast; slow (each door waits, as the measure's slow phone); offline; offline then back; flaky (every n-th call fails) |
| **door** | nothing failing; or a named door failing (§3): a part's code, a source (a listener), a read, a write (refused by the rules, too big, before the workspace is whole), a function call (each by name, each way it can fail), a fetch, a file |
| **version** | this one; a new one out (code of this version gone from the server) |
| **code** | nothing throws; or a named place throws (§3): the shell, a page, the backdrop, the curtain, a piece, a panel, the agent |
| **settings** | theme dark / light / follows the OS; motion full / reduced / follows the OS; interface size 75 / 100 / 150 %; background on / off |
| **device** | desktop 1440 × 900; small laptop 1280 × 720; tablet; phone; mouse / touch / pen / keyboard only; a graphics card / none (WebGL in software) / a slow machine |
| **time** | now; a set day (overdue tasks, days on a timeline); idle 5 min (away); a long session |
| **onboarding** | nothing seen; part seen; all seen; a release with something new |
| **agent** | closed; open; as the page; no key; own key; the workspace's key; the lab's; running; a preview waiting; a model error (wrong key, no credit, refused, too long) |

Axes combine freely. Some combinations mean nothing (a signed-out person in a workspace): the viewer says why and
shows what the app does instead (it asks to sign in), which is itself a situation.

## 3. Faults: how a condition is made true

The app does not know about situations. Conditions are made true at the few places everything already passes
through (D-458's doors), by one dev-only module, `src/situations/faults.ts`:

| Door | Where | What it can do |
|---|---|---|
| code | `part()` in state/part.ts | wait n ms, fail as offline, fail as a new version, throw as it runs |
| listen | `sourceListen` in data/live.ts; `watch*` in data/reads.ts | answer late, answer part, fail with a given error |
| read | `fetchDoc`, `fetchDocs`, `fetchCount`, `fetchFile` | the same |
| write | data/writes.ts, `tracked` | land late, be refused (permission, too big, not whole), fail on the n-th |
| call | `callFunction` | answer late, each error the function can give (by function name) |
| fetch | `request(what)` in state/net.ts | the same |
| throw | a named place (`faultPoint('shell')`): `shell`, `backdrop`, `curtain` | throw while drawing |
| clock, net, device | the page (puppeteer or the viewer) | `navigator.onLine`, viewport, touch, reduced motion, the time |

Rules for the faults:
- **Never in a build.** Every hook is written `import.meta.env.DEV && fault(...)` at its call site (the build drops
  it, D-470), and check:bundle refuses `situations/` in any build's code, as check:gallery does for the gallery.
- **One door, one hook.** A component never asks whether it is in a situation. If a condition can only be made by
  touching a component, the door is missing: grow the door first.
- **Faults name the door, not the component**, by a part of the name the door counts under in the loads list (the
  measure's names), and say what happens: `fails`, `refused`, `offline`, `new-version`, `slow` (with its ms), `hangs`,
  `throws`. In the address, one `fault=` each: `?fault=code:backoffice:offline`, `?fault=listen:cards:fails`,
  `?fault=write:pieces:refused` (a batch is named by every place it writes), `?fault=call:setOwnKey:slow:4000`,
  `?fault=throw:curtain:throws`. They work in the real app on the dev server too (on the emulators), not only on the
  stage. Built (step 3a): `src/situations/faults.ts`, tests/unit/faults.test.ts; check:bundle refuses a built file
  holding them.

## 4. Grounds: where a situation runs

| Ground | What it is | For |
|---|---|---|
| **stage** | the demo realm grown to the whole app: every page and route, Firebase off, the data answered from memory at the doors (a memory back end: workspaces, people, writes that land, presence of made-up others), its own clock | almost everything: fast, the same every run, pictures that compare |
| **emulators** | the real app on the Firebase emulators, as measure:loads runs (the seeded flows moved to the stage, D-494) | what only the real back end proves: the rules, the functions, real listeners, two browsers |

_Since D-494 (docs/specs/demo-seam.md) the stage is the app on Firebase in memory, writes kept there; check:flows' flows
that write run on it. What follows is how it was planned._ Then the stage showed only a workspace's screen and refused every write (flows.md's "writes"). The memory back end
(§9 step 3b) lifts both. It sits **under** the doors, not at them: the demo's build already swaps `firebase/*` for a
stub (src/demo/firebaseStub.ts, vite.demo.config.ts); that stub grows into a Firebase kept in memory (the functions
the app imports, by name, answering as the SDK does: documents, queries, listeners, batches, the Realtime Database's
values, sign-in as a made-up person, the server functions answered by stand-ins). So the app's own data code runs
unchanged on the stage, the doors and their faults included; it is never in the app's build.

Built (step 3b): `npm run situations` serves the app on port 5290 (vite.situations.config.ts; its env only
src/situations/.env.situations, so the real project's config never reaches it). `src/situations/firebase/`: app (starts
the seed), auth (the person signed in from the start), firestore, database, functions (stand-ins: `syncAccess`; one
with none fails saying so), storage, memory (what they keep; every answer waits for the seed), persons (`?person=`),
seed (`?data=pazar`, the default, or `none`: Pazar's fixture through `toDocs` under its own ids, its cards in `cards`
and its feature rows in `items` as every live workspace's (D-499; every made-up workspace is planted so, card-types.md
step 2.8), a type of its own (`ct-supplier`), its members, an invite and a request to join, every lesson seen
but by `new`). The demo's clock is stood in for (today, the browser's time).
tests/unit/situationsFirebase.test.ts holds its answers to Firestore's and the Realtime Database's. Seen working: the
landing signed out, the workspaces page (owner, new), Pazar's canvas, a plane in focus as a viewer (no `+`), Docs and
Tasks as the page, a write landing and drawn, a card made from `+` and taken back by ⌘Z, a listener failing
(`?fault=listen:cards:fails`: "Part of this workspace couldn't be read").
Not yet: `big`, `small` and `empty` data, the others in the room (presence), the time axis (a fixed day), the rest of
the functions' stand-ins: each comes with the situations that need it.
A situation says its ground; the default is the stage.

## 5. What is checked

Every situation, named or generated, is checked for these, without anyone writing them:
- no error on the page or in the console that the situation didn't ask for;
- never a blank page: something readable, or the curtain, is on screen;
- no word of waiting written by hand ("loading…"), no bare key on the curtain;
- reduced motion: nothing moves that the person didn't move; the theme and size asked for are what's on `<html>`
  before the first paint;
- nothing readable under the ASCII effect; nothing that should be reachable outside the window;
- the keyboard reaches what a pointer can.

Built (scripts/check-situations.mjs; each seen failing on a planted fault): errors on the page and in the console (the
console let go when the situation gives faults), a blank page, a waiting word written by hand, the theme, motion and
size on `<html>` at the first paint (before any module runs) and once the page shows; under reduced motion two pictures
1.2 s apart the same (the backdrop and entrances are drawn by script, so the page's animations can't tell); nothing to
press out of the window sideways; on a phone or a tablet nothing that can be pressed but not seen; Tab reaching something on screen. Not yet: a bare key on the curtain, the ASCII
effect, the keyboard reaching everything a pointer can (only the first Tab today).

A named situation adds its own: what text is there, what is focused, the route, the stores (as flows' `f.state()`),
how many reads or writes a step made (from the loads' count), that a reload did or did not happen.

**Pictures:** every named situation is pictured in dark and light at its last step (and at a step it names). A picture
that changed is shown in the viewer as before / after, to be accepted or turned down; CI fails on one not accepted.
On CI there is no GPU (D-468): pictures are taken with the backdrop drawn as a machine without one gets it, the same
there and here.

## 6. Named situations: where they live

A named situation is a file beside what it is about, as a gallery example is: `X.situation.ts`, found by its name (no
list to keep). It says:

```ts
export default situation({
  name: 'offline: a page whose code can’t come',
  system: 'boot',                  // §7
  page: 'backoffice',
  path: '/backoffice',
  given: { net: 'offline' },
  steps: [ /* none: arriving is the situation */ ],
  sees: 'It says you’re offline, with try again. No reload. Back online, try again opens the backoffice in place.',
  checks: [ text('You’re offline'), noReload(), then(online(), click('try again'), route('/workspaces')) ],
  from: 'D-471',                   // the decision or fix it holds
})
```

`tests/flows/` become situations with steps (the flows' runner is the first version of the situations' runner);
the lessons' scenes stay as they are and are listed beside them.

## 7. Seeing them: one dev page, three ways in

The gallery grows into the one dev page for all of it (`gallery.html`, dev only, never built, D-324). Its tree can be
read three ways, switched at its top:

- **by component:** the gallery as today; each component's page also lists the situations it appears in;
- **by system:** boot, sign-in, loading, the data's doors, writing and undo, collaboration, the canvas, focus, each
  piece kind, the places (Talk, Tasks, Docs), the agent, Settings, onboarding, export and import, the backoffice;
- **by page:** every path (§1), and under it every situation on that path.

A situation opened shows:
- the app in a frame at the device's size (two frames, dark and light, side by side if asked);
- the **path** field (with the app's paths to pick from) and every **axis** as a switch: change any one and the frame
  opens again in that situation, the address following, so what you're looking at can be sent as a link;
- **what you should see**, in words, and each check with whether it holds now;
- the steps with play, one step on, one step back, and the clock;
- what loaded: parts, listeners, reads, writes (from the loads' count), what failed and who waited.

Built (step 5, src/gallery/Situations.tsx): `components | situations` at the top of the gallery's side; situations by
system or by page; one opened is the app in a frame at its device's size (scale 50, 75, 100 %; `both` adds the other
theme beside it), on the stage served by `npm run situations` (the gallery there too, so the frame is on its origin;
elsewhere the page says to open it there). Its address: `#view=situations&sit=<file>/<name>`, what's given under `g.`
(`g.person=viewer&g.theme=light&g.fault=…`; gallery.html keeps `theme` and `motion` for its own look). The checks the
frame can tell (it shows, not blank, no error, no waiting word, theme and motion) read every half second; stillness and
Tab are the runner's. Steps played whole, one at a time, or back (opened again and played to the step before), with
the same helpers as the runner (a function given to `read` runs in the frame). What loaded: the frame's
`window.__loads`. On the stage every page keeps its own storage in memory, seeded from the address
(vite.situations.config.ts), so frames never share one and the address is the whole situation.

## 8. Everything: how we know nothing is left out

"Everything" is counted, not hoped for. `npm run situations:inventory` lists what the app has, read from the code's
own registries, and which situations cover each:

| What | Read from | Covered when |
|---|---|---|
| every path and place | `app/paths.ts`, the address (D-423) | a situation opens it |
| every part | `allParts()` and its `shows` | it is seen waiting (or held) and failing, the way its `fails` says |
| every source, read, write, call, fetch | the doors' names (live keys, `fetchDocs` `what`, `callFunction` names, `request(what)`) | it is seen failing, and slow where a person waits |
| every place a failure, a wait or an empty is said | `<Failed>`, `<Soft>`, `<Empty>`, toasts, `Light` | a situation shows it |
| every role | `owner | editor | viewer`, invited, asking, signed out, lab admin | each page seen as each |
| every setting and device | the axes | generated (below) |
| every component state | the gallery's examples | already (D-324) |
| every lesson | the lessons' scenes | already (check:scenes) |

Two kinds fill it:
- **Generated:** every path × person × settings × device, with no steps, checked by §5 and pictured: nobody writes
  these, they come from the axes. Run in full by hand and in CI's own job; a small sample on every push.
- **Named:** what a person does and what a fix holds (§6).

The inventory's gaps are held by a baseline that only shrinks (as check:kit's), so a new part, door, path or failure
place without a situation is refused from the day it comes.

**A fix stays a fix:** a commit that changes code under `src/` with no situation changed needs a `Situation: …` line
saying why, as `Gallery:` and `Lessons:` do (D-339). A bug's fix comes with the situation that shows it, failing
first (D-455 for flows, now for situations).

## 9. Steps

Each step is checked and committed on its own; nothing after step 1 starts before the user has read this page.

1. **This spec and its decision** (D-472). The user reads it; §10 asked.
2. **The inventory** (`situations:inventory`): the list in §8 from the registries, every item uncovered at first; its
   baseline. Nothing in the app changes.
3. **(a) Faults at the doors** (§3): built. **(b) The memory back end** for the stage (§4): built; the stage opens
   every page with writes that land. The flows still pass; check:bundle shows nothing of it in a build.
4. **The runner**: `check:situations` (headless Chrome, as check:flows), the always-checks (§5), named situations as
   files (§6); the flows moved onto it; letters A and B's situations written first (the first paint per setting, old
   keys, the crash page, offline, a failed curtain and backdrop, a page's hold, fetching ahead). Begun: the runner,
   part of §5, `src/app/app.situation.ts` (eleven: the pages by person, a setting, an old key, the crash page, a failed
   curtain and backdrop, offline, a failed read; then a page's hold and fetching ahead). Its first run found the
   settings read before boot moved an older version's keys (fixed: each store reads again when started). The flows
   move onto it once the stage has the time axis (a clock the situation moves, step 6): they need D-455's clock.
5. **The viewer** (§7) in the gallery: by component, system and page; path and axes as switches; steps and checks.
   Built (by system and by page; a component's own list of situations, and the clock, later).
6. **Generated situations and pictures**: every path × person × settings × device; pictures compared, accepted in the
   viewer; CI's own job.
7. **Filling it**: system by system until the inventory's gaps are 0, with the refactor's letters: from letter C on, an
   item closes with its situation.
8. **The emulators' ground** for the rules, the functions and two people at once.

## 10. Settled (Q-041, 2026-12-11, the user took the recommendations)

- **The dev page:** the gallery grows into it (`gallery.html`), one page for components and situations.
- **Pictures:** kept in the repo while there are a few hundred; then CI's files, with the accepted set kept apart.
- **When:** steps 2–5 before the refactor's letter C, so C on is checked as it goes.
