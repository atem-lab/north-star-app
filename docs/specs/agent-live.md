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
- (e) the queue across jobs, watching a job fill.
- (f) old chats by result and the eyes on cards: the chat's summary grows (`about`, `made`, `told`), a rules change.
- (g) Talk: `@agent`, whom it's for (presence), the message when it's done and you were away. "Away" is a hidden tab
  while the agent runs in the browser; gone for good needs the server's agent (D-434).
- (h) by itself: the eyes that speak, the objection, the morning note.
