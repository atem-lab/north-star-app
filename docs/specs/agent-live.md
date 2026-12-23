# The agent, living beside its panels (D-535)

Agreed 2026-12-22 (the user's picks and comments from `.demo/agent-live/`, on this computer only, port 5471). It
replaces the look and the place of D-516's box (panels.md) and D-520's chat; the loop, the tools and the preview's
rules stay as they are. A pass over the looks alone comes after, with the user.

## 1. What it is
Today's orb stays as it is drawn. It is a character that never leaves and is never inside or under a panel: a panel is
beside it, and they move together. It is a different place from the app (round, near-black, Figtree, in both themes)
that works on the app's own cards. No agent buttons on cards: a person who wants it takes it there.

## 2. Where it stands (`pairPlace.ts`, `agentPlace.ts`)
- Closed: in the bottom-right corner, or where it was last put (kept in the browser; let go by the corner, home).
- Asked about something: the pair beside that thing, on the side with room, never over it; carried with the canvas.
- Too narrow for both side by side: one over the other. On a phone the panel is at the foot over the bar, the orb on top
  of it; while changes wait, half the screen is left to the canvas.
- It steps off docked columns and docks; the canvas moved by hand, it goes down to its eyes; now and then it strolls.

## 3. The picks

| Heading | Built as |
|---|---|
| Reaching it | The orb, ⌘J, `/`; a double-click on an empty spot; the orb dropped on a card or on the picked cards; its page from the spine |
| While writing | Cards as chips; a card pressed while its field has the keyboard joins them |
| Opened | Tabs: go on (where you left off), I noticed, what I can do with your own recipes |
| Thinking | One line of what it does; words sent meanwhile steer it, `After this` queues them |
| An answer | Numbers on the cards it names, in order; three dots for how sure it is |
| A change | Comes round, turns square when accepted; taken out one by one on the card or in the list; old → new |
| A long job | Its plan, a ring and a pill by the orb, watching it fill, the queue, told when done |
| Memory | Asks to remember; a list to read and forget from |
| Old chats | By what came of them; two half-closed eyes on the card they were about |
| Team | `@agent` in Talk; whom it is working for |
| By itself | Two open eyes on a card it has something to say about; a gentle objection; a note in the morning |
| When it can't | Does the setup itself; keeps what was half done; asks when it didn't understand |

Turned down: an Ask button on a card or under several, a whole sentence built from picks, voice, walking to each card,
answers one step at a time or as a list, carrying a change by hand, letting it write without asking, eyes following by
nearness.

## 4. What it notices (`src/agent/notice.ts`)
Plain code over the workspace, no model and no key, at most four lines: validated with nothing behind it (an
objection), evidence that disagrees, late tasks, problems nobody checked, ideas tied to nothing.

## 5. Numbers, sureness, choices, learning (`src/agent/answer.ts`)
The model ends an answer with marks the app reads and never shows: how sure it is, two or three choices, one thing to
remember. What it learns and the recipes are lines of the workspace's agent notes (`src/agent/recipes.ts`), so
everyone's agent has them and Docs shows them.

## 6. Steps
- (a) reach, place, panel, page · (b) chips, tabs, recipes · (c) line, steer, numbers, sure, choices, learn ·
  (d) round previews, setup, a broken turn keeps what it had · built 2026-12-22.
- Built 2026-12-23, its rules deployed that day:
  - (e) what waits starts by itself once the work before it is done; the watched panel lists what it has so far.
  - (f) a chat's summary keeps `about` (at most 40 cards), `made` (what came of it) and `told`; "Go on" and "What we made"
    say what came of a chat. Two eyes on a card (CardEyes.tsx): light and open, it has something to say; dark and half
    closed, you talked about this. Only on cards wide enough and really in view; at most two noticed and twelve past.
  - (g) `@agent` in Talk asks your own agent, with what was said there before; its answer goes there only when you send
    it, as "From my agent: …". Ended while your tab was hidden, it writes to you under Talk's NEW (only you see it),
    and opening it goes to the card. Presence says whose agent is on which card (`agent`), and the orb says "for Ayla".
    "Away" is a hidden tab; a closed one needs the server's agent (D-434).
  - (h) by plain code, never a model (unprompted.ts): the objection as a card is called validated with nothing behind it,
    the note on a day's first opening, "not now" on what it noticed, all kept in this browser.

## 7. For the pass over its looks (the user, 2026-12-23: another session does it)
The look stands on `data-skin="agent"` (round, near-black, Figtree, the same in both themes) and its `--ag-*` tokens. Kept as they are (the
user's picks): the orb as drawn, no agent buttons on cards, one mark (two eyes), the panel beside the orb.
Seen while building, not mended:
- the rows of what it noticed are narrower than the others (room for `not now`);
- buttons in lowercase and in sentence case side by side (the job's, apply, discard, drop);
- the tick dots stand slightly high; a big gap before an answer's first line.
See it: `?agentStub=1` on the situations' stage (`npm run situations`), the situations in `src/agent/ui/*.situation.ts`, the gallery's agent
pages. Not yet seen: a real model's answers (longer, less tidy), two people at once. On the demo world the matrix looks
empty: its cells in `src/demo/fixtures/pazar.ts` have no `id`.
