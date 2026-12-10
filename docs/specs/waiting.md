# Waiting (D-453)

How the app says it is working, and how the work ended. One rule, chosen by the user from ten rounds of previews
(`docs/specs/loading-preview/`, round 6 the idea, 8 the button, 9 the ending, 10 the strength).

Status: W1 (the tokens, `Light`, the cursor, the main button, the first buttons that work) built 2026-12-02. W2 (the
soft shapes, coming into focus, work in the background at the foot, the ring on the first buttons) built 2026-12-03.
What is left is in §4.

---

## 1. The rule

**The screen is black and white at rest. Colour that moves means the app is working.**

Nothing is added to the screen to say "loading": no spinner beside a thing, no changed word. The thing that is working
takes light on its own edge, and the cursor fills with colour. When the work is done the colour is gone.

The accents keep their other meaning (a card's type, a person, a lamp that is on, the hazard): those are still. What is
new is that the *four accents together, moving*, mean one thing only: work.

| | At rest | At work | It went well | It did not |
|---|---|---|---|---|
| **The light** (`Light`) | none | a stroke of the four accents running round the thing's edge, a faint glow behind it | closes into a whole green ring, held a moment, gone | closes into a whole red ring, and stays |
| **The cursor** (`Spinner`) | white, blinking, where you type | filled with the four accents, flowing, steady | white again | white again |
| **The word** | `save` | `save` (it never becomes "saving…") | `saved` | `not saved`, and why, in words beside it |

- **No tick, no cross.** The ring's colour is the mark. Colour is never the only sign: the word changes too.
- **A failure stays** until the person acts; a success is shown for a moment and leaves.
- **The main button** (`tone="primary"`) is filled with the ground's opposite, white on dark and black on light, with no
  colour at rest. Pointing at it (or reaching it with the keyboard) wakes the light, fainter than at work.
- **What can't be undone** keeps its own colour: the hazard's magenta, still.

## 2. The strength ("Fine")

The user found round 6's glow "a thick band" and chose the fine one. All of it is tokens (`--work-*`, tokens.css):

| Token | Value | What |
|---|---|---|
| `--work-line` | 1 px | the stroke |
| `--work-reach` | 1.5 px | how far the glow goes past it |
| `--work-soft` | 5 px | the glow's blur |
| `--work-bright` | 0.4 (0.24 on light) | the glow's strength |
| `--work-wake` | 0.5 | how much of the glow shows when the main button is only pointed at |
| `--work-dark` | 55% | how much of the way round is dark |
| `--dur-work-turn` | 2.6 s | one turn |
| `--dur-work-close` | 420 ms | closing into a ring |
| `--ended-well` / `--ended-ill` | the green accent / a red of its own (`#ff4b55`, `#d92b36` on light) | how it ended |

## 3. The parts

- `src/ui/primitives/Light.tsx`: the light. Put it last inside the thing that works (which is `position: relative` and
  doesn't clip its edge). States: `ready` (wakes when pointed at), `work`, `well`, `ill`.
- `src/ui/primitives/Spinner.tsx`: the one sign of work in a line of text, now the cursor in colour. Everything that
  drew the old quarter-block spinner (the curtain's line, the prompt's sign, the agent's steps) draws it.
- `Button`: `tone="primary"` is white and awake; `working` runs the light round any button and keeps its word (it
  takes no second press and is not `disabled`: it is busy, not unavailable); `ended="well" | "ill"` is the ring.

- `src/ui/primitives/Soft.tsx`: what isn't there yet, in its place. `Soft` is lines of text on their way (black and
  white, a slow light through them, the room held); `SoftValue` one value on its way inside a line of words;
  `SoftBox` a thing that isn't text (a matrix's cell, a control), as big as its class makes it.
- **Loading as one set (D-466, picked from docs/specs/loading-set-preview/):**
  - *The workspace's fill* (its matrix cells, evidence, competitors' features, D-458's second tier): from the first
    frame, what it will fill stands soft (`useWhole()`, src/state/whole.ts): an empty matrix cell a `SoftBox`, a card's
    evidence a `SoftValue` beside its status, a competitor's feature strip a `SoftValue`, and nothing counted before it
    is here (no `0 features`, no `!` for evidence not read yet). The foot's line `Opening the rest of …` still comes
    after 0.7 s.
  - *A part's code coming*: a part may wait `shaped` (state/part.ts): soft laid out as its page will be, the words
    already known there from the start; the place that draws it gives the shape (`<PartView shape>`): Settings' agent
    page (its numbered groups with soft rows and a soft control at the right), the editor (its tools' row, paragraphs
    and a heading).
  - *What failed*, one way: `Failed` (src/ui/patterns/Failed.tsx): the red `Lamp` (src/ui/primitives/Lamp.tsx), why in
    the page's grey, the one button that puts it right (`try again` for a part, `reload`) and `back to workspaces`
    when there is nowhere else to go; in its place, or `page` in the middle. A part, the page's error screen, a
    workspace not found or not whole, the editor's shared text. The foot's failed line takes the lamp before its words
    and keeps its red ring (it ended).
  - *The curtain* has no floor: it goes as soon as nothing has held it for 150 ms (`SETTLE_MS`), at the start too; its
    line stays the page's kind (`opening workspace`).
- `focus` in `src/ui/foundation/Enter.module.css`: what was waited for comes out of a blur, a little below its place.
  Only for what was waited for while on screen: `useArrived(loading)` (src/ui/foundation/arrived.ts) says which.
- `src/state/work.ts` and `Toast`: work that goes on while you do something else (files going up, a workspace being
  packed) is said in one place, the foot of the screen where the notices are: a line each with how far it is when
  that is known, the light round it, and how it ended. One that went well leaves after a moment; one that did not
  stays, with its reason, until it is sent away. `Toast` is part of `WorkspaceScreen`, so a lesson's scene shows it.
- `useEnded()` (src/ui/foundation/ended.ts): how a control's work ended, for `<Button ended>`; a green ring is held
  1.6 s, a red one stays until the next try.

**Reduced motion** (Settings → display): nothing travels. The whole edge is lit and steady in the four colours, an
ending is its ring at once, the cursor is in colour and still.
**Light theme**: the same four colours (the theme's own, darker accents); the glow is held back.

**Round something as big as a panel** (`<Light wide>`, a docked column): the stroke is 2 px, its glow stays on it
(three of a docked column's sides lie on the screen's edge, where a glow going outward is cut) and one turn takes
twice as long. With the 1 px stroke of a control the light on a column could not be seen at all (2026-12-03).

## 4. Not done yet

- **Where W2 is used so far**: a document's text and a PDF, a thread's messages, the agent's memory and its chats,
  the backoffice's board (`Soft`); the editor's code (`Soft`, nine lines, so its window keeps a page's room: D-458) and the shared text (`Loading`, the cursor and a word); uploads and the
  export (the foot); the agent's key (check: a ring either way; save: red when refused) and the workspace's key.
  `focus` is written and not yet used anywhere: each place it goes needs its own look at what wraps the content.
- **Also built 2026-12-03**: a column at work has the light round it (`<EdgeColumn working>`: the agent while it
  works, a document beside the list while its text is on its way); a thread's send button works instead of going
  faint; importing a workspace and deleting one are said at the foot of the workspaces page; the agent's "thinking"
  is the kit's `Loading` line.
- **The check**: `check:kit` refuses a waiting word written by hand ("loading…", "saving…", rule `waitWord`) outside
  `src/ui`; there are none left, so its baseline is empty.
- **Looked at and left**: a sent message already shows at once (Firestore draws a write before the server has it),
  so there is nothing to wait for but the button. The workspaces page's rows have no room to stand a value in: "since
  you left" and "new tasks" are there only when there is something to say, which isn't known before it comes.
- **Finished 2026-12-03**: the ending ring on the remaining buttons that ask a server (the export's download,
  deleting the account, agreeing to North Star's key); `focus` where content was waited for (the agent's notes, the
  backoffice's board, a PDF's pages); a failed import is said once, at the foot.
- **Tried in the app on the emulators 2026-12-03**: sending files (two in, one refused: the red ring stays with its
  reason), a thread's send button, the export, importing (well, and a broken file), deleting a workspace. Not tried
  with a real wait: the agent's column at work (it needs a key) and a PDF.
- **What needs more than a look**: an upload's progress (today's call reports none), a delete's count (the cascade
  knows how many things there are and tells nobody), the light's speed along a long thin edge (a conic stroke goes
  faster along the long sides).
- **The page button**: done by D-454 (2026-12-03). There is no page button of its own any more: the landing's sign-in
  is the one button at `lg`, `primary`, so white at rest and waking the light when pointed at; it works while Google's
  window is open.
