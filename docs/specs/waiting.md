# Waiting (D-453)

How the app says it is working, and how the work ended. One rule, chosen by the user from ten rounds of previews
(`docs/specs/loading-preview/`, round 6 the idea, 8 the button, 9 the ending, 10 the strength).

Status: W1 (the tokens, `Light`, the cursor, the main button, the first buttons that work) built 2026-12-02. W2 and
W3 below are not started.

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

**Reduced motion** (Settings → display): nothing travels. The whole edge is lit and steady in the four colours, an
ending is its ring at once, the cursor is in colour and still.
**Light theme**: the same four colours (the theme's own, darker accents); the glow is held back.

## 4. Not done yet

- **W2, the rest of the family** (round 6 shows them): what arrives comes into focus out of a blur (`Appear` has the
  cell-by-cell entrance today; which one a region uses is to be decided with the HUD's redesign); the soft shapes that
  stand for content not there yet; a late value's stand-in; the island at the foot for work that goes on in the
  background (uploads, exports, a delete); the light round a panel, the prompt's line and a sent message.
- **W3, every place that waits** (the list is in docs/specs/loading.md's research and round 4's page): the words
  "loading…" in documents, the agent's memory and the editor; the uploads' `◌`; "Loading" in a thread; the curtain's
  line. `check:kit` then refuses a hand-written waiting word outside `src/ui`.
- **What needs more than a look**: an upload's progress (today's call reports none), a delete's count (the cascade
  knows how many things there are and tells nobody), the light's speed along a long thin edge (a conic stroke goes
  faster along the long sides).
- **The page button** (`size="md"`, the landing's): still wipes an accent in on hover. It is colour at rest's edge;
  left for the HUD's redesign.
