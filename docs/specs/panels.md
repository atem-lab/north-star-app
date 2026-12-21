# Side panels, their pages and the agent's box (D-516)

Status: agreed with the user 2026-12-18; all six steps built that day. The picture to build to: `.demo/panels4/` (port 5471; not in
git), every pick on at once. How it is tested: [panels-test.md](panels-test.md).

## What was picked

**The canvas while a column is open**
- It stays the raised thing in the middle, but flat: no gap, no round corner, flush with the spine, the columns, the
  top and the foot; its shadow falls on the columns, so they read as lying under it. This takes the place of the lifted
  round sheet (D-387, the corner D-479 kept).
- It neither shrinks nor darkens.
- What you open comes to the middle of what's seen of the canvas; it and what it's tied to stay lit, the rest dims.
- The lines in a column run from one end to the other, up to the canvas's edge. On a page the list's head line and the
  page's are one line.

**A card's panel**
- Only the sections that hold something, in plain words (what backs it, tied to, to do, said about it, written about
  in), no numbers and no rules with numbers; links grouped by what they mean. What's empty is one `Add` row at the end.
- The right column holds only the thing you opened, no tabs (D-527, the user, 2026-12-20: "sağ panelde sadece açtığım
  kart olsun"): a card picked after another takes its place. The agent is none of it.
- In a narrow window (D-533, the user, 2026-12-22: "dar pencerede ilk sütun kapansın"): a column opened on one side that
  would leave less canvas between the two than a panel is wide closes the one on the other side; a place as the page
  never gives way.

**A place (Talk, Tasks, Docs) and its page**
- The column's list stays where it is; its right edge moves across and pushes the canvas off, and the page fills the
  room it leaves (in the place of focus's ink, D-457). Back is the same the other way.
- The column's edge is dragged; past the middle of the window it becomes the page.
- A page's head is its name alone. Its actions are in the middle of the spine, where the canvas's tools stand
  otherwise; folded, the glyphs with their word when pointed at; opened, with words. Beside the canvas they're in the
  spine too (D-524, 2026-12-20): under the canvas's own tools, under the place's name; its head keeps its name, the
  arrows and `×`. In a low window both groups go up by what is missing. A glyph's word is on a tag beside the folded
  spine, as a piece's tools say theirs.

**The agent: a box in the middle at the foot, no side of its own**
- The orb is always in the bottom right corner, on its own, with the box closed, open or the whole window. A press
  opens and closes the box. While it works the orb says what it is doing ("checking due days…"); the answer comes in
  the box. The box never goes over the orb's corner.
- The box is plain: dark, square, a thin edge. It opens in the middle of what's seen of the canvas.
- A long conversation stops at about half the window's height and scrolls inside.
- Pressing the canvas leaves it open. Holding space (not while typing) makes it see-through.
- Dragged by its head it sticks to the left or right edge: the place is shown first, then it grows along that edge.
  Let go near the middle of the foot, or its head double-clicked, it goes home. Anywhere else it stays where it was left.
- The whole window: the box grows from where it stands; chats on the left; Escape goes back to the box.
- It says nothing unasked for now. Suggestions and onboarding by the agent are planned, not part of this.

## Steps

Each one is shipped whole: gallery, lesson, flow and situation with it, checked in both themes and reduced motion.

1. **The flat canvas and the lines.** `foundation/sheet.ts`, `Sheet.module.css`, the tokens `--sheet-gap` and
   `--radius-sheet`; what reads `--sheet-round`; lines in EdgeColumn, PanelHead, PlaceHead. A shadow for light theme.
2. **What you open, in the middle and lit.** The canvas's camera and `canvasArea()`; dimming without redrawing the
   contents (D-279, D-287): measured on a big workspace before and after.
3. **The card's panel.** CardPanel and CardPanelKinds on the new sections, then TaskPanel; every field of today's
   panel has a place in the new one, listed before it's built; a workspace's own types too (D-499).
   Built. Where everything went:

   | Before | Now |
   |---|---|
   | `01 STATUS`, the facts line | the status under the title, no name; the facts line gone (its counts are in the sections), a package's confidence kept |
   | `EVIDENCE`; a feature's `RESTS ON` | What backs it |
   | `PARTS` | Made of; what it's a part of, a row of Tied to |
   | `FOR`, `SOLVED BY · COMPETED FOR`, `OTHER LINKS`…, in package, matched by | Tied to, one list, each kind's word once; a link its type needs and lacks is said there |
   | `PLAN`, `RATING`, `PROFILE`, a made type's fields | the same name, only the fields with a value |
   | `FEATURES` of a competitor | What they offer |
   | `TASKS`, `+ test it` | To do; `test it` in Add |
   | `TALK` | Said about it |
   | `PLANES` | On planes, only when it's on another one too |
   | `TAGS`, `NOTES` | the same, only when there are any |
   | a task's sections | its card first; given to, when, priority, labels, steps and notes only when set |

   "Written about in" isn't there: no document says which cards it's about yet. With no deck in the workspace the panel
   no longer says so; there's just no `+ task`.
4. **The agent out of the right column.** The box, its places and the orb's words, over the same conversation code;
   `rightColumn.ts` and RightTabs for the opened things; the agent's previews, the document it docks beside its column
   (D-381) and `?agent=open|full` (D-437) each get their place.
   Built (`src/agent/ui/boxPlace.ts` where the box stands, `AgentCorner.tsx` the orb). The right column holds the
   one thing opened (D-527: no tabs, `RightTabs` deleted); its `×` closes it, Escape too. A document
   the agent wrote opens there too. What you open lands clear of the box, whether it's at the foot or at a side.
5. **A place's page.** The edge pushing, the dragged edge, the actions moved into the spine (it already has a place for
   a page's own tools); the address as today (D-423).
   Built (`places/Places.tsx`: the page laid out whole and shown up to its edge, which travels; `PlaceSpread` its list
   and the thing open, two heads on one line). Let go past the middle the column is the page; the page's own right edge
   is dragged back the same way. In the spine: Docs' folder, write and upload; Talk's new channel; Tasks' new task and
   its days. How a thing is shown (a deck's filter and lanes, Docs as a list or a shelf) stays on that thing's dock at
   the foot, as it does for a piece in focus; the find is over the list. Tasks' decks are the list, not tabs.
6. **The phone and touch.** The box and the orb beside the HUD's bar (D-511), the box dragged by touch, no space key.
   Built. On a phone one thing is on the screen at a time, over the bar (`--foot-bar`): a place is its column at the
   whole width, its tools on the bar, with no arrows and no edge to drag (beside the canvas and the page are the same
   there); a card's panel too, the agent's box and orb waiting under it, as the orb does under a conversation. The box
   has one place there, the foot. On a tablet a finger drags the box and a place's edge as the mouse does.

## Open

- Settled by the recommendation (the user, 2026-12-18: build it all without waiting): a page keeps the orb's corner free
  at its foot.
- What the tabs of the right column hold (above). Before step 4.
- Where a working agent is seen when the box is closed: recommended, the orb goes on saying it.
- The agent's own screen (answers, proposals, jobs) comes after this: the chat stays as it is for now, five
  directions parked for later (2026-12-19, Q-044, [agent-inside.md](agent-inside.md)).
