# Comments as one capability (planned, the user 2026-12-25; not built)

The user, testing media's pins: "ortak yorum yapmadan sapmamak lazım … bir yorum yapma özelliği her şeye plugin gibi
eklenebilir olmalı, her component kendi yorum mantığını getirir ise olmaz." And: nothing says where `c` hides comments.

## 1. Where it stands (read in the code, 2026-12-25)

Shared already:
- **One data shape:** a thread (`threads/`, D-192, D-435) with `on` (what kind of thing) and `targetId`; pins add `pin`
  (`{ x, y }` or `{ t }`, D-521).
- **One start:** `startComment()` (threads/Threads.tsx), **one conversation** (Talk, its head, its rows), one `c`
  switch (`useThreadView().show`), one read mark.

Written per component (what drifts):
- **Where the chip goes and when it shows:** `<ThreadChip>` placed by hand in six places (CanvasView for pieces,
  PlaneCards twice, PlaneLinks, TextItems, Kanban), each finding its own thread (`useThreadOn` or `threadOn`) and its
  own corner.
- **How `comment` gets into a menu:** CanvasView's right-click builds it for some kinds, CardPanel its own button, Talk
  its channel, media its `comment here` / `comment at 1:24` (documents/pinning.ts).
- **Two kinds of attaching with two code paths:** one conversation per component (the chip, `threadsByTarget`) and
  many pinned to one item (media's `Pins`/`PinLayer`, `model/pins.ts`, left out of `threadsByTarget` by name).
- Talk names what a thread is on per kind (`goneWords`, `threadIn` for cards).

So a new commentable thing today means touching four or five files and choosing a corner again.

## 2. The plan: a thing says it can be commented on, the comments layer does the rest

One record per kind and one hook, beside the thread model (`src/views/workspace/threads/commentable.ts`):

```ts
// What a kind of thing offers comments as, said once (as LINK_KINDS or the piece records are).
type Commentable = {
  on: Thread['on']              // the thread's kind
  anchor: 'whole' | 'point' | 'moment'   // one conversation on it, pins on a spot, pins at a time
  name: (id) => string          // how Talk names it, and what it says when it's gone
  where: (id) => Place | null   // how "show it" gets there (canvas, plane, deck, Docs)
  may?: (id, me) => boolean     // e.g. media: only when shared
}
// In the component: one line. It gives the chip or the pins in the right place, the menu entry, the read mark and `c`.
const comments = useCommentable(kind, id, ref)   // → { chip, pins, menuEntry, start(at?) }
```

- **The chip, the pins, the menu entry and the `c` switch come from the layer**, never placed by the component: the
  component hands its element (`ref`) and the layer puts the chip under its bottom-right corner at the screen's size
  (as today), or the pins over it for `point`/`moment` (today's `PinLayer`, made general: a picture is a `point` thing,
  a recording a `moment` thing, and a card or a plane could become `point` later with no new code).
- **One right-click entry, `comment`** (`comment here` / `comment at 1:24` when the anchor says so), added to every
  menu of a commentable thing by the menu itself (`spineEntries`, `planeItems`) from the record, not by each caller.
- **Talk reads the record** for names, "show it" and the gone words: no `t.on === …` outside it.
- **A check holds it:** check:kit refuses `ThreadChip`, `startComment` or a pin layer used outside the comments layer
  (a `comments` rule, baseline 0 once moved), as `kindSwitch` does for piece kinds.

## 3. `c` said where it is used
Keys are shown only in `?` and lessons (D-344), so:
- the comment lesson gets a page: "`c` hides every comment on the canvas and shows them again" (and the pins on a
  picture or recording, which the lesson doesn't teach yet: a page for `comment here` / `comment at …`); its version
  bumped, a line in releases;
- a visible switch beside the key, so it isn't only a key: `comments` as a tick row in the canvas's `view` (the focus
  dock already has it in its `view` drawer, D-231; the canvas has no such place yet: to pick with the user, the spine's
  middle or the island).

## 4. Steps (each its own commit, flows first)
1. The record and `useCommentable`, the chip moved under it for cards (the most used); a flow that comments on a card,
   a link, text, a task, a piece and a picture and finds each chip or pin where it was.
2. The other five chip places and media's pins moved onto it; `threadsByTarget`'s `media` exception goes (the anchor
   says it); check:kit's `comments` rule at 0.
3. Menus take `comment` from the record; Talk reads names and places from it.
4. `c`: the lesson's pages, the visible switch (after the user picks where), what's new.

## 5. To ask the user before building
- Where the canvas's visible `comments` switch lives (spine, island, Settings no).
- Whether cards and planes get pins too (`point`) once it's one layer, or stay one conversation each.
