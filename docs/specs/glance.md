# The workspaces page from one door: a glance per person, kept by the server (REFACTOR-PLAN D1)

Status: **built** (2026-12-15, D-490), checked on the emulators with the functions; not deployed. The user picked the
server-made summary over cheaper ways ("ucuza kaçmamak lazım"), then the plan and its 20 s window ("plan tamam, 20
saniye uygun").

## 1. Today, measured

`npm run measure:loads -- "workspaces page" --list`, a person with two workspaces they own, never opened, no tasks:
**14 listeners**. Four are the page's own (your workspaces, your invites, your requests, the onboarding's seen-state);
the rest are per workspace:

| per workspace | listener | when |
|---|---|---|
| your visit | `threadReads/{you}` | always |
| its picture | `summary/main` | always |
| your tasks | `tasks where assignee == you` | always |
| here now | RTDB `presence/{wid}` | always |
| people asking | `joinRequests where workspaceId == wid` | you own it |
| what moved | `changes where at > your visit` | you've been there |
| their names | `members where id in […]` | someone else changed it |
| finished columns | `pieces where id in [your tasks' decks]` | you have tasks |

So **4 to 8 per workspace**; twenty active workspaces are about **164 listeners**, each a connection's worth of upkeep
and a first read on every opening. (On the emulators without functions the two presence listeners are refused: RTDB's
`access/` copy is written by a function there; in production it's there.)

## 2. What the page needs, per workspace

Your last visit and when you last looked at your tasks; what others did since your visit (who, when, how many things
of each kind); your unfinished tasks (title, due, new for you); how many ask to join (owners); its picture; who's in
it now. All of it but the last changes at the speed of work (seconds to minutes), not of a cursor.

## 3. The plan: `users/{uid}/glance/{wid}`

One document per person per workspace, written only by the server, read only by that person. The page listens to
**one query** (`users/{me}/glance`) instead of 4–8 listeners per workspace.

```
users/{uid}/glance/{wid}
  wid, at                      when it was made
  visited?, tasksSeen?         your visit and your tasks' look (threadReads)
  moved: [{ by, name, at, kinds: { cards, tasks, … } }]   others since your visit, newest first, ≤ 10 people; cut?
  talk: { threads, mentions, at, writers: [{ by, name }], others } | null   Talk since your visit (D-492)
  tasks: [{ id, title, due?, pieceId, givenAt?, givenBy? }] yours, unfinished, ≤ 50; more?
  asking: n                    owners only
  picture: { n, at, pieces, cards }   summary/main as it is (≤ ~5.4 KB)
```

About 6–15 KB a document at most; the page's one listener reads N of them on opening and then only what changed.

### 3.1 Who writes it: one refresh per workspace, coalesced

- **`refreshGlance({ wid, uids? })`**, a task-queue function (the project has one already: `runAgent`). It reads the
  workspace once for all its members: their read marks; the change log since the oldest visit (bounded); the tasks
  given to members (`assignee in members`, ≤ 30 a query); the decks those tasks are on (finished columns); the people
  list's names; the requests to join; the picture. From that it **makes each member's glance with the same pure code
  the page uses today** (`sinceLines`, `newForYou`, `isFinished`, moved to a shared place, tested in node), and writes a
  member's document **only when it changed** (compared by a hash).
- **Coalesced:** every trigger enqueues with an id `glance-{wid}-{20 s bucket}` and a 20 s delay, so a burst of
  writes (five people typing) is one refresh per workspace every 20 s at most. That keeps each glance doc far under
  Firestore's guidance of about one sustained write a second per document, and the cost bounded: a refresh reads tens
  of documents, at most three times a minute per busy workspace, nothing for a quiet one.
- **Your own actions are quicker:** your visit and your tasks' look (`threadReads/{you}`) refresh only you, at once.

### 3.2 What starts a refresh (triggers)

| written | refresh |
|---|---|
| `changes/{id}` created | the workspace (coalesced) |
| `tasks/{id}`, its assignee before or after | the workspace (coalesced) |
| a deck's columns (`pieces/{id}`, kind kanban, `kanban.cols`) | the workspace (coalesced) |
| `joinRequests/{id}` created or deleted | its workspace's owners |
| `summary/main` written | the workspace (coalesced) |
| `threads/{id}`: a message written or taken back (`lastAt`, `lastUid`), resolved, a mention, deleted | the workspace (coalesced; D-492) |
| `threadReads/{uid}` (visited, tasks) | that person, at once |
| the workspace: members or roles changed | made for who came in, **deleted for who left** |
| the workspace deleted | every member's glance of it deleted |

A person removed from a workspace loses its glance in the same trigger that sees them gone; until then (a second or
two) they could still read titles they could read a moment before.

### 3.3 Rules

`match /users/{uid}/glance/{wid}`: read by `uid` only, no browser writes. Nothing else changes.

### 3.4 The page

- `useGlances(me)`: the one query; tiles and the right column read from it (`Glance` as today, made on the server).
- **Here now stays live in RTDB**, but only for the tiles on screen (an `IntersectionObserver`): presence changes every
  few seconds, so copying it through the server would cost more than it saves. Twenty workspaces, six on screen: six.
- Gone from the page: `useVisits`, `useSince`, `useNames`, `useMyTasks`, `useSummary`, the per-workspace
  `useJoinRequests` count (People keeps its own list).
- **Missing glance** (the first opening after the deploy, a workspace just joined before its trigger ran): the page
  asks `glanceMe` (a callable) once for the ones it lacks and shows them soft (`Soft`, D-453) until they come. No old
  path kept alongside.

### 3.5 Expected

Twenty workspaces: **164 → about 11 listeners** (the page's 4, the glance query, presence for what's on screen), the
first reads the same documents as now but from one place. What changes for a person: what others did shows **within
about 20 s** instead of at once while the page is open; nothing else.

## 4. A feed?

Not now. "While you were away" is a **state** (what changed since your visit, per person), which the glance holds and
recomputes; a feed is a **history** (every event, kept, paged), which needs its own collection, fan-out per event per
member, retention and a place in the UI to read it. Nothing on the page reads history today. If an activity page
comes later, the same refresh can append to `users/{uid}/feed/` then; the glance doesn't stand in its way.

## 5. Steps

1. **Measure first:** a seed with twenty workspaces (visited, others' changes, tasks given to you, requests) as a new
   `measure:loads` moment, `workspaces page: many`; its numbers before anything changes.
2. **The glance's pure code** in one place both sides use (today's `sinceLines`, `newForYou`, `isFinished`, the picture),
   with unit tests: the same inputs give the page today's lines.
3. **The server:** `refreshGlance`, its triggers, `glanceMe`, the rules; tried on the emulators with the functions
   (a burst of writes is one refresh; leaving deletes it; a rename, a task, a request each reach it).
4. **The page** on `useGlances`, presence by what's on screen, the old hooks deleted; gallery and situations updated.
5. **Measure after**, lower `scripts/loads-baseline.json`; test:rules; then the functions, then the rules deployed
   (asked first), then the app pushed.

## 6. Measured (2026-12-15, `npm run measure:loads -- "workspaces page"`)

| moment | listeners | documents | all here |
|---|---|---|---|
| two workspaces, before | 14 | 3 | 0.28 s |
| two workspaces, after | 7 | 5 (the two glances; never-visited workspaces had nothing to read before) | 0.31 s |
| twenty workspaces (new moment), before | 154 | 211 | 1.85 s |
| twenty workspaces, after | 12 | 41 | 0.33 s |

On the emulators with the functions: a burst of eleven writes was three refreshes (the window's, the owners' for a
request, one more); leaving took the glance away, deleting the workspace too. A glance the page can't get asked for
says so on its tile (`What moved here couldn't be fetched`) and is asked for again on the next opening.

## 6a. Talk in the glance (REFACTOR-PLAN D3, D-492)

Messages aren't in the change log: they aren't undone (D-197), so they never pass through `tracked()`, which is what
writes the log. Rather than log them, the refresh reads the conversations written in since the oldest visit among the
members (`threads` by `lastAt`, newest first, ≤ 300) and makes each person's `talk` with Talk's own rule
(model/talk.ts' `freshTalk`, the HUD's Talk button's too): open conversations someone else wrote in last, since your
visit and since you last read them; how many mention you (a mention stays on its conversation once made); who wrote
last in each, newest first, three named. The tile says it as its line when nothing else moved (`Lale wrote in a
conversation that mentions you.`) and as a mark (`2 new in Talk`, `mentioned you in Talk`); `While you were away` has a
row for it per workspace (`Ayla and Jonas wrote in 2 conversations, 1 of them mentions you`). Folders were missing
from the change log's kinds (in the code and the rules): added with it, so a folder made, renamed, moved or deleted
reads as `2 folders`.

## 7. Open

- The 20 s window: shorter is fresher and costs more refreshes. 20 s is the recommendation.
- `moved` keeps up to ten people and `tasks` up to fifty per workspace; past that the page says `and more`, as it does
  today at 20 changes.
